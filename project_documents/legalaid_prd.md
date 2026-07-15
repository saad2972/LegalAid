# Product Requirements Document (PRD): LegalAid Platform

**Version:** 1.1 (updated post-implementation to reflect actual build decisions)
**Date:** 2026-07-14
**Delivery deadline:** 2026-07-14 23:59
**Status:** Living document — reflects the as-built system; see Appendix C Change Log for what changed from v1.0
**Source of Truth:** Web Technologies Course Project Brief — LegalAid (AI-Assisted Public Legal Services Platform)
**Downstream consumers:** System Architect (next artifact), UI/UX Designer (after Architecture), Implementation team (Claude Code)

---

## 0. Reading Guide

This PRD is written to be picked up cold by a System Architect or by a fresh Claude session with zero prior context. Every requirement traces back to either a **pain point** (P-x, defined in §1.3) or a **competitive benchmark finding** (§2). Cross-references use IDs (FR-xxx, NFR-xxx, entity names) so nothing dangles.

**Scope tiers used throughout:**

- **[MVP]** — must ship by 2026-07-14. Course-graded scope.
- **[v1.1]** — post-submission hardening pass. Not graded but architected-for; do not paint into a corner.
- **[ENT]** — enterprise-tier feature. Interface reserved, implementation deferred, so the codebase can grow into enterprise without a rewrite.

**Methodology note on Section 2 (Competitive Benchmark):** Section 2 is derived from training-data knowledge of the referenced platforms as of early 2026. It was **not cross-checked against live 2026 product state** because web search was unavailable when this PRD was written. Feature parity, pricing, and specific UI patterns may have shifted since. Claims are labelled where uncertainty is highest.

**Deviations from the source brief:** Where this PRD extends beyond the source course brief, the deviation is called out inline with a rationale. Notable additions: an `AWAITING_CITIZEN` case state (§4.1), explicit OCR requirement (FR-055), extended fallback triggers beyond "AI unavailable" (§6.6), retention & audit policies (§7.4, §8.2).

---

## 1. Executive Summary & Academic Project Alignment

### 1.1 Vision

LegalAid connects low-income citizens with volunteer lawyers and paralegals through a case-lifecycle-driven web platform. AI performs the high-volume triage, document summarisation, and draft correspondence work so that limited volunteer hours go to legal reasoning rather than administration.

### 1.2 Business Context

The fictional client, Justice Connect, is a legal-aid non-profit operating across three cities:

- 42 volunteer lawyers and paralegals, contributing 4–8 hrs/week each (~250–336 volunteer-hours/week total).
- Approximately 500 citizen enquiries per week across tenancy, family law, employment, and immigration.
- 5 paid administrative coordinators.
- Grant-funded, with mandatory quarterly outcome reporting to the funder.

### 1.3 Pain Points (canonical — every FR must trace to at least one)

| ID  | Pain Point                          | Current State                                    | Target                                              |
| --- | ----------------------------------- | ------------------------------------------------ | --------------------------------------------------- |
| P-1 | Query misrouting                    | 40% of initial queries sent to wrong domain      | <10% via AI classifier + human confirmation         |
| P-2 | Document chaos                      | Email attachments, manual rename, shared drives  | 100% of documents in-platform, tagged, versioned    |
| P-3 | Volunteer overload on letter-writing | ~30% of volunteer time on advisory letters       | <10% via AI draft assistant                         |
| P-4 | No structured outcome tracking      | Monthly manual compilation for grant reports     | Real-time dashboard, one-click quarterly CSV export |
| P-5 | Language / literacy barriers        | Inconsistent letter quality, some unreadable     | AI-drafted formal letters + plain-language variants |

### 1.4 Success Metrics

- **Routing accuracy:** ≥90% of AI-triaged cases confirmed correct by the assigned volunteer (P-1).
- **Volunteer utilisation:** ≥70% of set capacity converted to active case-hours (P-3).
- **Citizen time-to-first-response:** median <24h (P-3, P-4).
- **Case resolution rate:** ≥60% of assigned cases reach `RESOLVED` (not `CLOSED-unresolved`).
- **AI availability:** ≥95% of AI-enabled interactions served by the LLM; the remaining ≤5% degrade gracefully with no user-visible error (P-3, P-5, and §6.6 fallback UX).
- **Document parseability:** ≥85% of uploaded documents produce usable extracted text on first pass (P-2, P-5).

### 1.5 Academic Alignment

Every mandated technology maps to a specific learning objective, and every learning objective is exercised by concrete requirements in this PRD:

| Technology                     | Learning Objective                                                        | Exercised In           |
| ------------------------------ | ------------------------------------------------------------------------- | ---------------------- |
| PostgreSQL + Prisma            | State-machine-driven statuses, migrations, referential integrity          | §4, §7                 |
| NestJS                         | Modular backend, JWT guards, AI proxy, secure file uploads                | §3, §5, §6, §8         |
| React 18 + TypeScript          | Role-adaptive frontend, WebSocket client, protected routing               | §3, §5                 |
| LLM API (Anthropic Claude)     | Prompt engineering, formal legal English generation, graceful fallback    | §6                     |
| WebSocket (Socket.io)          | Real-time state sync, live notifications, appointment reminders           | §4, §5                 |
| JWT (Passport.js)              | RBAC, access + refresh token cycle, session hygiene                       | §3, §8                 |

**Build decisions actually made** (superseding the "open questions" this PRD originally deferred to the Architect): ORM is **Prisma** (not TypeORM); LLM provider is **Anthropic Claude** (not OpenAI); database hosting is **Neon (managed, cloud Postgres) only** — there is no local Postgres, no Docker, no container of any kind in this project, in development or in principle. Document storage is the **local disk** on the API server (not MinIO/S3) — see §7.5. Email/SMTP was **not built**; see §5.6 and §8.6 for what that means in practice.

### 1.6 Delivery Timeline & Scope Reality

Effective build window is ~3 days build + 2 days test/fix. This PRD is scoped so that all **[MVP]** items are shippable in that window by a team of 3–4 students working full-time on the project. **[v1.1]** items are explicitly deferred and the corresponding interfaces are reserved so post-submission hardening does not require refactoring. **[ENT]** items exist as documented seams in the code (interfaces, config points, feature flags) but are not implemented.

The intent is: what you demo Tuesday is a course-realistic MVP, and what you keep is a codebase that can grow into an enterprise legal-aid product without a rewrite.

### 1.7 Non-Goals of This Document

This PRD does not define:

