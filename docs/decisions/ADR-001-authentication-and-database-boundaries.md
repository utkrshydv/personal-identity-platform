# ADR-001: Authentication and Database Access Boundaries

- **Status:** Accepted
- **Date:** 2026-12-24
- **Deciders:** Product owner, Architecture

## Context

ReadMyThoughts is a multi-user Next.js application on Vercel with a Supabase PostgreSQL database. Two data paths are available:

1. **Supabase Auth + `@supabase/ssr`** — manages identities, sessions, email verification and password reset. It can also issue access tokens accepted by Supabase's auto-generated Data API (PostgREST).
2. **Drizzle ORM over a direct PostgreSQL connection** — typed server-side queries and migrations. The Drizzle connection authenticates as the database owner, which **bypasses Row Level Security (RLS)**.

Without an explicit boundary, authorization would be enforced inconsistently, and tables exposed through Supabase's Data API could leak drafts or account data.

## Decision

### Stack

- Next.js App Router with TypeScript (`strict`).
- Supabase Auth for identity and session management.
- `@supabase/ssr` for cookie-based server-side session handling.
- Drizzle ORM as the **primary and only application data-access layer** for application tables.
- PostgreSQL hosted on Supabase.
- Zod for server-side input and environment validation.
- PostgreSQL RLS enabled on every application table as defense-in-depth.

### Authentication

- MVP supports **email and password** only. No social/OAuth login. Account deletion is out of scope.
- Email verification is required before an account can use the dashboard. Password reset uses Supabase's email recovery flow.
- Auth pages: `/signup`, `/login`, `/forgot-password`, `/reset-password`, and `/auth/callback` (exchanges verification/recovery codes for a session).
- Sessions are stored in cookies managed by `@supabase/ssr`. A request-level refresh handler (Next.js middleware/proxy per the pinned Next.js version) refreshes sessions for matched routes.
- `/dashboard/*` and `/onboarding` require an authenticated session; unauthenticated visitors are redirected to `/login`.
- Authorization decisions on the server use `supabase.auth.getUser()` (validated with Supabase Auth), never the unverified cookie contents from `getSession()`. Client-supplied IDs are never trusted.
- After authentication, a user without a profile row is routed to `/onboarding` to claim a username and set a display name. A new profile is created unpublished (`is_published = false`) with the four default homepage sections. See ADR-002.

### Database access boundary

- Drizzle database code lives in a server-only module (guarded with the `server-only` package) and is never imported by Client Components.
- All mutations happen through Server Actions or Route Handlers that, in order:
  1. Validate input with Zod.
  2. Authenticate the caller and obtain `userId` from the verified session.
  3. Load the target row and verify `row.user_id === userId`.
  4. Write with `userId` taken from the session, never from request data.
  5. Revalidate affected paths.
- Reads of private data (dashboard pages) are scoped by `user_id = session userId`. Public reads use the dedicated published-content helpers described in `docs/ARCHITECTURE.md` and `docs/DATABASE.md`.
- **RLS stance:** RLS is enabled on every table in `public` (application tables). The app never queries via the Supabase Data API with `anon`/`authenticated` roles, so there are **no permissive RLS policies for those roles** — default deny. Migrations also revoke table privileges from `anon` and `authenticated` as defense-in-depth. RLS does not protect the Drizzle path; ownership checks and query scoping are the primary enforcement.
- **Service-role key:** never exposed to the browser and not required for MVP runtime operations (including media uploads; see ADR-003). If a future server-only task genuinely requires it, it is accessed only in a dedicated server-only module through a non-`NEXT_PUBLIC_` environment variable and is never logged or returned to clients.

### Connection strategy (Vercel runtime vs migrations)

- **Runtime (Vercel serverless):** connect through the Supabase pooler in **transaction mode** (port 6543). With `postgres.js`, set `prepare: false`. Keep the per-function pool small and let the pooler manage connections.
- **Migrations / admin scripts:** use the direct (or session-mode) PostgreSQL connection on port 5432 via `DIRECT_DATABASE_URL`. Never run migrations through the transaction pooler.
- `drizzle-kit` reads `DIRECT_DATABASE_URL`; the runtime client reads `DATABASE_URL`.
- Migrations are committed to the repository and applied deliberately to staging/production; they are never run automatically at request time.

### Environment variables (names only)

| Variable | Exposure | Purpose |
|---|---|---|
| `NEXT_PUBLIC_SITE_URL` | Public | Canonical origin, e.g. `https://readmythoughts.in` |
| `NEXT_PUBLIC_SUPABASE_URL` | Public | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Public | Supabase anon key (RLS/Data API deny by default) |
| `DATABASE_URL` | Server-only | Pooled runtime connection (transaction mode, `prepare: false`) |
| `DIRECT_DATABASE_URL` | Server-only | Direct/session connection for migrations |

Secrets are never committed; `.env.example` documents variable names only.

## Consequences

- **Positive:** one typed data-access path; ownership rules are explicit and testable; Data API exposure cannot leak rows; serverless connections are pooled correctly; migrations are isolated from runtime traffic.
- **Trade-offs:** RLS alone does not protect Drizzle queries, so every private query/mutation must be scoped or ownership-checked and covered by authorization tests. Developers must keep Drizzle out of client bundles and remember pooler settings.
- **Verification:** tests must cover (a) an unauthenticated request to `/dashboard` redirects to `/login`, (b) user A cannot read/update/delete user B's rows via server actions, (c) anon/authenticated Data API access to app tables returns no rows, and (d) draft rows never appear in public helpers.

## Related

- ADR-002 (username/routing)
- ADR-003 (media storage)
- ADR-004 (rich-text security)
- `docs/ARCHITECTURE.md`, `docs/DATABASE.md`
