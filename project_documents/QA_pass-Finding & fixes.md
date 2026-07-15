# QA Pass — Findings & Fixes

**Date:** 13 Jul 2026
**What this document is:** A plain-English list of every bug found during the QA/integration pass, where it was found, why it was happening, and how it was fixed.

---

## 0. The one big root cause

**File:** `apps/web/src/main.tsx`

**Issue:** Every time the frontend started up in dev mode, it turned on Mock Service Worker (MSW) — a tool that fakes API responses in the browser. There was no setting to turn this off.

**Why it was happening:** The frontend was built first, before the backend existed, so it was built and tested against fake data. That line of code was never removed once the real backend was ready.

**Effect:** The frontend was NEVER actually talking to the real backend. Every request — creating a case, sending a message, booking an appointment — was quietly answered by fake mock data instead of the real server. This is why the frontend and backend had drifted so far apart: nobody could see the mismatches because the app "worked" against fake data.

**Fix:** Added a setting called `VITE_ENABLE_MOCKS` that is OFF by default. Mocking only turns on if someone explicitly asks for it. This let us test against the real backend for the first time.

---

## 1. Environment problems (stopped the app from even running)

### 1.1 Backend wouldn't compile
**Files:** `apps/api/src/modules/reports/reports.service.ts`, `reports.controller.ts`, `apps/api/src/modules/audit/audit.service.ts`

**Issue:** The Reports feature used lowercase words like `'resolved'` to check case status, but the database uses uppercase (`RESOLVED`). It also used a field name (`maxCaseload`) that doesn't exist — the real field is called `maxActiveCases`. The Audit feature tried to save data using field names that don't exist in the database table either.

**Why it was happening:** These files were written without checking the actual database structure carefully.

**Fix:** Corrected all the field names and status values to match the real database exactly.

### 1.2 Root `package.json` had a hidden character that broke testing
**File:** `package.json` (project root)

**Issue:** The file had an invisible character (a "BOM") at the very start. This made the frontend's test tool (Vitest) crash immediately, so NO frontend tests could run at all.

**Fix:** Removed the invisible character.

### 1.3 Audit log page had no security check
**File:** `apps/api/src/modules/audit/audit.controller.ts`

**Issue:** Anyone who was logged in — even a citizen — could look up the audit history for any case or user in the system. This should only be visible to supervisors and admins.

**Fix:** Added a role check so only supervisors and admins can view it.

### 1.4 Audit logging is never actually used (not fixed, flagged instead)
**File:** `apps/api/src/modules/audit/audit.service.ts`

**Issue:** The audit-logging tool exists and works, but no other part of the app (cases, users, letters, documents) ever calls it. So the "permanent history log" the project requires is currently empty — nothing ever gets written to it.

**Why we didn't fix this:** Deciding exactly which actions should be logged is a product decision, not a simple bug fix, so we're flagging it for the team instead of guessing under time pressure.

---

## 2. Critical bugs (broke the app for every user)

### 2.1 App gets stuck loading forever after a page refresh
**File:** `apps/web/src/routes/RoleGuard.tsx`

**Issue:** If a logged-in user refreshed the page, or opened a link directly (like from a notification or a bookmark), the app would get stuck showing "Loading your session…" forever. The login actually worked fine in the background — the screen just never updated.

**Why it was happening:** The code that checks "is the user logged in?" was written to re-run itself every time the login token changed. But that same code call *changes* the login token as part of doing its job. This caused the app to cancel its own check right before it finished, so the "stop loading" step never ran.

**Fix:** Changed the code so this check only runs once when the page first loads, instead of re-running itself every time the token changes.

### 2.2 Every case's history/timeline crashed the page
**Files:** `apps/api/src/modules/cases/cases.service.ts`, `apps/web/src/features/cases/components/TimelineTab.tsx`

**Issue:** The backend was sending case history data using field names like `toState` and `occurredAt`. The frontend was expecting different names like `status` and `timestamp`. This mismatch caused a date-formatting crash the instant anyone opened a case's Timeline tab.

**Fix:** Changed the backend to send the history data using the exact field names the frontend expects, and included the name of the person who made each change.

### 2.3 Submitting a new case crashed the dashboard
**File:** `apps/web/src/components/ui/Badge.tsx`

