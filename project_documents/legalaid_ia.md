# LegalAid — Information Architecture (UI/UX Spec, Part 1)

**Version:** 1.1 (updated post-implementation)
**Date:** 2026-07-14
**Status:** Living document — reflects the as-built system; see §12 Change Log
**Upstream sources of truth:** `legalaid_prd.md` (PRD v1.1) for requirements; `legalaid_system_architecture.md` (Arch v2.1) for technical constraints and API/WS contract; PRD-simple as a tie-breaker on intent.
**Precedence rule:** where this document and Architecture conflict on technical detail, Architecture wins. Where this document and the PRD conflict on scope or user rights, the PRD wins.
**Downstream:** Visual Design & Component Spec (colours, typography, component library, motion) → Claude Code implementation.

---

## 0. How to Read This

- This document defines **structure**: what screens exist, who sees them, what they contain, what data they consume, what states they render, and how they map back to requirements. It does **not** define visual design — that's the next artifact.
- Every screen has an ID (`SCR-Xnn`), a purpose statement tied to at least one FR, an API and WebSocket dependency list, and an explicit set of states.
- Every navigation edge maps to a role + FR. Nothing is invented; where the upstream is silent, it's called out in **§10 Open Questions** rather than resolved here.
- Scope tiers (from PRD): **[MVP]** = ships 2026-07-14; **[v1.1]** = post-submission (route/screen mentioned, no build); **[ENT]** = interface only.
- Notation shorthand throughout:
  - **C** = Citizen, **V** = Volunteer, **S** = Supervisor, **A** = Admin
  - **API refs** cite Architecture §7.3 (e.g. `POST /cases`)
  - **WS refs** cite Architecture §7.4 / §5.4 (e.g. `case:state_changed`)
  - **FR refs** cite PRD v1.0

---

## 1. Global Navigation Model

### 1.1 App shell (authenticated)

Every authenticated screen renders inside a single persistent shell. Regions:

