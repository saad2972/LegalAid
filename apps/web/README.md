# LegalAid — Web

React 18 + Vite + TypeScript frontend for LegalAid. Talks to the NestJS API in `apps/api`, but ships with MSW mocks so it runs standalone while that backend is still in progress.

## Setup

From the repo root:

```bash
pnpm install
```

Then create `apps/web/.env` from the example and fill in the values (defaults match the local API):

```bash
cp apps/web/.env.example apps/web/.env
```

```
VITE_API_URL=http://localhost:3000/api/v1
VITE_WS_URL=ws://localhost:3000
```

## Running the app

```bash
pnpm --filter web dev
# or, from apps/web:
pnpm dev
```

Opens on `http://localhost:5173`.

### Mock backend (MSW)

In development, `main.tsx` starts a [Mock Service Worker](https://mswjs.io/) before the app renders (`src/mocks/browser.ts` + `src/mocks/handlers.ts`), so every feature works against realistic fixture data (`src/mocks/fixtures/index.ts`) without the NestJS API running. This is dev-only — production builds never import the mocks module.

Login with any email ending in one of these to get a fixture user for that role:

| Role | Email suffix |
|---|---|
| Citizen | `@citizen.test` |
| Volunteer | `@volunteer.test` |
| Supervisor | `@supervisor.test` |
| Admin | `@admin.test` |

Password is not checked by the mock — anything works.

If you see `[MSW] Error: intercepted a request without a matching request handler`, either add a handler in `src/mocks/handlers.ts` or confirm `VITE_API_URL` matches the handlers' base URL.

## Testing

```bash
pnpm test              # watch mode
pnpm test:coverage     # single run with coverage report
```

Tests run in `jsdom` via Vitest, with the same MSW handlers mounted through `msw/node` (`src/test/server.ts`) so component and integration tests hit the same fixtures as the dev server. Setup file: `src/test/setup.ts`.

## Building

```bash
pnpm build
```

Type-checks are run separately (`tsc --noEmit`) — `vite build` does not fail on type errors by itself in this setup, so run both before shipping.

## Structure

```text
src/
├── api/            # axios singleton (client.ts) + query key factory
├── components/
│   ├── layout/      # AppShell (sidebar/topbar/drawer)
│   └── ui/          # shared component library (Button, Modal, Badge, ...)
├── features/        # one folder per domain: auth, cases, documents, letters,
│                     # appointments, messages, notifications, reports, users
│                     # each with api/ (axios calls) and hooks/ (TanStack Query)
├── lib/              # small framework-agnostic helpers (cn, chart colours, sockets)
├── mocks/            # MSW handlers + fixtures (dev + test only)
├── routes/           # React Router config + RoleGuard
├── socket/           # socket.io lifecycle + WS-event-to-query-cache handlers
├── stores/           # Zustand: authStore (memory-only token), uiStore, socketStore
├── test/             # Vitest setup + MSW node server
├── types/            # shared domain types (User, Case, ErrorEnvelope, ...)
└── utils/            # dates.ts, errors.ts — small pure helpers
```

## Notes

- **No email verification.** Registration logs the user in immediately.
- **Access tokens live in memory only** (`authStore`, no persist middleware) — a page reload triggers a silent `/auth/refresh` via cookie, per NFR-S01.
- **No Docker required** — this app only needs the dev server; it talks to the API over HTTP/WS on `localhost:3000`.
