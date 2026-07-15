# LegalAid

AI-assisted public legal services platform. Built with NestJS (API) + React/Vite (frontend) in a pnpm monorepo.

## Stack
- **Backend:** NestJS, TypeScript, Prisma ORM
- **Frontend:** React 18, Vite, TypeScript, Tailwind CSS
- **Database:** PostgreSQL via Neon (cloud, always-on — no Docker needed)
- **AI:** Anthropic Claude via `GENERAL_AI_API_KEY`
- **Auth:** JWT (access + refresh tokens), argon2 password hashing
- **Real-time:** Socket.io

## No email verification
Users register directly. The system prevents duplicate emails at the database level (unique constraint on `user.email`).

## No Docker
Database is Neon (cloud). File uploads go to local disk (`uploads/`). No containers needed for local dev.

## Setup
1. Clone the repo
2. `cp .env.example .env` and fill in your Neon `DATABASE_URL` and keys
3. `pnpm install` (from root)
4. `pnpm db:generate` then `pnpm db:migrate`
5. `pnpm dev:api` (Terminal 1) + `pnpm dev:web` (Terminal 2)

## Structure

```text
legalaid/

├── apps/
│   ├── api/          # NestJS backend (port 3000)
│   └── web/          # React + Vite frontend (port 5173)
├── packages/
│   ├── database/     # Prisma schema + client
│   ├── shared/       # Shared TypeScript types
│   └── ts-config/    # Shared tsconfig bases
├── .env.example
└── pnpm-workspace.yaml
```

## Key notes
- `GENERAL_AI_API_KEY` is the Anthropic API key — never expose it to the frontend
- `UPLOAD_DIR` defaults to `./uploads` relative to `apps/api` — gitignored
- Swagger docs available at `http://localhost:3000/api/docs` once the API is running
