# LegalAid — System Architecture Document

**Version:** 2.1 (updated post-implementation)
**Date:** 2026-07-14
**Status:** Living document — reflects the as-built system; see §15 Change Log
**Supersedes:** System Architecture v1.0 (2026-07-10) and v2.0 (2026-07-12). Breaking changes from v2.0, reflecting what was actually built: **Docker was removed entirely** — no docker-compose, no containers of any kind, in any environment; **Neon is the only database**, in every environment including local dev (the "local Postgres in Docker Compose" fallback from v2.0 was never built and does not exist); **MinIO was dropped** — document storage is plain local disk; **Mailpit/SMTP/email was dropped** — no email-sending capability exists anywhere, re-scoped to [FUTURE]; a public marketing/landing site and a self-serve volunteer-application flow were added (AD-16, AD-17, §7.3).
**Upstream sources of truth:** `legalaid_prd.md` (PRD v1.1), `legalaid_prd_simple.md` (PRD v2.1 plain-English). Where this document and the PRD conflict, **this document wins for technical decisions; the PRD wins for requirements scope**.
**Downstream consumers:** UI/UX Specification, Claude Code (implementation).
**Companion:** no separate "architecture simple" document exists; this document is the single source for both audiences.

---

## 0. How to Read This Document

- This document is **self-contained**: a fresh Claude Code session given only this file (plus the PRD for requirement details) can scaffold and implement the system without guessing.
- Scope tiers match the PRD: **[MVP]** ships by 2026-07-14 23:59; **[v1.1]** post-submission; **[ENT]** reserved interface only.
- Every FR-xxx / NFR-xxx / P-x reference points to PRD v1.0.
- **Every third-party library named here is version-sensitive and marked ⚠️ VERIFY-AT-INSTALL**: confirm the current stable version and API surface at install time (`pnpm add`), because this document was written without live web access. Where an exact version is shown it is a *training-data estimate*, not a lock.
- Naming conventions used throughout: PascalCase for classes/services (`CaseService`), camelCase for fields in TypeScript/JSON, snake_case for database columns (Prisma `@map`/`@@map` handles the mapping), SCREAMING_SNAKE for env vars and error codes.

---

## 1. Architecture Overview

### 1.1 System Context

```
                                ┌──────────────────────────────────────────────┐
                                │                  Browser                     │
                                │   apps/web — React 18 SPA (Vite, TS)         │
                                │   Zustand + TanStack Query + socket.io-client│
                                └───────┬───────────────────────────┬──────────┘
                                        │ HTTPS REST (JSON)         │ WebSocket (Socket.io)
                                        │ Bearer access token       │ auth: access token in handshake
                                        ▼                           ▼
                          ┌──────────────────────────────────────────────────────┐
                          │           apps/api — NestJS Backend                   │
                          │  Auth · Cases · Messages · Documents · Appointments   │
                          │  Letters · AI · Notifications · Reports · Audit       │
                          │  Volunteer Applications · EventsGateway (Socket.io)   │
                          │                                                       │
                          │  PrismaService ──▶ packages/database (Prisma Client)  │
                          │  Local-disk DocumentStorageService (apps/api/uploads) │
                          └───────────┬───────────────────────────┬───────────────┘
                                      │ PostgreSQL wire            │ HTTPS
                                      ▼ (DATABASE_URL)             ▼
                          ┌───────────────────────┐   ┌────────────────────────┐
                          │ PostgreSQL — Neon      │   │ Anthropic API          │
                          │ (managed cloud;        │   │ (LLMProvider →         │
                          │  the only database,    │   │  AnthropicProvider)    │
                          │  every environment)     │   │                        │
                          └───────────────────────┘   └────────────────────────┘
```

**No Docker, no MinIO, no Mailpit.** The v2.0 diagram above this line showed dev-only Mailpit (SMTP) and MinIO (S3-compatible storage) containers alongside a docker-compose Postgres fallback. None of that was built. There is no container of any kind in this project, in any environment. Documents live on local disk; email doesn't exist; the database is Neon everywhere.

**Golden rules (from PRD §6, FR-064):**
1. The frontend **never** calls the Anthropic API. All LLM traffic originates in the NestJS `AIModule`. No AI key ever reaches `apps/web`.
2. Every AI feature has a defined **fallback path** (PRD §6.6). AI failure is a graceful HTTP 200 path, never a 5xx.
3. All case state changes flow through **one** method: `CaseService.transition()` (plus its internal `transitionRaw`, used for the same auth/history guarantees when the actor is the system rather than a human — e.g. AI auto-triage, §5.6a). No other code writes `Case.status`.
4. Append-only tables (`CaseStateHistory`, `DocumentAccessLog`, `AIInteractionLog`, `AuditLog`) are never updated or deleted (§6.4).

### 1.2 Architecture Decision Records (ADR summary)