- The physical database schema (Architect's deliverable — this PRD gives entity shapes and required indexes).
- Specific React component APIs (Frontend's deliverable — this PRD gives role-scoped screen requirements).
- Exact LLM prompt strings (AI Integration Report deliverable — this PRD gives input/output contracts and prompt structural requirements).
- Visual design (UI/UX artifact, generated after this PRD + Architecture).

---

## 2. Competitive Market Benchmark Report

*Methodology: this section is training-data-derived (see §0). Claims about specific vendor features are directional, not audited against current product state.*

### 2.1 Legal Case Management (SMB Law Firms)

**Clio** — the dominant SMB legal practice-management platform, widely used by small firms.

Patterns adopted from Clio:

- **Case-centric information architecture.** Every operational screen — messages, documents, tasks, time — is scoped to a specific case. LegalAid mirrors this: the primary route pattern is `/cases/:id/*`, and no cross-case operational views exist below the dashboard level.
- **Status pipeline visualisation.** Clio shows cases on a Kanban board with columns matching the case status. We adopt this for the volunteer and supervisor dashboards ([v1.1] — MVP is a table view; the Kanban is deferred but the data model supports it).
- **Time tracking linked to cases.** Clio uses this for billing; we use it for volunteer utilisation metrics (Success Metric §1.4). The data model captures volunteer time per case even though billing is out of scope.

**MyCase** — SMB legal management with a strong client portal. Patterns adopted:

- **Segregated client portal.** Citizens see only their own case, in a stripped-down timeline view. Volunteers, supervisors, and admins get progressively richer views. This is the basis of our role-scoped dashboards (§3).
- **Message threading per case, not per user.** Every message belongs to a case. Users do not have a global inbox in v1 — reduces confusion about which conversation applies to which matter.

**PracticePanther** — notable for granular role permissions. The RBAC matrix in §3.3 is more granular than Clio's default and takes cues from PracticePanther's approach of per-entity per-role controls.

### 2.2 AI-First Legal Tools

**Harvey AI** — enterprise legal LLM (used by Allen & Overy, PwC, and other Big Law tenants). Patterns adopted:

- **Human-in-the-loop is a hard constraint, not a preference.** Harvey's public positioning is explicit: the model produces drafts, attorneys sign. LegalAid mirrors this: no AI-drafted letter reaches a citizen without an explicit volunteer approval action distinct from "save draft" (FR-062).
- **Provenance display.** Harvey surfaces which model version produced each output. We adopt this in `AIInteractionLog` and, for advisory letters, store `ai_prompt_version` and `ai_model_used` on the letter row so audit is trivial (§7.1).

**CoCounsel** (Thomson Reuters, formerly Casetext) — AI legal research and document review. Patterns adopted:

- **Structured output contracts.** CoCounsel forces the model to return typed sections, not free-form prose. Our AI features use JSON output schemas that are validated before the output ever leaves the AI module (§6.2, §6.3, §6.4).
- **Fallback to hand-crafted templates on low confidence.** Adopted (§6.6). Confidence thresholds are per-feature.

### 2.3 Public Legal Aid Portals

**LawHelp.org** (US, LSNTAP-run) — statewide legal aid directory and self-help portal. Patterns adopted:

- **Free-text query with domain classifier.** LawHelp lets users describe their problem in natural language and routes them to the correct legal resource. This is exactly our AI Feature 1 pattern.
- **Reading-level-aware content.** LawHelp maintains plain-language versions of legal information alongside formal ones. This informs the [v1.1] "plain-language variant" of advisory letters (P-5).

**LawHelpInteractive / A2J Author** — form-based document assembly for self-represented litigants. Patterns considered but deferred:

- **Guided intake with branching questions.** [v1.1] adds 2–3 domain-specific follow-up questions after the initial free-text query. MVP uses free-text only.

**Justice Connect (Australia)** — the real-world analog to our fictional client, worth noting for context. Their pattern of **eligibility gating** (not every enquiry qualifies) is deferred to [v1.1]; MVP accepts all queries and lets the supervisor triage.

### 2.4 What We Deliberately Do Not Copy

- **Billing / trust accounting** (Clio, MyCase) — irrelevant to a free legal-aid service.
- **Court filing integration** (Clio Court) — jurisdiction-specific; out of scope even for [ENT].
- **Legal research / case law search** (CoCounsel, Westlaw, Lexis) — separate product category. Our AI drafts and summarises; it does not research primary sources.
- **Client billing portal** (MyCase) — free service, no billing.
- **Vendor-specific AI features exposed directly to end users** (e.g., "ask Harvey"). Our AI is embedded into workflows (triage, summarise, draft), not exposed as a chat surface — this reduces prompt-injection surface area and matches the "AI assists volunteers, does not replace them" positioning.

### 2.5 Design-Language References

For the UI/UX phase (not decided here): Clio's dense professional layouts inform Volunteer / Supervisor dashboards; MyCase's simplified citizen portal informs the Citizen dashboard. These are reference points for information density, not visual copies.

---

## 3. User Roles, Personas & RBAC Matrix

### 3.1 The Four Canonical Roles

**Citizen** — the person seeking legal help. Submits queries, uploads documents, books consultations, reads advisory letters, tracks their case status. Cannot see any other citizen, any internal volunteer note, or any AI-derived metadata beyond what is directly presented to them.

**Volunteer** — a lawyer or paralegal donating time. Claims cases from a domain-filtered queue, communicates with citizens, writes internal notes, drafts advisory letters (with or without AI assistance), attends appointments, submits outcomes. Sees only cases assigned to them plus the open queue for their assigned domain(s) and city.

**Supervisor** — paid staff coordinating volunteer work. Reviews volunteer output, reassigns cases, sets per-volunteer capacity limits, handles escalations, confirms outcomes. Sees all cases within their assigned city/domain scope but does not typically originate case work.

**Admin** — platform administrator. Manages user accounts (create/deactivate volunteers, supervisors, other admins), produces analytics reports for grant funders, configures system parameters. Sees all data across all cities; every admin action is audit-logged.

### 3.2 Personas (Condensed)

**Sarah, 34 — Citizen.** Faces a rental dispute; her landlord has served an eviction notice. Uses her phone. Low legal literacy, English is her second language. **Primary goal:** understand the eviction notice and know whether she has to move out and by when.

**Marcus, 42 — Volunteer Lawyer.** Employment-law specialist at a mid-sized firm. Donates 6 hrs/week. Wants those hours to go to cases where his expertise actually moves the needle, not to writing boilerplate letters. **Primary goal:** efficient case throughput with real legal reasoning per hour.

**Priya, 38 — Supervisor.** Full-time paid coordinator. Manages 15 volunteers across two domains. **Primary goals:** no volunteer overloaded, no case dropped, quarterly grant reports clean.

**David, 55 — Admin.** IT and operations lead. **Primary goals:** system reliable, grant reports on time, no data breaches.

### 3.3 RBAC Matrix

Notation: **C** = Create; **R** = Read (own); **R+** = Read (in scope); **R\*** = Read (all); **U** = Update; **D** = Delete (soft where noted); **T** = State-transition; **—** = no access.

| Entity                       | Citizen                | Volunteer                    | Supervisor              | Admin           |
| ---------------------------- | ---------------------- | ---------------------------- | ----------------------- | --------------- |
| Own User profile             | R, U                   | R, U                         | R, U                    | R, U            |
| Other Users                  | —                      | —                            | R+ (their volunteers)   | C, R\*, U, D    |
| Cases (own, as citizen)      | C, R                   | —                            | —                       | —               |
| Cases (assigned)             | —                      | R, U, T                      | —                       | —               |
| Cases (unassigned queue)     | —                      | R, T (claim, own domain)     | R+, U, T                | R\*, U, T       |
| Cases (all in scope)         | —                      | —                            | R+, T (reassign)        | R\*             |
| Case Messages                | C, R (own case)        | C, R (assigned)              | R+                      | R\*             |
| Case Notes (internal)        | —                      | C, R, U (assigned)           | R+                      | R\*             |
| Documents (own)              | C, R, D (pre-assign)   | R (assigned case)            | R+                      | R\*             |
| Advisory Letters             | R (approved only)      | C, U, T (draft & approve)    | R+, T (override)        | R\*             |
| Appointments                 | C (request), R, D own  | R, U, T (own slots)          | R+                      | R\*             |
| Volunteer Availability       | —                      | C, R, U, D (own)             | R+, U                   | R\*             |
| Volunteer Capacity Limits    | —                      | R (own)                      | C, R+, U                | R\*, U          |
| Audit Logs                   | —                      | —                            | R+ (case-scoped)        | R\*             |
| AI Interaction Logs          | —                      | R (own case)                 | R+                      | R\*             |
| Reports & Analytics          | —                      | —                            | R+ (own scope)          | R\*, C          |
| System Config                | —                      | —                            | —                       | R\*, U          |

**Scope resolution rules:**

- Volunteer "assigned" scope = `case.assigned_volunteer_id === user.id`.
- Volunteer queue scope = `case.status = TRIAGED AND case.domain IN user.assigned_domains AND case.city = user.assigned_city`.
- Supervisor "R+" scope = `case.city IN user.supervised_cities AND case.domain IN user.supervised_domains`.
- Admin scope = unrestricted, but every admin access to a case is logged to `AuditLog`.

**Enforcement layer:** role checks are enforced by NestJS `@Roles()` decorator + `RolesGuard` (controller level). Scope checks (row-level authorisation) are enforced in the service/repository layer — every query filters on `user.id` or scope arrays before returning data. **Scope violations return HTTP 404, not 403, to avoid leaking existence** (FR-009).

### 3.4 JWT Payload Structure

Access token (15 minutes):

```json
{
  "sub": "<user_uuid>",
  "role": "citizen | volunteer | supervisor | admin",
  "scope": {
    "cities": ["<city_id>", "..."],
    "domains": ["family", "tenancy", "employment", "immigration", "other"]
  },
  "iat": 1720000000,
  "exp": 1720000900
}
```

Refresh token (7 days, rotated on every use, stored in HTTPOnly + Secure + SameSite=Lax cookie — never in `localStorage`).

`scope` fields are populated only for roles that use them (empty arrays for citizens; empty `cities` for volunteers with a single city).

### 3.4a Public Marketing / Landing Site (added post-v1.0)

Not in the original brief, but built because both the citizen-facing "how do I get help" story and the volunteer self-serve application (§3.5) need a public entry point that isn't just a bare login form. This is a small marketing site, entirely unauthenticated, sitting in front of the app:

| Route | Purpose |
|---|---|
| `/` | Home — hero ("Bridging the Justice Gap with AI-Assisted Legal Aid"), an in-page eligibility/domain checker, cards for the four legal domains (linking into `/resources`), and a "Become a volunteer" CTA into `/volunteer`. Authenticated visitors are redirected straight to their role dashboard, same as before. |
| `/about` | About the organisation/mission. |
| `/volunteer` | Volunteer recruitment hub — explains the time commitment (4–8 hrs/week), the "AI drafts, you approve" value proposition, and onboarding/verification expectations; CTA into `/register-volunteer` (§3.5 FR-002b). |
| `/resources` | Public legal-resource content, filterable by domain. |
| `/crisis` | Crisis-specific guidance page (e.g. imminent eviction, urgent situations) for a visitor who needs to act before they've even created an account. |

None of this replaces or duplicates the authenticated app shell (§1 IA equivalent) — it exists purely to get an unauthenticated visitor to one of two outcomes: submit a case as a citizen, or apply as a volunteer.

### 3.5 Role Provisioning Rules

- **Citizens** self-register via `/auth/register`; no email verification is performed (see §5.1 note) — the account is usable immediately, with duplicate emails blocked at the database level.
- **Volunteers** can join by **two coexisting paths**:
  1. **Invite-only (FR-002, original path):** a Supervisor or Admin issues an invite token (`POST /users/invites`); the invited person completes registration via the token. No email is sent — the token is returned directly in the API response for the supervisor/admin to relay out-of-band (see §5.6).
  2. **Self-serve application (added, FR-002b):** anyone can apply to volunteer directly from the public **`/volunteer`** marketing page → **`/register-volunteer`** form, submitting name, email, bar/license number, primary legal domain, city, and a password. This creates a `pending` `VolunteerApplication` row — **no `User` account exists yet**. A Supervisor (scoped to their domain) or Admin reviews the queue at `/applications` and approves or rejects it. Approval creates the `User` record (role `volunteer`) at that moment; rejection leaves no account. Neither outcome sends an email — see §5.6.
  - Both paths are live in the product simultaneously: the invite flow suits a supervisor recruiting a specific known lawyer; the self-serve flow suits a lawyer who discovers the platform through the public site and applies cold.
- **Supervisors and Admins** are created by an existing Admin only. No invite flow — Admin creates the account directly.
- **Role changes** are recorded in `AuditLog` with `actor_user_id`, previous role, new role, and (in [v1.1]) a mandatory `reason` field.

---

## 4. Case Lifecycle & State Machine Architecture

### 4.1 States

| State                | Meaning                                                                    | Typical Entry Trigger                                       | Visible To                          |
| -------------------- | -------------------------------------------------------------------------- | ----------------------------------------------------------- | ----------------------------------- |
| `NEW`                | Citizen submitted query; not yet triaged                                   | Citizen submits `/cases` POST                               | Citizen, Supervisor, Admin          |
| `TRIAGED`            | Classified into domain + urgency, awaiting volunteer                       | AI classifier returns OR Supervisor manually triages        | Citizen, Supervisor, Admin, matching Volunteers (via queue) |
| `ASSIGNED`           | A Volunteer has been attached to the case                                  | Volunteer claims from queue OR Supervisor assigns           | +assigned Volunteer                 |
| `IN_PROGRESS`        | Active work — messages, docs, appointments, letter drafting                | Volunteer's first action after assignment                   | Same as `ASSIGNED`                  |
| `AWAITING_CITIZEN`   | Volunteer needs input (document, response); SLA clock paused               | Volunteer manually sets                                     | Same as `IN_PROGRESS`               |
| `RESOLVED`           | Outcome recorded, supervisor confirmed; terminal                           | Volunteer submits outcome + Supervisor confirms             | All roles                           |
| `CLOSED`             | Abandoned, out-of-scope, duplicate, or non-responsive; terminal            | Any authorised actor closes with a reason                   | All roles                           |

**Deviation from source brief:** `AWAITING_CITIZEN` is added. The source spec lists only `New → Triaged → Assigned → In Progress → Resolved / Closed`. Without an "awaiting citizen" state, cases where the citizen goes silent sit in `IN_PROGRESS` while nothing is happening, poisoning volunteer utilisation metrics (Success Metric §1.4) and preventing accurate SLA measurement. This addition traces to P-3 and P-4.

### 4.2 Transition Table

| From → To                         | Trigger                                                    | Allowed Roles                          | Side Effects                                                                                        |
| --------------------------------- | ---------------------------------------------------------- | -------------------------------------- | --------------------------------------------------------------------------------------------------- |
| `∅ → NEW`                          | Citizen submits query                                     | Citizen                                | AI Classifier invoked async (FR-020); if classifier fails, WS: notify Supervisor room               |
| `NEW → TRIAGED`                    | AI classifier returns OR manual triage submitted           | System (AI), Supervisor, Admin         | `domain`, `urgency` populated; WS broadcast to matching volunteer pool; if urgency=HIGH, WS/in-app notification to supervisors room (email arm [FUTURE], §5.6a) |
| `NEW → CLOSED`                     | Spam / duplicate / out-of-scope on intake                  | Supervisor, Admin                      | `reason` required; citizen notified via WS/in-app notification (email arm [FUTURE], §5.6a)                                                  |
| `TRIAGED → ASSIGNED`               | Volunteer claims OR Supervisor assigns                     | Volunteer (claim), Supervisor, Admin   | `assigned_volunteer_id` set; capacity counter incremented; WS to Citizen + Volunteer                |
| `TRIAGED → CLOSED`                 | No volunteer available, out-of-scope after triage          | Supervisor, Admin                      | `reason` required                                                                                    |
| `ASSIGNED → IN_PROGRESS`           | Volunteer sends first message, note, or letter draft       | Volunteer, Supervisor                  | WS to Citizen                                                                                        |
| `ASSIGNED → TRIAGED`               | Volunteer releases case back to queue                      | Volunteer, Supervisor                  | Capacity counter decremented; audit log entry                                                        |
| `IN_PROGRESS → AWAITING_CITIZEN`   | Volunteer requests information from citizen                | Volunteer, Supervisor                  | WS to Citizen; SLA clock paused                                                                     |
| `AWAITING_CITIZEN → IN_PROGRESS`   | Citizen responds (message or document)                     | System (auto on citizen action)        | SLA clock resumed                                                                                    |
| `IN_PROGRESS → RESOLVED`           | Volunteer submits outcome, Supervisor confirms             | Volunteer (submit), Supervisor (confirm) | `outcome`, `resolved_at` set; capacity counter decremented; WS to Citizen                          |
| `IN_PROGRESS → CLOSED`             | Withdrawn, escalated externally, abandoned                 | Volunteer + Supervisor, or Admin       | `reason` required; capacity counter decremented                                                     |
| `AWAITING_CITIZEN → CLOSED`        | Auto-close after 7 days non-response ([v1.1])              | System (scheduled)                     | `reason = "citizen_non_responsive"`; citizen notified in-app (email arm [FUTURE], §5.6a)                                                |
| `RESOLVED → IN_PROGRESS`           | Reopen (within 30 days)                                    | Supervisor, Admin                      | `reason` required; capacity re-incremented; audit log entry                                         |
| `CLOSED → NEW`                     | Wrongly closed; restore                                    | Admin only                             | `reason` required                                                                                    |

Any transition not listed is invalid and must be rejected by the state-transition service with HTTP 409 `InvalidStateTransition` (FR-026).

### 4.3 State Storage Model

- `case.status` — enum column in PostgreSQL, indexed. Enforced by DB `CHECK` constraint matching the enum values in §4.1.
- `case_state_history` — append-only table logging every transition: `id`, `case_id`, `from_state`, `to_state`, `actor_user_id`, `reason` (nullable except where §4.2 requires), `occurred_at`. **Never updated, never deleted.** This table is the basis of P-4 outcome reporting and the audit trail.
- All state transitions go through a single `CaseService.transition(caseId, toState, actor, reason?)` method — no direct `UPDATE cases SET status = ...` anywhere else. The state machine logic is in one place, testable in isolation.

### 4.4 WebSocket Broadcast Model

Socket.io rooms:

- `case:<case_id>` — joined by the citizen owner, the assigned volunteer, and all in-scope supervisors.
- `user:<user_id>` — a personal notification room per user.
- `pool:<domain>:<city>` — a volunteer-pool room; newly-triaged cases broadcast here for claiming.
- `supervisors:<city>` — for high-urgency escalations.

Every state transition emits `case:state_changed` (payload: `{case_id, from, to, actor, occurred_at}`) to `case:<case_id>` and to each participant's `user:<user_id>` room.

Other WS event types:

- `message:new` — new message in a case thread.
- `document:uploaded` — document added to a case.
- `notification:new` — generic user notification (assignment, appointment reminder, etc.).
- `appointment:reminder` — 24h and 1h reminders.
- `ai:fallback` — an AI feature failed to serve; the frontend should show manual UX (see §6.6).

### 4.5 SLA & Escalation Rules

- **HIGH-urgency** cases unclaimed for >2h auto-broadcast to `supervisors:<city>` with an escalation flag (FR-031, [v1.1]).
- **AWAITING_CITIZEN** for >7 days auto-transitions to `CLOSED` with reason `citizen_non_responsive` (FR-032, [v1.1]; threshold is a configurable system parameter).
- SLA clock definition: `IN_PROGRESS` time excludes `AWAITING_CITIZEN` intervals. Median resolution time in reports (FR-101) uses this adjusted clock.

---

## 5. Granular Functional Requirements

Priority column: **MVP** must ship by 2026-07-14; **v1.1** is post-submission; **ENT** is a reserved interface.

Acceptance criteria are written Given/When/Then style so QA can lift them directly into test cases (Jest + Supertest per course grading rubric).

### 5.1 Module: Authentication

| ID     | Description                                | Acceptance Criteria                                                                                                                                                                | Priority |
| ------ | ------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- |
| FR-001 | Citizen self-registration                  | Given valid email + password + name; when POST `/auth/register`; then user is created with `role=citizen`; account is usable immediately — **no email verification step exists** (§5.6); duplicate emails rejected via a DB unique constraint | MVP      |
| FR-002 | Volunteer invite-only registration         | Given a valid invite token; when POST `/auth/register/invite`; then user created with `role=volunteer` and domains from the invite; token single-use, expires 72h. The token itself is returned directly in the issuing supervisor/admin's API response — **not emailed** (§5.6) | MVP      |
| FR-002b | Volunteer self-serve application         | Given a public visitor on `/volunteer` → `/register-volunteer`; when POST `/auth/register/volunteer-application` with name, email, bar/license number, primary domain, city, password; then a `pending` `VolunteerApplication` row is created (no `User` yet); a Supervisor (scoped to that domain) or Admin later approves (creates the `User`, role `volunteer`) or rejects (no account) via `/applications`. Neither outcome emails the applicant — they must be informed out-of-band (§5.6) | MVP      |
| FR-003 | Login                                      | Given a registered user + correct password; when POST `/auth/login`; then access token (15min) returned in body + refresh token (7d) in HTTPOnly cookie                                | MVP      |
| FR-004 | Refresh access token                       | Given valid refresh token cookie; when POST `/auth/refresh`; then new access token returned + rotated refresh token cookie; old refresh token immediately revoked                  | MVP      |
| FR-005 | Logout                                     | Given authenticated user; when POST `/auth/logout`; then refresh token revoked, WS connection closed server-side                                                                   | MVP      |
| FR-006 | Email verification                         | **Not built.** Originally scoped as MVP; superseded by the decision in FR-001 to skip email verification entirely, since no SMTP/email system was built (§5.6). Kept here only for traceability against the original brief. | Dropped  |
| FR-007 | Password reset flow                        | Given a registered user; when POST `/auth/reset-request` → POST `/auth/reset-confirm` with the resulting token; then password updated; all refresh tokens for the user revoked. The reset token is returned directly in the API response in the absence of email delivery (no SMTP — §5.6); a production deployment would instead email it | MVP      |
| FR-008 | Role guard on protected routes             | Given authenticated user without required role; when accessing a role-guarded endpoint; then HTTP 403 with error code `ROLE_INSUFFICIENT`                                          | MVP      |
| FR-009 | Scope enforcement (row-level)              | Given supervisor scoped to city A; when GET `/cases/{id where city=B}`; then HTTP 404 (must not leak existence via 403)                                                            | MVP      |
| FR-010 | Failed login rate limiting                 | Given 5 failed login attempts for the same email within 15 min; when 6th attempt; then HTTP 429 with `Retry-After` header; lockout 15 min                                          | MVP      |
| FR-011 | Account lockout notification email         | Given account locked by FR-010; when lockout fires; then email sent with password-reset link. **Requires SMTP, which is a [FUTURE] item (§5.6) — not built for MVP or v1.1 in practice** | v1.1     |
| FR-012 | Session invalidation on password change    | Given user changes password successfully; when the change is committed; then all refresh tokens for the user are revoked; all active WS sessions disconnected                      | MVP      |
| FR-013 | Password policy enforcement                | Given registration or reset; when password submitted; then must be ≥8 chars, ≥1 letter + ≥1 digit; must not match top-10k common-password list; otherwise HTTP 400                 | MVP      |

### 5.2 Module: Case Management

| ID     | Description                                       | Acceptance Criteria                                                                                                                                                                                                | Priority |
| ------ | ------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------- |
| FR-020 | Submit new case                                   | Given authenticated citizen + query text ≥50 chars; when POST `/cases`; then case created with `status=NEW`; AI classifier invoked asynchronously; if classifier does not complete within 30s, WS `ai:fallback` fires and case remains `NEW` for manual triage | MVP      |
| FR-021 | Citizen views own cases                           | Given citizen; when GET `/cases`; then only cases where `owner_user_id === user.id` returned                                                                                                                       | MVP      |
| FR-022 | Case detail view                                  | Given user with case access per RBAC; when GET `/cases/:id`; then case + messages (filtered by `is_internal` for citizens) + documents (per RBAC) + status history + advisory letters (approved only for citizen) | MVP      |
| FR-023 | Volunteer claims case from queue                  | Given volunteer, case `status=TRIAGED`, matching domain + city, volunteer under capacity limit; when POST `/cases/:id/claim`; then `assigned_volunteer_id = user.id`, `status = ASSIGNED`, WS broadcast; else HTTP 409 | MVP      |
| FR-024 | Supervisor assigns case                           | Given supervisor within scope, target volunteer within scope and capacity; when POST `/cases/:id/assign` `{volunteer_id}`; then assignment updated; if reassigning, old volunteer notified via WS/in-app notification (email arm [FUTURE], §5.6a)          | MVP      |
| FR-025 | Release case back to queue                        | Given assigned volunteer or supervisor; when POST `/cases/:id/release`; then `status=TRIAGED`, `assigned_volunteer_id=null`; capacity decremented; WS broadcast to volunteer pool                                  | MVP      |
| FR-026 | State transition (generic)                        | Given actor allowed per §4.2; when POST `/cases/:id/transition` `{to_state, reason?}`; then transition applied, `case_state_history` row appended, WS broadcast; if not allowed, HTTP 409 `InvalidStateTransition` | MVP      |
| FR-027 | Volunteer submits outcome                         | Given assigned volunteer, `status=IN_PROGRESS`; when POST `/cases/:id/outcome` `{outcome, notes}`; then outcome stored as pending, awaiting supervisor confirmation                                                 | MVP      |
| FR-028 | Supervisor confirms outcome                       | Given supervisor within scope, pending outcome; when POST `/cases/:id/outcome/confirm`; then `status=RESOLVED`, `resolved_at` set                                                                                   | MVP      |
| FR-029 | Supervisor override / reassignment                | Given supervisor within scope; when POST `/cases/:id/assign` on an already-assigned case; then reassignment logged with actor + `reason`                                                                           | MVP      |
| FR-030 | Set volunteer capacity                            | Given supervisor within scope; when PUT `/users/{volunteer_id}/capacity` `{max_active_cases}`; then capacity limit stored; incoming assignments respect it (FR-023, FR-024)                                        | MVP      |
| FR-031 | Auto-escalate high-urgency stale cases            | Given `urgency=HIGH`, `status=TRIAGED`, unclaimed >2h; when scheduled job runs (cron 15 min); then WS event to `supervisors:<city>` (email arm [FUTURE], §5.6a)                                                   | v1.1     |
| FR-032 | Auto-close stale AWAITING_CITIZEN cases           | Given `status=AWAITING_CITIZEN` for >7 days; when scheduled job runs (cron daily); then `status=CLOSED reason=citizen_non_responsive`; citizen notified in-app (email arm [FUTURE], §5.6a)                                                              | v1.1     |
| FR-033 | Kanban view                                       | Given volunteer or supervisor; when GET `/cases?view=board`; then cases grouped by status; drag-to-transition emits FR-026 transitions where §4.2 allows                                                            | v1.1     |
| FR-034 | Case reopen                                       | Given supervisor, `status=RESOLVED`, `resolved_at` within 30 days; when POST `/cases/:id/reopen` `{reason}`; then `status=IN_PROGRESS`, `outcome=null`, capacity re-incremented; audit log entry                    | v1.1     |

### 5.3 Module: Messaging

| ID     | Description                              | Acceptance Criteria                                                                                                                                                              | Priority |
| ------ | ---------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- |
| FR-040 | Send message in case thread              | Given user with case access; when POST `/cases/:id/messages` `{body, is_internal?}`; then message stored, WS broadcast to `case:<id>` room, HTTP 201 with message id             | MVP      |
| FR-041 | Real-time message delivery               | Given user connected to case room; when new message posted; then delivered within 2s p95                                                                                         | MVP      |
| FR-042 | Read receipts                            | Given user opens case; when GET `/cases/:id/messages` fires; then all messages older than session start marked read for that user; WS `message:read` broadcast                   | v1.1     |
| FR-043 | Typing indicator                         | Given user types; when WS `message:typing` sent every 3s while composing; then other participants see typing indicator (expires 5s after last ping)                              | v1.1     |
| FR-044 | Internal-note vs. citizen-visible        | Given volunteer or supervisor; when POST message with `is_internal=true`; then message stored with flag; citizens' GET `/cases/:id/messages` filters `is_internal=false` only    | MVP      |

### 5.4 Module: Documents

| ID     | Description                              | Acceptance Criteria                                                                                                                                                                                                                                  | Priority |
| ------ | ---------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- |
| FR-050 | Upload document                          | Given user with case-upload rights; when POST `/cases/:id/documents` (multipart); then file validated (MIME sniff, size ≤10MB, extension allowlist), stored under uuid filename, metadata row created, WS `document:uploaded` broadcast to case room | MVP      |
| FR-051 | Document type tagging                    | Given uploader; when POST includes `type ∈ {id_document, court_letter, contract, other}`; then stored with type                                                                                                                                     | MVP      |
| FR-052 | Download document                        | Given user with access per RBAC; when GET `/documents/:id/download`; then the file is streamed directly from local disk (storage is local disk, not object storage — no signed-URL indirection exists or is needed); access logged to `document_access_log`                                          | MVP      |
| FR-053 | Document list per case                   | Given user with case access; when GET `/cases/:id/documents`; then documents filtered per RBAC scope                                                                                                                                                 | MVP      |
| FR-054 | Delete document (citizen, pre-assign)    | Given citizen owner, case `status ∈ {NEW, TRIAGED}`; when DELETE `/documents/:id`; then soft-deleted; storage purged after 30 days                                                                                                                    | MVP      |
| FR-055 | Document text extraction                 | Given uploaded PDF or image; when file processed by `DocumentExtractor`; then plain text extracted (`pdf-parse` for PDFs, Tesseract OCR for images), stored on document row; `extraction_status ∈ {pending, success, failed}`                        | MVP      |
| FR-056 | Failed extraction UX                     | Given `extraction_status=failed`; when volunteer opens document detail; then UI shows "text not extractable — manual review required"; AI summariser disabled for that document                                                                     | MVP      |
| FR-057 | File-type allowlist enforcement          | Given upload; when MIME sniffed; then must match `{application/pdf, image/jpeg, image/png, image/heic}`; else HTTP 415 (extension alone is insufficient)                                                                                              | MVP      |
| FR-058 | Storage abstraction                      | MVP stores at `apps/api/uploads/{case_id}/{uuid}.{ext}` on the API server's local disk; a `DocumentStorageService` interface abstracts get/put/delete; [ENT] swaps to S3-compatible without other code change                                                                       | MVP      |
| FR-059 | Access log on every read                 | Every download or preview write to `document_access_log` (`document_id`, `user_id`, `action`, `ip`, `occurred_at`)                                                                                                                                   | MVP      |

**Deviation from source brief noted:** OCR (FR-055) is not mentioned in the source but is implied by "AI summariser accepts image documents." Without OCR, the summariser cannot handle phone-photos of court letters — a major real-world use case for the target citizen persona.

### 5.5 Module: AI

| ID     | Description                              | Acceptance Criteria                                                                                                                                                                                                                                                 | Priority |
| ------ | ---------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- |
| FR-060 | Query classification                     | Given citizen query text ≥50 chars; when `CaseService.create` triggers `AIService.classifyQuery`; then returns `{domain, urgency, rationale, confidence}` matching JSON schema (§6.2); on failure, fallback per FR-063                                              | MVP      |
| FR-061 | Document summarisation                   | Given extracted text ≥500 chars; when `AIService.summariseDocument` invoked; then returns `{summary_bullets (≤3), deadlines[], urgent_action_required, confidence}` (§6.3); fallback per FR-063                                                                    | MVP      |
| FR-062 | Advisory letter drafting                 | Given volunteer notes + case metadata; when `AIService.draftLetter` invoked; then returns structured letter (§6.4); letter marked `status=draft`; volunteer must explicitly approve via POST `/letters/:id/approve` before send; approval logged with prompt version | MVP      |
| FR-063 | Fallback triggers & behaviour            | Given LLM unavailable OR rate-limited OR timeout OR budget exhausted OR schema-validation failure after 1 retry OR confidence < feature threshold; when any AI method invoked; then HTTP 200 returned with `{ai_status: "unavailable\|...", fallback: true, reason}` and WS `ai:fallback` fired; UI switches to manual mode per §6.6 | MVP      |
| FR-064 | AI proxy server-side only                | No LLM API key accessible to frontend; frontend never talks to OpenAI/Anthropic directly; all LLM traffic originates from the NestJS AI module                                                                                                                       | MVP      |
| FR-065 | AI interaction logging                   | Every LLM call logged: `user_id, case_id, feature, prompt_version, model, tokens_in, tokens_out, latency_ms, status, cost_estimate_cents`                                                                                                                            | MVP      |
| FR-066 | Outcome predictor (BONUS)                | Given case metadata + historical outcomes; when `AIService.predictOutcome` invoked; then returns `{likelihood: low|medium|high, rationale}`; visible to volunteer + supervisor only, never to citizen; UI framing: "similar past cases" (not prediction of user's case) | v1.1     |
| FR-067 | Prompt versioning                        | Every prompt file has a `PROMPT_VERSION` string; `AIInteractionLog` records which version produced each output                                                                                                                                                        | v1.1     |
| FR-068 | Manual override toggle per case          | Volunteer can disable AI for a specific case via a UI toggle; AI methods become no-ops for that case (return fallback payload)                                                                                                                                        | v1.1     |
| FR-069 | PII redaction before LLM call            | Citizen name, address, phone redacted with tokens before prompt sent to LLM where the feature doesn't require them (e.g., document summariser); tokens restored on the way back                                                                                       | v1.1     |
| FR-070 | Daily AI cost budget guardrail           | Given daily AI spend > configurable cap; when next AI method invoked; then all AI features enter fallback until midnight UTC; supervisors + admin notified via WS (email arm is [FUTURE], §5.6)                                                                                             | v1.1     |

### 5.6 Module: Notifications

| ID     | Description                                     | Acceptance Criteria                                                                                                                                                                                              | Priority |
| ------ | ----------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- |
| FR-080 | Real-time WebSocket notifications               | Given user connected; when a relevant event occurs (state change, message, doc upload, appointment); then WS event delivered within 2s p95                                                                       | MVP      |
| FR-081 | Notification center                             | Given authenticated user; when GET `/notifications`; then unread + last 30d notifications returned, newest first; POST `/notifications/:id/read` marks read                                                      | MVP      |
| FR-082 | Email fallback for offline users                | **[FUTURE], not [v1.1].** Requires an SMTP integration that does not currently exist and is not currently planned for the v1.1 hardening pass either — genuinely deferred, no target date (§5.6a) | FUTURE   |
| FR-083 | Appointment reminders                           | Given confirmed appointment; when 24h before AND 1h before appointment start; then WS notification (in-app only — the email channel is [FUTURE], §5.6a, not v1.1 as originally scoped)                                                                                                | MVP      |
| FR-084 | Reconnection catch-up                           | Given user's WS disconnects then reconnects; when reconnected; then client calls GET `/notifications/since?ts=<last_seen>` and GET `/cases/:id/messages/since?ts=<last_seen>` to catch up                        | MVP      |

#### 5.6a Email / SMTP — status: not built, [FUTURE]

No SMTP integration, mail library, or transactional-email provider exists anywhere in the codebase. Every place this PRD (in its original v1.0 form) assumed an email side-effect — verification, password reset, lockout notice, invite delivery, appointment reminders, escalation alerts, outcome notifications — instead either:

- **has no notification at all beyond in-app WebSocket/notification-centre delivery** (e.g. appointment reminders, lockout, escalation), or
- **returns the relevant token/value directly in the API response** for the actor to relay manually (invite tokens, password-reset tokens, volunteer-application approval).

This was a deliberate scope cut, not an oversight: building and testing a real transactional-email pipeline (provider account, deliverability, templates, retries) was judged higher-cost than its value for a course-scale MVP with a handful of demo users. It remains fully compatible with the "Notification-channel abstraction" design principle (§9 Out-of-Scope Boundaries) — email is a future adapter behind the same notification interface, not a redesign.

**Re-scoped to [FUTURE]** (not [v1.1] as the original PRD had it) because it isn't currently on the v1.1 hardening roadmap either — it's a "when there's a real reason to," not a "next sprint" item.

### 5.7 Module: Appointments

| ID     | Description                              | Acceptance Criteria                                                                                                                                                                                                       | Priority |
| ------ | ---------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- |
| FR-090 | Volunteer sets weekly availability       | Given volunteer; when POST `/availability` `{weekday, start_time, end_time, timezone}`; then availability window stored; recurring weekly                                                                                | MVP      |
| FR-091 | Citizen requests appointment             | Given citizen on active case; when POST `/cases/:id/appointments` `{volunteer_id, starts_at, duration_minutes}`; then appointment created `status=pending`; WS notification to volunteer                                 | MVP      |
| FR-092 | Volunteer confirms appointment           | Given volunteer; when PATCH `/appointments/:id` `{status: "confirmed"}`; then confirmed; both parties notified via WS/in-app notification (email arm [FUTURE], §5.6a)                                                                                     | MVP      |
| FR-093 | Conflict detection                       | Given proposed appointment; when POST/PATCH; then check no overlap with any of the volunteer's existing appointments AND falls within their availability window; on conflict HTTP 409 with error code `SLOT_CONFLICT`     | MVP      |
| FR-094 | Cancel appointment                       | Given citizen or volunteer party to the appointment; when DELETE `/appointments/:id` `{reason}`; then `status=cancelled`; other party notified                                                                            | MVP      |

### 5.8 Module: Reporting

| ID     | Description                              | Acceptance Criteria                                                                                                                                                                                       | Priority |
| ------ | ---------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- |
| FR-100 | Case volume dashboard                    | Given supervisor or admin; when GET `/reports/case-volume?from&to&group_by=(domain|volunteer|month)`; then aggregate counts returned                                                                     | MVP      |
| FR-101 | Avg resolution time by domain            | Given admin; when GET `/reports/resolution-time`; then median + p90 resolution time per domain per month (using SLA-adjusted clock per §4.5)                                                             | MVP      |
| FR-102 | Outcome distribution                     | Given admin; when GET `/reports/outcomes`; then breakdown by `favourable | unfavourable | withdrawn` across a chosen period                                                                              | MVP      |
| FR-103 | Volunteer utilisation                    | Given admin; when GET `/reports/utilisation`; then per-volunteer `active_cases / max_active_cases` and time-tracked hours vs. capacity                                                                    | MVP      |
| FR-104 | CSV export                               | Given any report endpoint; when `Accept: text/csv` header present; then CSV returned; column headers stable across versions (grant report requirement — P-4)                                              | MVP      |
| FR-105 | Chart types (frontend)                   | Given admin dashboard; when rendered; then ≥4 chart types present: line (volume trend), bar (by domain), pie (outcome distribution), stacked bar (utilisation)                                            | MVP      |

### 5.9 Module: Admin & System

| ID     | Description                              | Acceptance Criteria                                                                                                                                                                        | Priority |
| ------ | ---------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- |
| FR-110 | User management (Admin)                  | Given admin; when GET/POST/PATCH/DELETE `/users`; then full CRUD; deletions are soft (30-day retention) except for hard-delete-on-request compliance path                                  | MVP      |
| FR-111 | Domain configuration                     | Given admin; when PATCH `/config/domains`; then legal-domain list configurable (initial: family, tenancy, employment, immigration, other)                                                  | v1.1     |
| FR-112 | System config panel                      | Given admin; when GET `/config`; then all runtime config values (SLA thresholds, AI budget, retention periods) surfaced; PATCH updates them                                                | v1.1     |

### 5.10 Module: Audit

| ID     | Description                              | Acceptance Criteria                                                                                                                                                                             | Priority |
| ------ | ---------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- |
| FR-120 | Case audit log                           | Every case-affecting action (assign, transition, message, document, letter approve/send) logged to `audit_log`; queryable at GET `/cases/:id/audit` (supervisor + admin)                       | MVP      |
| FR-121 | Document access log                      | See FR-059                                                                                                                                                                                       | MVP      |
| FR-122 | Auth event log                           | Login, logout, failed login, password change, role change, invite issued/consumed all logged                                                                                                    | MVP      |
| FR-123 | Audit-table immutability                 | `audit_log`, `case_state_history`, `document_access_log`, `ai_interaction_log` have no `UPDATE` or `DELETE` grants at the DB user level (only `INSERT` and `SELECT`)                            | v1.1     |

---

## 6. AI Subsystem Specs & Graceful Fallback Mechanics

### 6.1 Architecture

The NestJS `AIModule` exposes internal service methods (`classifyQuery`, `summariseDocument`, `draftLetter`, `predictOutcome`) that are consumed by the domain modules (`CaseModule`, `DocumentModule`, `LetterModule`). The AI module never exposes public HTTP routes to the frontend; AI outputs reach the client only as nested fields of domain responses (e.g., `GET /cases/:id` includes `classification: {domain, urgency, ...}`).

Behind `AIModule` sits an `LLMProvider` interface with a single concrete MVP implementation, **`AnthropicProvider`**, calling Claude directly over `fetch` (no SDK). The interface still guarantees provider-swappability — an enterprise concern reflected in the architecture from day one at negligible MVP cost — even though only one provider is implemented today.

```
┌────────────┐    ┌─────────────────┐    ┌────────────────┐    ┌──────────────┐
│ React FE   │───▶│ Domain modules  │───▶│ AI module      │───▶│ LLMProvider  │
│            │    │ (Case, Document,│    │ (proxy +       │    │ (Anthropic   │
│            │    │  Letter)        │    │  guardrails +  │    │  Claude)     │
│            │    │                 │    │  fallback)     │    │              │
└────────────┘    └─────────────────┘    └────────────────┘    └──────────────┘
                                                │
                                                ▼
                                         ┌──────────────┐
                                         │ Fallback     │
                                         │ static       │
                                         │ templates    │
                                         └──────────────┘
```

### 6.2 AI Feature 1 — Legal Query Classifier (FR-060)

**Purpose:** Solve P-1 (query misrouting).

**Input contract:**

```json
{
  "query_text": "string, ≥50 chars",
  "citizen_language_hint": "en | ..."
}
```

**Output contract (JSON schema, validated before leaving AI module):**

```json
{
  "domain": "family | tenancy | employment | immigration | other",
  "urgency": "low | medium | high",
  "rationale": "≤200 chars, single sentence",
  "confidence": 0.0
}
```

**Prompt structural requirements** (exact text lives in the AI Integration Report):

- System role: "legal triage assistant for a public legal aid non-profit."
- Instruction: classify domain + urgency, output JSON only.
- Urgency=high triggers: eviction imminent (<14 days), court date <7 days, risk to a child, detention or arrest, imminent deportation.
- Few-shot examples: 3 per domain, drawn from the AI Integration Report team's original work.

**Confidence handling:** if `confidence < 0.6`, case still enters `TRIAGED` but sets `needs_supervisor_review = true`; supervisor is notified via WS.

**Latency budget:** p95 <5s. Hard timeout 15s → fallback (FR-063).

### 6.3 AI Feature 2 — Document Summariser (FR-061)

**Purpose:** Solve P-5 (citizens can't understand legal documents) and reduce P-3 volunteer overhead.

**Input contract:**

```json
{
  "document_text": "string, server-extracted",
  "document_type": "court_letter | contract | id_document | other",
  "target_reading_level": "plain | standard"
}
```

**Output contract:**

```json
{
  "summary_bullets": ["≤3 items, each ≤200 chars, plain language"],
  "deadlines": [{"date": "YYYY-MM-DD | uncertain", "description": "string"}],
  "urgent_action_required": true,
  "confidence": 0.0
}
```

**Storage:** summary is attached to the document row (`ai_summary_json` field); visible to citizen (in plain form) and to assigned volunteer + supervisor.

**Latency budget:** p95 <10s for documents up to 10 pages. Hard timeout 30s. Documents >10 pages chunked ([v1.1]).

**Confidence handling:** if `confidence < 0.5`, summary shown to volunteer only (not citizen), with a "manual review recommended" flag.

### 6.4 AI Feature 3 — Advisory Letter Draft Assistant (FR-062)

**Purpose:** Solve P-3 (volunteer letter-writing time).

**Input contract:**

```json
{
  "volunteer_notes": "free text from post-consultation notes",
  "case_domain": "family | tenancy | ...",
  "citizen_concern": "string, from original case query",
  "recipient_name": "string",
  "volunteer_name_and_title": "string"
}
```

**Output contract (six required sections):**

```json
{
  "salutation": "string",
  "issue_summary": "1–2 paragraphs, formal legal English",
  "legal_context": "2–3 paragraphs, generic legal context (no citation of specific case law)",
  "recommended_actions": ["ordered list of concrete next steps"],
  "disclaimer": "static template — injected server-side, NOT generated by LLM",
  "closing": "string with volunteer's signature block"
}
```

**Human-in-the-loop is a HARD REQUIREMENT.** No AI-drafted letter reaches the citizen without an explicit volunteer approval action distinct from "save draft." The approval action:

- Requires a separate button click ("Approve & send") — not merged with save.
- Is audit-logged with prompt version, model, and timestamp.
- After approval, the letter is immutable; further edits require a new draft.

**Disclaimer is a static template**, not LLM-generated, to prevent model drift on liability language. This is a legal-safety design decision, not a stylistic one. Traces to the Harvey AI provenance-and-human-oversight pattern (§2.2).

**Latency budget:** p95 <15s. Hard timeout 30s. On timeout the volunteer's notes are preserved in the letter editor as scaffolding (see §6.6 UX table).

### 6.5 AI Feature 4 — Outcome Predictor (BONUS, FR-066)

**Purpose:** Help volunteers prioritise and set realistic expectations.

Deferred to [v1.1] due to the delivery timeline. Interface is reserved.

**Sensitivity constraints:**

- Never displayed to citizens under any circumstances.
- Never used as a gate on whether help is provided.
- UI copy frames output as "outcomes of similar past cases" — never as prediction of the specific citizen's case. Adopts CoCounsel-style framing (§2.2).

### 6.6 Graceful Fallback — Detailed Flow

**Fallback triggers (any one):**

1. HTTP failure from LLM provider (network, 5xx, connection refused).
2. Timeout — exceeds the per-feature hard timeout.
3. Rate limit — provider returns 429 or SDK rate-limit error.
4. Budget exhaustion — daily spend cap hit (FR-070).
5. Malformed / non-schema-conforming output that fails validation twice (one retry, then fallback).
6. Confidence below threshold (classifier <0.6, summariser <0.5; letter assistant has no confidence gate because human review is always required).
7. Manual override — volunteer disabled AI for this case (FR-068).

**Server behaviour on trigger:**

- Log the event to `ai_interaction_log` with `status="fallback"` and a `reason_code`.
- Return HTTP 200 (not 5xx — fallback is a graceful path, not an error) with payload:

```json
{
  "ai_status": "unavailable | low_confidence | budget_exhausted | disabled",
  "fallback": true,
  "fallback_reason": "human-readable, no sensitive detail"
}
```

- Fire WS event `ai:fallback` to the relevant `case:<id>` and `user:<id>` rooms so the UI can switch modes without polling.
- If classifier fallback: set `case.needs_human_triage = true`; alert supervisors via WS.

**Per-feature fallback UX:**

| Feature              | Normal UX                                                             | Fallback UX                                                                                                                                                              |
| -------------------- | --------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Classifier           | Citizen sees "routing your case…" → "assigned to Tenancy queue"       | Citizen sees a categorisation dropdown: "AI classifier is currently unavailable — please choose the legal area that best matches your problem"                          |
| Document Summariser  | Volunteer + citizen see summary bullets under document preview        | Volunteer only sees: "Summary not available — please review the document manually. This case is flagged for manual review." Citizen sees no failure message.           |
| Advisory Letter      | Volunteer clicks "Draft with AI"; editor populates                    | Button disabled with tooltip "AI drafting unavailable — please write manually"; editor pre-filled with section headings as scaffolding (Salutation / Summary / etc.)     |
| Outcome Predictor    | Volunteer sees: "Similar past cases: MEDIUM likelihood favourable"    | No display; no error message shown                                                                                                                                       |

**Recovery model:** fallback is per-request in MVP. Next request retries the LLM. If the provider is genuinely down, users see fallback UX until recovery.

**[v1.1] adds a circuit breaker:** after 5 failures in 60s, open circuit (all AI methods return fallback); half-open after 30s (allow one probe); close on success. Prevents pounding a failing provider and reduces user-facing latency during outages.

### 6.7 Privacy: What Reaches the LLM

MVP:

- Query text — sent as-is (classification requires it).
- Volunteer notes — sent as-is (letter drafting requires it).
- Document text — sent as-is (summarisation requires it).
- **Not sent:** database IDs, user email addresses, session tokens, case metadata unrelated to the specific task.

[v1.1] PII redaction (FR-069):

- Substitute names, addresses, phone numbers with tokens (`[PERSON_1]`, `[ADDRESS_1]`, `[PHONE_1]`) before send; substitute back on response.
- Redaction rules per feature (e.g., letter drafting needs the recipient's name — do not redact `recipient_name`).

**LLM provider terms:** verify the chosen provider's terms permit no-training-on-inputs before locking the choice. This is an Architect-phase decision; PRD flags it as a requirement.

### 6.8 Prompt Storage & Versioning

- Prompts live in `backend/src/ai/prompts/{feature}/v{n}.txt` — version-controlled with the code.
- Each prompt file exports a `PROMPT_VERSION` string.
- Every `AIInteractionLog` row records the prompt version used, enabling reproducibility and A/B evaluation ([v1.1] offline eval harness).

---

## 7. Data Entities & Storage Expectations

Entity shapes at PRD granularity. The Architect owns the final schema (nullability, indexing strategy, foreign-key cascade behaviour). This section defines the entities that must exist and their essential fields.

### 7.1 Core Entities

**User** — one row per human. Essential fields: `id` (uuid), `email` (unique, citext), `password_hash`, `role`, `name`, `phone`, `email_verified`, `is_active`, `created_at`, `last_login_at`. Role-specific attributes:

- Volunteer: `assigned_domains[]`, `assigned_city`, `max_active_cases`.
- Supervisor: `supervised_cities[]`, `supervised_domains[]`.

**Case** — one row per citizen enquiry. Essential fields: `id`, `owner_user_id` (citizen), `assigned_volunteer_id` (nullable), `domain`, `urgency`, `city`, `status` (enum per §4.1), `title`, `description` (original citizen query text), `outcome` (nullable enum: `favourable|unfavourable|withdrawn`), `outcome_notes`, `needs_supervisor_review` (bool), `needs_human_triage` (bool), `resolved_at`, `closed_at`, `created_at`, `updated_at`, `version` (int, for optimistic concurrency).

**CaseStateHistory** — append-only. Fields: `id`, `case_id`, `from_state`, `to_state`, `actor_user_id`, `reason`, `occurred_at`. **No `UPDATE` or `DELETE` grants.**

**Message** — case-scoped conversation. Fields: `id`, `case_id`, `author_user_id`, `body`, `is_internal` (hides from citizen), `created_at`. Read receipts via a many-to-many `message_reads(message_id, user_id, read_at)`.

**Document** — uploaded files. Fields: `id`, `case_id`, `uploader_user_id`, `filename_original`, `storage_key` (uuid-based), `mime_type`, `size_bytes`, `doc_type`, `extracted_text` (text, nullable), `extraction_status` (`pending|success|failed`), `ai_summary_json` (nullable), `deleted_at` (soft delete), `created_at`.

**DocumentAccessLog** — audit. Append-only. Fields: `id`, `document_id`, `user_id`, `action` (`view|download`), `ip`, `occurred_at`.

**Appointment** — Fields: `id`, `case_id`, `volunteer_id`, `citizen_id`, `starts_at`, `duration_minutes`, `status` (`pending|confirmed|cancelled|completed`), `notes`, `created_at`. Index on `(volunteer_id, starts_at)` for conflict detection (FR-093).

**VolunteerAvailability** — Fields: `id`, `volunteer_id`, `weekday` (0-6), `start_time`, `end_time`, `timezone`, `effective_from`, `effective_until`.

**AdvisoryLetter** — Fields: `id`, `case_id`, `volunteer_id`, `ai_generated` (bool), `status` (`draft|approved|sent`), `content_json` (structured sections per §6.4), `approved_at`, `sent_at`, `ai_prompt_version`, `ai_model_used`. Immutable after `approved_at`.

**AIInteractionLog** — append-only. Fields: `id`, `user_id`, `case_id` (nullable), `feature` (`classify_query|summarise_document|draft_letter|predict_outcome`), `prompt_version`, `model`, `status` (`success|fallback|error`), `reason_code` (for fallbacks), `tokens_in`, `tokens_out`, `latency_ms`, `cost_estimate_cents`, `created_at`. **No `UPDATE` or `DELETE` grants.** Basis for FR-070 budget guardrail.

**Notification** — Fields: `id`, `user_id`, `type`, `payload_json`, `read_at`, `created_at`. Index on `(user_id, created_at DESC)`.

**AuditLog** — cross-entity high-value events. Append-only. Fields: `id`, `actor_user_id`, `action`, `entity_type`, `entity_id`, `meta_json`, `ip`, `occurred_at`.

**RefreshToken** — Fields: `id`, `user_id`, `token_hash`, `issued_at`, `expires_at`, `revoked_at` (nullable), `rotated_from_id` (nullable, for rotation lineage). Token itself never stored — only a hash.

### 7.2 Growth Expectations (from Justice Connect operating profile)

- Cases: ~500/week → ~26k/year.
- Documents: ~2/case → ~52k/year.
- Messages: ~10/case → ~260k/year.
- AI interactions: ~4/case (1 classify + 2 doc summary + 1 letter) → ~100k+/year.

At MVP + [v1.1] scale, a single PostgreSQL instance is sufficient. [ENT] scaling levers — table partitioning by `created_at`, read replicas for reporting, blob storage for documents — are architected-for but not implemented.

### 7.3 PRD-Level Index Requirements

Architect finalises. This PRD requires (at minimum):

- `cases (status, domain, city)` — queue queries (FR-023).
- `cases (assigned_volunteer_id, status)` — volunteer's active caseload.
- `messages (case_id, created_at)` — thread reads.
- `appointments (volunteer_id, starts_at)` — conflict detection (FR-093).
- `notifications (user_id, created_at DESC)` — bell.
- `ai_interaction_log (created_at)` — daily budget aggregation (FR-070).
- Full-text on `documents.extracted_text` via GIN ([v1.1] — document search).

### 7.4 Retention Policy

| Entity                                                   | Retention                                                | Basis                                                            |
| -------------------------------------------------------- | -------------------------------------------------------- | ---------------------------------------------------------------- |
| Case, Message, Document, AdvisoryLetter                  | 7 years after case resolution/closure                    | Standard legal record retention (jurisdiction-dependent — verify) |
| DocumentAccessLog, AuditLog, CaseStateHistory            | 7 years                                                  | Audit requirement                                                |
| AIInteractionLog (prompts + responses body)              | 90 days                                                  | Privacy / data minimisation                                      |
| AIInteractionLog (metadata: cost, latency, feature)      | 7 years                                                  | Operational analytics                                            |
| Notification                                             | 30 days                                                  | Not part of the case record                                      |
| RefreshToken                                             | 7 days (lifetime); revoked rows purged after 30 days     | Auth hygiene                                                     |
| Soft-deleted User                                        | 30 days, then hard delete unless case-linked             | Right to erasure                                                  |

### 7.5 Storage Placement

- Structured data: **PostgreSQL, hosted on Neon** (managed, cloud, always-on). There is no local Postgres instance and no Docker container of any kind — Neon is the only database, in every environment including local development.
- Document files: local disk on the API server, under `apps/api/uploads/{case_id}/{uuid}.{ext}` (configurable via `UPLOAD_DIR`); [ENT] S3-compatible blob storage remains the eventual target. Abstracted by `DocumentStorageService` interface (FR-058) so that swap is a config change, not a rewrite.
- Extracted document text: PostgreSQL `text` column.
- LLM prompts & versions: git.

---

## 8. Non-Functional Requirements & Edge Cases

### 8.1 Performance

| NFR ID  | Metric                                | Target                                | Verification                    |
| ------- | ------------------------------------- | ------------------------------------- | ------------------------------- |
| NFR-P01 | API p95 latency (non-AI endpoints)    | <500 ms                               | k6 or Artillery at 50 rps       |
| NFR-P02 | API p99 latency (non-AI endpoints)    | <1500 ms                              | same                            |
| NFR-P03 | Frontend TTI (citizen dashboard, 3G)  | <3 s                                  | Lighthouse CI                   |
| NFR-P04 | LCP                                   | <2.5 s                                | Lighthouse CI                   |
| NFR-P05 | WebSocket delivery latency            | <2 s p95                              | Integration test                |
| NFR-P06 | AI classify p95 / hard timeout        | 5 s / 15 s                            | AI proxy metrics                |
| NFR-P07 | AI summarise p95 / hard timeout       | 10 s / 30 s                           | AI proxy metrics                |
| NFR-P08 | AI letter draft p95 / hard timeout    | 15 s / 30 s                           | AI proxy metrics                |
| NFR-P09 | Concurrent users (MVP)                | 100                                   | Load test                       |
| NFR-P10 | Concurrent users [ENT]                | 5000 (interfaces support scale-out)   | Architectural review            |

### 8.2 Security

| NFR ID  | Requirement                                                                                                                                          |
| ------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| NFR-S01 | Access token: 15 min, HS256 or RS256, stored in memory (React state), never `localStorage`                                                          |
| NFR-S02 | Refresh token: 7 days, rotated on every use, stored HTTPOnly + Secure + SameSite=Lax cookie                                                          |
| NFR-S03 | Password hashing: argon2id preferred; bcrypt cost ≥12 acceptable                                                                                     |
| NFR-S04 | Password policy: ≥8 chars, ≥1 letter + ≥1 digit; blocked against top-10k common password list                                                        |
| NFR-S05 | CSRF: double-submit token on mutating requests; SameSite cookie primary defence                                                                      |
| NFR-S06 | CORS: whitelist frontend origin only                                                                                                                 |
| NFR-S07 | All secrets in `.env` (dev) / secret manager ([ENT]); never in code, never in git; `.env.example` committed with empty values                        |
| NFR-S08 | Input validation: `class-validator` DTOs on every controller; `whitelist: true, forbidNonWhitelisted: true`                                          |
| NFR-S09 | SQL injection: ORM parameterised queries only; no raw SQL with string concat                                                                         |
| NFR-S10 | Output encoding: React escapes by default; no `dangerouslySetInnerHTML` on user-supplied content                                                     |
| NFR-S11 | File upload: MIME sniff (not just extension), size ≤10MB, allowlist enforced, uuid-based storage keys (never original filename in path)              |
| NFR-S12 | Rate limiting: 100 req/min per authenticated user; 20 req/min per IP for unauthenticated. FR-010 for login-specific tighter limit                    |
| NFR-S13 | HTTPS enforced in staging/prod; HSTS header set; local dev tolerates HTTP for convenience                                                            |
| NFR-S14 | Application logs must not contain passwords, tokens, or full document text; PII scrubbed at log-write time                                           |
| NFR-S15 | Virus scanning on document uploads ([v1.1]) — ClamAV or provider equivalent                                                                          |

### 8.3 Accessibility (WCAG 2.2 AA baseline)

- Semantic HTML first; ARIA only where semantics can't express intent.
- Every interactive element keyboard-reachable; tab order matches visual order.
- Focus visible at all times; no `outline: none` without a replacement indicator.
- Colour contrast ≥4.5:1 body text, ≥3:1 UI components and graphics.
- Form errors announced via `aria-live="polite"`.
- Case-status timeline (§4) is screen-reader accessible — not purely visual (Kanban [v1.1] must have a table equivalent).
- Respect `prefers-reduced-motion` on all animations.
- `lang` attribute set on `<html>`; multilingual UI [v1.1].

### 8.4 Observability

- Structured JSON logging (nestjs-pino or winston with JSON formatter).
- Every request logged with `request_id`, `user_id` (if authenticated), route, method, status, latency.
- Errors captured with stack traces; PII scrubbed.
- Metrics tracked: request rate, error rate, p50/p95/p99 latency per route; AI call rate, cost, fallback rate, per-feature latency.
- MVP: logs to stdout (no container runtime captures them — there is no Docker in this project; stdout is simply the terminal running `pnpm dev:api`). [v1.1]: forwarded to Loki / CloudWatch / Datadog / equivalent.
- Error tracking: Sentry or self-hosted equivalent [v1.1].

### 8.5 Reliability & Recovery — Edge Cases

- **Network drop during document upload:** MVP rejects partial uploads; user retries manually. [v1.1] adds resumable upload (tus protocol).
- **WebSocket disconnect:** client auto-reconnects with exponential backoff (1s, 2s, 4s, 8s, 16s, 30s cap). On reconnect, client calls `/notifications/since?ts=<last_seen>` and `/cases/:id/messages/since?ts=<last_seen>` to catch up (FR-084). Optimistic UI updates rolled back if server rejects on reconnect.
- **Concurrent case reassignment:** optimistic concurrency via `case.version` column. Conflicting update returns HTTP 409; frontend refetches and prompts user to retry.
- **Concurrent appointment booking:** DB constraint prevents overlap on `(volunteer_id, starts_at range)`. Second booker gets HTTP 409 `SLOT_CONFLICT`.
- **AI provider outage:** fallback per §6.6. No cascade into non-AI paths — the app remains fully usable minus AI features.
- **Document upload succeeds but text extraction fails:** document still stored, `extraction_status=failed` set. AI summariser disabled for that document only; volunteer alerted; manual review path (FR-056).
- **AI returns valid JSON but with unknown enum value** (e.g., `domain="labour"` instead of `employment`): treated as schema-validation failure → fallback (FR-063).
- **Volunteer deletes account with active cases:** deletion refused; must be reassigned first. Soft-delete only after all their cases are `RESOLVED` or `CLOSED`.
- **Case reopened after resolution:** Supervisor may reopen within 30 days (FR-034). `case_state_history` records the reopen. `outcome` cleared. Capacity re-incremented.
- **Refresh token replay attempt:** rotated refresh tokens are single-use; if an already-rotated token is presented, all refresh tokens for the user are revoked (potential compromise signal).

### 8.6 Environments

- **Local dev:** no Docker, no containers of any kind. The database is **Neon** (managed, cloud Postgres) reached via `DATABASE_URL`/`DIRECT_DATABASE_URL` in `.env` — there is no local Postgres fallback. Document storage is a local `uploads/` folder on disk. Start the stack with `pnpm install` → `pnpm db:generate` → `pnpm db:migrate` → `pnpm dev:api` + `pnpm dev:web` in two terminals. This is simpler than the original PRD's compose-based plan and removes an entire class of "works on my machine" container issues, at the cost of requiring network access to Neon even for local dev.
- **CI:** GitHub Actions runs migrations against a Neon (or ephemeral Postgres) instance, seeds, backend tests (`jest --coverage`), frontend build.
- **Staging / prod:** Neon remains the database in every environment; container-orchestration for the app tiers themselves is still open ([v1.1]/[ENT]); PRD does not lock that in.

### 8.7 Test Strategy (satisfies the 60% controller coverage rubric)

- **Unit tests:** service layer (state machine transitions, RBAC scope logic, AI fallback logic, appointment conflict logic).
- **Integration tests (Jest + Supertest):** every role-guarded route tested for (a) correct role passes, (b) wrong role returns 403, (c) out-of-scope returns 404.
- **AI fallback tests:** mock `LLMProvider` returning error / timeout / malformed / low-confidence; verify each fallback path.
- **State machine tests:** every transition in §4.2 tested for success; every invalid transition tested for HTTP 409.
- **E2E [v1.1]:** Playwright covering the two demo user flows required by the course brief (Citizen submit-to-first-response, Volunteer assignment-to-letter-sent).

### 8.8 Backup & Disaster Recovery

- MVP: manual `pg_dump` documented in README; document files backed up by copying the storage directory.
- [v1.1]: nightly automated pg_dump with 7-day retention.
- [ENT]: point-in-time recovery (WAL archiving), documented RTO/RPO.

---

## 9. Out-of-Scope Boundaries

Explicitly not built in v1, with reasoning:

- **Billing, trust accounts, invoicing** — legal aid is free; no billing surface required, ever.
- **Court filing integration** — every jurisdiction has its own e-filing standard; out of scope even for [ENT].
- **Legal research / case law search** — different product category. If needed later, integrate a third-party (CoCounsel, Westlaw); not built in-house.
- **Video consultation** — appointment booking captures times; volunteers and citizens arrange the actual meeting externally (Zoom, Teams, phone). Embedded WebRTC is [ENT].
- **Native mobile apps** — web is responsive (tablet-usable per source brief §5.3). React Native is [ENT].
- **Multilingual UI + AI outputs** — [v1.1] adds i18n layer and translation of AI outputs. MVP is English-only.
- **Real-time collaborative document editing (Google-Docs style)** — advisory letters are single-author-at-a-time.
- **Enterprise SSO (SAML, OIDC, corporate IdPs)** — MVP is local username + password. Social login is [v1.1]. Enterprise SSO is [ENT].
- **Fine-tuned domain LLM** — MVP uses base GPT-4o or Claude via API. Fine-tuning is [ENT] and requires data volumes we won't have at course scope.
- **Automated legal citation verification** — AI drafts refer to legal context in general terms; specific citation checking remains the volunteer's professional responsibility.
- **Volunteer expertise sub-matching (beyond domain)** — MVP matches on domain + city only. Sub-specialisation matching (e.g., "residential vs. commercial tenancy") is [v1.1].
- **Marketplace features** (volunteer ratings, reviews, public profiles) — inappropriate for a legal aid model; not planned.
- **Public transparency / open-data dashboard** — internal reporting only in v1. Public reporting is [ENT] and requires careful anonymisation review.
- **Automated eligibility screening** (income verification, means testing) — MVP accepts all queries and lets the supervisor triage. Eligibility gating is [v1.1].

**Deferred but architected-for** (interface reserved, MVP stub or no-op):

- `LLMProvider` interface — swap OpenAI ↔ Anthropic via config.
- `DocumentStorageService` interface — swap local disk ↔ S3.
- Notification-channel abstraction — WebSocket only in MVP; email / SMS / push are additional adapters.
- PII redaction pipeline — hook in place; redactor is a no-op function in MVP; full redactor in [v1.1] (FR-069).
- Circuit breaker in `AIModule` — MVP has retry-once-then-fallback; [v1.1] adds full circuit breaker (§6.6).
- Audit-table `INSERT`-only DB grants — enforced in [v1.1] via a dedicated DB user with restricted permissions.

---

## Appendix A — Traceability Matrix (Pain Points → FRs → Success Metrics)

| Pain Point                             | Solved By                                                 | Success Metric                                             |
| -------------------------------------- | --------------------------------------------------------- | ---------------------------------------------------------- |
| P-1 (misrouting)                       | FR-020, FR-060, FR-063; §3.3 scope enforcement            | Routing accuracy ≥90%                                      |
| P-2 (document chaos)                   | FR-050 to FR-059; §7.5 storage placement                  | 100% docs in-platform                                      |
| P-3 (letter-writing overload)          | FR-062, FR-032; §4.5 SLA/escalation                       | <10% volunteer time on letters                             |
| P-4 (no outcome tracking)              | FR-100 to FR-105; §4.3 CaseStateHistory; §7.4 retention   | Real-time dashboard, one-click quarterly CSV               |
| P-5 (language barriers)                | FR-061, FR-062; §6.3 plain-language output                | AI-drafted plain-language letters (with volunteer review)  |

---

## Appendix B — Decisions Made Since v1.0 (originally "Open Questions Deferred to the Architect")

This appendix originally listed open questions for the Architect. All of them are now resolved by the as-built system; the resolutions are recorded here for traceability rather than deleting the history:

1. **ORM: TypeORM vs. Prisma.** → **Resolved: Prisma.**
2. **LLM provider: OpenAI GPT-4o vs. Anthropic Claude.** → **Resolved: Anthropic Claude**, called directly via `fetch` against the Messages API (no SDK dependency), behind the `LLMProvider` interface.
3. **OCR library: Tesseract.js (Node-native) vs. cloud OCR API.** → **Resolved: system Tesseract binary** (via `node-tesseract-ocr`, shelling out to an installed `tesseract` executable), plus `pdf-parse` for PDFs and `sharp` for HEIC→PNG conversion.
4. **Local file storage: bare filesystem vs. Docker volume vs. MinIO S3-compatible.** → **Resolved: bare local filesystem** (`apps/api/uploads/`), no Docker, no MinIO. Simpler than the dev-parity-with-S3 approach originally proposed; the `DocumentStorageService` interface still exists so a later S3 swap doesn't require touching calling code.
5. **Email transport in dev: Mailhog / Ethereal vs. real provider.** → **Resolved: no email transport at all.** SMTP/email was cut from scope entirely (see new §5.6a) and re-classified as [FUTURE], not [v1.1].
6. **Package manager: npm vs. pnpm vs. yarn.** → **Resolved: pnpm**, with a pnpm workspace monorepo (`apps/*`, `packages/*`).
7. **Frontend state library: Zustand vs. Context alone.** → **Resolved: Zustand** (+ TanStack Query for server state).
8. **Database hosting (not an original open question, but decided along the way):** → **Resolved: Neon** (managed cloud Postgres) as the sole database in every environment — no local Postgres, no Docker Postgres container, ever.

---

## Appendix C — Change Log

| Version | Date       | Author                       | Change                                     |
| ------- | ---------- | ---------------------------- | ------------------------------------------ |
| 1.0     | 2026-07-10 | Principal PM (LegalAid team) | Initial draft, awaiting Architect review   |
| 1.1     | 2026-07-14 | Updated post-implementation  | Reflects the as-built system: ORM=Prisma, LLM=Anthropic, OCR=Tesseract (all Appendix B items resolved). Database hosting is **Neon only** — no Docker, no local Postgres, no containers anywhere (§7.5, §8.6). Document storage is plain local disk, not MinIO/S3 (§7.5, FR-052, FR-058). Email/SMTP was **not built** and is re-scoped to a single explicit [FUTURE] item (new §5.6a); FR-006 email verification dropped entirely; FR-082 re-tagged FUTURE. Volunteer onboarding is no longer invite-only: added FR-002b self-serve volunteer application alongside the original invite-token path (§3.5). Added §3.4a documenting the new public marketing/landing site. |

---

*End of PRD v1.1. Companion documents (System Architecture, IA, UI Design) updated to match in the same pass.*
