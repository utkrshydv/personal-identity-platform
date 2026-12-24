# Implementation Roadmap

- **Status:** Revised and dependency-ordered (2026-12-24)
- **References:** `docs/PRD.md`, `docs/DESIGN.md`, `docs/ARCHITECTURE.md`, `docs/DATABASE.md`, `docs/decisions/ADR-001…004`, `docs/GLOSSARY.md`

## Development Philosophy

Build ReadMyThoughts incrementally using an AI-first agentic workflow. Each phase must produce a usable, reviewable result. Do not begin multiple phases simultaneously. Do not implement future features during the MVP unless explicitly approved.

## Phase Overview

| Phase | Name | Depends on |
|---|---|---|
| 0 | Architecture & Decision Finalization | — |
| 1 | Project Scaffolding & Developer Tooling | 0 |
| 2 | Authentication & Account Setup | 1 |
| 3 | Profile Management | 2 |
| 4 | Public Profile Homepage | 3 |
| 5 | Social Activity Management | 3, 4 |
| 6 | Projects Management | 3, 4 |
| 7 | Writing Editor & Publishing | 2, 3 |
| 8 | Public Writing Archive & Article Pages | 4, 7 |
| 9 | Appearance & Section Customization | 2, 4, 5, 6, 8 |
| 10 | Landing Page | 1, 2 |
| 11 | SEO, Production Readiness & Deployment | 1–10 |

---

## Phase 0 — Architecture & Decision Finalization

**Objective:** Freeze architecture, product scope, design tokens, data model, and roadmap before writing code.

**Scope / deliverables**
- [x] Update `docs/PRD.md`, `docs/DESIGN.md`, `docs/ARCHITECTURE.md`, `AGENTS.md`, `README.md`.
- [x] Create `docs/decisions/ADR-001…ADR-004`, `docs/DATABASE.md`, `docs/GLOSSARY.md`.
- [x] Rewrite `docs/IMPLEMENTATION.md` as a dependency-ordered roadmap.
- [x] Correct `.gitignore` so `AGENTS.md` and `docs/` are tracked.
- [ ] Owner review and approval of the specification, proposed tokens/fonts, and open questions (§Open Questions).

**Dependencies:** None.

**Deliverables:** A consistent, implementation-ready documentation set and explicit approval to begin Phase 1.

**Acceptance criteria**
- Every public route and dashboard capability has a defined purpose and an owning phase.
- Schema supports every MVP feature with no future-only tables.
- Auth, authorization, draft-privacy, media, and rich-text rules are explicit and testable.
- No contradictory or duplicated phases remain.
- No application code, dependencies, or scaffolding exist.

**Non-goals:** Writing code; installing packages; scaffolding Next.js; resolving open product questions without owner input.

---

## Phase 1 — Project Scaffolding & Developer Tooling

**Objective:** Create a runnable, tooled Next.js baseline with design tokens, quality gates, and preview deployment.

**Scope**
- [ ] Initialize Next.js (App Router, TypeScript strict) at the repository root; pin exact framework/dependency versions.
- [ ] Configure Tailwind CSS with the design tokens from `docs/DESIGN.md` (CSS custom properties) and Inter/Fraunces fonts (pending token/font approval, PRD §11).
- [ ] Initialize shadcn/ui primitives with project tokens (no default theme colors).
- [ ] Establish module folder conventions (`app/`, auth/db modules, feature modules, shared UI) per `docs/ARCHITECTURE.md`.
- [ ] Add ESLint, Prettier, Vitest, Playwright configs; add scripts: `dev`, `build`, `start`, `lint`, `typecheck`, `test`, `test:e2e`.
- [ ] Add Zod-based environment validation and a tracked `.env.example`; update `.gitignore` for `.env*`, `node_modules/`, `.next/`, test artifacts.
- [ ] Add a minimal placeholder root page and not-found page (no product features).
- [ ] Add GitHub Actions CI workflow running install, lint, typecheck, tests, and production build.
- [ ] Connect the repository to Vercel for preview deployments (no live database required yet).

**Dependencies:** Phase 0 approval; GitHub remote and Vercel account access.

**Deliverables:** Scaffolded application, tooling configs, design-token stylesheet, CI pipeline, working preview deployment.

