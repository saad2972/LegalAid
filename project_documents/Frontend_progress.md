# LegalAid Frontend — Progress Log

This file tracks what has been built on the frontend, in plain English. The backend (`apps/api`) isn't finished yet, so the frontend runs on its own using realistic fake data (MSW mocks) that mimics the real API.

Two decisions apply to the whole frontend (agreed with the team, not yet reflected in the older spec documents):

1. **No email verification.** No `/verify-email` page, no "check your inbox" step, no related error handling anywhere.
2. **No Docker.** The app only needs its own dev server — it talks to the API over plain HTTP/WebSocket on `localhost:3000`, and file uploads are treated as going to local disk, not cloud storage.

Also followed everywhere: strict TypeScript (no `any` type anywhere), every network call goes through one shared axios client (no scattered `fetch()` calls), no inline styles (Tailwind design tokens only), and login tokens are kept in memory only — never `localStorage` or `sessionStorage`.

---

## Phase 1 — Project Scaffold

### What's done
- Created `apps/web`, the React + Vite + TypeScript frontend package inside the monorepo.
- Tailwind set up with the project's design tokens (colours, spacing) instead of raw values.
- Global CSS, image/asset handling, and environment variable files (`.env.example`) put in place.
- State management wired up with Zustand: separate stores for login info, general UI state (sidebar open/closed, etc.), and live-connection status.
- One shared axios client created for all API calls, with automatic login-token attachment and automatic token refresh when it expires.
- Confirmed the app boots and shows a blank working page before any real features were added.

### Notes
- Left out anything related to email verification and Docker/cloud file storage, per the team's decision above.

---

## Phase 2 — Shared Component Library

### What's done
- Built all 27 shared UI building blocks used across the whole app: buttons, inputs, modals, dropdown menus, tabs, tooltips, toasts/notifications, badges, cards, tables, and more.
- Used Radix UI (a toolkit for accessible interactive components) for the trickier ones — dialogs, dropdown menus, tabs, tooltips — and plain styled HTML for the rest.
- Every component follows the same design rules: Tailwind tokens only, consistent spacing/sizing, and built to work with a keyboard and screen reader from the start.

### Notes
- This library is the single source of truth for how every screen looks — no one-off custom buttons or inputs anywhere else in the app.

---

## Phase 3 — Routing & Login

### What's done
- Built the full page-routing setup using React Router: every screen in the app now has a real address, loaded on demand (not all at once) to keep the app fast.
- Built the login, registration, and password-reset pages.
- Built `RoleGuard` — a wrapper that checks "is this person logged in, and are they allowed to see this page?" before showing any protected screen. Wrong role → a normal "not found" page (not a "forbidden" message, so people can't tell what exists that they're not allowed to see). Not logged in → sent to the login page.
- Built the shared app frame (`AppShell`) — the sidebar, top bar, and page layout that wraps every logged-in screen.
- All forms use standard React form submission (typing and pressing Enter/clicking submit both work normally), not custom click-only handlers.

### Notes
- No email-verification page or related logic anywhere, per the team's decision.
- Wrong-role access shows a "not found" page, matching the same security-through-obscurity rule the backend uses.

---

## Phase 4 — Feature Pages (using fake data)

### What's done
- Built every real feature screen in the app, all working against realistic mock data since the real backend isn't ready yet:
  - Citizen dashboard and case submission.
  - The case workspace — a 5-tab view per case (details/timeline, messages, documents, appointments, letters).
  - Volunteer case queue and claiming/assignment flows.
  - Supervisor and admin views, including charts and reports.
  - Messaging, document upload display, appointment booking, advisory letters, notifications.
- Every feature has its own set of API-call functions and data-fetching hooks (using TanStack Query), so pages stay simple and just ask for data.
- Set up MSW (Mock Service Worker) to intercept every network call the app makes and answer with realistic fake data — logins, cases, messages, documents, everything — so the whole app is fully clickable and demoable without the backend running.
- Wired up live updates: a socket.io connection listens for real-time events (new message, case status changed, document uploaded, new notification, etc.) and automatically refreshes the right piece of data on screen when one arrives.
- Admin reports page uses charts (via Recharts) with a proper, accessible colour scheme — colours mean the same thing every time, and nothing relies on colour alone to convey meaning.

### Notes
- Because the real backend doesn't exist yet, every feature here is provably correct against the *mock* data only. Once `apps/api` is ready, the mock layer gets swapped out and real integration testing happens.

---

## Phase 5 — Final Hardening Pass

### What's done
- **Cleaned up small utilities:**
  - One shared place for formatting dates/times (`utils/dates.ts`) — replaces six different files that were each doing their own date formatting slightly differently.
  - One shared place for reading error messages back from the API (`utils/errors.ts`).
  - Upgraded the existing class-name helper (`lib/cn.ts`) to properly resolve conflicting Tailwind classes instead of just joining strings — fixed in place so the 29 files already using it didn't need to change.