| # | Decision | Choice | Rationale | Traces to |
|---|----------|--------|-----------|-----------|
| AD-01 | Frontend framework | **Vite React 18 SPA** (not Next.js) | Course brief mandates React 18 SPA; in-memory access-token model (NFR-S01) fits SPA; authenticated internal tool — SSR/SEO buys nothing | Course brief; NFR-S01 |
| AD-02 | ORM | **Prisma** | Team decision (overrides v1.0's TypeORM). Stronger type safety, cleaner migrations. Costs: optimistic concurrency and the appointment exclusion constraint are hand-specified (§4.6, §4.7) | PRD App. B #1 |
| AD-03 | LLM provider | **Anthropic (Claude)** behind `LLMProvider` interface | Meets all JSON-contract specs; swappable per FR reserved seam. **Open item:** confirm no-training-on-inputs terms before demo (PRD §6.7) | PRD App. B #2 |
| AD-04 | Database host | **Neon (managed PostgreSQL)** via `DATABASE_URL`/`DIRECT_DATABASE_URL` — **the only database, in every environment.** No Docker, no local Postgres service, no container of any kind exists anywhere in this project. | Simpler than maintaining Neon/local dual-mode: one connection string, one behaviour, no "works with Neon but not local" class of bugs. Requires network access to Neon even for local dev — an accepted trade-off. | README.md; PRD §7.5, §8.6 |
| AD-05 | Repo structure | **pnpm monorepo** (`apps/*`, `packages/*`) | Shared DB package + shared API contract types eliminate FE/BE drift | Team decision |
| AD-06 | Async AI + scheduled jobs | **In-process** (`@nestjs/event-emitter` + `@nestjs/schedule`); a message-queue adapter (BullMQ/Redis) is a reserved [ENT] seam, not built | Zero extra infra; jobs die with the process — acceptable at MVP because every job is retriable or fallback-covered | FR-020, FR-031/032; PRD §9 |
| AD-07 | OCR | **System Tesseract binary**, invoked via `node-tesseract-ocr` ⚠️ (installed directly on the dev/deploy machine — not inside a Docker image, since none exists) | Offline-capable for the live demo, no API key/cost; faster than tesseract.js in Node | FR-055; PRD App. B #3 |
| AD-08 | Document storage | **Local disk** on the API server, under `apps/api/uploads/{caseId}/{uuid}.{ext}` | Simpler than standing up MinIO/S3 for a course-scale MVP with modest storage volume; the `DocumentStorageService` interface still abstracts get/put/delete so a later swap to real S3 is a config change, not a rewrite. This is a deviation from v2.0's MinIO decision (AD-08 in that version), reverting closer to the original PRD §7.5 "local disk" default. | FR-058 |
| AD-09 | Email | **Not built.** No SMTP integration, no Mailpit, no nodemailer, no transactional email provider. Every place the PRD envisioned an email side-effect (verification, reset, invites, reminders, escalations) either has no email arm at all (in-app/WebSocket only) or returns the relevant token/value directly in the API response for out-of-band relay. Re-scoped to [FUTURE] — see PRD §5.6a. | Judged lower-value than its build/test cost for a course-scale MVP; the notification-channel abstraction (WebSocket today) still leaves room for an email adapter later without a redesign. | PRD §5.6a, App. B #5 |
| AD-10 | Package manager | **pnpm workspaces** ⚠️ | Fast, strict hoisting, first-class monorepo support | PRD App. B #6 |
| AD-11 | Frontend state | **Zustand** (client state) + **TanStack Query** (server state) ⚠️ | TanStack Query addition beyond PRD App. B #7: REST caching + FR-084 reconnect catch-up need a server-state cache with invalidation | FR-084 |
| AD-12 | Image assets | Single typed config object at `apps/web/src/assets/images.ts` combining local files (`src/assets/local-images/`) and external Unsplash URLs | Team requirement. One import point, typed, no scattered URL literals. See §8.7 | Team decision |
| AD-13 | Validation split | **class-validator** DTOs for HTTP input (NFR-S08 mandate); **zod** ⚠️ for LLM output schemas and env validation | class-validator is the NestJS-idiomatic, PRD-mandated tool for DTOs; zod is the right tool for validating untrusted JSON from the LLM and for typed env parsing | NFR-S08; FR-063 |
| AD-14 | Real-time | **Socket.io** server (`@nestjs/platform-socket.io` ⚠️) + `socket.io-client` ⚠️, rooms per PRD §4.4 | Mandated by course brief | PRD §4.4 |
| AD-15 | API docs | **@nestjs/swagger** ⚠️ auto-generated at `GET /api/docs` | Mandated by course brief; first-class, not an afterthought | Course brief |
| AD-16 | Volunteer onboarding | **Two coexisting paths**: the original invite-token flow (`VolunteerApplications`-adjacent `InviteToken` model, supervisor/admin-initiated) **plus** a new self-serve `VolunteerApplication` flow (public apply form → `pending` row → supervisor/admin approve creates the `User`) | A public marketing site (AD-17) needs a "click here to apply" path that doesn't require a supervisor to already know the applicant exists; the invite path remains for supervisors recruiting a specific known volunteer | PRD FR-002, FR-002b |
| AD-17 | Public marketing site | Unauthenticated route group (`/`, `/about`, `/volunteer`, `/resources`, `/crisis`) rendered outside the authenticated app shell | Citizens and prospective volunteers need an entry point before they have an account; the original PRD assumed "authenticated-first, no landing page" (see UI Design doc §2), which this build deviates from | PRD §3.4a |

### 1.3 Timeline-risk flags (architecture supports; build may prune)

The following [MVP] items were flagged as first candidates to descope at build time: OCR for images, email verification + password reset, reconnect catch-up (FR-084), CSV export interceptor (FR-104), HEIC support in the upload allowlist. **Actual outcome:** OCR for images shipped (real Tesseract integration, not stubbed); email verification was dropped entirely rather than descoped (no SMTP exists at all — PRD §5.6a); password reset shipped but returns its token directly in the API response instead of emailing it; the others shipped as originally scoped.

---

## 2. Technology Stack (locked)

All entries ⚠️ VERIFY-AT-INSTALL unless marked "platform".

| Layer | Technology | Notes |
|---|---|---|
| Language | TypeScript, strict mode, everywhere | `"strict": true` in `packages/ts-config/base.json` |
| Runtime | Node.js LTS (≥20) | platform — pin in `.nvmrc` (no Dockerfile exists to also pin it in) |
| Monorepo | pnpm workspaces | `pnpm-workspace.yaml` links `apps/*`, `packages/*` |
| Backend | NestJS (latest stable), Express adapter | |
| ORM | Prisma (`prisma`, `@prisma/client`) | schema lives in `packages/database` |
| Database | PostgreSQL — **Neon (managed, cloud) only, no local/Docker alternative** | connection via `DATABASE_URL` / `DIRECT_DATABASE_URL`; same in every environment including local dev |
| Auth | `@nestjs/passport`, `passport-jwt`, `argon2` (hashing, NFR-S03) | refresh tokens are opaque random values, not JWTs (§6.2) |
| Real-time | Socket.io (`@nestjs/websockets`, `@nestjs/platform-socket.io`, client: `socket.io-client`) | |
| HTTP validation | `class-validator`, `class-transformer` | global `ValidationPipe({ whitelist: true, forbidNonWhitelisted: true })` (NFR-S08) |
| LLM | `@anthropic-ai/sdk` | model string from env `AI_MODEL` — never hard-coded |
| LLM output validation / env | `zod` | |
| PDF text | `pdf-parse` | if unmaintained at install time, substitute `pdfjs-dist` text extraction — same `DocumentExtractor` interface |
| OCR | system `tesseract-ocr` binary + `node-tesseract-ocr` wrapper | installed directly on the host machine (dev and deploy) — no Docker image, since none exists in this project |
| Image conversion | `sharp` | HEIC/HEIF → PNG before OCR (Tesseract cannot read HEIC) |
| Object storage | **None — local disk only**, via a plain `fs`-based `DocumentStorageService` | files under `apps/api/uploads/`; no S3/MinIO dependency |
| Email | **None** — no email-sending library or provider exists | see PRD §5.6a; [FUTURE], not currently planned |
| Rate limiting | `@nestjs/throttler` (per-IP) + DB-backed per-account lockout (§6.2, FR-010) | |
| Scheduling | `@nestjs/schedule` | [v1.1] crons FR-031/032 — module wired, jobs disabled by config in MVP |
| Events (internal) | `@nestjs/event-emitter` | decouples domain services from WS gateway / mail / notifications (§5.4) |
| Logging | `nestjs-pino` (structured JSON, PRD §8.4) | |
| Docs | `@nestjs/swagger` | |
| Testing (BE) | Jest + Supertest, ≥60% controller coverage (course rubric) | `mock LLMProvider` via DI |
| Frontend build | Vite (React + TS template) | |
| Routing (FE) | `react-router-dom` | protected routes per role (§8.2) |
| Server state (FE) | `@tanstack/react-query` | |
| Client state (FE) | `zustand` | |
| HTTP client (FE) | `axios` | single instance, refresh interceptor (§8.4) |
| Charts (FE) | `recharts` | 4 chart types per FR-105 |
| FE testing / mocks | Vitest + `msw` | MSW mocks keyed to the API contract in §7 — enables frontend-first build |

---

## 3. Monorepo Layout

```
legalaid/
├── apps/
│   ├── api/                              # NestJS backend
│   │   ├── src/
│   │   │   ├── main.ts                   # bootstrap: Swagger, ValidationPipe, helmet, CORS, cookie-parser, pino
│   │   │   ├── app.module.ts
│   │   │   ├── config/                   # zod-validated typed config (env.ts, config.module.ts)
│   │   │   ├── common/
│   │   │   │   ├── filters/all-exceptions.filter.ts     # error envelope (§9.1)
│   │   │   │   ├── interceptors/csv.interceptor.ts      # FR-104 Accept: text/csv
│   │   │   │   ├── interceptors/logging.interceptor.ts
│   │   │   │   ├── middleware/request-id.middleware.ts
│   │   │   │   ├── guards/jwt-auth.guard.ts
│   │   │   │   ├── guards/roles.guard.ts                # @Roles() decorator check (FR-008)
│   │   │   │   └── decorators/{roles,current-user}.decorator.ts
│   │   │   ├── prisma/prisma.service.ts  # extends client from @legalaid/database; append-only extension (§4.5)
│   │   │   ├── events/app-events.ts      # typed internal event names + payloads (§5.4)
│   │   │   └── modules/
│   │   │       ├── auth/                 # FR-001..013
│   │   │       ├── users/                # FR-110, FR-030 capacity
│   │   │       ├── cases/                # FR-020..034 + CaseStateMachine
│   │   │       ├── messages/             # FR-040..044
│   │   │       ├── documents/            # FR-050..059
│   │   │       ├── storage/              # DocumentStorageService — local-disk implementation only (FR-058)
│   │   │       ├── extraction/           # DocumentExtractor: pdf-parse + tesseract (FR-055/056)
│   │   │       ├── appointments/         # FR-090..094
│   │   │       ├── letters/              # FR-062, AdvisoryLetter lifecycle
│   │   │       ├── volunteer-applications/ # FR-002b: public apply + supervisor/admin approve/reject
│   │   │       ├── ai/                   # AIModule: LLMProvider, AnthropicProvider, FallbackEngine,
│   │   │       │   └── prompts/{feature}/v1.ts          # PROMPT_VERSION exported per file (PRD §6.8)
│   │   │       ├── notifications/        # FR-080..084 + NotificationChannel abstraction (WebSocket only — no email channel exists)
│   │   │       ├── gateway/              # EventsGateway (Socket.io) + RoomService (§5.5)
│   │   │       ├── reports/              # FR-100..105 backend
│   │   │       └── audit/                # FR-120..123
│   │   ├── test/                         # Jest + Supertest integration tests
│   │   ├── package.json
│   │   └── tsconfig.json                 # extends @legalaid/ts-config/node.json
│   │
│   └── web/                              # React SPA (Vite)
│       ├── src/
│       │   ├── assets/
│       │   │   ├── images.ts             # SINGLE typed image config object (§8.7)
│       │   │   └── local-images/         # raw local image files (logo.png, hero.jpg, ...)
│       │   ├── api/                      # axios instance, endpoint functions, TanStack Query hooks
│       │   ├── stores/                   # zustand: authStore, uiStore, socketStore
│       │   ├── socket/                   # socket.io-client lifecycle + event→query-invalidation map (§8.5)
│       │   ├── components/               # shared UI components
│       │   ├── features/                 # feature folders: marketing/ (public landing/about/volunteer-hub/
│       │   │                             #   resources/crisis, AD-17), applications/ (volunteer self-apply +
│       │   │                             #   supervisor/admin review queue), auth/, cases/, messages/,
│       │   │                             #   documents/, appointments/, letters/, notifications/, reports/
│       │   ├── routes/                   # router config + RoleGuard route wrapper (§8.2)
│       │   ├── main.tsx
│       │   └── App.tsx
│       ├── index.html
│       ├── package.json
│       └── tsconfig.json                 # extends @legalaid/ts-config/react.json
│
├── packages/
│   ├── database/                         # @legalaid/database
│   │   ├── prisma/
│   │   │   ├── schema.prisma             # full schema (§4.3)
│   │   │   ├── migrations/               # includes raw-SQL migration for exclusion constraint (§4.7)
│   │   │   └── seed.ts                   # demo users (all roles, pre-verified), sample cases
│   │   ├── src/index.ts                  # exports PrismaClient + generated types
│   │   └── package.json
│   │
│   ├── shared/                           # @legalaid/shared — THE API contract source of truth
│   │   ├── src/
│   │   │   ├── enums.ts                  # UserRole, CaseStatus, LegalDomain, Urgency, ... (mirror of Prisma enums)
│   │   │   ├── error-codes.ts            # ErrorCode union (§9.1)
│   │   │   ├── dto/                      # request/response shapes shared FE↔BE
│   │   │   └── ws-events.ts              # WS event names + payload types (§7.9)
│   │   └── package.json
│   │
│   └── ts-config/                        # @legalaid/ts-config
│       ├── base.json                     # strict: true
│       ├── node.json
│       └── react.json
│
├── .env.example                          # every variable in §10.1, empty values, committed
├── package.json                          # root scripts: dev, build, test, db:migrate, db:seed
├── pnpm-lock.yaml
└── pnpm-workspace.yaml                   # packages: ["apps/*", "packages/*"]
```

**Contract-parity rule (binding):** `packages/shared/src/enums.ts` is the source of truth for all API-facing enums. Prisma enums in `schema.prisma` must use identical string values. `apps/api` must contain a unit test asserting `Object.values(SharedEnum) === Object.values(PrismaEnum)` for every mirrored enum. The web app imports **only** from `@legalaid/shared` — never from `@legalaid/database` (Prisma Client must not enter the browser bundle).

---

## 4. Data Architecture

### 4.1 Overview

- Structured data: PostgreSQL, hosted on **Neon** — the only database, in every environment — accessed exclusively through Prisma Client from `packages/database`.
- Document files: local disk via `DocumentStorageService`; [ENT] real S3 remains a config-swap-only target, not built.
- Extracted document text: `documents.extracted_text` (text column).
- LLM prompts: versioned TypeScript files in git (`apps/api/src/modules/ai/prompts/`).
- Retention policy: PRD §7.4 applies unchanged; purge jobs are [v1.1] (`@nestjs/schedule`), documented in §5.8.

### 4.2 Neon-only, no local Postgres, no Docker

Earlier drafts of this architecture (v2.0) wrestled with reconciling a Docker-based "one-command startup" against Neon as a cloud database, and landed on a dual-mode `DATABASE_URL`/`DIRECT_DATABASE_URL` setup with a local Postgres container as a fallback. **That fallback was never built.** The as-built system resolves the tension a simpler way: there is no local Postgres option at all, and no Docker anywhere in the project.

- `DATABASE_URL` — runtime connection to Neon's *pooled* connection string (the `-pooler` host), `sslmode=require`.
- `DIRECT_DATABASE_URL` — used only by Prisma Migrate, pointing at Neon's *direct* (non-pooler) connection string, since migrations cannot run through PgBouncer transaction pooling.
- Both variables are required in `.env` for the app to start at all — there is no fallback path. Local development requires network access to Neon.
- Getting started is: `cp .env.example .env`, fill in the Neon URLs and other keys, `pnpm install`, `pnpm db:generate`, `pnpm db:migrate`, then `pnpm dev:api` + `pnpm dev:web` in two terminals. No compose file, no container runtime, no `docker` command anywhere in this workflow.

### 4.3 Prisma Schema (complete — copy verbatim into `packages/database/prisma/schema.prisma`)

```prisma
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider  = "postgresql"
  url       = env("DATABASE_URL")
  directUrl = env("DIRECT_DATABASE_URL")
}

// ─── Enums (values MUST match packages/shared/src/enums.ts) ───────────────

enum UserRole {
  citizen
  volunteer
  supervisor
  admin
}

enum LegalDomain {
  family
  tenancy
  employment
  immigration
  other
}

enum Urgency {
  low
  medium
  high
}

enum CaseStatus {
  NEW
  TRIAGED
  ASSIGNED
  IN_PROGRESS
  AWAITING_CITIZEN
  RESOLVED
  CLOSED
}

enum CaseOutcome {
  favourable
  unfavourable
  withdrawn
}

enum DocType {
  id_document
  court_letter
  contract
  other
}

enum ExtractionStatus {
  pending
  success
  failed
}

enum AppointmentStatus {
  pending
  confirmed
  cancelled
  completed
}

enum LetterStatus {
  draft
  approved
  sent
}

enum AIFeature {
  classify_query
  summarise_document
  draft_letter
  predict_outcome
}

enum AICallStatus {
  success
  fallback
  error
}

enum ActorType {
  user
  system
}

enum DocumentAccessAction {
  view
  download
}

enum AuthTokenType {
  email_verification
  password_reset
}

// ─── Models ────────────────────────────────────────────────────────────────

model User {
  id                String        @id @default(uuid()) @db.Uuid
  email             String        @unique
  passwordHash      String        @map("password_hash")
  role              UserRole
  name              String
  phone             String?
  emailVerified     Boolean       @default(false) @map("email_verified")
  isActive          Boolean       @default(true) @map("is_active")
  // FR-010 per-account lockout (schema addition — see Assumptions A-06)
  failedLoginCount  Int           @default(0) @map("failed_login_count")
  lockedUntil       DateTime?     @map("locked_until")
  // volunteer-specific
  assignedDomains   LegalDomain[] @map("assigned_domains")
  assignedCity      String?       @map("assigned_city")
  maxActiveCases    Int?          @map("max_active_cases")
  // supervisor-specific
  supervisedCities  String[]      @map("supervised_cities")
  supervisedDomains LegalDomain[] @map("supervised_domains")
  deletedAt         DateTime?     @map("deleted_at") // soft delete, FR-110
  createdAt         DateTime      @default(now()) @map("created_at")
  lastLoginAt       DateTime?     @map("last_login_at")

  ownedCases        Case[]        @relation("CaseOwner")
  assignedCases     Case[]        @relation("CaseVolunteer")
  messages          Message[]
  documents         Document[]
  refreshTokens     RefreshToken[]
  notifications     Notification[]
  availability      VolunteerAvailability[]
  letters           AdvisoryLetter[]
  authTokens        AuthActionToken[]

  @@map("users")
}

model Case {
  id                    String       @id @default(uuid()) @db.Uuid
  ownerUserId           String       @map("owner_user_id") @db.Uuid
  assignedVolunteerId   String?      @map("assigned_volunteer_id") @db.Uuid
  domain                LegalDomain?
  urgency               Urgency?
  city                  String
  status                CaseStatus   @default(NEW)
  title                 String       // auto-derived: first 80 chars of description (Assumption A-01)
  description           String       // original citizen query text, ≥50 chars (FR-020)
  outcome               CaseOutcome?
  outcomeNotes          String?      @map("outcome_notes")
  outcomeConfirmedAt    DateTime?    @map("outcome_confirmed_at") // null = pending supervisor confirm (FR-027/028)
  classificationJson    Json?        @map("classification_json")  // {domain, urgency, rationale, confidence} from AI (§7.4 of PRD 6.2)
  needsSupervisorReview Boolean      @default(false) @map("needs_supervisor_review")
  needsHumanTriage      Boolean      @default(false) @map("needs_human_triage")
  resolvedAt            DateTime?    @map("resolved_at")
  closedAt              DateTime?    @map("closed_at")
  version               Int          @default(0)  // optimistic concurrency (§4.6)
  createdAt             DateTime     @default(now()) @map("created_at")
  updatedAt             DateTime     @updatedAt @map("updated_at")

  owner             User               @relation("CaseOwner", fields: [ownerUserId], references: [id])
  assignedVolunteer User?              @relation("CaseVolunteer", fields: [assignedVolunteerId], references: [id])
  stateHistory      CaseStateHistory[]
  messages          Message[]
  documents         Document[]
  appointments      Appointment[]
  letters           AdvisoryLetter[]

  @@index([status, domain, city])                 // queue queries (FR-023)
  @@index([assignedVolunteerId, status])          // volunteer caseload
  @@index([ownerUserId])
  @@map("cases")
}

model CaseStateHistory {
  id           String      @id @default(uuid()) @db.Uuid
  caseId       String      @map("case_id") @db.Uuid
  fromState    CaseStatus? @map("from_state") // null for creation (∅ → NEW)
  toState      CaseStatus  @map("to_state")
  actorUserId  String?     @map("actor_user_id") @db.Uuid // null when actorType=system
  actorType    ActorType   @default(user) @map("actor_type")
  reason       String?
  occurredAt   DateTime    @default(now()) @map("occurred_at")

  case Case @relation(fields: [caseId], references: [id])

  @@index([caseId, occurredAt])
  @@map("case_state_history") // APPEND-ONLY (§4.5)
}

model Message {
  id           String   @id @default(uuid()) @db.Uuid
  caseId       String   @map("case_id") @db.Uuid
  authorUserId String   @map("author_user_id") @db.Uuid
  body         String
  isInternal   Boolean  @default(false) @map("is_internal") // FR-044
  createdAt    DateTime @default(now()) @map("created_at")

  case   Case @relation(fields: [caseId], references: [id])
  author User @relation(fields: [authorUserId], references: [id])
  reads  MessageRead[]

  @@index([caseId, createdAt])
  @@map("messages")
}

// [v1.1] read receipts (FR-042) — table exists so v1.1 needs no schema change
model MessageRead {
  messageId String   @map("message_id") @db.Uuid
  userId    String   @map("user_id") @db.Uuid
  readAt    DateTime @default(now()) @map("read_at")

  message Message @relation(fields: [messageId], references: [id])

  @@id([messageId, userId])
  @@map("message_reads")
}

model Document {
  id               String           @id @default(uuid()) @db.Uuid
  caseId           String           @map("case_id") @db.Uuid
  uploaderUserId   String           @map("uploader_user_id") @db.Uuid
  filenameOriginal String           @map("filename_original")
  storageKey       String           @unique @map("storage_key") // "{caseId}/{uuid}" — never original filename (NFR-S11)
  mimeType         String           @map("mime_type")
  sizeBytes        Int              @map("size_bytes")
  docType          DocType          @map("doc_type")
  extractedText    String?          @map("extracted_text")
  extractionStatus ExtractionStatus @default(pending) @map("extraction_status")
  aiSummaryJson    Json?            @map("ai_summary_json") // PRD §6.3 output contract
  deletedAt        DateTime?        @map("deleted_at") // soft delete (FR-054)
  createdAt        DateTime         @default(now()) @map("created_at")

  case     Case @relation(fields: [caseId], references: [id])
  uploader User @relation(fields: [uploaderUserId], references: [id])
  accessLogs DocumentAccessLog[]

  @@index([caseId])
  @@map("documents")
}

model DocumentAccessLog {
  id         String               @id @default(uuid()) @db.Uuid
  documentId String               @map("document_id") @db.Uuid
  userId     String               @map("user_id") @db.Uuid
  action     DocumentAccessAction
  ip         String?
  occurredAt DateTime             @default(now()) @map("occurred_at")

  document Document @relation(fields: [documentId], references: [id])

  @@index([documentId, occurredAt])
  @@map("document_access_log") // APPEND-ONLY (§4.5)
}

model Appointment {
  id              String            @id @default(uuid()) @db.Uuid
  caseId          String            @map("case_id") @db.Uuid
  volunteerId     String            @map("volunteer_id") @db.Uuid
  citizenId       String            @map("citizen_id") @db.Uuid
  startsAt        DateTime          @map("starts_at")
  durationMinutes Int               @map("duration_minutes")
  endsAt          DateTime          @map("ends_at") // ALWAYS set by service = startsAt + durationMinutes (Assumption A-04)
  status          AppointmentStatus @default(pending)
  notes           String?
  createdAt       DateTime          @default(now()) @map("created_at")

  case Case @relation(fields: [caseId], references: [id])

  @@index([volunteerId, startsAt]) // FR-093
  @@map("appointments")
  // Overlap prevention: raw-SQL EXCLUDE constraint added by migration — see §4.7
}

model VolunteerAvailability {
  id             String    @id @default(uuid()) @db.Uuid
  volunteerId    String    @map("volunteer_id") @db.Uuid
  weekday        Int       // 0 (Sunday) – 6 (Saturday)
  startTime      DateTime  @map("start_time") @db.Time
  endTime        DateTime  @map("end_time") @db.Time
  timezone       String    // IANA, e.g. "Europe/London"
  effectiveFrom  DateTime? @map("effective_from")
  effectiveUntil DateTime? @map("effective_until")

  volunteer User @relation(fields: [volunteerId], references: [id])

  @@index([volunteerId, weekday])
  @@map("volunteer_availability")
}

model AdvisoryLetter {
  id              String       @id @default(uuid()) @db.Uuid
  caseId          String       @map("case_id") @db.Uuid
  volunteerId     String       @map("volunteer_id") @db.Uuid
  aiGenerated     Boolean      @map("ai_generated")
  status          LetterStatus @default(draft)
  contentJson     Json         @map("content_json") // six sections per PRD §6.4; disclaimer injected server-side
  approvedAt      DateTime?    @map("approved_at")  // immutable after set — enforced in LettersService
  sentAt          DateTime?    @map("sent_at")
  aiPromptVersion String?      @map("ai_prompt_version")
  aiModelUsed     String?      @map("ai_model_used")
  createdAt       DateTime     @default(now()) @map("created_at")
  updatedAt       DateTime     @updatedAt @map("updated_at")

  case      Case @relation(fields: [caseId], references: [id])
  volunteer User @relation(fields: [volunteerId], references: [id])

  @@index([caseId])
  @@map("advisory_letters")
}

model AIInteractionLog {
  id                String       @id @default(uuid()) @db.Uuid
  userId            String?      @map("user_id") @db.Uuid
  caseId            String?      @map("case_id") @db.Uuid
  feature           AIFeature
  promptVersion     String?      @map("prompt_version")
  model             String?
  status            AICallStatus
  reasonCode        String?      @map("reason_code") // fallback reasons (§6.6 triggers)
  promptBody        String?      @map("prompt_body")   // purged after 90 days [v1.1] (PRD §7.4)
  responseBody      String?      @map("response_body") // purged after 90 days [v1.1]
  tokensIn          Int?         @map("tokens_in")
  tokensOut         Int?         @map("tokens_out")
  latencyMs         Int?         @map("latency_ms")
  costEstimateCents Int?         @map("cost_estimate_cents")
  createdAt         DateTime     @default(now()) @map("created_at")

  @@index([createdAt]) // daily budget aggregation (FR-070 [v1.1])
  @@map("ai_interaction_log") // APPEND-ONLY (§4.5); body columns nulled by retention job, rows never deleted
}

model Notification {
  id          String    @id @default(uuid()) @db.Uuid
  userId      String    @map("user_id") @db.Uuid
  type        String    // e.g. "case_assigned", "message_new", "document_uploaded", "appointment_reminder", "ai_fallback"
  payloadJson Json      @map("payload_json")
  readAt      DateTime? @map("read_at")
  createdAt   DateTime  @default(now()) @map("created_at")

  user User @relation(fields: [userId], references: [id])

  @@index([userId, createdAt(sort: Desc)])
  @@map("notifications")
}

model AuditLog {
  id          String   @id @default(uuid()) @db.Uuid
  actorUserId String?  @map("actor_user_id") @db.Uuid
  action      String   // e.g. "case.assign", "letter.approve", "auth.login_failed", "role.change"
  entityType  String   @map("entity_type")
  entityId    String?  @map("entity_id")
  metaJson    Json?    @map("meta_json")
  ip          String?
  occurredAt  DateTime @default(now()) @map("occurred_at")

  @@index([entityType, entityId])
  @@index([actorUserId, occurredAt])
  @@map("audit_log") // APPEND-ONLY (§4.5)
}

model RefreshToken {
  id            String    @id @default(uuid()) @db.Uuid
  userId        String    @map("user_id") @db.Uuid
  tokenHash     String    @unique @map("token_hash") // sha256 of opaque token; raw token never stored
  issuedAt      DateTime  @default(now()) @map("issued_at")
  expiresAt     DateTime  @map("expires_at")
  revokedAt     DateTime? @map("revoked_at")
  rotatedFromId String?   @map("rotated_from_id") @db.Uuid // rotation lineage (PRD §7.1)

  user User @relation(fields: [userId], references: [id])

  @@index([userId])
  @@map("refresh_tokens")
}

// Derived entity (Assumption A-05): FR-002 volunteer invites
model InviteToken {
  id             String        @id @default(uuid()) @db.Uuid
  tokenHash      String        @unique @map("token_hash")
  email          String
  domains        LegalDomain[]
  city           String
  issuedByUserId String        @map("issued_by_user_id") @db.Uuid
  expiresAt      DateTime      @map("expires_at") // issue + 72h (FR-002)
  consumedAt     DateTime?     @map("consumed_at")
  createdAt      DateTime      @default(now()) @map("created_at")

  @@map("invite_tokens")
}

// Derived entity (Assumption A-05): FR-006 email verification + FR-007 password reset
model AuthActionToken {
  id         String        @id @default(uuid()) @db.Uuid
  userId     String        @map("user_id") @db.Uuid
  type       AuthTokenType
  tokenHash  String        @unique @map("token_hash")
  expiresAt  DateTime      @map("expires_at") // verification: 24h (FR-006); reset: 1h (Assumption A-05)
  consumedAt DateTime?     @map("consumed_at")
  createdAt  DateTime      @default(now()) @map("created_at")

  user User @relation(fields: [userId], references: [id])

  @@map("auth_action_tokens")
}
```

### 4.4 Cities and domains — configurability

- **Cities** are plain strings validated against the env-configured list `CITIES` (comma-separated codes, default `city-a,city-b,city-c` — the source spec names three cities but does not name them; **Open Question OQ-01**). [v1.1] normalises to a `cities` lookup table if needed. No PRD entity exists for City, so no table is invented now.
- **Domains** are a Postgres enum for MVP. FR-111 [v1.1] (configurable domains) will migrate via `ALTER TYPE ... ADD VALUE` or to a lookup table — documented seam, not built.

### 4.5 Append-only enforcement (FR-123 path)

- **MVP (application layer, two lines of defense):**
  1. Repositories for `CaseStateHistory`, `DocumentAccessLog`, `AIInteractionLog`, `AuditLog` expose only `create` and `find*` methods.
  2. `PrismaService` installs a Prisma client `$extends` query extension that **throws** on `update`, `updateMany`, `delete`, `deleteMany`, `upsert` for those four models. Exception: the [v1.1] retention job may null `promptBody`/`responseBody` on `AIInteractionLog` through a dedicated, explicitly-allowed method (rows are never deleted).
- **[v1.1] (database layer, FR-123):** dedicated Postgres role for the app with only `INSERT, SELECT` granted on the four tables — raw SQL migration; on Neon, create the role via SQL editor.

### 4.6 Optimistic concurrency with Prisma (binding pattern)

Prisma has no `@VersionColumn`. Every mutation of `Case` rows that can race (transition, claim, assign, release, outcome) **must** use this exact pattern inside `CaseService`:

```ts
const result = await prisma.case.updateMany({
  where: { id: caseId, version: expectedVersion }, // expectedVersion read in the same request
  data: { ...changes, version: { increment: 1 } },
});
if (result.count === 0) {
  throw new ConflictException({ code: 'VERSION_CONFLICT' }); // → HTTP 409; FE refetches and prompts retry (PRD §8.5)
}
```

State transition + history append run inside `prisma.$transaction([...])` so the history row and the status change commit atomically.

### 4.7 Appointment overlap — raw SQL migration (FR-093, PRD §8.5)

Prisma cannot express Postgres exclusion constraints. After `prisma migrate dev --create-only`, append to the generated migration:

```sql
CREATE EXTENSION IF NOT EXISTS btree_gist;

ALTER TABLE appointments
  ADD CONSTRAINT appointments_no_overlap
  EXCLUDE USING gist (
    volunteer_id WITH =,
    tstzrange(starts_at, ends_at) WITH &&
  )
  WHERE (status IN ('pending', 'confirmed'));
```

- `ends_at` is a real column (not an expression) precisely because `timestamptz + interval` is not IMMUTABLE and can't be indexed; `AppointmentsService` always computes `endsAt = startsAt + durationMinutes` before insert/update (Assumption A-04).
- On constraint violation Postgres raises `23P01` (exclusion violation); `AppointmentsService` catches it and throws `ConflictException({ code: 'SLOT_CONFLICT' })` (FR-093).
- Availability-window check (weekday/time-of-day/timezone) is service-layer logic executed before insert; the DB constraint is the race-condition backstop.
- ⚠️ Neon note: `btree_gist` is a standard extension available on Neon — VERIFY-AT-INSTALL.

### 4.8 Migrations & seed workflow

- `pnpm db:migrate` → `prisma migrate dev` (local) / `prisma migrate deploy` (CI, against `DIRECT_DATABASE_URL`).
- `pnpm db:seed` → `packages/database/prisma/seed.ts`: 1 admin, 2 supervisors, 4 volunteers (mixed domains/cities), 4 citizens — **all `emailVerified: true`** so the demo never depends on the email flow — plus ~12 cases spread across all seven states, sample messages/documents/appointments so the reports dashboard renders non-empty charts (FR-105).
- Full-text GIN index on `documents.extracted_text` is [v1.1] — raw SQL migration, documented seam (PRD §7.3).

---

## 5. Backend Architecture (apps/api)

### 5.1 NestJS module map & dependency direction

```
                         ┌────────────────────────────────────────────────┐
                         │                 common / config                │
                         │  (guards, filters, interceptors, typed env)    │
                         └────────────────────────────────────────────────┘
                                             ▲ imported by all
┌───────────┐  ┌───────────┐  ┌────────────┐  ┌─────────────┐  ┌───────────┐
│ AuthModule│  │UsersModule│  │CasesModule │  │MessagesModul│  │DocsModule │ ... (domain modules)
└─────┬─────┘  └─────┬─────┘  └─────┬──────┘  └──────┬──────┘  └─────┬─────┘
      │              │              │                │               │
      │   emit typed app events (@nestjs/event-emitter)              │
      ▼              ▼              ▼                ▼               ▼
┌──────────────────────────────────────────────────────────────────────────┐
│                        events/app-events.ts (contract)                   │
└──────┬──────────────────────────┬───────────────────────────┬────────────┘
       ▼ subscribes               ▼ subscribes                 ▼ subscribes
┌──────────────┐         ┌──────────────────┐
│EventsGateway │         │NotificationsModul│
│ (Socket.io)  │         │ (persist + bell) │
└──────────────┘         └──────────────────┘

Infrastructure consumed by domain modules (constructor DI, interface-first):
  PrismaService · DocumentStorageService (local disk) · DocumentExtractor · LLMProvider
```

**Binding rule:** domain modules never import `EventsGateway` or `NotificationsModule` directly. They emit typed events (e.g. `case.state_changed`, `message.created`, `document.uploaded`, `ai.fallback`, `appointment.reminder_due`); the gateway and notifications module subscribe. This is the PRD's notification-channel abstraction (PRD §9 "Deferred but architected-for") — WebSocket/in-app is the only channel today; adding email later (PRD §5.6a, [FUTURE]) would be a new subscriber module, zero domain-code change. No `MailModule` exists yet.

### 5.2 Module responsibilities (implementation checklist)

| Module | Owns | Key classes | FRs |
|---|---|---|---|
| `auth` | register, invite-register, login, refresh rotation, logout, verify, reset, lockout | `AuthController`, `AuthService`, `JwtStrategy`, `RefreshTokenService` | FR-001..013 |
| `users` | admin CRUD (soft delete), capacity limits, profile | `UsersController`, `UsersService` | FR-110, FR-030 |
| `cases` | creation, queue, claim/assign/release, **state machine**, outcome, scope filtering | `CasesController`, `CaseService`, `CaseStateMachine`, `CaseScopeService` | FR-020..034 |
| `messages` | case threads, internal notes, `/since` catch-up | `MessagesController`, `MessagesService` | FR-040..044, FR-084 |
| `documents` | upload validation, tagging, download (direct stream from disk), soft delete, access log | `DocumentsController`, `DocumentsService` | FR-050..059 |
| `storage` | `DocumentStorageService` interface + local-disk implementation | — | FR-058 |
| `extraction` | `DocumentExtractor`: pdf-parse for PDFs, sharp→tesseract for images | `ExtractionService` | FR-055/056 |
| `appointments` | availability CRUD, booking, conflict detection, cancel, reminders | `AppointmentsController`, `AvailabilityController`, services | FR-090..094, FR-083 |
| `letters` | draft (manual/AI), edit-while-draft, Approve & Send, immutability | `LettersController`, `LettersService` | FR-062 |
| `ai` | `LLMProvider` interface, `AnthropicProvider`, per-feature methods, `FallbackEngine`, zod output validation, `AIInteractionLog` writes, prompt versioning | `AIService`, `AnthropicProvider`, `FallbackEngine` | FR-060..070 |
| `notifications` | persist notifications, bell endpoints, `/since` | `NotificationsController`, `NotificationsService` | FR-080..084 |
| `gateway` | Socket.io auth handshake, room joins, event emission | `EventsGateway`, `RoomService` | PRD §4.4 |
| `reports` | 4 aggregate endpoints, SLA-adjusted resolution clock, CSV | `ReportsController`, `ReportsService` | FR-100..104 |
| `audit` | `AuditService.log()` used by all modules; case audit endpoint | `AuditService`, `AuditController` | FR-120..122 |
| `volunteer-applications` | public apply endpoint, supervisor/admin-scoped approve/reject queue | `VolunteerApplicationsService`, registration controller | FR-002b |
| — (no `mail`/`jobs` modules) | **Not built.** No email-sending module exists (PRD §5.6a, [FUTURE]). Scheduled/async work uses `@nestjs/schedule` directly inside the owning domain module rather than a separate job-queue abstraction; no dedicated `jobs` module exists | — | AD-06, AD-09 |

### 5.3 The state machine (single choke point)

`CaseStateMachine` is a pure, dependency-free class: `canTransition(from, to, role, isSystem): boolean` encoding exactly the PRD §4.2 table (including `∅→NEW`, `RESOLVED→IN_PROGRESS` reopen [v1.1], `CLOSED→NEW` admin restore). Unit-tested exhaustively: every allowed transition passes, every other (from,to,role) combination fails.

`CaseService.transition(caseId, toState, actor, reason?)`:
1. Load case (scoped — 404 if actor out of scope, FR-009).
2. `CaseStateMachine.canTransition(...)` — else `ConflictException({ code: 'INVALID_STATE_TRANSITION' })` (FR-026).
3. Validate `reason` presence where §4.2 requires it — else 400.
4. `$transaction`: optimistic-concurrency `updateMany` on `Case` (§4.6) + `CaseStateHistory.create` + side effects (capacity counters, `resolvedAt`/`closedAt`/`outcomeConfirmedAt`).
5. Emit `case.state_changed` app event → gateway broadcasts `case:state_changed` to `case:<id>` + participants' `user:<id>` rooms; notifications persisted.

`AWAITING_CITIZEN → IN_PROGRESS` fires automatically inside `MessagesService.create` / `DocumentsService.upload` when the actor is the case's citizen (`actorType: system`, PRD §4.2).

### 5.4 Internal app events (contract in `events/app-events.ts`)

| Event name | Payload | Emitted by | Consumed by |
|---|---|---|---|
| `case.state_changed` | `{caseId, from, to, actorUserId?, occurredAt}` | CaseService | Gateway, Notifications |
| `case.assigned` | `{caseId, volunteerId, previousVolunteerId?}` | CaseService | Gateway, Notifications, Mail [v1.1] |
| `message.created` | `{caseId, messageId, authorUserId, isInternal}` | MessagesService | Gateway, Notifications |
| `document.uploaded` | `{caseId, documentId, uploaderUserId}` | DocumentsService | Gateway, Notifications, Extraction (starts pipeline) |
| `document.extracted` | `{documentId, status}` | ExtractionService | AIService (summarise), Gateway |
| `letter.approved_sent` | `{caseId, letterId}` | LettersService | Gateway, Notifications |
| `appointment.changed` | `{appointmentId, caseId, status}` | AppointmentsService | Gateway, Notifications |
| `appointment.reminder_due` | `{appointmentId, offset: '24h'\|'1h'}` | jobs (schedule) | Gateway, Notifications |
| `ai.fallback` | `{caseId?, userId?, feature, reasonCode}` | AIService | Gateway, Notifications (supervisors on classifier fallback) |

### 5.5 WebSocket gateway

- **Handshake auth:** client passes the access token in `socket.handshake.auth.token`; gateway verifies JWT, attaches `{userId, role, scope}` to the socket, rejects invalid tokens. On access-token expiry mid-session the socket stays connected (already authenticated); on disconnect+reconnect the client supplies a fresh token (§8.4).
- **Room joins on connect** (RoomService): always `user:<userId>`; volunteers also `pool:<domain>:<city>` per assigned domain; supervisors also `supervisors:<city>` per supervised city. `case:<caseId>` rooms are joined on demand: client emits `case:subscribe {caseId}`; server verifies RBAC scope (404-semantics: silently refuse) before joining.
- **Server→client events** (names/payloads typed in `packages/shared/src/ws-events.ts`): `case:state_changed`, `message:new`, `document:uploaded`, `notification:new`, `appointment:reminder`, `ai:fallback` — exactly PRD §4.4.
- **Logout (FR-005/012):** AuthService emits `auth.sessions_revoked {userId}`; gateway disconnects all sockets in `user:<userId>`.

### 5.6 AI subsystem

```
Domain module ──▶ AIService.<feature>() ──▶ FallbackEngine.execute({
                                              call: () => AnthropicProvider.complete(prompt, timeoutMs),
                                              schema: zodSchemaForFeature,
                                              confidenceThreshold, feature, caseId, userId })
                                                  │
                        success ◀── zod-validate ──┤── any trigger ──▶ FallbackResult
                        (typed output,             │                   {aiStatus, fallback: true, reasonCode}
                         logged success)           ▼
                                            AIInteractionLog row (always written)
```

- **`LLMProvider` interface:** `complete(input: {system: string; user: string; maxTokens: number; timeoutMs: number}): Promise<{text: string; tokensIn: number; tokensOut: number; model: string}>`. Sole MVP implementation: `AnthropicProvider` (`@anthropic-ai/sdk` ⚠️, model from `AI_MODEL` env, timeout via `AbortController`).
- **Fallback triggers** — exactly PRD §6.6 (network/5xx, timeout, 429, budget [v1.1], schema-validation failure after **one** retry, confidence below threshold, manual override [v1.1]). Fallback returns **HTTP 200** with `{aiStatus, fallback: true, fallbackReason}` embedded in the domain response, and emits `ai.fallback`.
- **Per-feature config** (PRD §6.2–6.4): classify — p95 5s, hard timeout 15s, confidence gate 0.6 (below → `needsSupervisorReview=true`, still TRIAGED); summarise — hard timeout 30s, gate 0.5 (below → volunteer-only display flag inside `aiSummaryJson`); draft letter — hard timeout 30s, **no confidence gate** (human approval is always required).
- **Async classification (FR-020, AD-06):** `POST /cases` returns 201 immediately; `CasesService` enqueues `classifyCase(caseId)` on `InProcessJobQueue` (fire-and-forget with 30s outer guard). Success → `CaseService.transition(NEW→TRIAGED, actorType: system)` + `classificationJson` stored. Failure/timeout → `needsHumanTriage=true`, `ai.fallback` emitted, case stays `NEW` for manual triage. Because the queue is in-process, an API restart drops in-flight jobs — acceptable: the case remains `NEW` and supervisors see it in the manual-triage list (self-healing). `JobQueue` interface (`enqueue(name, payload)`) is the reserved seam for BullMQ [ENT].
- **Prompts:** `prompts/{feature}/v1.ts` exports `{ PROMPT_VERSION: 'classify_query.v1', system, buildUserPrompt(input) }`. Structural requirements per PRD §6.2 (urgency triggers, 3 few-shot examples per domain — content authored during the AI Integration Report task, not here).
- **Privacy (PRD §6.7):** MVP sends query text / volunteer notes / document text as-is; never IDs, emails, tokens. `redactPII()` hook exists as identity function (no-op) in the pipeline — [v1.1] FR-069 fills it in.
- **Letter drafting:** AI returns five sections; `LettersService` injects the **static disclaimer** from `letters/disclaimer.ts` server-side — the LLM never generates it (PRD §6.4). Approve & Send is a single action `POST /letters/:id/approve` setting `status='sent'`, `approvedAt`, `sentAt` together; "sent" means **published to the citizen's case view + notification** — there is no email dispatch, ever (not just "not in MVP" — email doesn't exist at all, PRD §5.6a). After approval the letter is immutable (`LettersService` rejects edits; new draft required). **Known gap (as of this writing):** `LettersService.createLetter()` does not currently call `AIService.draftLetter()` even when the request asks for an AI draft (`dto.useAi`) — the AI drafting call is not yet wired into the letter-creation path, so every letter today starts as an empty scaffold regardless of the AI toggle.