**Acceptance criteria**
- `lint`, `typecheck`, `test`, and `build` pass locally and in CI.
- Preview URL serves the placeholder page.
- `.env.example` lists variable names only; no secrets committed; `.env*` ignored.
- Design tokens/fonts are available via Tailwind utilities and CSS variables.
- No authentication, database, or domain features implemented.

**Non-goals:** UI pages beyond placeholders, database/auth setup, domain features.

---

## Phase 2 — Authentication & Account Setup

**Objective:** Working email/password authentication, onboarding with username claim, and a protected dashboard shell.

**Scope**
- [ ] Provision Supabase development project; configure email/password auth, email verification, password reset, redirect URLs.
- [ ] Configure Drizzle (server-only DB module, `DATABASE_URL` pooler + `DIRECT_DATABASE_URL` migration connection, initial migration workflow).
- [ ] Migration: `profiles` and `profile_sections` with constraints, indexes, RLS enabled, and privileges revoked from `anon`/`authenticated` (ADR-001, `docs/DATABASE.md`).
- [ ] Auth module: browser/server Supabase clients via `@supabase/ssr`, session-refresh handler, server auth guard (`getUser()`), sign-out.
- [ ] Auth pages using design tokens: `/signup`, `/login`, `/forgot-password`, `/reset-password`, `/auth/callback`.
- [ ] Username validation module, reserved-name constant (ADR-002), and tests.
- [ ] `/onboarding`: authenticated, requires no existing profile; claims username + display name; creates unpublished profile (`is_published = false`) and four default `profile_sections`; handles unique-conflict errors.
- [ ] Route protection for `/dashboard/*` and `/onboarding`; authenticated users without a profile redirect to onboarding.
- [ ] Dashboard shell (functional public design language) + `/dashboard` placeholder overview + `/dashboard/settings` (show email, trigger password reset, sign out).
- [ ] Integration tests: route protection, onboarding, duplicate/reserved/invalid username, Data API denies anon table access.

**Dependencies:** Phase 1; Supabase dev project credentials; ADR-001, ADR-002.

**Deliverables:** Auth flows, onboarding, protected dashboard shell, first migrations with RLS, settings page.

**Acceptance criteria**
- Sign up → verify email → sign in → onboarding → dashboard works end to end.
- Invalid, reserved, and duplicate usernames are rejected (including concurrent-claim unique violation).
- Unauthenticated `/dashboard` and `/onboarding` redirect to `/login`; users without a profile are routed to `/onboarding`.
- Password reset and sign-out work.
- `anon`/`authenticated` Data API queries against app tables return no data.
- No account is publicly visible yet (public routes come in Phase 4).

**Non-goals:** Social/OAuth login, account deletion, profile field editing beyond onboarding, social/project/post features, publish toggle.

---

## Phase 3 — Profile Management

**Objective:** Owners can manage profile fields and avatar, and publish/unpublish their profile.

**Scope**
- [ ] Migration: `media` table; configure Storage bucket `media` (public read, MIME/size limits, per-user folder RLS policies) per ADR-003.
- [ ] Media upload module: browser upload helper, server registration action (path ownership, existence/type/size verification, `media` row creation), delete/replace cleanup.
- [ ] `/dashboard/profile`: edit display name, tagline, bio, optional location, optional contact email; avatar upload/replace/remove; validation limits and Zod schemas.
- [ ] Publish/unpublish control: sets `is_published`; sets `first_published_at` once on first publish; never cleared.
- [ ] Username lock: editable only while `first_published_at IS NULL`; server rejects changes after publication; UI shows locked state.
- [ ] Default avatar fallback asset.
- [ ] Complete `/dashboard` overview: publication status, public URL (when published), quick links.
- [ ] Tests: ownership checks, username immutability, upload validation/prefix rejection, old media cleanup, publish state transitions.

**Dependencies:** Phase 2; ADR-003.

**Deliverables:** Profile editing UI/actions, media pipeline, publish state, overview.

**Acceptance criteria**
- Profile fields persist with server-side validation; contact email validated; avatar uploads/replacements/removals work and clean up old objects.
- Invalid uploads (wrong type/oversize/wrong prefix) are rejected and removed.
- Owner can publish and unpublish; first publication locks username permanently.
- Non-owners cannot read or modify another user's profile or media.
- Profile changes are persisted with `updated_at` maintained.

