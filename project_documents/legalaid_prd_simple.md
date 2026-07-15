# LegalAid — Product Requirements Document (Simple Version)

**Version:** 2.1 (updated post-implementation to match what was actually built)
**Date:** 2026-07-14
**Deadline:** 2026-07-14, 23:59
**Companion:** the full PRD (`legalaid_prd.md` v1.1) has the detailed version of every change below

---

## How to read this

- **[NOW]** = build this for Tuesday's deadline.
- **[LATER]** = don't build now, but design the code so it's easy to add later.
- **[FUTURE]** = full enterprise-level feature, just leave room for it, don't build it.

This tiering is what makes the app "upgradable" — you build a lean version now, but nothing you build now blocks you from growing it later.

---

## 1. What We're Building

LegalAid connects citizens who need free legal help with volunteer lawyers. AI does the boring work (sorting requests, summarising documents, drafting letters) so volunteers spend their limited hours on actual legal thinking.

**Client:** Justice Connect, a non-profit in 3 cities. 42 volunteers (4–8 hrs/week each), 5 paid staff, ~500 requests/week.

**Problems this app must fix:**

| Problem | Today | Goal |
|---|---|---|
| Wrong routing | 40% of requests go to the wrong lawyer | Under 10% |
| Messy documents | Sent by email, manually sorted | All documents live in the app |
| Volunteers overloaded on letters | 30% of their time | Under 10%, AI drafts it |
| No outcome tracking | Manual monthly reports | Live dashboard, one-click export |
| Hard-to-understand letters | Inconsistent quality | AI writes plain-language + formal version |

**How we'll know it's working:** AI routes correctly ≥90% of the time. Volunteers actually use ≥70% of their available time. Citizens get a first reply within 24 hours. AI still works (with a manual fallback) even when the AI service is down.

---

## 2. What Similar Apps Do (for inspiration, not copying)

- **Clio / MyCase** (law firm software): everything is organised around "the case" as the center of the screen. We copy this — every screen belongs to a specific case.
- **MyCase**: citizens get a stripped-down view of just their own case. We copy this for our Citizen dashboard.
- **Harvey AI / CoCounsel** (AI legal tools): AI only ever produces a *draft*. A human must approve before anything goes to a client. We copy this rule exactly for our Advisory Letter feature — no AI letter reaches a citizen without a volunteer clicking "Approve."
- **LawHelp.org**: lets people describe their problem in plain words, then routes them automatically. This is our AI Feature 1.

