# Technical Architecture

- **Status:** Accepted — MVP architecture finalized (2026-12-24)
- **Related:** ADR-001…ADR-004 (`docs/decisions/`), `docs/DATABASE.md`, `docs/IMPLEMENTATION.md`

## 1. Overview

ReadMyThoughts is a full-stack web application supporting multiple users, individual public websites, and personal writing. It is a **modular monolith**: one Next.js application on Vercel backed by Supabase (PostgreSQL, Auth, Storage). No microservices or additional infrastructure.

Core architectural priorities:

- Clear ownership and data isolation for every user.
- Published-only public content; drafts and unpublished profiles never leak.
- Simple, typed, server-only data access.
- Fast, server-rendered, SEO-friendly public pages.
- Reusable design tokens/components for the single approved theme.

## 2. Technology Stack

| Layer | Technology | Notes |
|---|---|---|
| Framework | Next.js (App Router), current stable version pinned in Phase 1 | Server Components by default; Server Actions for mutations |
| Language | TypeScript (`strict: true`) | No unjustified `any` |
| Styling | Tailwind CSS with CSS custom-property design tokens | Tokens defined in `docs/DESIGN.md` |
| Components | shadcn/ui primitives, adapted to project tokens | Not used with default theme look |
| Database | PostgreSQL (Supabase) | Direct/session + transaction pooler connections |
| ORM / migrations | Drizzle ORM + drizzle-kit | Server-only data access (ADR-001) |
| Auth | Supabase Auth + `@supabase/ssr` | Email/password, verification, password reset (ADR-001) |
| Storage | Supabase Storage | Public `media` bucket with per-user RLS (ADR-003) |
| Rich-text editor | Tiptap, storing validated JSON | Allowlisted schema (ADR-004) |
| Validation | Zod | Shared input/env validation on the server |
| Testing | Vitest (unit/integration), Playwright (E2E smoke) | Introduced in Phase 1 |
| Tooling | ESLint, Prettier, GitHub Actions CI | Quality gates from Phase 1 |
| Hosting | Vercel | Preview deployments from Phase 1; production in Phase 11 |
| Version control | GitHub | Specs tracked in Git; commits require approval |

## 3. Module Boundaries

Keep the application organized by feature while sharing infrastructure. Exact folder names are established in Phase 1; the separation below is required.

- **Routing/UI (`app/`)** — public routes, auth pages, onboarding, dashboard pages. Thin: compose feature modules, no direct SQL.
- **Auth module** — Supabase server/browser clients, session refresh, `requireUser()`-style guards, onboarding bootstrap.
- **Database module (`db/`)** — Drizzle schema, connection setup, migrations, server-only published-content helpers.
- **Feature modules** — `profile`, `social`, `projects`, `writing`, `media`; each owns its validation (Zod), server actions/data functions, and feature components.
- **Shared UI** — design-token styles, layout/public shell components, generic primitives.
- **SEO module** — metadata builders, JSON-LD (if used), sitemap, robots.

Rules:

- Database access and Supabase privileged operations are server-only (guarded with `server-only`); never imported by Client Components.
- Server Actions/Route Handlers validate input with Zod, authenticate, and check ownership before writing.
- Client Components receive only the data they need; no secrets or other users' data cross the boundary.
- Do not build provider/adapter abstractions for future social integrations in the MVP. Manual preview data and card components are sufficient extension points.

## 4. Route Structure

Canonical route map; full details and reserved-name policy are in ADR-002.

**Public**

- `/` — product landing page
- `/[username]` — public profile homepage
- `/[username]/writing` — writing archive (10 published articles per page; `?page=N`)
- `/[username]/writing/[slug]` — published article (focused reading layout within the public shell)
- `/[username]/projects` — all projects archive

**Auth / onboarding**

- `/signup`, `/login`, `/forgot-password`, `/reset-password`, `/auth/callback`
- `/onboarding` (authenticated; creates first profile)

**Dashboard (authenticated owner)**

- `/dashboard` — overview (publication status, public URL, quick links)
- `/dashboard/profile` — profile fields, avatar, publish/unpublish, username (locked after first publish)
- `/dashboard/social` — sidebar social links + up to four social activity cards
- `/dashboard/projects`, `/dashboard/projects/new`, `/dashboard/projects/[id]/edit`
- `/dashboard/posts`, `/dashboard/posts/new`, `/dashboard/posts/[id]/edit`
- `/dashboard/appearance` — section visibility and ordering
- `/dashboard/settings` — account info, password reset, sign out

`/dashboard/integrations` is removed in the MVP; `/dashboard/social` replaces it.

Routing constraints:

- `/[username]` occupies the root segment. New top-level routes must be added to the reserved-username list and its tests before merging.
- Incoming usernames are normalized to lowercase; uppercase variants redirect permanently to the lowercase canonical URL.
- `/` and all other static routes take precedence over `/[username]`.

## 5. Authentication and Authorization Boundaries