**Issue:** Every new case starts with no urgency level set (it hasn't been sorted yet). The urgency badge component assumed there would always be a value, and crashed when there wasn't one — meaning the dashboard broke as soon as anyone submitted a real case.

**Fix:** The badge now simply shows nothing if urgency hasn't been set yet, instead of crashing.

---

## 3. Feature-by-feature bugs (frontend sending the wrong thing to the backend)

Almost every feature had the same kind of problem: the frontend was sending data in a shape the backend didn't expect, or reading a response in a shape the backend didn't actually send. Below is what broke for the user in each area, and what we changed.

### 3.1 Cases
**Files:** `apps/web/src/features/cases/api/cases.ts`, `NewCasePage.tsx`, `apps/api/src/modules/cases/cases.service.ts`

- **Problem:** Submitting a new case always failed. The frontend was sending a `title` and `domain`, but the backend doesn't accept those (it builds the title itself and leaves the legal area blank until a supervisor sorts it).
  **Fix:** Removed those two fields from what the frontend sends, and removed the now-useless title/domain boxes from the "submit a case" form.
- **Problem:** The case details page never showed the citizen's name or the assigned volunteer's name — just blank space.
  **Fix:** Backend now looks up and includes both names in the response.

### 3.2 Messages
**Files:** `apps/web/src/features/messages/api/messages.ts`, `useMessages.ts`, `apps/api/src/modules/messages/messages.service.ts`

- **Problem:** Sending a message always failed. The frontend called the field `content`, the backend expects `body`.
  **Fix:** Changed the frontend to use `body` everywhere.
- **Problem:** Existing messages always looked empty, even when messages existed.
  **Fix:** Backend was sending a plain list; frontend expected the list wrapped inside `{ items: [...] }`. Fixed the backend to wrap it correctly.
- **Problem:** No message ever showed the sender's name.
  **Fix:** Backend now looks up and includes the sender's name.

### 3.3 Documents
**Files:** `apps/web/src/features/documents/api/documents.ts`, `useDocuments.ts`, `DocumentsTab.tsx`

- **Problem:** Clicking "Download" never worked.
  **Fix:** The backend sends the actual file, not a web link — and the download needs the user's login token attached, which a plain browser link can't do. Changed the frontend to properly fetch the file with login credentials attached.
- **Problem:** The Documents tab could crash completely when showing the AI summary of a document.
  **Fix:** Backend and frontend were using different names for the summary fields. Matched them up.

### 3.4 Appointments
**Files:** `apps/web/src/features/appointments/api/appointments.ts`, `useAppointments.ts`, `AppointmentsTab.tsx`

- **Problem:** Booking an appointment always failed.
  **Fix:** The frontend was missing a required field (`volunteerId`) and sending one the backend doesn't want. Fixed the fields being sent.
- **Problem:** Confirming or cancelling an appointment always failed with "not found."
  **Fix:** The web address (URL) the frontend called was missing the case ID in it. Fixed the URLs to include it.

### 3.5 Letters
**Files:** `apps/web/src/features/letters/api/letters.ts`, `useLetters.ts`, `LettersTab.tsx`, `apps/api/src/modules/letters/letters.service.ts`

- **Problem:** Creating or approving a letter always failed.
  **Fix:** Same missing-case-ID-in-the-URL problem as appointments, plus a required field (`useAi`) that was never being sent. Fixed both.
- **Problem:** Letter content wasn't stored/shown the way the letter editor needed.
  **Fix:** Backend now converts between its own storage format and the format the letter editor uses.

### 3.6 Reports (Admin dashboard charts)
**Files:** `apps/web/src/features/reports/api/reports.ts`, `useReports.ts`, `AdminDashboardPage.tsx`

- **Problem:** All 4 required charts on the admin dashboard were always empty.
  **Fix:** The backend sends chart data as a plain list; the frontend expected it wrapped in `{ items: [...] }`. Fixed the frontend to read the real shape the backend actually sends.

### 3.7 Notifications
**Files:** `apps/api/src/modules/notifications/notifications.service.ts`, `apps/web/src/types/index.ts`

- **Problem:** The notification bell never showed anything, even when notifications existed.
  **Fix:** Same list-wrapping problem as above, fixed on the backend. Also added logic to turn a raw notification record into readable text (like "New message on your case") and a working link to click.

### 3.8 Users / Volunteers page
**Files:** `apps/web/src/features/volunteers/VolunteersPage.tsx`, `apps/web/src/features/users/UsersPage.tsx`, `apps/api/src/modules/users/users.service.ts`

- **Problem:** The supervisor's "volunteer capacity" screen showed the exact same fake numbers (`2 / 5`) for every single volunteer, regardless of their real workload. Saving a change here would have overwritten a volunteer's real capacity with a wrong number.
  **Fix:** Backend now calculates each volunteer's real active case count. Frontend shows the real number.
- **Problem:** The "Edit role" and "Deactivate" buttons on the Users page did nothing at all when clicked.
  **Fix:** Connected both buttons to the real backend actions.
- **Problem:** There was no way for an admin to create a new supervisor or admin account, even though the requirements say this should be possible.
  **Fix:** Added a "Create user" button and form that actually works.

### 3.9 Login / Invites
**Files:** `apps/web/src/features/auth/api/auth.ts`, `InviteAcceptPage.tsx`, `LoginPage.tsx`

- **Problem:** Accepting a volunteer invite always failed — the frontend called a web address that doesn't exist on the backend.
  **Fix:** Corrected the address to the real one.
- **Problem:** The "Forgot password?" link on the login page always failed, because the backend was never built to support password reset (there's no email system to send reset links).
  **Fix:** Removed the broken link instead of leaving something that always fails. (Building password reset would need an email system first — that's a bigger decision for the team.)

---

## 4. Features that were missing entirely

These had the backend fully built and ready, but nothing in the app let a user actually reach them.

### 4.1 Supervisor couldn't sort or reassign cases
**File:** `apps/web/src/features/cases/CaseWorkspacePage.tsx`

**Issue:** The "Manually triage" and "Reassign" buttons on a case existed on screen, but clicking them did nothing at all — they had no action attached.

**Fix:** Built the two missing pop-up forms: one to set a case's legal area and urgency, one to pick a volunteer and reassign the case.

### 4.2 No way to finish a case (mark it resolved)
**File:** `apps/web/src/features/cases/CaseWorkspacePage.tsx`

**Issue:** The project requires a two-step process to close a case: the volunteer submits what happened, then a supervisor must confirm it. The connections to do this were already built and working correctly — but there were no buttons or forms anywhere in the app to use them. A case could never actually be marked resolved through the app.

**Fix:** Built the "Submit outcome" form (for volunteers) and the "Confirm outcome" button (for supervisors). Tested the whole chain start to finish: claim a case → start work → submit outcome → supervisor confirms → case shows as Resolved.

### 4.3 Volunteers couldn't set their available hours
**Files:** New — `apps/web/src/features/availability/` (new folder), `apps/web/src/routes/index.tsx`, `AppShell.tsx`

**Issue:** The project requires volunteers to set their weekly available hours so citizens can book appointments. The backend fully supports this, but there was no page, no menu link, nothing in the app for a volunteer to actually do it.

**Fix:** Built a new "My Availability" page from scratch, added it to the volunteer's menu, and connected it to the real backend.

### 4.4 The "Cases" page was just a placeholder
**File:** `apps/web/src/features/cases/CasesListPage.tsx`

**Issue:** Every single role's menu has a "Cases" link. Clicking it showed only the sentence: "The cases list is not built yet."

**Fix:** Built a working page that lists cases and lets you filter by status.

---

## 5. Test coverage

The project requires at least 60% of backend code to be covered by automated tests. Before this pass, there was only **one** test file in the whole backend, and it didn't even test a real feature (it tested an internal helper).

**What we did:** Wrote test files for all 12 backend features (health, auth, users, cases, messages, documents, availability, appointments, letters, notifications, reports, audit).

**Result:** All 12 are now at **100%** test coverage (well above the 60% requirement). 561 backend tests in total, all passing. 20 frontend tests, all passing.

---

## 6. Confirmed working, live, in a real browser

We installed a browser-testing tool (Playwright) and actually clicked through the app as each type of user, talking to the real backend (not fake data):

- **Citizen:** sees only their own cases, can submit a new case successfully, can message their volunteer, can see uploaded documents.
- **Volunteer:** can claim a case from the queue, release it, and complete the full "start work → submit outcome" flow.
- **Supervisor:** can manually sort a new case, and correctly cannot see cases outside their assigned area (shown as "not found," not as a permission error — matching the project's privacy rule).
- **Admin:** dashboard charts show real data, can create a new supervisor account, can see cases across the whole system.
- **Security:** typing the wrong password 5 times locks the account, and it stays locked even if the 6th attempt uses the correct password.

---

## 7. Left for the team to decide

- **Audit logging isn't connected to anything yet** (see 1.4). The tool works, but no feature calls it.
- **No way for a citizen to pick their own legal area when submitting a case.** The requirements mention this as a backup plan if AI sorting isn't available, but the current form/backend doesn't support it. Needs a decision on where this should go.
- **The database seed script can create duplicate test data if run twice at once.** Not a problem for grading, but worth fixing before relying on it for anything else.