**Non-goals:** Public profile rendering, social links/cards, section appearance UI, account deletion, email change.

---

## Phase 4 — Public Profile Homepage

**Objective:** Public homepage at `/[username]` using real profile data and the approved design.

**Scope**
- [ ] Server-only published-content helper `getPublishedProfile(username)` and canonical lowercase redirect; proper HTTP 404 for missing/unpublished profiles via `notFound()`.
- [ ] `PublicShell`: persistent dark sidebar (desktop), reduced sidebar (tablet), compact top bar + drawer (mobile); design tokens and typography.
- [ ] Sidebar content from profile: logo mark, avatar (or fallback), display name, tagline, bio, location, contact "Get in touch" (`mailto:` only when email set), navigation slots (Home active; hide the Writing link until the archive route exists in Phase 8, then wire it to `/[username]/writing`).
- [ ] `ProfileHero` / Introduction section: derived greeting "Hey, I'm {display name}", tagline/bio, static decorative flourish (no signature field).
- [ ] Homepage section pipeline reading `profile_sections` ordered by `position` and filtering `is_visible`; render `intro` now; later phases register their sections. Empty/unbuilt sections render nothing (no fake data in production).
- [ ] Route-level loading/error/not-found states; not-found page with real 404 status.
- [ ] Profile metadata: title, description, canonical URL, Open Graph basics, default image.
- [ ] Tests/E2E: unpublished profile 404 status, missing username 404, uppercase redirect, published homepage renders profile, hidden intro works, responsive layout, no horizontal overflow.

**Dependencies:** Phase 3; approved design tokens/fonts.

**Deliverables:** Live public profile homepage with sidebar, intro, responsive shell, 404 handling, metadata.

**Acceptance criteria**
- A published profile renders `/username` with responsive sidebar/main layout matching `docs/DESIGN.md`.
- Unpublished or missing profiles return HTTP 404 (not a 200 soft-404).
- `/[Username]` redirects permanently to lowercase canonical URL.
- Section order/visibility is honored using `profile_sections`.
- Contact link renders only when contact email is set.
- No draft/social/project/writing data is required or fabricated.

**Non-goals:** Social cards UI/data, projects UI/data, writing archive/article pages, customization UI, landing page, sidebar social links data (Phase 5).

---

## Phase 5 — Social Activity Management

**Objective:** Owners manage sidebar social links and up to four manual social activity cards; homepage renders them.

**Scope**
- [ ] Migration: `social_links`, `social_posts` with constraints/indexes/RLS (`docs/DATABASE.md`).
- [ ] `/dashboard/social`: manage one link per supported platform (Instagram, X, GitHub, YouTube, LinkedIn, optional website) with URL/host validation and ordering; manage up to four social cards.
- [ ] Social card form: platform, original URL, per-platform preview fields, optional metrics, uploaded preview image for Instagram/YouTube, ordering, delete confirmation; Zod validation per preview schema.
- [ ] Homepage "Around the internet" section: up to four ordered card components per platform; optional metrics hidden when absent; uploaded images via `next/image`; external links open original with safe `rel`; hide section when no cards or section hidden.
- [ ] Sidebar social link icons wired to public profile.
- [ ] Tests: preview validation per platform, platform URL/host validation, max-4 limit, ownership, media cleanup, public render hides missing metrics, external link attributes.

**Dependencies:** Phase 3 (media), Phase 4 (public shell + section pipeline); ADR-003.

**Deliverables:** Social dashboard page, social tables, homepage social section, sidebar social links.

**Acceptance criteria**
- Owners can add/edit/remove/reorder social links and social cards; fifth card is rejected.
- Instagram/YouTube cards require an uploaded image; X/GitHub cards have none.
- Cards link to original sources and hide unset metrics.
- Public homepage reflects changes; no social content appears for unpublished profiles.
- Section respects visibility/order from `profile_sections`.

**Non-goals:** Automated integrations, scraping, oEmbed fetching, LinkedIn activity cards, social archive page, metrics syncing.

---

## Phase 6 — Projects Management

**Objective:** Project CRUD with featured selection/order, homepage Featured Projects, and projects archive.