See ADR-001 for the full decision.

- Supabase Auth (email + password) manages identity. Email verification is required; password reset via email. No social login; account deletion is out of scope for the MVP.
- `@supabase/ssr` manages cookie sessions. A request-level refresh handler keeps sessions fresh. `/dashboard/*` and `/onboarding` redirect unauthenticated visitors to `/login`.
- Server authorization always resolves the user via `supabase.auth.getUser()`. Client-provided user ids are ignored.
- **Drizzle is the sole application data layer** and is server-only. Every private query is scoped by the session `user_id`; every mutation verifies row ownership before writing.
- **RLS defense-in-depth:** RLS enabled with default-deny (no permissive policies for `anon`/`authenticated`) on all application tables; privileges revoked from those roles. The app never queries app tables through Supabase's Data API.
- Service-role key is never exposed to the client and is not required for MVP runtime flows.
- New users without a profile are routed to `/onboarding`, which creates an unpublished profile (`is_published = false`) with default homepage sections.
- Publishing is explicit on `/dashboard/profile`. Unpublished profiles return 404 on every public route. Username is immutable once `first_published_at` is set.

## 6. Data Model and Published-Content Strategy

Full schema: `docs/DATABASE.md`. Tables: `profiles`, `profile_sections`, `social_links`, `social_posts`, `projects`, `posts`, `media`.

**Reusable published-content helpers (server-only):**

- `getPublishedProfile(username)` — lowercases input; requires `is_published = true`; returns `notFound()` otherwise.
- `getPublishedPost(username, slug)` — requires published profile + `status = 'published'`.
- List helpers (`listPublishedPosts`, `listFeaturedProjects`, `listProjects`, `listSocialPosts`, `listSocialLinks`, `getHomepageSections`) always filter by the published profile and published status where applicable.
- Sitemap helper returns only published profiles and published posts of published profiles.

**Draft/unpublished privacy invariants:**

- Every public route (`/[username]`, writing archive, article, projects archive) begins with the published-profile lookup. Unpublished or missing profile → HTTP 404.
- Missing or draft article, unknown slug, or invalid page → HTTP 404.
- Drafts never appear in homepage recent writing, archive lists, metadata, Open Graph data, or sitemap.
- Hidden homepage sections do not disable their dedicated routes (`/writing`, `/projects`) for a published profile.
- Dashboard reads use separate owner-scoped helpers; public helpers are never used for dashboard data.

**Correct 404 status:** Public dynamic route segments must return a real HTTP 404, not a 200 streamed page containing "not found" content. Perform the published lookup before rendering/streaming (e.g., in the page/metadata pipeline) and avoid `loading.tsx`/Suspense boundaries above these lookups that could flush a 200 status early. E2E tests must assert the status code for unpublished profile, missing username, missing article, and draft article URLs.

## 7. Public Page Security and SEO

- Public pages are server-rendered (React Server Components) using data fetched server-side. Client JavaScript is limited to interactive islands (mobile navigation, editor, forms).
- **Metadata** (via Next.js `generateMetadata` or equivalent per pinned version):
  - Profile: title derived from display name + ReadMyThoughts; description from tagline/bio (or site default); `og:type=profile`; image = cover/avatar if available, otherwise default site OG image; canonical `https://readmythoughts.in/[username]`.
  - Article: title = article title + display name; description from plain-text excerpt (~160 chars); `og:type=article`; image = article cover or default; canonical lowercase article URL.
  - Writing archive / projects archive: title and description derived from the profile; canonical archive URLs; page parameter respected for pagination metadata.
  - Landing: site title/description, default OG image.
- All canonical/Open Graph URLs are absolute using `NEXT_PUBLIC_SITE_URL` (`https://readmythoughts.in` in production). Metadata must never include draft content.
- **Sitemap** (`/sitemap.xml`): landing page, each published profile, their writing/projects archives, and each published article of a published profile. Drafts and unpublished profiles are excluded.
- **Robots** (`/robots.txt`): allow public pages; disallow `/dashboard`, `/onboarding`, `/auth`, `/api`.
- **External links** (social links, social cards, project links, article links): `http:`/`https:` only; rendered with `target="_blank"` and `rel="noopener noreferrer"` (article-rendered links additionally `nofollow ugc`).
- **Public form surface:** only auth forms and onboarding are public; all other mutations require authentication.
- **Security headers:** baseline headers configured at deployment (`X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`, frame protections; CSP evaluated during Phase 11).
- Auth rate limits are enabled through Supabase Auth settings; production email uses custom SMTP configured in Phase 11.

## 8. Media Architecture

See ADR-003 for full details.

