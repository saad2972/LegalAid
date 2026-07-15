# LegalAid — Complete App Logic (Plain English Summary)

## The Core Idea

LegalAid connects low-income citizens who need legal help with volunteer lawyers who can give it, and uses AI to remove all the busywork in between. Volunteer lawyers only have a few hours a week to spare, so every hour they lose to sorting paperwork, reading bad photos, or writing letters from scratch is an hour taken away from an actual person who needed help. The app's entire logic is built around one idea: **AI does the reading, sorting, and drafting. The human lawyer only does the legal thinking.**

The best way to understand the app is not as four separate features, but as a **chain reaction** — every action by one user creates the next user's workspace.

---

## Step 1: The Citizen (The Catalyst)

A citizen is in crisis — an eviction notice, unpaid wages, whatever it is — and they don't know legal terminology. They:
- Create an account on the public landing page.
- Type out what's happening to them in their own words.
- Upload whatever evidence they have (a blurry lease photo, a court notice, anything).

**What happens automatically:**
This one submission wakes up the AI pipeline. The system:
1. Reads the citizen's story.
2. Categorizes the case (e.g., "Tenancy — High Urgency").
3. Extracts text out of the uploaded photos (OCR).
4. Produces a clean three-bullet summary.

By the time a human looks at it, the case is already **packaged, triaged, and sitting in the correct queue** — not a wall of raw text and photos.

---

## Step 2: The Supervisor (The Traffic Controller)

Supervisors are paid staff who oversee a specific city and legal department (e.g., Tenancy — Karachi). They exist to protect volunteers from chaos and protect citizens from being ignored. They:
- Get an immediate alert when a high-urgency case comes in (e.g., an imminent deportation), so they can step in manually if needed.
- Approve new volunteer sign-ups before they can take cases.
- Set a hard cap on how many cases each volunteer can hold at once, so no one gets overloaded.

**What happens automatically:**
Because the supervisor manages the gates, the citizen's case stays in a strictly filtered queue. This is what guarantees an employment lawyer in Karachi never accidentally sees a family law case from Lahore — the system enforces the boundaries the supervisor sets.

---

## Step 3: The Volunteer Lawyer (The Legal Engine)

The volunteer opens their dashboard and sees only the triaged cases that match their exact expertise and city. They:
1. Click **"Claim"** to take ownership of a case.
2. Read the AI-generated summary instead of the raw documents — this is what turns a 20-minute onboarding into a 2-minute one.
3. Use in-app messaging to ask the citizen clarifying questions.
4. Jot down a few rough bullet points and click **"Draft with AI."**

**What happens automatically:**
The AI turns the lawyer's rough notes into a polished, professional legal advisory letter. The lawyer reviews it, clicks **"Approve,"** and it's sent to the citizen. The case is marked resolved. The lawyer never had to format a document or start from a blank page.

---

## Step 4: The Admin (The Overseer)

Admins don't talk to citizens and don't write legal letters. Legal aid non-profits run on government and donor grants, and those grants require proof of impact. The Admin's job is to:
- Watch a high-level analytics dashboard.
- See trends: cases resolved, average time to resolution, outcomes by category/city.

**What happens automatically:**
Every time a volunteer resolves a case, it flows straight into the Admin's charts — no manual reporting needed. At the end of the month, the Admin clicks one button to **export a CSV report**, which becomes the proof of impact that keeps the non-profit funded.

---

## Why This Matters for How We Build

Because this is a chain reaction, not four disconnected features, every part of the system must be built with the *next* person in mind:

| If you're building... | You must also think about... |
|---|---|
| Citizen intake form | What shape of data does the AI triage step need to categorize this correctly? |
| AI triage/OCR pipeline | What does the Supervisor's queue view need to filter on (city, department, urgency)? |
| Supervisor approval/caps | How does this restrict what the Volunteer's dashboard is allowed to show them? |
| Volunteer claim/draft flow | What does "resolved" mean, and what data point does that generate for the Admin? |
| Admin analytics | Is every upstream event actually being logged in a way that produces honest, exportable numbers? |

**The single test for any new feature:** does it reduce the number of minutes a volunteer lawyer spends on non-legal work? If a feature doesn't shorten that path — intake → triage → claim → draft → resolve → report — it's not serving the app's actual purpose.

---

## The One-Sentence Version

A citizen's plain-English story becomes an AI-triaged case, which a supervisor gates into the right queue, which a lawyer claims and turns into an AI-drafted letter with one click of approval, and which an admin later sees as proof that real people got real help.
