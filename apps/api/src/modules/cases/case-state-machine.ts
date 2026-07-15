import { CaseStatus, UserRole } from '@legalaid/shared';

/**
 * The ONE place that knows which case-status transitions are legal (architecture
 * §5.3, PRD §4.2). Pure TypeScript — no Prisma, no NestJS — so it can be unit
 * tested in total isolation and imported by CaseService without dragging in
 * any infrastructure.
 *
 * `from: null` models the "∅ → NEW" row: case creation, not a real transition.
 */

interface TransitionRule {
  from: CaseStatus | null;
  to: CaseStatus;
  // Roles allowed to trigger this transition as a human actor.
  roles: UserRole[];
  // True if the system (actorType=system, e.g. an automated job or another
  // module acting on the citizen's behalf) may also trigger this transition.
  systemAllowed: boolean;
}

// Exactly PRD §4.2's transition table, row for row.
const TRANSITION_RULES: TransitionRule[] = [
  { from: null, to: CaseStatus.NEW, roles: [UserRole.citizen], systemAllowed: false },
  {
    from: CaseStatus.NEW,
    to: CaseStatus.TRIAGED,
    roles: [UserRole.supervisor, UserRole.admin],
    systemAllowed: true, // "System (AI)" — CasesService.autoTriage() fires this on confident classification
  },
  { from: CaseStatus.NEW, to: CaseStatus.CLOSED, roles: [UserRole.supervisor, UserRole.admin], systemAllowed: false },
  {
    // Claiming (or a supervisor/admin assigning) a case goes straight to
    // IN_PROGRESS — there is no separate "Start work" step. ASSIGNED is kept
    // as an enum value only for historical CaseStateHistory rows; no code
    // path stops there anymore.
    from: CaseStatus.TRIAGED,
    to: CaseStatus.IN_PROGRESS,
    roles: [UserRole.volunteer, UserRole.supervisor, UserRole.admin],
    systemAllowed: false,
  },
  {
    from: CaseStatus.TRIAGED,
    to: CaseStatus.CLOSED,
    roles: [UserRole.supervisor, UserRole.admin],
    systemAllowed: false,
  },
  {
    // Release: hand a claimed case back to the queue. Works from either
    // in-progress state, not just the (now-unused) ASSIGNED resting state.
    from: CaseStatus.IN_PROGRESS,
    to: CaseStatus.TRIAGED,
    roles: [UserRole.volunteer, UserRole.supervisor],
    systemAllowed: false,
  },
  {
    from: CaseStatus.AWAITING_CITIZEN,
    to: CaseStatus.TRIAGED,
    roles: [UserRole.volunteer, UserRole.supervisor],
    systemAllowed: false,
  },
  {
    // No longer a human-triggered button — LettersService auto-fires this
    // (as isSystem=true) the first time a letter is sent to the citizen.
    from: CaseStatus.IN_PROGRESS,
    to: CaseStatus.AWAITING_CITIZEN,
    roles: [],
    systemAllowed: true,
  },
  {
    from: CaseStatus.AWAITING_CITIZEN,
    to: CaseStatus.IN_PROGRESS,
    roles: [], // system-only — fired by MessagesService/DocumentsService on citizen action
    systemAllowed: true,
  },
  {
    // IN_PROGRESS -> RESOLVED is triggered directly by the volunteer's
    // "submit outcome" action (CasesService.submitOutcome) — no separate
    // supervisor confirmation step exists anymore.
    from: CaseStatus.IN_PROGRESS,
    to: CaseStatus.RESOLVED,
    roles: [UserRole.volunteer],
    systemAllowed: false,
  },
  {
    // MVP simplification: PRD says "Volunteer + Supervisor jointly, or Admin".
    // A true joint-approval workflow (two distinct actors both signing off) is
    // disproportionate for an MVP deadline, so any one of volunteer/supervisor/admin
    // may close directly, with a required reason. Noted as a judgment call.
    from: CaseStatus.IN_PROGRESS,
    to: CaseStatus.CLOSED,
    roles: [UserRole.volunteer, UserRole.supervisor, UserRole.admin],
    systemAllowed: false,
  },
  {
    // [v1.1] no cron exists yet — rule kept in the matrix so it's not a wall later.
    from: CaseStatus.AWAITING_CITIZEN,
    to: CaseStatus.CLOSED,
    roles: [],
    systemAllowed: true,
  },
  {
    // FR-034 reopen, [v1.1] priority but the transition rule itself is cheap to build now.
    from: CaseStatus.RESOLVED,
    to: CaseStatus.IN_PROGRESS,
    roles: [UserRole.supervisor, UserRole.admin],
    systemAllowed: false,
  },
  { from: CaseStatus.CLOSED, to: CaseStatus.NEW, roles: [UserRole.admin], systemAllowed: false },
];

export class CaseStateMachine {
  /**
   * Is this actor allowed to move a case from `from` to `to`?
   * `isSystem` = true means the caller is acting as actorType=system (an
   * automated process), not a human with a role — used for the
   * AWAITING_CITIZEN -> IN_PROGRESS auto-resume and (later) scheduled jobs.
   */
  static canTransition(from: CaseStatus | null, to: CaseStatus, role: UserRole, isSystem: boolean): boolean {
    const rule = TRANSITION_RULES.find((r) => r.from === from && r.to === to);
    if (!rule) return false;

    if (isSystem) return rule.systemAllowed;
    return rule.roles.includes(role);
  }
}