**Scope**
- [ ] Migration: `projects` with constraints/indexes/RLS.
- [ ] `/dashboard/projects` list, `/dashboard/projects/new`, `/dashboard/projects/[id]/edit`: title, description, required cover image upload, optional GitHub URL, optional demo URL, featured toggle, display order; delete with confirmation; Zod validation; ownership.
- [ ] Homepage "Featured Projects" section: `is_featured = true`, ordered by `position`/`created_at`, limit from shared constant (**working default: 4**; see Open Questions and `docs/PRD.md` §11); "View all projects" link to `/[username]/projects`; hide section when no featured projects or section hidden.
- [ ] `/[username]/projects` public archive route in public shell: all projects ordered; proper 404 for missing/unpublished profile; archive metadata.
- [ ] Tests: validation, cover requirement, ownership, featured/ordering queries, homepage limit constant, archive 404/status.

**Dependencies:** Phase 3 (media), Phase 4 (public shell + section pipeline).

**Deliverables:** Project management UI/actions, `projects` table, homepage Featured Projects, projects archive.

**Acceptance criteria**
- Owners can create/edit/delete projects and set featured/order; cover is required; both URLs optional and validated.
- Homepage shows only featured projects in order, within the configured limit; non-featured projects appear only in the archive.
- Archive lists all projects; "View all projects" works.
- Hiding the projects section removes it from the homepage but `/[username]/projects` remains accessible for published profiles.
- Unpublished/missing profile returns HTTP 404 on archive.

**Non-goals:** Individual project pages, multiple cover/gallery images, technology tags field (not in decided fields; see Open Questions), drag-and-drop if simple controls suffice.

---

## Phase 7 — Writing Editor & Publishing

**Objective:** Authenticated post management with the allowlisted Tiptap editor, drafts, covers, and stable slugs.

**Scope**
- [ ] Migration: `posts` with constraints/indexes/RLS.
- [ ] `/dashboard/posts`: list drafts and published posts with status, dates, edit/delete actions.
- [ ] `/dashboard/posts/new` and `/dashboard/posts/[id]/edit`: title, Tiptap editor with only allowlisted extensions (bold, italic, headings 2–4, bullet/ordered lists, blockquote, code block, link, hard break; no image extension), cover upload, status control.
- [ ] Server-side Zod validation of Tiptap JSON per ADR-004 (allowlist, link protocol, size/node/text limits); sanitize/validate external links; reject unknown nodes/marks/attributes.
- [ ] Rich-text React renderer mapping validated JSON to semantic elements; no `dangerouslySetInnerHTML`; safe link attributes.
- [ ] Slug utilities: auto-generate from title, collision suffixing, editable only while `published_at IS NULL`, unique per user, immutable after first publish.
- [ ] Publish/unpublish semantics: `status` draft/published; `published_at` set/updated on publish and retained on unpublish; delete with confirmation; ownership checks and revalidation.
- [ ] Reading-time and plain-text excerpt utilities.
- [ ] Server-only published-post helper(s) that exclude drafts.
- [ ] Tests: Tiptap validation (rejects disallowed nodes/marks/unsafe URLs), renderer output, slug auto/collision/immutability, ownership, draft exclusion from public helpers, media cleanup.

**Dependencies:** Phase 2 (auth/dashboard), Phase 3 (media); ADR-004.

**Deliverables:** Post management UI/actions, `posts` table, editor, validation/renderer modules, slug/reading-time utilities.

**Acceptance criteria**
- Owners can create, edit, save drafts, publish, unpublish, and delete posts; non-owners are denied.
- Invalid or unsafe Tiptap JSON is rejected server-side; editor cannot insert inline images.
- Slugs are auto-generated, unique per user, editable before publication, immutable after first publication.
- Drafts are never returned by public helpers.
- Cover replacement/delete cleans up media.
- Reading time computed at ~200 wpm.

**Non-goals:** Public archive/article pages (Phase 8), inline images, scheduled publishing, autosave/revisions, comments, tags, search.

---

## Phase 8 — Public Writing Archive & Article Pages

**Objective:** Public writing archive, focused article pages, and homepage Recent Writing.