*(Note: this section is based on general knowledge, not live web research, since web search wasn't available while writing this.)*

---

## 3. The Four User Roles

| Role | What they do | What they can see |
|---|---|---|
| **Citizen** | Submits a problem, uploads documents, books appointments, reads their case updates | Only their own case |
| **Volunteer** | Picks up cases, messages citizens, writes notes, drafts letters | Cases assigned to them + open cases in their legal area/city |
| **Supervisor** | Checks volunteer work, reassigns cases, sets how many cases each volunteer can hold | All cases in their city/area |
| **Admin** | Manages all accounts, pulls reports for funders | Everything |

**Login rules:**
- Citizens sign up themselves — no email verification step exists, so the account works right away.
- Volunteers can join **two ways** now:
  1. **Invited** by a Supervisor/Admin (the original plan).
  2. **Apply themselves** — a public "Become a volunteer" page (`/volunteer` → `/register-volunteer`) lets anyone fill out a short application (name, email, bar/license number, legal area, city, password). A Supervisor or Admin then reviews it in a queue and approves or rejects it. Approving is what actually creates their account — before that, nothing exists yet.
- Supervisors/Admins are created only by an Admin.
- Nobody gets an email about any of this (see §9 — email wasn't built). Whoever approves an invite/application has to tell the person directly (Slack, phone call, whatever).

**Security basics:** Login gives a short-lived pass (15 min) + a longer refresh pass (7 days, stored safely, replaced every time it's used). If someone tries to reuse an old refresh pass, we log that person out everywhere (sign of a stolen token).

**Important rule:** if someone tries to open a case that isn't theirs to see, show "not found," not "access denied" — this avoids confirming that the case exists at all.

---

## 3a. The Public Website (added after v1.0)

Before any of the four dashboards above, there's now a small public marketing site anyone can visit without logging in:

- **`/`** — the homepage: a headline, a quick "what kind of problem do you have" checker, cards for each legal area, and a "Become a volunteer" button.
- **`/about`** — about the organisation.
- **`/volunteer`** — the volunteer recruitment page: explains the time commitment and how AI helps, with a button into the application form.
- **`/resources`** — public legal information, browsable by legal area.
- **`/crisis`** — a page for people who need urgent guidance right now, before they've even made an account.

This didn't exist in the original plan — it was added because both citizens looking for help and lawyers thinking about volunteering need somewhere to land before they commit to signing up.

---

## 4. Case Lifecycle (the stages every case goes through)

```
NEW → TRIAGED → ASSIGNED → IN_PROGRESS ⇄ AWAITING_CITIZEN → RESOLVED
                                                            → CLOSED
```

- **NEW** — citizen just submitted it.
- **TRIAGED** — AI (or a human) has sorted it by legal area + urgency.
- **ASSIGNED** — a volunteer has claimed it.
- **IN_PROGRESS** — active work: messages, documents, letters.
- **AWAITING_CITIZEN** — *(added by us, not in the original brief)* — volunteer is waiting on the citizen for something. Needed so our reporting doesn't count "waiting on someone else" as wasted volunteer time.
- **RESOLVED** — done, outcome recorded, confirmed by a supervisor.
- **CLOSED** — dropped, duplicate, or out of scope.

Every move between stages is written to a permanent history log (who did it, when, why) — this log can never be edited or deleted, because it's the proof used for grant reports.

Live updates for who's watching a case are pushed instantly using WebSockets, so a citizen sees their status change the second it happens — no page refresh needed.

**Rules for cases stuck too long:** [LATER] a high-urgency case sitting unclaimed for 2+ hours pings a Supervisor automatically. [LATER] a case waiting 7+ days on a silent citizen auto-closes.

---

## 5. What the App Must Do (Feature List)

### 5.1 Login & Accounts [NOW]
- Citizens register themselves; must verify email before logging in.
- Volunteers only join via invite link.
- Passwords: at least 8 characters, 1 letter + 1 number, not a common password.
- 5 wrong password attempts in 15 minutes → temporary lockout.
- Changing your password logs you out of every device.

### 5.2 Case Management [NOW]
- Citizen submits a case (a short description of their problem).
- AI sorts it into a legal area + urgency (see §7).
- Volunteer can pick it up from the queue, or a Supervisor assigns it directly.
- Volunteer can hand it back to the queue.
- Every stage change is logged (§4).
- Supervisor can reassign a case and set a max caseload per volunteer.
- Volunteer submits an outcome; Supervisor confirms it before the case counts as done.

### 5.3 Messaging [NOW]
- Every message belongs to one case (not a general inbox).
- Volunteers/supervisors can write "internal notes" the citizen never sees.
- Messages appear instantly for everyone watching that case.
- [LATER] read receipts, typing indicators.

### 5.4 Documents [NOW]
- Citizen uploads PDFs or photos (max 10MB) — court letters, ID, contracts.
- We check the file is really what it claims to be (not just trusting the file extension).
- Documents are tagged by type and linked to one case.
- Text is pulled out of the file automatically (PDF text reader, or OCR for photos of paper documents) — **this is required, not optional**, because a phone photo of a court letter is useless to the AI summariser without it.
- If text extraction fails, the document is still saved — it's just flagged "needs manual review" and AI won't try to summarise it.
- Every time someone opens/downloads a document, that's logged.
- Files are stored in a way that could be swapped for cloud storage later without rewriting the app (§9).

### 5.5 Appointments [NOW]
- Volunteers set their weekly available hours.
- Citizens request a slot; app blocks double-bookings automatically.
- Reminders sent 24h and 1h before, via WebSocket/in-app only. Email reminders are not just [LATER] — email wasn't built at all (see §9), so this is [FUTURE] with no target date.

### 5.6 Notifications [NOW]
- Real-time alerts for: new message, new assignment, document uploaded, appointment coming up.
- A notification bell/list showing recent alerts, with read/unread status.
- If someone's connection drops and reconnects, they catch up on what they missed.

### 5.7 Admin Reports [NOW]
- Case counts by legal area, volunteer, and month.
- Average time to resolve a case, by legal area.
- Outcome breakdown: favourable / unfavourable / withdrawn.
- Volunteer workload: cases handled vs. their max capacity.
- Export any report as a CSV file (needed for the grant reports).
- At least 4 different chart types on the dashboard (line, bar, pie, stacked bar).

---

## 6. The Golden Rule for AI

**The React frontend never talks to the AI directly.** Every AI request goes: Frontend → NestJS backend → AI provider. No AI API key is ever visible in frontend code, ever.

**If AI fails for any reason — it's down, too slow, out of budget, or not confident in its answer — the app must keep working.** The person just does that step manually instead. This is graded, not optional, and it's the single most important thing to test properly before the deadline.

---

## 7. The Four AI Features

### AI Feature 1 — Sort incoming requests [NOW, required]
- **Input:** the citizen's free-text description of their problem.
- **Output:** legal area (family / tenancy / employment / immigration / other), urgency (low/medium/high), one-sentence reason.
- High-urgency → Supervisor is pinged immediately.
- **If AI fails:** citizen picks the legal area themselves from a dropdown.

### AI Feature 2 — Summarise documents [NOW, required]
- **Input:** text pulled from an uploaded document.
- **Output:** 3 plain-language bullet points, a list of important dates/deadlines, and a flag if urgent action is needed.
- Shown to both citizen (plain version) and volunteer.
- **If AI fails:** a plain "document received" message is shown; volunteer reviews the document by hand.

### AI Feature 3 — Draft advisory letters [NOW, required]
- **Input:** the volunteer's rough notes from a consultation + the case details.
- **Output:** a formal letter — greeting, summary of the issue, general legal context, recommended next steps, a disclaimer, and a closing.
- **Hard rule:** the volunteer MUST click a separate "Approve & Send" button — a letter never goes out just because AI wrote it. This is logged (who approved, when, which AI version wrote the draft).
- **The disclaimer text is fixed / never written by the AI** — this protects against the wording accidentally changing in a way that creates legal risk.
- Volunteers can always write and send letters by hand instead, any time.
- **If AI fails:** the letter editor opens empty with just the section headings, so the volunteer can write it manually.

### AI Feature 4 — Predict outcome likelihood [LATER, bonus]
- **Input:** case type, urgency, key facts.
- **Output:** rough likelihood (low/medium/high) of a favourable outcome, with a short reason.
- **Only visible to volunteers/supervisors — never shown to the citizen**, and framed as "similar past cases," never as a promise about this specific case.

---

## 8. What Data We Store (simplified — final schema is the Architect's job)

- **User** — everyone: citizens, volunteers, supervisors, admins.
- **Case** — one per citizen problem; tracks status, legal area, urgency, who's assigned, outcome.
- **CaseStateHistory** — a permanent log of every stage change (§4). Never edited/deleted.
- **Message** — belongs to a case, marked internal or citizen-visible.
- **Document** — belongs to a case; stores the file location, extracted text, and AI summary.
- **DocumentAccessLog** — a permanent log of every time a document was opened. Never edited/deleted.
- **Appointment** — booking between a citizen and a volunteer.
- **VolunteerAvailability** — a volunteer's weekly open hours.
- **AdvisoryLetter** — the letter content, draft/approved/sent status, which AI version (if any) wrote it.
- **AIInteractionLog** — every single AI call: what feature, success or fallback, cost, speed. Never edited/deleted.
- **Notification** — alerts sent to users.
- **AuditLog** — a general permanent log of important actions across the whole app.
- **RefreshToken** — login session tracking (only a scrambled version of the token is stored, never the real one).

**How long we keep things:** Case files — 7 years (standard for legal records). AI prompts/responses — 90 days (privacy). Notifications — 30 days.

---

## 9. Non-Functional Requirements (the "quality bar," not features)

**Speed:** most pages respond in under half a second. AI replies within 5–15 seconds depending on the feature, or it falls back (§6).

**Security:**
- Passwords are hashed, never stored as plain text.
- All secrets (passwords, API keys) live in a `.env` file — never hard-coded, never committed to git.
- Every form input is checked on the server, not just trusted from the browser.
- File uploads are checked to actually be what they claim (not just by file extension).
- Everything runs over HTTPS.

**Accessibility:** the app must be usable with a keyboard only, readable by screen readers, and have good enough color contrast (WCAG 2.2 AA — a widely recognised accessibility standard).

**Reliability / edge cases:**
- If the internet drops mid-action, the app recovers cleanly instead of losing data.
- Two people can't accidentally overwrite the same case or double-book the same appointment slot.
- If AI returns something broken/unexpected, we treat it exactly like an AI failure (§6) — never show broken output to a user.

**Testing:** automated tests must cover at least 60% of the backend's controller code (this is a hard grading requirement).

**No Docker, anywhere.** There's no container of any kind in this project. The database is **Neon** — a managed, always-on cloud Postgres — used for every environment including local development, so there's nothing to spin up locally. Getting started is just: fill in `.env` with your Neon connection string, `pnpm install`, run the two Prisma commands, then start the API and frontend in two terminals. Uploaded files just go to a plain folder on disk (`uploads/`), not a fancy storage service.

**No email/SMTP.** Nothing in the app sends real emails — not verification, not password reset, not invites, not reminders. Anywhere the original plan assumed an email, the app instead either shows the info directly on-screen/in the API response, or just relies on the in-app notification bell. This is a genuine, permanent scope cut for now, not a "coming in v1.1" item — see §12.

---

## 10. Built to Grow — What Makes This "Upgradable"

These are small design choices now that save a rewrite later if this ever grows into a real product:

1. **AI provider is swappable.** The AI code talks to one internal interface — switching from OpenAI to Anthropic (or vice versa) later is a config change, not a rewrite.
2. **File storage is swappable.** Files are saved through one internal interface — moving from "files on this server" to "files in the cloud" later is a config change, not a rewrite.
3. **Notifications are swappable.** WebSocket is the only channel now; adding email or SMS later plugs into the same interface.
4. **Sensitive logs can never be edited or deleted**, even by an Admin — this is baked in from day one, not bolted on later.
5. **Every architecture decision maps back to a real problem from §1** — nothing is built "just because," which makes it easier to explain and defend later (including to a grader, or later, to real stakeholders).

---

## 11. What We're NOT Building (and why)

- Billing / invoicing — this is a free service, no billing ever needed.
- Court e-filing — every court system is different; way out of scope.
- Legal research tools (like Westlaw) — different product entirely; AI here drafts and summarises, it doesn't research case law.
- Native mobile apps — the web version works fine on a tablet; that's enough.
- Multiple languages — English only for now; can be added later.
- Login via Google/Microsoft/etc. — plain email/password login only for now.

---

## 12. Decisions That Were Made (originally "Open Decisions for the Architect")

These used to be open questions. Here's what was actually decided:

1. **Prisma**, not TypeORM.
2. **Anthropic Claude**, not OpenAI.
3. **Tesseract** (the free, open-source OCR tool) for reading text out of photos.
4. Documents live in a **plain folder on disk** — no MinIO, no cloud storage simulation. Simpler, and fine at this scale.
5. **No test emails, because there's no email at all.** Instead of a fake mail catcher, anywhere the app would've sent an email, it just shows the information on-screen (e.g., a password-reset link comes back directly in the API response) or skips the notification and relies on the in-app bell. Real email sending is now a "someday, if there's a reason to" item — genuinely deferred, not scheduled for the next phase.
6. **Neon** (a managed, cloud Postgres) as the database — used everywhere, including local development. There's no Docker, no local Postgres, no containers in this project at all.
7. **pnpm** as the package manager, in a pnpm-workspace monorepo.

---

*End of simplified PRD v2.1. Section 12 above now reflects what was actually built, not what was still open.*