- Supabase Storage bucket `media`, public-read, per-user object paths `{userId}/{category}/{uuid}.{ext}` (`avatars`, `projects`, `posts`, `social`).
- Browser uploads directly using the authenticated `@supabase/ssr` client; Storage policies restrict writes/deletes to the caller's `auth.uid()` prefix. Allowed types: JPEG/PNG/WebP; max 5 MiB; no SVG/GIF.
- Server action registers uploads in the `media` table after verifying ownership, existence, type, and size; invalid uploads are deleted immediately.
- Owning rows reference `media.id`; replacement/delete removes old objects and rows. Abandoned uploads older than 24 hours are swept by an optional maintenance script.
- Images are rendered with `next/image` using `remotePatterns` for the Supabase Storage host.

## 9. Rich-Text Architecture

See ADR-004 for full details.

- `posts.content_json` stores validated Tiptap JSON only; no raw HTML is stored or rendered.
- Allowlisted nodes: `doc`, `paragraph`, `heading` (levels 2–4), `bulletList`, `orderedList`, `listItem`, `blockquote`, `codeBlock`, `hardBreak`, `text`. Marks: `bold`, `italic`, `link` (`http:`/`https:` only).
- Server-side Zod validation on every save; size/node/text limits enforced; unknown nodes/marks/attrs rejected.
- Rendering maps the JSON to React elements server-side; no `dangerouslySetInnerHTML`; links get safe rel attributes.
- Reading time (≈200 wpm, min 1 minute) and excerpt (~160 chars plain text) are derived from the document, not stored.

## 10. Database Connection and Migrations

- **Runtime (`DATABASE_URL`):** Supabase pooler in transaction mode (port 6543), `prepare: false` with `postgres.js`; small per-instance pool (Vercel serverless).
- **Migrations/admin (`DIRECT_DATABASE_URL`):** direct or session-mode connection (port 5432); used by `drizzle-kit` only, never at request time.
- Migrations are committed and applied deliberately per environment (development → staging → production). No automatic migrate-on-start in production.
- Account/data deletion is out of MVP scope; schema cascades from `auth.users` and `profiles` are defined for integrity.

## 11. Environment Variables

| Variable | Scope | Purpose |
|---|---|---|
| `NEXT_PUBLIC_SITE_URL` | Client/server | Canonical origin (`https://readmythoughts.in` in production) |
| `NEXT_PUBLIC_SUPABASE_URL` | Client/server | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Client/server | Supabase anon key (Data API default-deny) |
| `DATABASE_URL` | Server-only | Pooled runtime Postgres connection |
| `DIRECT_DATABASE_URL` | Server-only | Direct/session connection for migrations |

- Environment variables are validated at startup/server module load with Zod. `.env.example` lists names only; `.env*` is ignored by Git. Secrets are never logged or sent to clients.

## 12. Security Baseline

- Server-side authorization on every mutation and private read; ownership checks are mandatory and tested.
- Zod validation on all user input, including route params where applicable, form payloads, Tiptap JSON, preview JSON, URLs, and filenames/paths.
- No `dangerouslySetInnerHTML` on user content; no raw HTML storage.
- Public output escapes by default through React; external links are safe (`noopener noreferrer`, allowlisted protocols).
- Never expose stack traces or database errors to visitors; generic error states in UI.
- Secrets only in server environment variables; service-role key never in client bundles.
- RLS + privilege revokes on all app tables; Storage policies scoped to `auth.uid()` prefix.
- Draft/privacy rules enforced in the data helper layer, plus automated regression tests.

## 13. Testing and Tooling Strategy

- **Unit (Vitest):** username rules/reserved list, slug generation/rules, Tiptap validation + renderer, preview JSON validation, reading time, URL validation.
- **Integration:** ownership checks, published-content helpers (draft/unpublished exclusion), slug immutability, section ordering/visibility, media registration rules.
- **E2E smoke (Playwright):** signup/onboarding/publish → public profile; draft not publicly reachable (404); article read; dashboard route protection.
- **CI (GitHub Actions):** install, typecheck, lint, test, production build on pull requests.
- **Definition of Done and workflow:** see `docs/IMPLEMENTATION.md`.

## 14. Architecture Decision Records

| ADR | Title |
|---|---|
| [ADR-001](decisions/ADR-001-authentication-and-database-boundaries.md) | Authentication and database access boundaries |
| [ADR-002](decisions/ADR-002-username-rules-reserved-names-and-routes.md) | Username rules, reserved names, and route structure |
| [ADR-003](decisions/ADR-003-media-storage-and-upload-security.md) | Media storage and upload security |
| [ADR-004](decisions/ADR-004-rich-text-storage-validation-and-rendering.md) | Rich-text storage, validation, and rendering security |

## 15. Open Architectural Items

- Homepage project limit: "two to four featured projects" vs "maximum six projects on the homepage" (working default: up to 4 featured projects on the homepage; all projects on `/[username]/projects`). See `docs/PRD.md` §11.
- Final font pairing and token values require visual approval before Phase 4 UI polish; proposed values are in `docs/DESIGN.md`.
- Landing page copy/messaging must be supplied before Phase 10.
- Whether tagline and bio are required before first publication (working default: optional; only username and display name required).