**Scope**
- [ ] `/[username]/writing`: paginated archive (10 per page via `?page=N`), writing cards (cover, title, date, reading time), pagination controls; 404 for invalid/out-of-range page or unpublished/missing profile; metadata incl. canonical/pagination.
- [ ] `/[username]/writing/[slug]`: article page inside the public shell with focused reading layout; cover, serif title, date, reading time, rendered validated Tiptap JSON; 404 for missing, draft, or unpublished-profile articles; article metadata/canonical/Open Graph (`og:type=article`, cover or default image).
- [ ] Homepage "Recent Writing" section: three most recent published articles, link to archive, hidden when none or section hidden.
- [ ] Sidebar/nav writing links wired to archive.
- [ ] Tests/E2E: archive pagination, article rendering, draft 404, unpublished profile 404, homepage recent posts exclude drafts, writing route works when writing section is hidden, reading time/date display.

**Dependencies:** Phase 4 (public shell), Phase 7 (posts, renderer, helpers).

**Deliverables:** Writing archive, article page, homepage Recent Writing section, metadata.

**Acceptance criteria**
- Archive shows 10 published articles per page in reverse publication order; invalid pages 404.
- Article page renders only validated JSON with safe links; drafts/missing/unpublished return HTTP 404 (not soft 404).
- Homepage shows exactly the three latest published articles (up to available) and never drafts.
- Writing routes remain accessible when the writing homepage section is hidden.
- Metadata, canonical URLs, and Open Graph tags are correct for archive and article.

**Non-goals:** RSS, search, tags/categories, comments, likes, inline images, newsletter.

---

## Phase 9 — Appearance & Section Customization

**Objective:** Owners control homepage section visibility and ordering.

**Scope**
- [ ] `/dashboard/appearance`: list the four fixed sections (Introduction, Social Activity, Featured Projects, Recent Writing) with visibility toggles and accessible reorder controls (move up/down).
- [ ] Server action saves visibility and contiguous `position` values 0–3 in one transaction with ownership check and validation.
- [ ] Homepage renders sections strictly by `position` and `is_visible` using existing section components.
- [ ] Confirm dedicated routes (`/writing`, `/projects`) stay accessible when their homepage sections are hidden; `intro`/`social_activity` simply disappear from homepage.
- [ ] Tests: reorder/visibility persistence, default order for new profiles, homepage output order, hidden-section route accessibility.

**Dependencies:** Phases 4–8 (all homepage sections exist), Phase 2.

**Deliverables:** Appearance dashboard page, section reorder/visibility actions, homepage integration.

**Acceptance criteria**
- Changes save and reflect on the public homepage in the configured order/visibility.
- All four sections are always present as configuration rows; defaults preserved for new profiles.
- Reordering is atomic and ownership-protected.
- Hidden writing/projects sections do not disable their public archive routes.

**Non-goals:** Custom colors, fonts, or layouts; multiple themes; dark-mode toggle; user-defined sections; drag-and-drop if basic controls meet usability needs.

---

## Phase 10 — Landing Page

**Objective:** Public product landing page at `/` using approved copy and the shared design tokens.

**Scope**
- [ ] Responsive landing page: header, hero with value proposition, primary/secondary CTAs (`/signup`, `/login`), features overview, closing CTA, minimal footer.
- [ ] Uses design tokens/typography and public design language; no dashboard/editorial flourish overuse.
- [ ] Primary CTA links to `/signup` and secondary to `/login` for visitors; authenticated visitors see a single "Go to dashboard" CTA linking to `/dashboard`.
- [ ] Metadata: site title, description, default OG image, canonical `/`.
- [ ] Accessibility/responsive checks.

**Dependencies:** Phase 1 (tokens), Phase 2 (auth routes); approved landing copy (PRD §11).

**Deliverables:** Complete landing page at `/`.

**Acceptance criteria**
- `/` renders the landing page (static route takes precedence over `/[username]`).
- CTAs navigate to working sign-up/login (or dashboard).
- Fully responsive at mobile/tablet/desktop with no horizontal overflow; keyboard accessible; metadata present.
- No unapproved marketing pages or tracking scripts.

**Non-goals:** Pricing, newsletter, waitlist, marketing CMS, analytics, A/B testing, additional marketing pages.

---

## Phase 11 — SEO, Production Readiness & Deployment

**Objective:** Launch ReadMyThoughts on the production domain with verified privacy, security, SEO, and operations.