| Region | Content | Notes |
|---|---|---|
| **Top bar** | Product mark (left) · role-appropriate primary nav (left-of-centre) · global search [v1.1] (centre) · notification bell (right) · user menu (right) | Persistent on all authenticated routes. Hidden on public routes (SCR-P01..P07). |
| **Notification bell** | Icon + unread count badge; opens a dropdown panel of the last ~10 notifications; footer link "See all" → SCR-A03 | Placement is chosen here (Architecture didn't specify — see OQ-04); dropdown pattern chosen over a slide-in drawer for parity with common webapp conventions and to keep it usable on tablet. |
| **User menu** | Name + role · link to Profile (SCR-A02) · Logout | Logout hits `POST /auth/logout` (FR-005) and disconnects WS (§5.5 Architecture). |
| **Main region** | Route content | Route-driven. |
| **Global status bar** | Offline/reconnecting banner (only when `socketStore.status !== 'connected'` OR `!navigator.onLine`); AI-fallback pill when the current case has a fallback active | See §7 Cross-cutting. |
| **Toast layer** | Ephemeral notifications (new message, doc uploaded, appointment reminder) | Driven by WS events (§7.5); auto-dismiss ~5s except errors. |

### 1.2 Primary nav per role

The top-bar primary nav is role-adaptive. It contains only the top-level destinations for that role — deep screens are reached from within.

| Role | Primary nav items | Screen refs |
|---|---|---|
| **Citizen** | Dashboard · Notifications | SCR-C01 · SCR-A03 |
| **Volunteer** | Dashboard · My Availability · Notifications | SCR-V01 · SCR-V02 · SCR-A03 |
| **Supervisor** | Dashboard · Cases · Volunteers · Notifications | SCR-S01 · SCR-S04 · SCR-S02 · SCR-A03 |
| **Admin** | Dashboard · Users · Reports · Notifications | SCR-D01 · SCR-D02 · SCR-D04 · SCR-A03 |

Notification-center is intentionally in the nav (not only in the bell dropdown) so the "See all" experience is a first-class page, not a modal — matches PRD FR-081 which describes a notification centre.

### 1.3 Public routes

**Updated from v1.0.** The original assumption — "only auth flows are public" — is no longer true. Two categories of public route exist:

1. **Auth flows** (as originally scoped): `/login`, `/register`, `/reset-password`, `/reset-password/confirm`, `/invite/:token`.
2. **Marketing/landing site** (added, PRD §3.4a): `/`, `/about`, `/volunteer`, `/resources`, `/crisis`. These render inside a `<PublicLayout>` distinct from both the auth-flow cards and the authenticated app shell — see §3.0a below. `/register-volunteer` (the volunteer self-application form, PRD FR-002b) is also public but stands alone like the auth screens rather than living inside `<PublicLayout>`.

Attempting to open any authenticated-only route while unauthenticated → redirect to `/login` with a `?next=` param to return after login. Attempting to open an in-scope role's route while logged in as the wrong role → 404 (SCR-P07), mirroring the API 404-not-403 rule (FR-009). Logged-in visitors who land on `/` are redirected straight to their role dashboard, same as before (SCR-A01) — the marketing site is only ever seen by unauthenticated visitors.

### 1.4 Case workspace shell

`/cases/:id` is a shared shell across all four roles (see SCR-A04). Its tabs and permissions differ per role and per case state, but the URL is one route so deep links (from notifications, from emails) resolve identically for everyone who has access.

### 1.5 Modal-vs-page decision rule (chosen here — Architecture silent)

- **Page (dedicated route)** when the surface has its own URL semantic worth (deep-linkable, back-button target, screen-reader landmark makes sense on its own): New Case, Notification Centre, Volunteer detail, Report views, User detail.
- **Modal (dialog over the current route)** when the interaction is a short, focused, blocking task on the current context and doesn't warrant navigation history: upload document, book/cancel appointment, submit outcome, approve letter, confirm delete, invite volunteer, resolve version/slot conflict.
- **In-place panel** when the interaction is a natural inline extension of the current screen (drawer or side-panel): manual-triage-review panel from supervisor dashboard, letter approve-preview panel from letter editor.

All modals: focus-trap, ESC-to-close (except confirm-destructive modals which require an explicit "Cancel"), aria-labelled, return focus to trigger on close. NFR §8.3 compliance.

---

## 2. Role-Scoped Sitemaps

Each sitemap shows only what the role can navigate to. Cross-role visibility is enforced by the RBAC matrix (PRD §3.3) and by 404-on-scope-miss (FR-009).

### 2.0 Public marketing sitemap (added — no role, unauthenticated only)

```
Public marketing (PublicLayout)
├── /                            (SCR-M01)   Home — hero, eligibility/domain checker, domain cards, volunteer CTA
├── /about                       (SCR-M02)   About the organisation
├── /volunteer                   (SCR-M03)   Volunteer recruitment hub → CTA into /register-volunteer
├── /resources                   (SCR-M04)   Public legal resources, filterable by domain (?domain=)
└── /crisis                      (SCR-M05)   Urgent/crisis guidance for a visitor who hasn't signed up yet

Standalone public (not under PublicLayout, same visual family as auth screens)
└── /register-volunteer          (SCR-P08)   Volunteer self-application form (PRD FR-002b)
```

A logged-in visitor hitting any of these is redirected to their role dashboard (§1.3). None of these routes render the authenticated app shell (top bar, bell, user menu) — see §3.0a for the `<PublicLayout>` shell definition.

### 2.1 Citizen sitemap

```
Public
├── /login                       (SCR-P01)
├── /register                    (SCR-P02)
├── /verify-email                (SCR-P03)
├── /reset-password              (SCR-P04, P05)

Authenticated (Citizen)
├── /                            → redirect to /dashboard
├── /dashboard                   (SCR-C01)   My cases + "New case" CTA
│   └── (row click)              → /cases/:id
├── /cases/new                   (SCR-C02)   New case intake form
├── /cases/:id                   (SCR-A04)   Case workspace (citizen view)
│   ├── ?tab=timeline            (default)
│   ├── ?tab=messages
│   ├── ?tab=documents
│   ├── ?tab=appointments
│   └── ?tab=letters             (approved letters only)
├── /notifications               (SCR-A03)
└── /profile                     (SCR-A02)
```

Modals reachable from this sitemap:
- MOD-01 Upload document · MOD-02 Book appointment · MOD-03 Cancel appointment (own) · MOD-04 Delete document (pre-triage only) · MOD-12 Version conflict

### 2.2 Volunteer sitemap

```
Public — two coexisting ways to become a volunteer (PRD §3.5)
├── /login, /reset-password       (same as citizen)
├── /invite/:token                (SCR-P06)   Accept invite (supervisor/admin-initiated) → account creation
├── /volunteer                    (SCR-M03)   Recruitment hub (unauthenticated entry point)
└── /register-volunteer           (SCR-P08)   Self-apply (PRD FR-002b) → pending review, no account yet

Authenticated (Volunteer)
├── /dashboard                   (SCR-V01)   Two-panel: claim queue + my active cases
│   ├── (queue row click)        → /cases/:id
│   └── (active row click)       → /cases/:id
├── /availability                 (SCR-V02)   Weekly availability CRUD
├── /cases/:id                   (SCR-A04)   Case workspace (volunteer view)
│   ├── Timeline · Messages (+ internal notes toggle) · Documents · Appointments · Letters (editor + AI draft)
├── /notifications               (SCR-A03)
└── /profile                     (SCR-A02)
```

Modals: MOD-05 Claim confirmation (only if approaching capacity) · MOD-06 Release case · MOD-07 Submit outcome · MOD-10 Approve & Send letter · MOD-02/03 Appointment · MOD-13 Slot conflict · MOD-12 Version conflict.

### 2.3 Supervisor sitemap

```
Authenticated (Supervisor)
├── /dashboard                   (SCR-S01)   Scope overview: KPIs + triage queue + escalations + capacity panel
├── /cases                       (SCR-S04)   Full case table for scope (filter/sort)
│   └── /cases/:id               (SCR-A04)   Case workspace (supervisor view — includes audit tab)
├── /cases?filter=needs_triage   (SCR-S04 with filter preset)   Manual triage queue (FR-060 fallback + FR-020 timeout cases)
├── /cases?filter=pending_outcome (SCR-S04 with filter preset)  Outcome confirmation queue (FR-028)
├── /volunteers                  (SCR-S02)   Volunteers in scope + capacity summary
│   └── /volunteers/:id          (SCR-S03)   Volunteer detail: capacity, active cases, availability, invites-issued audit
├── /applications                (SCR-S05)   Pending volunteer applications in scope (PRD FR-002b) — approve/reject queue
├── /notifications               (SCR-A03)
└── /profile                     (SCR-A02)
```

Modals: MOD-08 Confirm outcome · MOD-09 Reassign case · MOD-11 Invite volunteer · MOD-18 Approve/reject volunteer application · MOD-06 Force-release case · plus all volunteer-visible modals when acting on a case they don't own.

### 2.4 Admin sitemap

```
Authenticated (Admin)
├── /dashboard                   (SCR-D01)   Analytics: 4 charts (FR-105) + CSV export buttons
├── /users                       (SCR-D02)   All users, all roles
│   ├── /users/new               (drawer)    Create supervisor/admin directly
│   └── /users/:id               (SCR-D03)   User detail + edit + soft-delete
├── /reports                     (SCR-D04)   All four report endpoints (FR-100..104) with filters + CSV
├── /applications                (SCR-S05)   All pending volunteer applications, unscoped (PRD FR-002b)
├── /cases/:id                   (SCR-A04)   Full case workspace (all tabs + audit); admin access logged
├── /config                      (SCR-D05)   System config panel [v1.1]
├── /notifications               (SCR-A03)
└── /profile                     (SCR-A02)
```

Modals: MOD-11 Invite volunteer · MOD-14 Deactivate/restore user · MOD-15 Change user role (audit-logged, FR-122).

---

## 3. Screen Inventory

Each screen entry follows the same structure so a Claude Code session can consume them uniformly. Field key:

- **Route** — URL pattern
- **Roles** — who can render this screen; anyone else → 404
- **Purpose (traces to)** — one-sentence purpose + FR list
- **Layout** — regions inside the main area
- **Data on mount** — REST calls issued by TanStack Query on first render
- **WS subscriptions** — Socket.io events this screen reacts to (via the global map in §7.5)
- **Cache keys** — TanStack Query keys used
- **States** — deviations from the global state matrix (§4); global rules otherwise
- **Primary actions** — user-initiated actions and where they lead

---

### 3.0a Public marketing screens (added — not in v1.0)

These render inside a `<PublicLayout>` (own header/footer, no app-shell top bar, bell, or user menu) and are visible only to unauthenticated visitors.

#### SCR-M01 · Home
- **Route:** `/`  ·  **Roles:** unauthenticated (authenticated → redirect to role dashboard, SCR-A01)
- **Purpose (PRD §3.4a):** first-touch entry point for a citizen in crisis or a visitor curious about the platform.
- **Layout:** hero headline + CTA that scrolls to an in-page eligibility/domain checker · four domain cards (tenancy/family/employment/immigration) linking to `/resources?domain=…` · a "Become a volunteer" card linking to `/volunteer`.
- **Data on mount:** none — fully static/marketing content.
- **Actions:** "Get legal help now" scrolls to the in-page checker (does not itself submit anything — actually submitting a case still requires `/register` then `/cases/new`, SCR-C02). "Join as a Volunteer" → `/volunteer`.

#### SCR-M02 · About
- **Route:** `/about`  ·  **Roles:** unauthenticated
- **Purpose:** organisation/mission context. Static content, no data dependency.

#### SCR-M03 · Volunteer Hub
- **Route:** `/volunteer`  ·  **Roles:** unauthenticated
- **Purpose (PRD §3.4a, FR-002b):** persuade a prospective volunteer and route them to the application form.
- **Layout:** time-commitment framing (4–8 hrs/week) · "The AI advantage" (AI drafts, volunteer approves) · onboarding/verification expectations (bar registration/domain checked by a supervisor at review time) · primary CTA "Apply to Volunteer" → `/register-volunteer`.
- **Data on mount:** none.

#### SCR-M04 · Resources
- **Route:** `/resources`  ·  **Roles:** unauthenticated
- **Purpose:** public legal-information content, filterable by domain via `?domain=`.
- **Data on mount:** static content per domain; no API call.

#### SCR-M05 · Crisis
- **Route:** `/crisis`  ·  **Roles:** unauthenticated
- **Purpose:** guidance for a visitor who needs to act immediately, before they've created an account.
- **Data on mount:** none.

#### SCR-P08 · Volunteer Self-Application
- **Route:** `/register-volunteer`  ·  **Roles:** unauthenticated
- **Purpose (FR-002b):** capture a volunteer application without creating an account yet.
- **Layout:** centred card (visually matches the auth-flow screens, not `<PublicLayout>`). Fields: full name · email · password (policy-checked) · bar/license number · primary legal domain (single-select) · city (optional).
- **Data on mount:** none.
- **Actions:** `POST /auth/register/volunteer-application` → success screen: "Your application has been received — a supervisor will review it. You'll be contacted directly once it's approved" (no email is sent automatically — the applicant must be told out-of-band, PRD §5.6a, so the copy must not imply an automatic email is coming).
- **States:** validation errors inline (`VALIDATION_FAILED`) · duplicate email (`EMAIL_ALREADY_EXISTS`, checked against both `User` and `VolunteerApplication`) → clear message, no enumeration risk beyond what registration already accepts elsewhere.

---

### 3.1 Public / auth flow screens

#### SCR-P01 · Login
- **Route:** `/login`  ·  **Roles:** unauthenticated
- **Purpose (FR-003, FR-010, FR-011):** authenticate, or surface lockout with clear next step.
- **Layout:** centred card. Email · password · "Forgot password?" link (→ SCR-P04) · "Register as a citizen" link (→ SCR-P02) · "Have an invite?" link (→ SCR-P06).
- **Data on mount:** none. Silent `POST /auth/refresh` runs *before* this screen mounts (from the root shell) — if it succeeds, root redirects away from `/login`.
- **States:**
  - Submitting → button spinner, form disabled.
  - Error `INVALID_CREDENTIALS` → inline form error, no field detail leak.
  - Error `EMAIL_NOT_VERIFIED` → inline banner + "Resend verification" secondary action.
  - Error `ACCOUNT_LOCKED` (429) → inline banner with `Retry-After` countdown and reset-password link (FR-011).
- **Actions:** `POST /auth/login` → on success, store accessToken in memory, connect socket, redirect to `?next=` or role default (SCR-A01).

#### SCR-P02 · Register (Citizen)
- **Route:** `/register`  ·  **Roles:** unauthenticated
- **Purpose (FR-001, FR-013):** citizen self-registration.
- **Layout:** centred card. Name · email · password (with live policy hints) · phone (optional per PRD entity) · consent checkbox.
- **Data on mount:** none.
- **States:**
  - Success → "Check your inbox to verify" success screen with "Resend" secondary action. No auto-login (email verification required).
  - Validation errors → inline per field (`VALIDATION_FAILED`); password field also shows the failure reason if it hit the common-password blocklist (FR-013).

#### SCR-P03 · Verify Email (landing)
- **Route:** `/verify-email?token=…`  ·  **Roles:** unauthenticated (or any)
- **Purpose (FR-006):** consume verification token.
- **Layout:** minimal card. On success → "Email verified" + primary CTA "Log in" (→ SCR-P01). On failure → clear "This link is invalid or expired" + "Resend verification" action.
- **Data on mount:** `GET /auth/verify?token=…` fires immediately (single-use).
- **States:** loading (short), success, invalid/expired, rate-limited.

#### SCR-P04 · Reset Password Request
- **Route:** `/reset-password`  ·  **Roles:** unauthenticated
- **Purpose (FR-007):** trigger reset email.
- **Layout:** email input · submit · link back to login.
- **States:** always render success message regardless of whether the email exists (no enumeration).

#### SCR-P05 · Reset Password Confirm
- **Route:** `/reset-password/confirm?token=…`  ·  **Roles:** unauthenticated
- **Purpose (FR-007, FR-012):** set a new password; server-side revokes all refresh tokens on success.
- **Layout:** new password · confirm · submit.
- **States:** invalid/expired token → clear message + "Request a new link"; success → "Password changed, please log in" (no auto-login).

#### SCR-P06 · Accept Invite (Volunteer)
- **Route:** `/invite/:token`  ·  **Roles:** unauthenticated
- **Purpose (FR-002):** consume volunteer invite token + complete registration.
- **Layout:** shows the invited email (read-only), pre-fills domains/city from token, asks for name + password. Explains "you've been invited to volunteer with LegalAid…"
- **Data on mount:** `GET /invite/:token/preview` [inferred — Architecture §7.3 doesn't list this endpoint but the UI needs to show what the invite grants → **OQ-05**].
- **States:** valid, invalid/consumed/expired (72h expiry per FR-002) — expired path clearly says "ask your supervisor for a new invite."

#### SCR-P07 · Not Found (404)
- **Route:** `*` (fallback) · also rendered on API 404s from scope misses (FR-009)
- **Purpose:** never confirm existence of resources the user can't see.
- **Layout:** generic "Not found" message; primary CTA is context-aware — logged in → "Go to dashboard"; logged out → "Go to login."
- **Note:** copy must be identical whether the resource genuinely doesn't exist or is out of the caller's scope.

---

### 3.2 Shared authenticated screens

#### SCR-A01 · Root redirect
- **Route:** `/`  ·  **Roles:** authenticated (any)
- **Purpose:** send each role to their default landing.
- **Data on mount:** none — reads `authStore.user.role`.
- **Redirect table:** citizen → `/dashboard` (SCR-C01); volunteer → `/dashboard` (SCR-V01); supervisor → `/dashboard` (SCR-S01); admin → `/dashboard` (SCR-D01).

#### SCR-A02 · Profile / Settings
- **Route:** `/profile`  ·  **Roles:** any authenticated
- **Purpose (FR-001 profile, FR-007 change password):** view & edit own profile; change password.
- **Layout:** two sections — Profile (name, phone, email — email read-only in MVP) · Security (change password).
- **Data on mount:** `GET /users/me`.
- **Cache key:** `['user', 'me']`.
- **Actions:** `PATCH /users/me` · "Change password" opens MOD-16 (change-password modal); on success, session is invalidated (FR-012) → toast + redirect to `/login`.

#### SCR-A03 · Notification Centre
- **Route:** `/notifications`  ·  **Roles:** any authenticated
- **Purpose (FR-080, FR-081):** persistent list of the user's notifications with read/unread.
- **Layout:** list; group by day. Unread items styled distinctly. Each item shows type icon, message, timestamp, and a deep link to the source resource (case, appointment, letter). Bulk "mark all as read" action.
- **Data on mount:** `GET /notifications` (paginated).
- **WS subscriptions:** `notification:new` → prepend to cache (§7.5).
- **Cache key:** `['notifications']`.
- **States:** empty ("You have no notifications") · loading (skeleton list) · error (inline retry).

#### SCR-A04 · Case Workspace (shared shell across roles)
- **Route:** `/cases/:id`  ·  **Roles:** anyone with case access per RBAC (§3.3 PRD)
- **Purpose (FR-022):** the single deep surface where all case work happens. Tabs and permissions differ by role and by case state; the URL and shell are identical.
- **Layout regions:**
  - **Header:** case title (auto-derived from description per Assumption A-01) · status badge (see §7.3) · urgency badge · domain badge · city · assigned volunteer chip · **primary role-appropriate action** (Citizen: nothing beyond default; Volunteer: "Claim" if TRIAGED, "Release" / "Awaiting citizen" / "Submit outcome" as state allows; Supervisor: "Reassign" / "Confirm outcome"; Admin: no default action).
  - **Sub-navigation (tabs):** Timeline · Messages · Documents · Appointments · Letters · **Audit** (Supervisor+Admin only).
  - **Right rail (desktop only, ≥ tablet-landscape):** case metadata card — created date, resolution SLA countdown, AI classification card (with rationale + confidence, staff only), quick actions relevant to the current tab.
- **Data on mount:** `GET /cases/:id` (includes classification, letters filtered per role, state history summary).
- **WS subscriptions:** joins `case:<id>` room via `case:subscribe`; listens for `case:state_changed`, `message:new`, `document:uploaded`, `ai:fallback`.
- **Cache key:** `['case', id]`.
- **States:**
  - Loading → skeleton header + skeleton tab.
  - 404 (scope miss or not-exist) → SCR-P07 identical rendering (FR-009).
  - Version conflict on any action → MOD-12 (refetch prompt).
  - AI fallback active for classifier → banner "This case couldn't be auto-classified — a supervisor will review" (staff view); for citizen the banner is absent (per PRD §6.6 UX table).
- **Tabs — data on tab activate:**
  - **Timeline tab (default):**
    - Purpose: render `case_state_history` as an ordered list — screen-reader accessible (PRD §8.3), not visual-only.
    - Data: comes from `GET /cases/:id` payload; no extra call.
  - **Messages tab (FR-040..044):**
    - Data: `GET /cases/:id/messages?page=…`. On reconnect: `GET /cases/:id/messages/since?ts=<lastSeen>` (FR-084).
    - WS: `message:new` — append optimistically on own send; roll back on server reject.
    - Toggle for staff: "Internal note" vs "Message to citizen" (FR-044) — persistent per-session preference in `uiStore`. Citizen never sees the toggle or internal messages.
    - Composer: multi-line, submit on Ctrl/Cmd-Enter, character counter [optional — see OQ-06].
    - States: empty ("No messages yet") · loading (skeleton bubbles) · optimistic-send pending (message shown greyed) · optimistic-send rejected (message shown with retry).
  - **Documents tab (FR-050..059):**
    - Data: `GET /cases/:id/documents`.
    - Sub-panels per document: filename · doc_type badge · uploader · created_at · extraction_status badge · **AI summary card** if `ai_summary_json` present (with fallback UX per §7.6).
    - Actions: "Upload" (→ MOD-01), "Download" (`GET /documents/:id/download` → signed URL → new tab), "Delete" (citizen owner, `case.status ∈ {NEW, TRIAGED}` only → MOD-04).
    - Extraction-status badges: pending (with spinner) · success · failed ("Manual review required" — no AI summary shown, FR-056).
    - WS: `document:uploaded` → invalidate `['documents', caseId]`.
    - States: empty ("No documents yet — upload one to get started") · uploading (progress bar on MOD-01) · file rejected (415/413 → inline error in MOD-01, doesn't close modal).
  - **Appointments tab (FR-090..094):**
    - Data: `GET /cases/:id/appointments`.
    - View: list of upcoming + past. Each row: date/time · duration · counterparty · status badge (pending/confirmed/cancelled/completed).
    - Actions: "Book appointment" (Citizen; → MOD-02 with volunteer preselected as the assigned volunteer if any) · "Confirm" (Volunteer, on pending) · "Cancel" (either party, → MOD-03).
    - WS: `appointment:reminder` → toast + invalidate cache.
    - States: empty ("No appointments yet") · slot conflict → MOD-13.
  - **Letters tab (FR-062):**
    - Data: `GET /cases/:id/letters`.
    - **Citizen view:** list of `status=sent` letters only (approved & sent). Each opens a read-only viewer.
    - **Volunteer view:** list of all letters. "New letter" primary action opens the Letter Editor (SCR-V04, inline within this tab). Existing drafts are editable inline; approved letters are read-only.
    - Editor UX: six section headings pre-scaffolded (matches PRD §6.4 six sections; disclaimer section is read-only, server-injected). "Draft with AI" button — disabled while AI fallback active (button + tooltip explaining why). "Approve & Send" is a distinct, prominent button that opens MOD-10 (confirm) — never merged with "Save draft" (PRD §6.4 hard rule; FR-062).
    - After MOD-10 confirmation: `POST /letters/:id/approve` → letter becomes immutable; UI switches from editor to read-only viewer; `letter.approved_sent` fires; citizen sees it appear in their Letters tab within ~2s (§7.5).
    - States: empty ("No letters yet") · AI drafting (spinner + "Draft with AI — this may take up to 30 seconds") · AI timeout/fallback (editor stays open with just section headings, tooltip explains) · save conflict (letter already approved elsewhere → MOD-12).
  - **Audit tab (FR-120, Supervisor + Admin only):**
    - Data: `GET /cases/:id/audit`.
    - View: chronological list of case-affecting actions with actor, action code, meta payload. Read-only; screen-reader accessible.

---

### 3.3 Citizen-only screens

#### SCR-C01 · Citizen Dashboard
- **Route:** `/dashboard` (citizen)  ·  **Roles:** C
- **Purpose (FR-021):** list the citizen's own cases; primary entry point to submit a new one.
- **Layout:** page header with **"Submit a new problem"** primary CTA (→ SCR-C02) · below, list of the citizen's cases, one card per case: title (auto-derived), status badge, domain, urgency, last activity, unread-messages count · empty state if none · pagination.
- **Data on mount:** `GET /cases?page=1&pageSize=20` (server scopes to owner automatically, FR-021).
- **WS subscriptions:** `case:state_changed` (any of theirs) → invalidate list; `notification:new` → surface in bell.
- **Cache key:** `['cases', { role: 'citizen' }]`.
- **States:** empty ("You haven't submitted a case yet — click 'Submit a new problem' to start") · loading · error.

#### SCR-C02 · New Case Form
- **Route:** `/cases/new`  ·  **Roles:** C
- **Purpose (FR-020):** capture the citizen's free-text query and create a case.
- **Layout:** single-column form. Fields:
  - **City** (required, dropdown from `CITIES` env — OQ-01 for real values).
  - **Description** (required, textarea, min 50 chars per FR-020; live character count; helper text: "Describe the problem in your own words — the more you can share, the better we can help.").
  - **Domain override** (only shown when the previous submission attempt fell into AI-fallback mode, or globally as a **collapsed** "Not sure which area? Pick one yourself" — see §7.6 fallback UX).
  - Consent checkbox: "I understand this is a volunteer service and not a substitute for a lawyer-client relationship." [inferred; PRD is silent — **OQ-07**]
- **Data on mount:** none.
- **Actions:**
  - Submit → `POST /cases` → 201 → navigate to `/cases/:id` (SCR-A04) with Timeline tab.
  - The AI classifier fires async (Architecture §5.6); the citizen doesn't wait. If classification succeeds, the case status will already read TRIAGED by the time they land on SCR-A04 (thanks to WS `case:state_changed`).
- **States:** submitting · validation error · classifier fallback ("We couldn't auto-route your case — please choose the legal area:" — dropdown appears; PRD §6.6 UX table).

---

### 3.4 Volunteer-only screens

#### SCR-V01 · Volunteer Dashboard
- **Route:** `/dashboard` (volunteer)  ·  **Roles:** V
- **Purpose (FR-023, FR-025, volunteer workflow):** show the two things a volunteer needs on arrival — cases to claim, and their own active caseload.
- **Layout:** two-column on desktop / stacked on tablet:
  - **Left / top: Claim queue** — cases in scope (`status=TRIAGED` and matching domain + city, PRD §3.3). Each row: urgency badge (with HIGH highlighted), created-time, first ~120 chars of description, one-click "Claim" action.
  - **Right / bottom: My active cases** — cases where `assigned_volunteer_id = user.id AND status ∈ {ASSIGNED, IN_PROGRESS, AWAITING_CITIZEN}`. Each row: status badge, title, days-in-current-state, unread-messages count.
  - **Capacity indicator** (top bar of the page): "3 of 5 active cases" (from `user.maxActiveCases`).
- **Data on mount:** `GET /cases?status=TRIAGED&scope=queue` + `GET /cases?assignedVolunteerId=me&status=active` [second query shape depends on API — Architecture §7.3 lists `GET /cases` as scope-filtered, so **OQ-08** on the exact query params].
- **WS subscriptions:** `pool:<domain>:<city>` room auto-joined (§5.5) — new case triaged into scope → invalidate queue.
- **Cache keys:** `['cases', 'queue']`, `['cases', 'active', 'me']`.
- **States:**
  - Claim queue empty → "No cases waiting in your scope right now." (positive framing, not error).
  - At capacity → "Claim" button disabled with tooltip "You've reached your active case limit — resolve one to claim more."
  - Claim attempt hits `CAPACITY_EXCEEDED` or `VERSION_CONFLICT` (409) → MOD-05 or toast + refetch.
- **Actions:** Claim (POST `/cases/:id/claim`) → optimistic UI: card slides from queue to active list; on 409, revert + toast.

#### SCR-V02 · My Availability
- **Route:** `/availability`  ·  **Roles:** V
- **Purpose (FR-090):** set/edit weekly availability for appointment booking.
- **Layout:** weekly grid (Sun–Sat), each cell an available window. "Add window" opens a compact modal (weekday, start, end, timezone default from browser). Existing windows editable/deletable inline.
- **Data on mount:** `GET /availability`.
- **Actions:** POST/PUT/DELETE `/availability`.
- **States:** empty ("You haven't set any availability windows — citizens can't book with you until you do") with clear CTA · overlap error (client-side check + server confirmation).

#### SCR-V04 · Letter Editor (embedded in SCR-A04 Letters tab)
Included above under SCR-A04. Called out here so the sitemap references have an identity.

---

### 3.5 Supervisor screens

#### SCR-S01 · Supervisor Dashboard
- **Route:** `/dashboard` (supervisor)  ·  **Roles:** S
- **Purpose:** at-a-glance operational overview of the supervisor's scope; PRD-derived from persona Priya (§3.2), FR-024, FR-028, FR-030, FR-031 (escalations even though [v1.1] — the surface exists so the [v1.1] event has a home).
- **Layout:** four panels, priority-ordered:
  1. **KPI strip:** cases in scope (by status) · pending-outcome count · manual-triage backlog count · HIGH-urgency-unclaimed count [v1.1 escalation surface].
  2. **Needs your attention** (list): items requiring supervisor action — cases with `needsSupervisorReview=true` (low-confidence classifier), cases with pending outcomes awaiting confirmation, HIGH-urgency unclaimed cases.
  3. **Volunteer capacity panel:** table of volunteers in scope with `activeCases / maxActiveCases`, sortable. Row click → SCR-S03.
  4. **Recent case activity:** short scrollable feed of state changes within scope.
- **Data on mount:** `GET /reports/utilisation?scope=me` (for capacity panel) · `GET /cases?filter=needs_triage&scope=me` · `GET /cases?filter=pending_outcome&scope=me` · `GET /cases?scope=me&limit=10&sort=updated_desc` (activity). Exact endpoint shapes: OQ-08.
- **WS subscriptions:** `supervisors:<city>` room joined on connect; `ai:fallback` events for cases needing human triage.
- **Cache keys:** `['reports', 'utilisation', 'me']`, `['cases', 'needs_triage']`, `['cases', 'pending_outcome']`.
- **States:** each panel independently loads/empties/errors (§4).

#### SCR-S02 · Volunteers List
- **Route:** `/volunteers`  ·  **Roles:** S
- **Purpose (FR-030):** manage supervised volunteers.
- **Layout:** table — name, email, assigned domains, city, `activeCases / maxActiveCases`, last-login. Actions: edit capacity (inline or drawer), invite new volunteer (→ MOD-11).
- **Data on mount:** `GET /users?role=volunteer&scope=me`.
- **Cache key:** `['users', 'volunteers', 'me']`.

#### SCR-S03 · Volunteer Detail
- **Route:** `/volunteers/:id`  ·  **Roles:** S (if in scope) · A
- **Purpose:** deep view of one volunteer.
- **Layout:** profile card · capacity (editable, PUT `/users/:id/capacity` — FR-030) · active cases list · availability summary · recent activity.
- **Data on mount:** `GET /users/:id` · `GET /cases?assignedVolunteerId=:id&status=active` · `GET /availability?volunteerId=:id`.
- **States:** out-of-scope → 404.

#### SCR-S04 · Cases Table (with filter presets)
- **Route:** `/cases`  ·  **Roles:** S (scoped), A (unscoped)
- **Purpose:** operational case list; the natural home for the "manual triage queue" and "outcome confirmation queue" as filter presets rather than distinct pages — one code path, three URLs.
- **Layout:** filter bar (status, domain, city, urgency, needs_triage flag, pending_outcome flag) · results table (title, status, urgency, domain, city, volunteer, updated) · row click → SCR-A04.
- **Data on mount:** `GET /cases?<filters>&page=…`.
- **Cache key:** `['cases', filters]`.
- **URL presets shown in the nav** (via `?filter=…` query):
  - `/cases?filter=needs_triage` → PRD §6.6 classifier-fallback cases + FR-020 30s timeout cases.
  - `/cases?filter=pending_outcome` → outcome submitted, awaiting supervisor confirm (FR-028).

#### SCR-S05 · Volunteer Applications Queue (added — PRD FR-002b)
- **Route:** `/applications`  ·  **Roles:** S (scoped to their `supervisedDomains`), A (unscoped, all domains)
- **Purpose:** review and act on self-serve volunteer applications submitted at `/register-volunteer` (SCR-P08) — the counterpart to the older invite-based onboarding (MOD-11), for applicants who weren't specifically invited.
- **Layout:** table of `pending`-status applications — name, email, bar/license number, primary domain, city, submitted date. Row actions: "Approve" (→ MOD-18) · "Reject" (→ MOD-18, reject variant).
- **Data on mount:** `GET /applications` (scope-filtered server-side per PRD §3.5).
- **Cache key:** `['applications', { scope }]`.
- **States:** empty ("No pending applications") · loading · error.
- **Actions:** Approve → `POST /applications/:id/approve` — creates the `User` (role `volunteer`) immediately; **no email is sent to the applicant** — the approving supervisor/admin must contact them directly (PRD §5.6a). Reject → `POST /applications/:id/reject` — no account created, same no-email caveat.

---

### 3.6 Admin screens

#### SCR-D01 · Admin Dashboard (Analytics)
- **Route:** `/dashboard` (admin)  ·  **Roles:** A
- **Purpose (FR-100..105):** grant-report-ready analytics with 4 chart types.
- **Layout:** filter bar (date range, city, domain) · four chart panels:
  1. **Line chart** — case volume trend (FR-100 grouped by month).
  2. **Bar chart** — cases by domain (FR-100 grouped by domain).
  3. **Pie chart** — outcome distribution (FR-102).
  4. **Stacked bar** — volunteer utilisation (FR-103).
- Each panel has an **"Export CSV"** button hitting the corresponding endpoint with `Accept: text/csv` (FR-104).
- **Data on mount:** `GET /reports/case-volume?groupBy=month` · `GET /reports/case-volume?groupBy=domain` · `GET /reports/outcomes` · `GET /reports/utilisation`.
- **Cache keys:** `['reports', 'case-volume', {groupBy:'month', ...filters}]` etc.
- **States:** each chart independently loads/empties/errors (§4). Empty state for a chart: labelled placeholder ("No data for this period"), not a blank frame.

#### SCR-D02 · Users
- **Route:** `/users`  ·  **Roles:** A
- **Purpose (FR-110):** full user management.
- **Layout:** filter (role, active/inactive) · table (name, email, role, city/domains, last-login, active) · actions: create supervisor/admin (drawer — MOD-17), invite volunteer (MOD-11), row click → SCR-D03.
- **Data on mount:** `GET /users?<filters>`.
- **Cache key:** `['users', filters]`.

#### SCR-D03 · User Detail
- **Route:** `/users/:id`  ·  **Roles:** A
- **Purpose:** view, edit, deactivate (soft delete), or change role.
- **Layout:** profile · role (with change action → MOD-15 which requires a reason, FR-122) · active/soft-deleted toggle · scope fields (cities/domains for volunteer/supervisor) · audit trail (recent actions from `AuditLog` where entity is this user).
- **States:** cannot deactivate a volunteer with active cases (FR-054-adjacent business rule — PRD §8.5 edge case) → clear message with a link to their active cases.

#### SCR-D04 · Reports
- **Route:** `/reports`  ·  **Roles:** A (unscoped), S (scoped subset)
- **Purpose (FR-100..104):** the full-fidelity reports surface — same data as SCR-D01 dashboard but with more filters, drill-downs, and CSV export from any view.
- **Layout:** tabs — Case Volume · Resolution Time · Outcomes · Utilisation. Each tab: filter bar + chart + underlying data table + "Export CSV."
- **Data on mount (per tab):** the corresponding `/reports/*` endpoint with the current filters.
- **Cache keys:** `['reports', name, params]`.

#### SCR-D05 · System Config [v1.1]
- **Route:** `/config`  ·  **Roles:** A
- **Purpose (FR-112 [v1.1]):** runtime config panel — SLA thresholds, AI budget cap, retention periods, feature toggles.
- **MVP:** stub route rendering "Coming soon" — screen inventory documents the seam; no build.

---

### 3.7 Modals & inline panels

| ID | Type | Trigger | Purpose (traces to) | Key fields / behaviour |
|---|---|---|---|---|
| MOD-01 | Modal | "Upload" on Documents tab | FR-050, FR-051, FR-057 | File input · doc-type dropdown (id_document / court_letter / contract / other) · client-side size check (≤10MB) · progress bar during upload · rejection reasons shown inline (415 unsupported type, 413 too large) — modal stays open on error so user can adjust. |
| MOD-02 | Modal | "Book appointment" on Appointments tab | FR-091, FR-093 | Volunteer picker (defaults to assigned volunteer if any) · date · time · duration · notes · client shows available windows from `GET /availability?volunteerId=…` · on submit 409 `SLOT_CONFLICT` → error stays inside modal with suggestion "This slot is no longer available — pick another." |
| MOD-03 | Modal | "Cancel" on an appointment | FR-094 | Reason (optional) · confirm destructive. |
| MOD-04 | Modal | "Delete document" (citizen owner, pre-triage only) | FR-054 | Destructive confirm ("You'll lose this document — this can't be undone"). Button only renders when `case.status ∈ {NEW, TRIAGED}`. |
| MOD-05 | Modal | "Claim" when near capacity | FR-023, FR-030 | "You'll be at 5 of 5 active cases — proceed?" Only shown when the claim would put the volunteer at their cap. |
| MOD-06 | Modal | "Release case" | FR-025 | Reason (optional in schema; encouraged in UX) · destructive confirm. |
| MOD-07 | Modal | "Submit outcome" (volunteer) | FR-027 | Outcome radio (favourable / unfavourable / withdrawn) · notes (required) · "This will be reviewed by a supervisor before the case is marked resolved." |
| MOD-08 | Modal | "Confirm outcome" (supervisor) | FR-028 | Preview of volunteer's submitted outcome + notes · confirm/reject actions. On reject → back to IN_PROGRESS with a reason. |
| MOD-09 | Modal | "Reassign" (supervisor) | FR-024, FR-029 | Target-volunteer dropdown (scoped) · reason (required) · confirm. |
| MOD-10 | Modal | "Approve & Send letter" | FR-062 | Read-only preview of the full letter including static disclaimer · **explicit** "Approve & Send" (destructive-style confirm — after this the letter is immutable and the citizen sees it) · cancel returns to editor. Deliberately not a one-click action. |
| MOD-11 | Modal | "Invite volunteer" | FR-002 | Email · assigned domains (multi-select) · assigned city (single) · optional message. 72h token TTL noted inline. |
| MOD-12 | Modal | Any 409 `VERSION_CONFLICT` | PRD §8.5 | "This case was updated by someone else while you were editing. Please refresh and try again." · single primary action "Refresh." |
| MOD-13 | Modal | 409 `SLOT_CONFLICT` on appointment | FR-093, PRD §8.5 | See MOD-02 — usually just an inline error inside MOD-02, not a separate modal. Listed here for completeness. |
| MOD-14 | Modal | "Deactivate user" (admin) | FR-110 | Confirm; refused if volunteer has active cases (PRD §8.5). |
| MOD-15 | Modal | "Change role" (admin) | FR-122 | Old role → new role · **reason required** ([v1.1] hard-required by FR-122; MVP still captures it in the UI for audit richness). |
| MOD-16 | Modal | "Change password" (any) | FR-007, FR-012 | Current · new · confirm · notice "You'll be logged out on all devices." |
| MOD-17 | Drawer | "Create user" (admin, on Users) | FR-110 | Role · profile fields · scope fields conditional on role. |
| MOD-18 | Modal | "Approve" / "Reject" on Volunteer Applications Queue (SCR-S05) | FR-002b | Read-only preview of the application (name, email, bar/license number, domain, city) · approve confirms with copy reminding the reviewer that **no email will be sent** — they must contact the applicant directly · reject requires no reason (schema-optional) but the UI encourages one for internal record-keeping. |

---

## 4. Global State Matrix

Every data-backed surface renders four states (PRD §8 "failure path first-class"). This section defines them once; screens above only note deviations.

| State | UI rule |
|---|---|
| **Loading** | Skeleton that matches the shape of the loaded content (list rows → skeleton rows; chart → skeleton axis + bars). Never a bare spinner on a full page. Skeleton appears if load exceeds ~150ms. |
| **Empty** | Designed, on-purpose empty state: short heading, one-sentence explanation, primary CTA when there's a natural next action. Empty ≠ error. |
| **Error** | Inline error block with a plain-language message (never a stack trace or error code alone) + retry button + reference ID from the API error envelope (§7.2 Architecture) shown small. Global `ErrorBoundary` catches uncaught render errors per route. |
| **Data** | Content rendered. |

**AI-touched surfaces** add a fifth state:

| State | UI rule |
|---|---|
| **Fallback** | Per PRD §6.6 UX table. Never surfaces as an error. See §7.6. |

**Real-time-driven surfaces** implicitly have an **offline** overlay state (§7.4).

---

## 5. Data Dependency Index

Cross-index of screens by API endpoint and by WS event — useful for Claude Code when it needs to know "which screens re-fetch when X happens."

### 5.1 By API endpoint (Architecture §7.3)

| Endpoint | Consumed by |
|---|---|
| `POST /auth/*` | SCR-P01, P02, P03, P04, P05, P06 |
| `POST /auth/logout` | App shell (user menu) |
| `POST /auth/refresh` | App shell (silent on load; axios refresh interceptor per Arch §8.4) |
| `GET /users/me` · `PATCH /users/me` | SCR-A02 |
| `GET /users` · `POST /users` · `PATCH /users/:id` | SCR-D02, SCR-D03 |
| `GET /users?role=volunteer&scope=me` | SCR-S02 |
| `PUT /users/:id/capacity` | SCR-S03, inline on SCR-S01 capacity panel |
| `POST /users/invites` | MOD-11 |
| `POST /auth/register/volunteer-application` | SCR-P08 |
| `GET /applications` · `POST /applications/:id/approve` · `POST /applications/:id/reject` | SCR-S05, MOD-18 |
| `POST /cases` | SCR-C02 |
| `GET /cases` (variants) | SCR-C01, SCR-V01, SCR-S04 (+ presets), SCR-S01 panels, SCR-D01 (indirect via reports) |
| `GET /cases/:id` | SCR-A04 (all tabs share) |
| `POST /cases/:id/claim` | SCR-V01, SCR-A04 header |
| `POST /cases/:id/assign` | MOD-09 |
| `POST /cases/:id/release` | MOD-06 |
| `POST /cases/:id/transition` | SCR-A04 header actions (any state change not covered by a dedicated endpoint) |
| `POST /cases/:id/outcome` | MOD-07 |
| `POST /cases/:id/outcome/confirm` | MOD-08 |
| `GET /cases/:id/audit` | SCR-A04 Audit tab |
| `GET /cases/:id/messages` · `POST /cases/:id/messages` · `.../since` | SCR-A04 Messages tab |
| `POST /cases/:id/documents` · `GET /cases/:id/documents` · `GET /documents/:id/download` · `DELETE /documents/:id` | SCR-A04 Documents tab, MOD-01, MOD-04 |
| `POST /cases/:id/appointments` · `PATCH /appointments/:id` · `DELETE /appointments/:id` | SCR-A04 Appointments tab, MOD-02, MOD-03 |
| `GET /availability` · `POST/PUT/DELETE /availability` | SCR-V02 |
| `POST /cases/:id/letters` · `PATCH /letters/:id` · `POST /letters/:id/approve` | SCR-A04 Letters tab, MOD-10 |
| `GET /notifications` · `POST /notifications/:id/read` · `GET /notifications/since` | SCR-A03, notification bell |
| `GET /reports/case-volume` · `/resolution-time` · `/outcomes` · `/utilisation` (all with `Accept: text/csv` variant) | SCR-D01, SCR-D04, SCR-S01 (utilisation) |

### 5.2 By WebSocket event (Architecture §7.4)

Handled by a single table-driven handler in `src/socket/` (per Architecture §8.3). Screen impact:

| WS event | Effect on cache | Affected screens |
|---|---|---|
| `case:state_changed` | invalidate `['case', id]`, `['cases']` (any filter) | SCR-A04, SCR-C01, SCR-V01, SCR-S01, SCR-S04 |
| `message:new` | append into `['messages', caseId]` (no refetch) | SCR-A04 Messages tab |
| `document:uploaded` | invalidate `['documents', caseId]` | SCR-A04 Documents tab |
| `notification:new` | prepend to `['notifications']`, bump bell badge | Notification bell (all screens), SCR-A03 |
| `appointment:reminder` | toast + invalidate `['appointments', caseId]` | All screens (toast), SCR-A04 Appointments |
| `ai:fallback` | flip feature-scoped UI to manual mode | SCR-C02, SCR-A04 (banner + affected tab) |

---

## 6. Screen ↔ Case-Status Interaction Matrix

Different case states surface different actions in the workspace header (SCR-A04). This matrix is the source of truth for what button to render when.

| Case status | Citizen sees | Volunteer (assigned) sees | Supervisor (in scope) sees |
|---|---|---|---|
| `NEW` | Status: "Received — routing your case" (or fallback message if classifier fell back). No actions. | Not visible (not yet TRIAGED). | "Manually triage" action (→ set domain + urgency + move to TRIAGED). |
| `TRIAGED` | Status: "Waiting for a volunteer" · domain + urgency shown. | "Claim" button (or grey if at capacity). | "Assign to volunteer" (→ MOD-09). |
| `ASSIGNED` | Status: "Assigned to [volunteer]" · counterparty visible. | "Start work" (transitions to IN_PROGRESS via first message/note/letter action). "Release" secondary. | "Reassign" (→ MOD-09). |
| `IN_PROGRESS` | Status: "In progress." · unread counts. | "Awaiting citizen" · "Submit outcome" · "Release." | "Reassign" · "Force close" (rare). |
| `AWAITING_CITIZEN` | Status: "Your volunteer is waiting on you." · prominent "What's needed" note. | "Back to in-progress" (also fires automatically on citizen action, PRD §4.2). | Same as IN_PROGRESS. |
| `RESOLVED` | Status: "Resolved." · outcome visible in Timeline. | Read-only. | "Reopen" [v1.1]. |
| `CLOSED` | Status: "Closed." · reason visible. | Read-only. | "Restore" [Admin only, v1.1, FR-034/§4.2]. |

Admin sees all Supervisor actions plus Admin-only ones (role change on people, restore on closed cases). Every admin action on cases is audit-logged (PRD §3.1).

---

## 7. Cross-Cutting Patterns

### 7.1 Route protection

- `<RoleGuard roles={[...]}>` wraps every non-public route. Unauthenticated → `/login?next=<current>`. Authenticated wrong role → SCR-P07 (matches API 404 semantic).
- Silent refresh on app boot: before rendering, root component calls `POST /auth/refresh`. If it succeeds, `authStore` is hydrated and root redirects to role dashboard. If it fails, root renders `/login`.

### 7.2 Session lifecycle

- Access token lives **only** in `authStore` (Zustand, no persist) — memory only (NFR-S01). A page reload triggers silent refresh (§7.1); no local storage of tokens ever.
- On 401 `TOKEN_EXPIRED` from any API call: single-flight refresh (axios interceptor per Architecture §8.4), retry original once; refresh failure → clear `authStore` → redirect `/login`.
- On password change (MOD-16) or reset (SCR-P05): all sessions revoked server-side; on the next request the client hits 401 → refresh fails → redirect `/login`.

### 7.3 Status badges (single source of truth for visual grammar)

Two badge families the design doc will style, defined here as content:

**Case status badges** — one per status enum value:
`NEW` · `TRIAGED` · `ASSIGNED` · `IN_PROGRESS` · `AWAITING_CITIZEN` · `RESOLVED` · `CLOSED`.
Every badge has (a) a colour token, (b) an accessible label, (c) an optional icon. Colour and icon are the design doc's job; the label vocabulary is fixed here.

**Urgency badges:** `low` / `medium` / `high` — high must be visually distinguishable at ≥3:1 contrast against neighbouring badges (WCAG NFR §8.3).

**AI-status pill:** appears in the case header right rail (staff view only) reflecting the classifier's state — `AI-triaged (confidence X%)` · `Needs supervisor review` · `AI unavailable` (fallback). Never shown to citizens.

### 7.4 Offline & reconnect

- The global status bar renders a banner when `socketStore.status ∈ {'disconnected', 'reconnecting'}` or `navigator.onLine === false`. Copy: "You're offline — reconnecting…" while reconnecting; "You're offline" if `navigator.onLine === false`.
- Backoff schedule per Architecture §7.4: 1s → 2s → 4s → 8s → 16s → 30s cap.
- On reconnect: re-subscribe to the currently-open `case:<id>` room and issue `GET /notifications/since?ts=<lastSeen>` + `GET /cases/:id/messages/since?ts=<lastSeen>` (FR-084).
- Optimistic UI (messages, letter saves): keep an operation queue in `uiStore`; on WS reconnect + server reject, roll back and toast "Couldn't send — retry?"

### 7.5 Notifications (bell + centre)

- **Bell dropdown** — appears in the top bar on every authenticated screen. Shows the 10 most recent notifications; unread ones styled distinctly. Clicking a notification: (a) mark read (`POST /notifications/:id/read`), (b) deep-link to the source resource, (c) close dropdown.
- **Notification centre** (SCR-A03) — full-page equivalent for browsing history and bulk-marking.
- **Toasts** are ephemeral and *addition* to notifications, not a replacement — the persisted notification always exists as evidence in the centre even if the toast times out.

### 7.6 AI fallback UX (binding — mirrors PRD §6.6)

Every AI-touched surface follows this exact table. Deviations are bugs, not preferences.

| AI feature | Normal | Fallback |
|---|---|---|
| **Classifier** (SCR-C02, and SCR-A04 header for staff) | Citizen sees a brief "Routing your case…" state, then TRIAGED status. | Citizen sees the domain dropdown appear with copy: "AI classifier is currently unavailable — please choose the legal area that best matches your problem." Staff see AI-status pill "AI unavailable — needs manual triage." |
| **Document summariser** (SCR-A04 Documents tab) | Volunteer + citizen see the summary bullets under document preview. | **Volunteer only** sees "Summary not available — please review the document manually." **Citizen sees nothing** about the failure. |
| **Letter draft** (SCR-A04 Letters tab, editor) | "Draft with AI" populates the editor with the six sections. | Button disabled with tooltip explaining; editor is still openable and pre-scaffolded with the six section headings so manual authoring is a straight path. Citizen unaffected. |
| **Outcome predictor** [v1.1] | Volunteer + supervisor see a "similar past cases" card. | Card is absent — no error, no message. |

Critical rule from PRD §6.6 / FR-063: **fallback is HTTP 200 and never surfaces as an error to the user**. The `ai:fallback` WS event lets any open screen switch mode without polling.

### 7.7 Accessibility (baseline; details in Design doc)

- Every interactive element keyboard-reachable in DOM order.
- Focus visible at all times; no `outline: none` without a designed replacement.
- Case-state timeline in SCR-A04 is an ordered list, not a purely visual timeline.
- Form errors announced via `aria-live="polite"`.
- Colour contrast ≥4.5:1 body / ≥3:1 UI (design doc enforces at token level).
- `prefers-reduced-motion` respected on all transitions.
- `<html lang="en">` set globally.

### 7.8 Responsive breakpoints (chosen here — Architecture silent)

Given the source brief says tablet-usable (PRD §9 out-of-scope for native mobile), the app targets tablet-and-up. Breakpoints (Tailwind default names are fine; concrete pixel targets):

| Breakpoint | Width | Layout impact |
|---|---|---|
| `sm` | <768 | Single-column; case workspace right rail collapses under the tabs; primary nav collapses to a sidebar or hamburger [OQ-09]. |
| `md` | 768–1023 | Two-column dashboard layouts stack; workspace right rail collapses. |
| `lg` | 1024–1279 | Full workspace with right rail visible. |
| `xl` | ≥1280 | Wider content areas; tables gain more visible columns. |

Sub-`sm` (phone) is best-effort but not a primary target for MVP.

---

## 8. URL Query & Deep-Link Contract

For any surface a notification, email, or WS event can deep-link into, the URL must be reproducible:

- `/cases/:id` — deep-linkable; default tab is Timeline. `?tab=messages|documents|appointments|letters|audit` selects a tab.
- `/cases?filter=needs_triage|pending_outcome` — supervisor operational presets.
- `/cases?status=…&domain=…&city=…&urgency=…&page=…` — general filters (SCR-S04).
- `/reports?tab=case-volume|resolution-time|outcomes|utilisation&from=…&to=…&groupBy=…` — reports.
- `/notifications?filter=unread` — notification centre preset.

Notifications deep-link to the *specific tab that's relevant to the event* — e.g. `message:new` → `/cases/:id?tab=messages`.

---

## 9. Traceability Matrix

Every screen back to a PRD requirement or user journey. If a row has no FR, the source is a persona journey (§3.2 PRD) — noted.

| Screen | Traces to |
|---|---|
| SCR-P01 Login | FR-003, FR-010, FR-011 |
| SCR-P02 Register (C) | FR-001, FR-013 |
| SCR-P03 Verify Email | FR-006 |
| SCR-P04/P05 Reset password | FR-007, FR-012 |
| SCR-P06 Accept invite (V) | FR-002 |
| SCR-P07 Not Found | FR-009 (no-existence-leak) |
| SCR-P08 Volunteer self-application | FR-002b |
| SCR-M01..M05 Marketing site | PRD §3.4a |
| SCR-S05 Volunteer applications queue | FR-002b |
| SCR-A01 Root redirect | RBAC §3.3 |
| SCR-A02 Profile | FR-001 profile fields, FR-007 change pw |
| SCR-A03 Notification centre | FR-080, FR-081 |
| SCR-A04 Case workspace | FR-022, FR-040..044, FR-050..059, FR-062, FR-090..094, FR-120; Sarah persona journey |
| SCR-C01 Citizen dashboard | FR-021; Sarah persona |
| SCR-C02 New case | FR-020, FR-060, PRD §6.6 fallback |
| SCR-V01 Volunteer dashboard | FR-023, FR-030; Marcus persona |
| SCR-V02 Availability | FR-090 |
| SCR-S01 Supervisor dashboard | FR-024, FR-028, FR-030, FR-031 [v1.1]; Priya persona |
| SCR-S02 Volunteers | FR-030, FR-110 |
| SCR-S03 Volunteer detail | FR-030 |
| SCR-S04 Cases table (+ presets) | FR-024, FR-028, FR-060 fallback, §4.2 |
| SCR-D01 Admin dashboard | FR-100, FR-102, FR-103, FR-104, FR-105; David persona |
| SCR-D02 Users | FR-110 |
| SCR-D03 User detail | FR-110, FR-122 |
| SCR-D04 Reports | FR-100..104 |
| SCR-D05 System config | FR-112 [v1.1] |
| Modals MOD-01..17 | see per-modal FR notes in §3.7 |
| Global nav / bell | FR-080, FR-081 |
| Offline banner + reconnect flow | FR-084, PRD §8.5 |
| AI fallback UX rules | FR-063, PRD §6.6 |
| Route 404 semantics | FR-009 |

---

## 10. Open Questions (upstream is silent)

These are called out here rather than invented. Each is either non-blocking for build (a placeholder works) or needs a decision before frontend work touches that surface.

| ID | Question | Blocking? | Suggested default (if unblocked) |
|---|---|---|---|
| OQ-01 | Real city names for the three configured cities (inherited from Arch OQ-01). | No | Placeholders `City A / City B / City C`. |
| OQ-02 | Where does the notification bell live on tablet width — top bar or docked? | No | Top bar (matches desktop; tablet portrait is wide enough). |
| OQ-03 | Are internal notes and citizen-visible messages in **one thread** (with visual differentiation) or **two separate threads** in the Messages tab? | **Yes** — affects data-fetch shape and information architecture for volunteers. | One thread with a persistent visual distinction (PRD §4.4 Messaging implies one thread; leaning this way but confirm). |
| OQ-04 | Notification-bell interaction: dropdown-panel (chosen here) vs. slide-in drawer vs. link-to-page-only. | No | Dropdown-panel with "See all" → SCR-A03. |
| OQ-05 | Is there an endpoint like `GET /invite/:token/preview` for showing the invited email + assigned scope on SCR-P06 before the user creates the account? Architecture §7.3 doesn't list one. | **Yes** — otherwise SCR-P06 has to submit blind, which is a poor experience and makes error handling on expired tokens hard. | Add `GET /auth/invite/:token` returning `{email, domains, city, expiresAt}`. |
| OQ-06 | Message length hard limit? PRD is silent. | No | 5,000 chars soft, no hard cap client-side; server-side DTO decides. |
| OQ-07 | Consent copy on new case submission — PRD doesn't specify wording. Legal-safety review needed. | Yes for demo | Placeholder wording ok for course demo; production would need real review. |
| OQ-08 | Exact query-parameter names on `GET /cases` for scoping and filter presets (`?status=`, `?filter=`, `?assignedVolunteerId=me`) — Architecture §7.3 names the endpoint but not the full parameter set. | **Yes** — frontend needs stable param names. | Match what Claude Code implements in the CasesController; freeze here after implementation of the auth+cases vertical slice. |
| OQ-09 | Sub-`sm` (mobile phone) — supported or explicitly out of scope? Source brief says tablet-usable. | No | Mobile is best-effort, not a target. Primary nav collapses to a hamburger below `sm`. |
| OQ-10 | Manual-triage submission form (supervisor-side) — Architecture §5.6 describes the async classifier but doesn't specify a manual-triage endpoint shape. Which endpoint does a supervisor call to manually set `domain + urgency` and transition NEW → TRIAGED? | **Yes** — SCR-S04 needs-triage preset needs a target endpoint. | Likely `PATCH /cases/:id/classification` or overload `POST /cases/:id/transition` with a `classification` payload; needs Architect confirmation. |
| OQ-11 | Copy tone/voice for user-facing text (empty states, error messages, notification labels). Design-adjacent but affects the IA copy above. | No | Plain, direct, warm. Design doc will formalise. |
| OQ-12 | Do we surface the AI-status pill to volunteers on cases that are NOT theirs, or only assigned cases? Privacy-adjacent choice — a supervisor might want to see it on any case in scope. | No | Show to any staff member with case access; hide from citizens. |

---

## 11. What's NOT in this document (deliberately)

- **Visual design** — colour palette, typography, spacing scale, component visual language, motion, icon set, illustration approach. Owned by the next artifact.
- **Component API shapes** — prop signatures, event handlers. Owned by the design doc + implementation.
- **Copy** — exact microcopy for every button, empty state, and error message. The IA freezes semantic labels (e.g. "Approve & Send"); tone-of-voice and final wording belong in the design doc.
- **State management internals** — Zustand store shapes, TanStack Query cache configuration. Owned by Architecture §8.2/8.3 and implementation.
- **Test cases** — will be derived from FRs during implementation.

---

## 12. Change Log

| Version | Date | Change |
|---|---|---|
| 1.0 | 2026-07-12 | Initial IA — role-scoped sitemaps, ~25 screens + ~17 modals, per-screen data deps mapped to Architecture §7 API and §7.4 WS contract, cross-cutting patterns (nav, session, offline, fallback), traceability to PRD, 12 open questions flagged. |
| 1.1 | 2026-07-14 | Updated to match the as-built frontend: corrected §1.3, which wrongly claimed "only auth flows are public" — added the public marketing/landing site (SCR-M01..M05, `/`, `/about`, `/volunteer`, `/resources`, `/crisis`) and the volunteer self-application screen (SCR-P08, `/register-volunteer`, FR-002b). Added the supervisor/admin applications-review queue (SCR-S05, `/applications`) and its approve/reject modal (MOD-18). Both volunteer onboarding paths — invite-token (SCR-P06) and self-apply (SCR-P08) — now coexist in the sitemaps rather than the v1.0 assumption of invite-only. Updated data-dependency index and traceability matrix accordingly. |

*End of Information Architecture v1.1. Companion: Visual Design & Component Specification (updated in the same pass).*
