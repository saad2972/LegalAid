import { CaseStatus, UserRole } from '@legalaid/shared';
import { CaseStateMachine } from './case-state-machine';

// Every row of PRD §4.2, expressed the same way `CaseStateMachine` checks it:
// (from, to) -> which human roles may do it, and whether actorType=system may too.
// `from: null` is the "case creation" row (∅ -> NEW).
const EXPECTED: Array<{ from: CaseStatus | null; to: CaseStatus; roles: UserRole[]; systemAllowed: boolean }> = [
  { from: null, to: CaseStatus.NEW, roles: [UserRole.citizen], systemAllowed: false },
  { from: CaseStatus.NEW, to: CaseStatus.TRIAGED, roles: [UserRole.supervisor, UserRole.admin], systemAllowed: true },
  { from: CaseStatus.NEW, to: CaseStatus.CLOSED, roles: [UserRole.supervisor, UserRole.admin], systemAllowed: false },
  {
    // Claiming (or assign()) goes straight to IN_PROGRESS — no separate
    // ASSIGNED resting state anymore.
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
    // Release, from either in-progress state.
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
    // No longer human-triggered — LettersService fires this (isSystem=true)
    // the first time a letter is sent to the citizen.
    from: CaseStatus.IN_PROGRESS,
    to: CaseStatus.AWAITING_CITIZEN,
    roles: [],
    systemAllowed: true,
  },
  { from: CaseStatus.AWAITING_CITIZEN, to: CaseStatus.IN_PROGRESS, roles: [], systemAllowed: true },
  {
    // The volunteer's "submit outcome" resolves the case directly — no
    // separate supervisor confirmation step anymore.
    from: CaseStatus.IN_PROGRESS,
    to: CaseStatus.RESOLVED,
    roles: [UserRole.volunteer],
    systemAllowed: false,
  },
  {
    from: CaseStatus.IN_PROGRESS,
    to: CaseStatus.CLOSED,
    roles: [UserRole.volunteer, UserRole.supervisor, UserRole.admin],
    systemAllowed: false,
  },
  { from: CaseStatus.AWAITING_CITIZEN, to: CaseStatus.CLOSED, roles: [], systemAllowed: true },
  {
    from: CaseStatus.RESOLVED,
    to: CaseStatus.IN_PROGRESS,
    roles: [UserRole.supervisor, UserRole.admin],
    systemAllowed: false,
  },
  { from: CaseStatus.CLOSED, to: CaseStatus.NEW, roles: [UserRole.admin], systemAllowed: false },
];

const ALL_STATUSES: (CaseStatus | null)[] = [null, ...Object.values(CaseStatus)];
const ALL_ROLES: UserRole[] = Object.values(UserRole);

function expectedAllows(from: CaseStatus | null, to: CaseStatus, role: UserRole, isSystem: boolean): boolean {
  const rule = EXPECTED.find((r) => r.from === from && r.to === to);
  if (!rule) return false;
  return isSystem ? rule.systemAllowed : rule.roles.includes(role);
}

describe('CaseStateMachine', () => {
  describe('every PRD §4.2 transition row — success cases', () => {
    for (const rule of EXPECTED) {
      for (const role of rule.roles) {
        it(`allows ${rule.from ?? '∅'} -> ${rule.to} for role ${role} (human actor)`, () => {
          expect(CaseStateMachine.canTransition(rule.from, rule.to, role, false)).toBe(true);
        });
      }

      if (rule.systemAllowed) {
        it(`allows ${rule.from ?? '∅'} -> ${rule.to} for actorType=system`, () => {
          // role passed alongside isSystem=true is irrelevant when isSystem is true;
          // use admin as a neutral placeholder to prove the system path itself works.
          expect(CaseStateMachine.canTransition(rule.from, rule.to, UserRole.admin, true)).toBe(true);
        });
      }
    }
  });

  describe('exhaustive cartesian product: CaseStatus x CaseStatus x UserRole x actorType', () => {
    let casesChecked = 0;

    for (const from of ALL_STATUSES) {
      for (const to of Object.values(CaseStatus)) {
        for (const role of ALL_ROLES) {
          for (const isSystem of [false, true]) {
            it(`${from ?? '∅'} -> ${to} | role=${role} | system=${isSystem}`, () => {
              casesChecked += 1;
              const actual = CaseStateMachine.canTransition(from, to, role, isSystem);
              const expected = expectedAllows(from, to, role, isSystem);
              expect(actual).toBe(expected);
            });
          }
        }
      }
    }

    it('actually exercised a large combination count (sanity check on the exhaustive loop itself)', () => {
      const expectedCount = ALL_STATUSES.length * Object.values(CaseStatus).length * ALL_ROLES.length * 2;
      expect(casesChecked).toBe(expectedCount);
      expect(casesChecked).toBeGreaterThan(400);
    });
  });
});