**Scope**
- [ ] Provision production Supabase project separate from development/staging; configure custom SMTP, sender verification, auth email templates, production redirect URLs.
- [ ] Configure Vercel production deployment, environment variables (`NEXT_PUBLIC_SITE_URL=https://readmythoughts.in`, Supabase keys, `DATABASE_URL`, `DIRECT_DATABASE_URL`), domain DNS for `readmythoughts.in`, HTTPS.
- [ ] Implement/verify `sitemap.xml` (landing, published profiles, their archives, published articles of published profiles) and `robots.txt` (allow public, disallow `/dashboard`, `/onboarding`, `/auth`, `/api`).
- [ ] SEO audit across landing/profile/archive/article: titles, descriptions, canonical URLs, Open Graph/Twitter metadata, default OG image, favicons; no draft/unpublished content anywhere.
- [ ] Security audit: RLS enabled + revokes on all app tables; Storage policies scoped to user folders; `anon`/`authenticated` Data API denied; auth rate limits; security headers; secrets scan; confirm service-role key not in client bundles.
- [ ] End-to-end verification on production: sign up → verify → onboarding → publish → public homepage → social card → project archive → write/publish → archive/article; unpublished/draft return HTTP 404.
- [ ] Migration procedure documented and applied to staging then production; backup/restore check; rollback procedure.
- [ ] Performance/accessibility audit (Lighthouse spot check, keyboard/focus, reduced motion, image optimization config for production host).
- [ ] Final CI green; production readiness checklist approved.

**Dependencies:** Phases 1–10; domain/DNS access; production accounts/plans.

**Deliverables:** Publicly accessible ReadMyThoughts platform on `readmythoughts.in` with documented operational procedures.

**Acceptance criteria**
- Production site live over HTTPS on the domain; auth emails deliver via custom SMTP.
- All public routes and dashboard capabilities function on production.
- Unpublished profiles, draft articles, and missing resources return real 404s; automated tests confirm no leaks in pages/metadata/sitemap.
- Sitemap/robots/canonical/OG verified; no secrets exposed; RLS/Storage policies verified.
- Documentation includes deployment, migration, and rollback steps.

**Non-goals:** Analytics, uptime/error monitoring vendors (unless separately approved), custom domains, RSS/newsletters, account deletion, additional themes.

---

## AI Development Workflow

- Use one primary coding agent per task; introduce subagents only for independent research, review, or non-overlapping work.
- Before implementation, the agent must read `AGENTS.md`, the relevant docs/ADRs, inspect existing files, list dependencies, propose a plan and affected files, and wait for approval for significant tasks.
- Keep each task within one phase; do not bundle multiple phases in one run.
- Mock/demo data must match the view-model/table shapes in `docs/DATABASE.md` so later phases swap data sources rather than rewrite components.
- Use an independent read-only review pass for authorization, draft privacy, XSS, scope drift, and accessibility on security-sensitive or UI phases.
- Update checklists in this file only after acceptance criteria are verified and approved.

## Definition of Done

A task is done only when:

- Typecheck, lint, tests, and production build pass (when the tooling exists).
- Server-side validation exists for all inputs; ownership checks for all private reads/writes.
- Loading, error, empty, and not-found states are handled where relevant.
- UI is responsive and keyboard-accessible; focus states and contrast follow `docs/DESIGN.md`.
- New top-level routes were added to the reserved-username list and tests (ADR-002).
- Draft/unpublished privacy invariants are covered by tests when touched.
- No secrets are exposed; no unjustified `any`; no unrelated refactoring.
- The agent reports what changed, files modified, decisions, limitations, and verification performed.

## Scope Control

- Do not implement future features during the MVP unless explicitly approved.
- Do not modify `PRD.md`, `DESIGN.md`, `ARCHITECTURE.md`, ADRs, or `DATABASE.md` to fit an implementation shortcut; raise a question instead.
- Prioritize a functional, maintainable product over unnecessary complexity.

## Open Questions

Tracked in `docs/PRD.md` §11. Implementation working assumptions:

1. **Homepage project limit:** default up to 4 featured projects (shared constant); pending confirmation of 4 vs 6.
2. **Tech/tag display on project cards:** the mockup shows technology tags, but the agreed project fields do not include a tags field; working default omits them from the MVP.
3. **Required fields before publishing:** only username and display name required; tagline/bio optional.
4. **Landing page copy:** must be provided/approved before Phase 10.
5. **Typography/token sign-off:** Inter + Fraunces and token values require approval before Phase 4 UI polish.