### 5.7 Document pipeline

```
POST /cases/:id/documents (multipart, ≤10MB)
  → MIME sniff via magic bytes (NFR-S11; magic-byte check against allowlist)
    {application/pdf, image/jpeg, image/png, image/heic}  — else 415
  → DocumentStorageService.put(storageKey = `${caseId}/${uuid}`) → local disk (apps/api/uploads/)
  → Document row (extractionStatus: pending) → 201 → emit document.uploaded
  → [async, fire-and-forget] ExtractionService:
       pdf → pdf-parse text
       jpeg/png → tesseract OCR
       heic → sharp convert → png → tesseract OCR
     success → extractedText + status=success → emit document.extracted
     failure → status=failed → volunteer sees "manual review required" (FR-056); AI summarise disabled for this document
```

**Known gap (as of this writing):** `AIService.summariseDocument()` exists and works in isolation, but nothing in `DocumentsService`/`ExtractionService` currently calls it — `aiSummaryJson` is populated by nothing today. Wiring extraction success to a summarisation call is the natural next step and does not require any architectural change (`ExtractionService` already emits `document.extracted`, which is the natural trigger point).

Download (FR-052): `GET /documents/:id/download` → RBAC scope check (404 semantics) → direct file stream from local disk (no signed URL — there's no object-storage indirection to protect against) → `DocumentAccessLog` row (FR-059).

### 5.8 Scheduled jobs ([v1.1] — wired, disabled by `ENABLE_SCHEDULED_JOBS=false` in MVP)

| Job | Cadence | FR |
|---|---|---|
| Escalate HIGH-urgency TRIAGED >2h | every 15 min | FR-031 |
| Auto-close AWAITING_CITIZEN >7d | daily | FR-032 |
| Purge AIInteractionLog bodies >90d; notifications >30d; revoked refresh tokens >30d | daily | PRD §7.4 |
| Appointment reminders 24h/1h | every 5 min, idempotent (reminder-sent flags in `payloadJson`) | FR-083 — **this one is [MVP]**: enabled even when other crons are off |

---

## 6. Security Architecture

### 6.1 AuthN/AuthZ flow

- **Access token:** JWT HS256, 15 min, payload exactly PRD §3.4 (`sub`, `role`, `scope{cities,domains}`, `iat`, `exp`). Returned in response **body**; FE keeps it **in memory only** (Zustand, non-persisted) — never localStorage (NFR-S01).
- **Refresh token:** 256-bit opaque random (not a JWT), 7 days, stored client-side in an **HTTPOnly + Secure + SameSite=Lax cookie scoped to path `/auth`**; server stores only its sha256 hash (`RefreshToken.tokenHash`). Rotation on every `/auth/refresh`: old row `revokedAt` set, new row `rotatedFromId` links lineage. **Replay detection:** presenting an already-revoked token revokes ALL of that user's refresh tokens and disconnects their sockets (PRD §8.5).
- **Guards:** global `JwtAuthGuard` (opt-out via `@Public()`), `RolesGuard` honouring `@Roles(...)` → 403 `ROLE_INSUFFICIENT` (FR-008). **Row-level scope** is enforced in services: every query pre-filters by `ownerUserId` / `assignedVolunteerId` / supervisor scope arrays; misses throw `NotFoundException` → **404, never 403** (FR-009).
- **Lockout (FR-010):** `failedLoginCount`/`lockedUntil` on `User` (DB-backed — survives restarts); 5 failures in window → 429 + `Retry-After`, 15-min lock, counters reset on success. `@nestjs/throttler` adds NFR-S12 global limits (100 req/min authed, 20 req/min per IP unauthenticated).
- **CSRF (NFR-S05):** the only cookie-authenticated endpoints are `/auth/refresh` and `/auth/logout` (everything else uses the Bearer header, which is CSRF-immune). MVP defence: SameSite=Lax + these endpoints require the custom header `X-Requested-With: legalaid-web` (custom headers can't be sent cross-origin without a CORS preflight). Full double-submit token is [v1.1]. Deviation from NFR-S05's letter, same intent — Assumption A-07.
- **CORS:** origin = `WEB_ORIGIN` env only, `credentials: true` (NFR-S06). Localhost dev: `web` on 5173, `api` on 3000 — same-site, Lax cookie flows.

### 6.2 Remaining NFR-S mapping

| NFR | Implementation |
|---|---|
| S03 | `argon2id` via `argon2` ⚠️ |
| S04 / FR-013 | class-validator DTO + top-10k common-password list (bundled text file, checked in AuthService) |
| S07 | all secrets via `.env` / typed zod config; `.env.example` committed empty; `.env` git-ignored |
| S08 | global `ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true })` |
| S09 | Prisma parameterised queries; `$queryRaw` only as tagged template (never string concat) |
| S10 | React default escaping; `dangerouslySetInnerHTML` banned by ESLint rule |
| S11 | §5.7 pipeline: magic-byte sniff, 10MB cap, allowlist, uuid storage keys |
| S13 | helmet + HSTS in staging/prod config; HTTP tolerated in local dev |
| S14 | pino redaction paths: `req.headers.authorization`, `req.headers.cookie`, password fields, document text never logged |
| S15 | ClamAV [v1.1] — documented seam in the upload pipeline (post-sniff hook) |

---

## 7. API Contract

### 7.1 Conventions

- Base path `/api/v1`. JSON everywhere; multipart only for document upload. Swagger UI at `/api/docs` (auto-generated from decorators — course mandate).
- Pagination: `?page=1&pageSize=20` → `{items, page, pageSize, total}`.
- Timestamps ISO-8601 UTC. IDs are UUIDs.
- `GET /health` → `{status:'ok', db:'ok'}` (compose healthcheck).

### 7.2 Error envelope (global `AllExceptionsFilter`)

```json
{
  "statusCode": 409,
  "code": "SLOT_CONFLICT",
  "message": "This time slot overlaps an existing appointment.",
  "requestId": "req_9f8e7d",
  "timestamp": "2026-07-12T10:00:00.000Z"
}
```

`code` values (union type in `packages/shared/src/error-codes.ts`): `VALIDATION_FAILED`, `INVALID_CREDENTIALS`, `EMAIL_NOT_VERIFIED`, `ACCOUNT_LOCKED`, `TOKEN_EXPIRED`, `TOKEN_INVALID`, `ROLE_INSUFFICIENT`, `NOT_FOUND`, `INVALID_STATE_TRANSITION`, `VERSION_CONFLICT`, `SLOT_CONFLICT`, `CAPACITY_EXCEEDED`, `UNSUPPORTED_FILE_TYPE`, `FILE_TOO_LARGE`, `LETTER_IMMUTABLE`, `RATE_LIMITED`, `INTERNAL`.

### 7.3 Endpoint inventory

**Auth** (`/auth`) — all `@Public()` except logout:

| Method Path | Roles | FR | Notes |
|---|---|---|---|
| POST /auth/register | public | FR-001 | citizen only; account usable immediately — **no verification email is sent** (none exists) |
| POST /auth/register/invite | public | FR-002 | body: `{token, name, password, ...}` — consumes an invite issued via `POST /users/invites` |
| POST /auth/register/volunteer-application | public | FR-002b | body: `{fullName, email, barLicenseNumber, primaryDomain, city, password}` — creates a `pending` `VolunteerApplication`, **no `User` yet**; see `/applications` below |
| POST /auth/login | public | FR-003 | 200: `{accessToken, user}` + refresh cookie |
| POST /auth/refresh | cookie | FR-004 | rotation + replay detection |
| POST /auth/logout | any | FR-005 | revoke refresh token, disconnect sockets |
| ~~GET /auth/verify?token=~~ | — | FR-006 | **Not built** — there is no email verification step at all |
| POST /auth/reset-request · POST /auth/reset-confirm | public | FR-007 | confirm revokes all refresh tokens (FR-012); the reset token is returned directly in the API response, not emailed |

**Users** (`/users`):

| Method Path | Roles | FR |
|---|---|---|
| GET/POST/PATCH/DELETE /users[...] | admin (supervisor: GET their volunteers) | FR-110 |
| PUT /users/:id/capacity | supervisor (scope), admin | FR-030 |
| POST /users/invites · GET /users/invites | supervisor, admin | FR-002 (issue/list invites; token returned directly, not emailed) |
| GET /users/me · PATCH /users/me | any | profile |

**Volunteer Applications** (`/applications`, alongside the public `/auth/register/volunteer-application` above):

| Method Path | Roles | FR |
|---|---|---|
| GET /applications | supervisor (scoped to their domains), admin (all) | FR-002b |
| POST /applications/:id/approve | supervisor (scope), admin | FR-002b — creates the `User` (role `volunteer`) at approval time; applicant not emailed |
| POST /applications/:id/reject | supervisor (scope), admin | FR-002b — no `User` created |

**Cases** (`/cases`):

| Method Path | Roles | FR |
|---|---|---|
| POST /cases | citizen | FR-020 (async classify) |
| GET /cases?status&domain&city&page | all (scope-filtered per §3.3) | FR-021/queue |
| GET /cases/:id | scoped (404 otherwise) | FR-022 (embeds classification, letters filtered for citizen, history) |
| POST /cases/:id/claim | volunteer | FR-023 (409 `CAPACITY_EXCEEDED` / `VERSION_CONFLICT`) |
| POST /cases/:id/assign `{volunteerId, reason?}` | supervisor, admin | FR-024/029 |
| POST /cases/:id/release | assigned volunteer, supervisor | FR-025 |
| POST /cases/:id/transition `{toState, reason?}` | per §4.2 | FR-026 |
| POST /cases/:id/outcome `{outcome, notes}` | assigned volunteer | FR-027 |
| POST /cases/:id/outcome/confirm | supervisor | FR-028 (→ RESOLVED) |
| POST /cases/:id/reopen `{reason}` | supervisor [v1.1] | FR-034 |
| GET /cases/:id/audit | supervisor, admin | FR-120 |

**Messages:** `GET/POST /cases/:id/messages` (FR-040/044; citizen GET filters `isInternal=false`), `GET /cases/:id/messages/since?ts=` (FR-084).

**Documents:** `POST /cases/:id/documents` (multipart + `docType`), `GET /cases/:id/documents`, `GET /documents/:id/download` (direct file stream from local disk — no signed URL, since there's no object store to protect), `DELETE /documents/:id` (citizen, status ∈ {NEW, TRIAGED}) — FR-050..054.

**Appointments & availability:** `POST/GET/PUT/DELETE /availability` (volunteer own; FR-090), `POST /cases/:id/appointments`, `PATCH /appointments/:id` (confirm/cancel), `DELETE /appointments/:id` — FR-091..094, 409 `SLOT_CONFLICT` on overlap.

**Letters:** `POST /cases/:id/letters` `{useAi: boolean, notes?}` (AI draft or empty scaffold), `PATCH /letters/:id` (draft only, else 409 `LETTER_IMMUTABLE`), `POST /letters/:id/approve` (Approve & Send — audit-logged with `aiPromptVersion`/`aiModelUsed`) — FR-062.

**Notifications:** `GET /notifications`, `POST /notifications/:id/read`, `GET /notifications/since?ts=` — FR-081/084.

**Reports** (supervisor scope / admin): `GET /reports/case-volume?from&to&groupBy=domain|volunteer|month`, `/reports/resolution-time` (median + p90 via `percentile_cont` in `$queryRaw`, SLA-adjusted: subtract AWAITING_CITIZEN intervals computed from `case_state_history`), `/reports/outcomes`, `/reports/utilisation`. All four honour `Accept: text/csv` via `CsvInterceptor` with stable column headers — FR-100..104.

### 7.4 WebSocket contract (typed in `packages/shared/src/ws-events.ts`)

| Direction | Event | Payload |
|---|---|---|
| C→S | `case:subscribe` / `case:unsubscribe` | `{caseId}` |
| S→C | `case:state_changed` | `{caseId, from, to, actorUserId?, occurredAt}` |
| S→C | `message:new` | `{caseId, message}` (internal notes only to staff sockets) |
| S→C | `document:uploaded` | `{caseId, document}` |
| S→C | `notification:new` | `{notification}` |
| S→C | `appointment:reminder` | `{appointmentId, caseId, startsAt, offset}` |
| S→C | `ai:fallback` | `{caseId?, feature, reasonCode}` |

Reconnect: exponential backoff 1s→30s cap (PRD §8.5); on `connect`, client re-subscribes to the open case and calls the two `/since` endpoints with `lastSeenTs` (FR-084).

---

## 8. Frontend Architecture (apps/web)

### 8.1 Route map (React Router)

```
/login /register /verify-email /reset-password /invite/:token     (public)
/                     → role-based redirect to dashboard
/dashboard            → role-adaptive:
                          citizen:    my cases list + "New case" CTA
                          volunteer:  claim queue (domain/city filtered) + my active cases
                          supervisor: scope case table + volunteer capacity panel
                          admin:      analytics (4 charts, FR-105) + CSV export buttons
/cases/new            (citizen)
/cases/:id            case workspace — tabs: Timeline (state history) · Messages
                      (+ internal-notes toggle, staff only) · Documents (+ AI summaries)
                      · Appointments · Letters (volunteer: editor + "Draft with AI" +
                      "Approve & Send"; citizen: approved letters only)
/users                (admin) · /volunteers (supervisor)
*                     → NotFound (also rendered for API 404s — scope-miss looks identical, FR-009)
```

`RoleGuard` route wrapper: unauthenticated → `/login`; wrong role → 404 page (mirror the API's no-existence-leak semantics).

### 8.2 State management

- **Zustand `authStore`:** `{user, accessToken}` — **memory only, no persist middleware** (NFR-S01). Page reload → silent `POST /auth/refresh` (cookie) rehydrates; failure → `/login`.
- **TanStack Query** owns all server data. Query keys: `['cases', filters]`, `['case', id]`, `['messages', caseId]`, `['documents', caseId]`, `['appointments', caseId]`, `['letters', caseId]`, `['notifications']`, `['reports', name, params]`.
- **`socketStore`:** connection status; used for the offline/reconnecting banner.

### 8.3 WS → query invalidation map (implement as one table-driven handler in `src/socket/`)

| WS event | Action |
|---|---|
| `case:state_changed` | invalidate `['case', id]`, `['cases']`; toast |
| `message:new` | append into `['messages', caseId]` cache (no refetch); unread badge |
| `document:uploaded` | invalidate `['documents', caseId]` |
| `notification:new` | prepend to `['notifications']`; bell badge |
| `ai:fallback` | flip feature-scoped UI to manual mode (§8.6); invalidate `['case', id]` |
| `appointment:reminder` | toast + invalidate `['appointments', caseId]` |

### 8.4 Auth plumbing (axios)

Single axios instance, `withCredentials: true`. Request interceptor injects `Authorization: Bearer <accessToken>`. Response interceptor on 401 `TOKEN_EXPIRED`: **single-flight** refresh (one `/auth/refresh` at a time; concurrent 401s await the same promise), retry originals once; refresh failure → clear `authStore` → `/login`. Socket reconnects with the fresh token after each refresh.

### 8.5 Fallback UX (PRD §6.6 table — binding)

| Feature | Fallback UI |
|---|---|
| Classifier | case form shows domain dropdown: "AI classifier is currently unavailable — please choose the legal area that best matches your problem" |
| Summariser | volunteer sees "Summary not available — please review the document manually"; **citizen sees no failure message** |
| Letter draft | "Draft with AI" disabled + tooltip; editor pre-filled with the six section headings as scaffolding |
| Outcome predictor [v1.1] | rendered nothing — no error |

### 8.6 Loading / empty / error states (PRD §8 "failure path first-class")

Every TanStack Query surface renders all four states: skeleton (loading), designed empty state, inline error + retry, data. Global `ErrorBoundary` per route. Offline banner driven by `socketStore` + `navigator.onLine`.

### 8.7 Image asset management strategy (AD-12 — binding)

All images in the app flow through **one typed config object**. No component may contain an image URL or import an image file directly.

```ts
// apps/web/src/assets/images.ts
import logo from './local-images/logo.png';
import hero from './local-images/hero.jpg';

export interface ImageAsset {
  src: string;
  alt: string;                       // mandatory — WCAG 2.2 AA (PRD §8.3)
  source: 'local' | 'unsplash';
  width?: number;
  height?: number;                   // set both when known — prevents CLS (NFR-P04)
}

export const IMAGES = {
  logo:            { src: logo, alt: 'LegalAid — Justice Connect', source: 'local' },
  hero:            { src: hero, alt: 'Volunteer lawyer consulting with a citizen', source: 'local' },
  emptyCases:      { src: 'https://images.unsplash.com/photo-XXXXXXXX?auto=format&fit=crop&w=800&q=70',
                     alt: 'Empty desk with notepad', source: 'unsplash', width: 800, height: 533 },
  // ...one entry per image used anywhere in the app
} as const satisfies Record<string, ImageAsset>;

export type ImageKey = keyof typeof IMAGES;
```

Rules: (1) local files live only in `src/assets/local-images/` and are imported at the top of `images.ts` so Vite fingerprints/bundles them; (2) Unsplash entries use `images.unsplash.com` URLs with `auto=format&fit=crop&w=<size>&q=70` params; (3) components consume via `IMAGES.key` (optionally through a small `<AppImage imageKey="hero" />` wrapper adding `loading="lazy"` and dimension attributes); (4) `<link rel="preconnect" href="https://images.unsplash.com">` in `index.html`; (5) ⚠️ Unsplash hotlinking is fine for a course project but VERIFY Unsplash API/attribution terms before any production use — external image requests also disclose user IPs to a third party (privacy note).

### 8.8 Charts (FR-105)

`recharts` ⚠️ on the admin dashboard: **line** (case volume trend), **bar** (volume by domain), **pie** (outcome distribution), **stacked bar** (volunteer utilisation). Each chart's data comes from the corresponding `/reports/*` endpoint; each has an adjacent "Export CSV" button hitting the same endpoint with `Accept: text/csv`.

### 8.9 Accessibility baseline (PRD §8.3 — detailed in the UI/UX spec, binding here)

Semantic HTML first; keyboard-complete flows; visible focus; contrast ≥4.5:1 text / ≥3:1 UI; form errors in `aria-live="polite"`; state timeline screen-reader readable (ordered list, not visual-only); `prefers-reduced-motion` respected; `<html lang="en">`.

---

## 9. Error Handling Strategy (end to end)

1. **HTTP:** every thrown Nest exception → `AllExceptionsFilter` → envelope §7.2. Unknown errors → 500 `INTERNAL`, stack logged (pino, PII-scrubbed), never leaked to client.
2. **AI:** never an HTTP error — always the 200 fallback path (§5.6). `AIInteractionLog` row on every call, success or not.
3. **Concurrency:** 409 `VERSION_CONFLICT` (cases) / `SLOT_CONFLICT` (appointments) → FE refetches and prompts user to retry (PRD §8.5).
4. **Uploads:** 413 `FILE_TOO_LARGE` / 415 `UNSUPPORTED_FILE_TYPE`; partial network failure → client retries whole upload (resumable upload is [v1.1]).
5. **Extraction failure:** not an error — `extraction_status=failed`, manual-review UX (FR-056).
6. **WS:** reconnect + `/since` catch-up (FR-084); optimistic message sends rolled back on server reject.
7. **Frontend:** route-level ErrorBoundaries; TanStack Query retry (2, exponential) for idempotent GETs only.

---

## 10. Deployment & Environments

### 10.1 Environment variables (complete — mirror in `.env.example`)

| Variable | Example (dev) | Used by |
|---|---|---|
| `NODE_ENV` | `development` | api |
| `PORT` | `3000` | api |
| `CLIENT_URL` | `http://localhost:5173` | api (CORS) |
| `DATABASE_URL` | Neon pooled connection string + `sslmode=require` — **the only database, no local alternative** | prisma runtime |
| `DIRECT_DATABASE_URL` | Neon direct (non-pooler) connection string | prisma migrate |
| `JWT_ACCESS_SECRET` / `JWT_REFRESH_SECRET` | (random long strings) | api |
| `JWT_ACCESS_EXPIRES_IN` / `JWT_REFRESH_EXPIRES_IN` | `15m` / `7d` | api |
| `CITIES` | `Karachi,Lahore,Islamabad,Rawalpindi,Faisalabad,Multan,Peshawar,Quetta` | api |
| `GENERAL_AI_API_KEY` | Anthropic API key | api only, never web |
| `AI_MODEL` | `claude-haiku-4-5-20251001` | api |
| `UPLOAD_DIR` | `./uploads` (relative to `apps/api`, gitignored) | api |
| `MAX_FILE_SIZE_MB` | `10` | api |
| `VITE_API_URL` / `VITE_WS_URL` | frontend build-time API/WS base URLs | web (build-time; **no secrets ever**) |

There is no `S3_*` group and no `SMTP_*`/`MAIL_FROM` group — those were part of the v2.0 MinIO/Mailpit plan and were never implemented.

### 10.2 Local development (no containers)

There is no `docker-compose.yml`, no `Dockerfile`, and no container runtime involved anywhere in this project's development or deployment story. Getting a local environment running is:

1. `cp .env.example .env` and fill in a real Neon `DATABASE_URL`/`DIRECT_DATABASE_URL` plus the other keys above.
2. `pnpm install` (from repo root — pnpm workspace).
3. `pnpm db:generate` then `pnpm db:migrate` (Prisma, against Neon).
4. `pnpm dev:api` in one terminal, `pnpm dev:web` in another.

Tesseract OCR requires the `tesseract` binary to be installed directly on the machine running the API (via the OS package manager) — there is no Docker image to bundle it into. Uploaded files land in `apps/api/uploads/`, a plain gitignored folder.

### 10.3 CI (GitHub Actions outline)

`pnpm install` → `prisma migrate deploy` + seed against a Neon branch/database provisioned for CI (no local Postgres service container, consistent with AD-04) → `pnpm --filter api test -- --coverage` (fail <60% on `src/modules/**/*.controller.ts`) → `pnpm --filter web build` → `pnpm --filter web test`.

### 10.4 Test strategy (PRD §8.7, unchanged; Prisma-adjusted)

- Unit: `CaseStateMachine` exhaustive matrix; scope logic; `FallbackEngine` (mock `LLMProvider` → error / timeout / malformed JSON / unknown enum / low confidence); appointment conflict logic.
- Integration (Jest + Supertest, test DB): every guarded route × (correct role 2xx, wrong role 403, out-of-scope 404); every §4.2 transition success + invalid → 409; refresh rotation + replay revocation; upload allowlist.
- Coverage gate: ≥60% on controllers (course rubric).
- E2E [v1.1]: Playwright — citizen submit→first-response; volunteer assignment→letter-sent.

---

## 11. Traceability — Architecture → PRD

| Architecture element | PRD source |
|---|---|
| AD-01 Vite SPA | Course brief stack; NFR-S01 |
| AD-02 Prisma + §4.6 concurrency pattern | App. B #1; §8.5 concurrent reassignment |
| AD-03 AnthropicProvider behind LLMProvider | App. B #2; §6.1; FR-064 |
| §4.3 schema | §7.1 entities; §7.3 indexes |
| §4.5 append-only | §4.3; FR-123; §7.1 |
| §4.7 exclusion constraint | FR-093; §8.5 |
| §5.3 state machine | §4.1–4.3; FR-026 |
| §5.4/5.5 events + gateway | §4.4; FR-080/084 |
| §5.6 AI subsystem | §6.1–6.8; FR-060..070 |
| §5.7 document pipeline | FR-050..059; §7.5 |
| §6 security | §3.3–3.5; NFR-S01..S15; FR-008..013 |
| §7 API + Swagger | §5 FRs; course brief Swagger mandate |
| §8 frontend | §2.5; §6.6 fallback UX; FR-105; §8.3 |
| §10 compose/env | §8.6; NFR-S07; course one-command rubric |

## 12. Assumptions Log (made here because sources were silent)

| ID | Assumption |
|---|---|
| A-01 | `Case.title` is auto-derived server-side (first 80 chars of description); PRD lists the field but no source for it. |
| A-02 | Cities are env-configured string codes (`CITIES`); source names three cities but not which (OQ-01). |
| A-03 | Letter "Approve & Send" is one action; "sent" = published in-app to the citizen + notification. No email delivery of letters, ever — not an MVP cut, email doesn't exist (§5.6a / AD-09). |
| A-04 | `Appointment.endsAt` added as a stored column to make the exclusion constraint indexable. |
| A-05 | `InviteToken` and `AuthActionToken` tables derived from FR-002/006/007 (PRD's entity list omits them); reset-token TTL set to 1h (PRD silent). |
| A-06 | `failedLoginCount`/`lockedUntil` columns on `User` to make FR-010 lockout restart-proof. |
| A-07 | CSRF via SameSite=Lax + custom-header check on the two cookie endpoints; full double-submit deferred to [v1.1] (NFR-S05 intent preserved). |
| A-08 | *(Superseded)* v2.0 assumed Mailpit would replace PRD's Mailhog. Neither was built — no SMTP transport exists at all (AD-09). |
| A-09 | *(Superseded)* v2.0 assumed MinIO would replace PRD §7.5 "local disk MVP". As-built, storage reverted to plain local disk — closer to the PRD's original default than to v2.0's MinIO plan (AD-08). |
| A-10 | Volunteer onboarding ended up with two coexisting paths (invite-token + self-serve application, AD-16) rather than the single invite-only path both the PRD and v2.0 architecture assumed. |
| A-11 | A public marketing/landing site (AD-17) was added; v2.0 and the UI Design doc both assumed an authenticated-first app with no public landing page. |

## 13. Open Questions

| ID | Question | Blocking? |
|---|---|---|
| OQ-01 | Real city names/codes for the three cities (seed + `CITIES` env). | No — placeholders work for the demo. |
| OQ-02 | Anthropic no-training-on-inputs terms confirmation (PRD §6.7). | Before demo write-up, not before build. |
| OQ-03 | Exact Unsplash photo IDs for `images.ts`. | No — chosen during UI/UX phase. |

## 14. Suggested Implementation Order (Claude Code)

0. Scaffold monorepo (pnpm workspaces, ts-config, empty apps) → confirm `.env` reaches Neon and `pnpm dev:api` boots cleanly (no compose/health-check step — there is no container runtime in this project).
1. `packages/database`: schema §4.3 verbatim + raw-SQL migration §4.7 + seed.
2. `packages/shared`: enums, error codes, DTOs, ws-events.
3. Backend vertical slices in this order: auth → users → cases (state machine first, fully unit-tested) → messages → gateway → documents+storage+extraction → appointments → letters → ai → notifications → reports → audit.
4. Frontend: scaffold + `images.ts` + auth plumbing → dashboards → case workspace tabs → fallback UX → admin charts.
   *(If building frontend-first per team preference: stand up MSW mocks generated from §7's contract first, then swap to the live API.)*
5. Harden pass: fallback-path tests, coverage gate, seed-data demo walkthrough of the two graded flows.

## 15. Change Log

| Version | Date | Change |
|---|---|---|
| 1.0 | 2026-07-10 | Initial architecture (TypeORM, two repos, local Postgres only). |
| 2.0 | 2026-07-12 | Prisma (AD-02) with explicit concurrency + exclusion-constraint patterns; pnpm monorepo (AD-05) with `packages/database|shared|ts-config`; Neon + local dual-mode DB (AD-04); MinIO dev storage (AD-08); Mailpit dev email (AD-09); image asset strategy (AD-12); all third-party libs flagged VERIFY-AT-INSTALL; assumptions/open-questions logs added. |
| 2.1 | 2026-07-14 | Updated to match what was actually built, which diverged from v2.0's plan in several places: **removed Docker entirely** — no docker-compose, no local Postgres fallback, no containers anywhere (AD-04 rewritten, §4.2 rewritten, §10.2 rewritten from a compose services table to a plain local-dev walkthrough); **removed MinIO** — document storage is plain local disk (AD-08 rewritten); **removed Mailpit/SMTP/nodemailer** — no email capability exists, reclassified [FUTURE] (AD-09 rewritten, `mail`/`jobs` modules removed from the module map); added **AD-16 volunteer self-serve application** flow (coexists with the original invite-token flow) and **AD-17 public marketing/landing site** (`/`, `/about`, `/volunteer`, `/resources`, `/crisis`), both genuinely new surfaces not in v2.0; flagged two known AI-wiring gaps found during this pass (`summariseDocument` and `draftLetter` exist but aren't yet called from the document/letter services, §5.6/§5.7). |

*End of System Architecture v2.0. Next artifact: UI/UX Specification.*