- **Accessibility audit:** checked every one of the 27 shared components for four things — does every clickable element have a readable name for screen readers, does every element show a visible focus outline when tabbed to, are form labels properly linked to their inputs, and does loading/async feedback get announced to screen readers. Found and fixed four real issues (a missing pressed-state on a toggle, a missing focus ring, a tooltip that wouldn't reach keyboard users, and an unannounced "sending..." message).
- **Automated tests set up from scratch** (there were none before): test runner (Vitest) and a fake browser environment (jsdom) configured, with the same mock API layer reused inside tests so tests and the running app behave identically. Five test files, 20 tests total, all passing:
  - Login tokens really do stay in memory only, never touch browser storage.
  - The page-access guard correctly redirects/blocks/allows based on login state and role.
  - The automatic token-refresh logic works, including handling multiple failed requests at once without triggering multiple refreshes.
  - Every case-status badge shows the correct label and colour.
  - The "you're offline" banner shows and hides correctly in every combination of internet status and live-connection status.
- **Found and fixed one real bug** while writing tests: the fake login-refresh logic had an accidental "always succeed" condition, meaning the "what happens if refresh fails" path could never actually be tested or trigger. Fixed so it behaves like a real server would.
- **Wrote the project README** for `apps/web` — setup steps, how to run it, the mock login accounts (log in with any email ending in `@citizen.test`, `@volunteer.test`, `@supervisor.test`, or `@admin.test`, any password), how to run tests, and the folder structure.
- **Final check, all passing:** full type-check (zero errors), full test suite (20/20 passing), and a full production build (succeeds, no errors) — plus confirmed there are zero uses of the `any` type anywhere in the codebase.

---

## Phase 6 — Public Marketing Pages, Volunteer Application Flow, Resources & Crisis

### What's done
- **New public site, separate from the logged-in app:** built a `PublicLayout` (nav bar + footer, no sidebar) used only by the new unauthenticated pages, kept entirely separate from the authenticated `AppShell`. No auth check runs on these routes.
- **Home page (`/`):** hero section with the headline "Bridging the Justice Gap with AI-Assisted Legal Aid." and a primary call-to-action; a working 3-step eligibility checker embedded right on the page (income question → danger question → city picker), a 4-card grid linking to Resources by legal area, and a volunteer recruitment banner. All of this runs client-side with no backend calls except the final "continue" step, which goes to registration.
  - If someone says they might be in physical danger or describes a criminal matter, they're sent straight to the Crisis page — no back-and-forth, safety first.
  - If someone says their income is too high for free aid, they see a plain "you may not qualify" notice but are never blocked from continuing anyway.
  - Already-logged-in users hitting `/` are redirected straight to their dashboard, so the marketing site never gets in the way of returning staff/citizens.
- **About page (`/about`):** mission statement, a 3-step "how it works" visual (Describe → Connect & Upload → Receive Advice), and a scope/expectations notice clarifying this is volunteer support, not a full-service law firm.
- **Volunteer hub page (`/volunteer`):** pitch for volunteering, a callout explaining the AI-assisted letter drafting (with the same "a human always approves before anything is sent" rule enforced elsewhere in the app), and an explanation that every application is checked by a Supervisor before the account goes live.
- **Volunteer application flow:**
  - A public application form (`/register-volunteer`) — name, bar/registration number, email, legal specialty, password. Submitting does **not** log the person in (unlike citizen registration) — it just shows "a supervisor will review your application" and stops there.
  - Trying to apply with an email that's already in use (whether as an existing account or an existing pending application) shows a clear in-form error instead of a generic failure.
  - A new staff-only screen (`/applications`, Supervisor and Admin only) lists everyone waiting for review, with one-click Approve/Reject actions, each behind a confirmation popup (approving activates a real volunteer account; rejecting requires them to reapply). Added "Applications" to the Supervisor and Admin side navigation.
  - Built the matching data-fetching layer (list/approve/reject) the same way every other feature in the app does it, plus realistic fake data so this is fully clickable without the real backend.
- **Resources & FAQ page (`/resources`):** filterable by legal area (Tenancy/Family/Employment/Immigration), with 12 placeholder question-and-answer entries (3 per area) clearly marked in the code as placeholder content to be swapped for reviewed legal copy later. Ends with a "can't find your answer? submit a case" prompt.
- **Crisis page (`/crisis`):** a clear danger warning plus a list of emergency contacts (police, domestic violence hotline, suicide prevention line, public defender) with placeholder phone numbers marked for replacement. Deliberately has **no** links to registration or login anywhere on the page or in the surrounding navigation, and the site header's normal nav/CTA buttons are hidden on this one page — matching the original safety-first brief.
- **Footer** on every public page now links to About, Resources, Crisis Help, a Privacy Policy popup (placeholder legal text), and "Staff Portal" (→ login).
- Built a small reusable FAQ-style expand/collapse component from scratch (no extra package added, since the project didn't already have one) — it's now part of the shared component library for future use.
- Verified everything by actually running the app in a browser: clicked through the eligibility checker's every branch (income-no notice, danger hard-stop to Crisis, successful hand-off to registration with the picked city carried along), submitted a volunteer application successfully, and confirmed the duplicate-email error shows correctly against a seeded test account.

### Notes
- Kept strictly to the frontend, per the task scope — no backend or database work.
- Reused the existing shared component library throughout (buttons, cards, selects, alerts, modals) — no one-off styling.
- The registration page now recognises an optional `?city=` link parameter (passed from the eligibility checker) and shows a short confirmation banner; there's no actual "city" field on the citizen sign-up form itself since city belongs to the case, not the account, so the city gets captured properly on the "submit a new problem" form right after sign-up instead.

---

## Phase 7 — Bug Fixes: Header Routing, Crisis Page Safety, Imagery, Animation, Dashboard Layout

### What's done
- **Fixed "Get Legal Help Now" going nowhere:** the button previously linked to a page that was never built (`/eligibility-check`). It now correctly scrolls straight to the working eligibility checker that already lives on the home page — from any page on the public site, clicking it takes you to the home page and smoothly scrolls down to the checker, ready to answer the first question.
- **Fixed the Crisis page losing its header:** clicking "Crisis Help" in the footer used to strip out the entire top bar — no logo, no way home, nothing. The logo and a way back to Home now always stay visible on the Crisis page. The normal marketing nav links and the "Get Legal Help Now" / "Staff Portal" buttons are still intentionally hidden here (so a stressed visitor isn't pulled back into marketing content), but getting home is never blocked.
- **Added a "Quick Exit" safety button:** a highly visible red button in the top-right of the Crisis page only, labelled "Quick Exit (ESC)". Clicking it — or simply pressing the Escape key anywhere on the page — immediately leaves the site for google.com, with no confirmation step, so someone who needs to leave quickly and quietly can.
- **Added real photography to every public marketing page** (Home, About, Volunteer, Resources) — one relevant, licensed stock photo per page (people reviewing documents, a community advice session, volunteers collaborating, a legal reference library), each with proper alt text for screen readers, following the same typed image-config pattern already used elsewhere in the app (`assets/images.ts`) so there's one single place that owns every image URL.
- **Added subtle scroll animations** across all four public pages: sections gently fade and slide into place the first time they scroll into view (each card/section reveals in a light stagger rather than all at once), and cards/buttons get a soft lift/scale on hover. Built as one small reusable `Reveal` component so any future page can opt in with a single wrapper. Everything respects "reduce motion" system settings — those users see the content appear instantly with no animation, per existing accessibility rules already followed elsewhere in the app.
- **Fixed the dashboard sidebar scrolling away:** previously, scrolling down a long page (like a long case list) would scroll the sidebar and top bar right along with it. The dashboard frame is now a strict three-part layout: the sidebar is locked in place, the top bar is locked in place, and only the actual page content underneath scrolls — exactly like most modern dashboard apps behave.
- **Moved the page title into the fixed top bar:** page titles like "My cases" used to sit inside the scrolling content area, so they'd disappear off-screen the moment you scrolled down. The title now lives permanently in the top bar next to the notification bell, so you always know what screen you're on no matter how far you've scrolled. This was done without touching any individual page's code — the shared `PageHeader` building block (used by all 9 dashboard-style screens) now quietly "teleports" its title into the fixed top bar instead of rendering in place, so every screen that already used it picked up the fix automatically.
- Verified all of the above by actually running the app in a browser: confirmed the Crisis page keeps its logo/Home link and the Quick Exit button, confirmed both clicking Quick Exit and pressing Escape leave the site, confirmed "Get Legal Help Now" correctly lands on the eligibility checker from another page, and confirmed that scrolling the dashboard's content area leaves the sidebar and top bar completely still (checked their on-screen position before and after scrolling — unchanged).

### Notes
- Kept strictly to the frontend, per the task's instruction — no backend, API, or database changes.
- No new animation library was added — the existing Tailwind animation setup plus a small custom scroll-into-view hook was enough, keeping the app's dependency footprint the same.
- The "Quick Exit" destination (google.com) and behaviour (instant navigation, keyboard shortcut) follows the common real-world pattern used by domestic-violence and crisis-support sites.

---

## Where things stand

The frontend is feature-complete and fully clickable end-to-end, running entirely on mock data. Every screen from the spec exists: the public marketing site (now with imagery and polished animation), login/registration, citizen/volunteer/supervisor/admin views, the full case workspace, messaging, documents, appointments, letters, notifications, admin reports, and the volunteer application/approval flow. The dashboard layout now matches standard modern app conventions — fixed sidebar, fixed top bar with the page title, independently scrolling content — and the Crisis page has a proper safety-first layout with a working Quick Exit.

**What's left:** connect the frontend to the real `apps/api` backend once it's far enough along, swapping out the MSW mock layer for real requests. No frontend feature work is currently blocking this — it's an integration step, not new screens.
