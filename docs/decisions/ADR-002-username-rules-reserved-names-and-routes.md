# ADR-002: Username Rules, Reserved Names, and Route Structure

- **Status:** Accepted
- **Date:** 2026-12-24
- **Deciders:** Product owner, Architecture

## Context

Each profile lives at `readmythoughts.in/[username]`, so usernames occupy the root URL namespace alongside application routes (`/dashboard`, `/login`, `/api`, etc.). Usernames become part of shared public URLs, and future static routes must never collide with existing usernames.

## Decision

### Username rules

- Length: **3–30 characters** (inclusive).
- Characters: lowercase ASCII letters (`a–z`), digits (`0–9`), and hyphens (`-`).
- No leading or trailing hyphen. Consecutive hyphens are permitted.
- Case-insensitive uniqueness: usernames are normalized to lowercase before storage and comparison.
- Database rule: `username` is stored lowercase with `UNIQUE` and a `CHECK` constraint matching:
  `^[a-z0-9][a-z0-9-]{1,28}[a-z0-9]$`.
- Validation is shared by the onboarding form, server actions, and tests through one module.
- Uniqueness races are handled by relying on the database unique constraint and returning a clear validation error on conflict.

### Reserved names

A reserved username cannot be claimed. The list is a single constant in code, mirrored here, and covered by tests. **Any new top-level route or framework file must be added to the list and its test before merging.**

Reserved names:

- **App & auth routes:** `login`, `signup`, `register`, `logout`, `signin`, `signout`, `forgot-password`, `reset-password`, `verify-email`, `auth`, `onboarding`, `dashboard`, `settings`, `account`, `appearance`, `integrations`
- **Framework / platform:** `api`, `_next`, `static`, `assets`, `public`, `images`, `media`, `favicon`, `robots`, `sitemap`, `manifest`, `icon`, `apple-icon`, `opengraph-image`, `twitter-image`
- **Product & future static routes:** `about`, `pricing`, `terms`, `privacy`, `legal`, `cookies`, `security`, `contact`, `support`, `help`, `docs`, `blog`, `writing`, `projects`, `posts`, `new`, `edit`, `explore`, `discover`, `features`, `changelog`, `status`, `careers`, `press`, `brand`, `search`, `feed`, `notifications`, `messages`, `activity`, `u`, `user`, `users`, `profile`, `profiles`, `me`, `www`, `mail`, `readmythoughts`

Lookups and reserved checks are case-insensitive because usernames are normalized to lowercase.

### Immutability

- A user may change their username while their profile has **never been published** (`profiles.first_published_at IS NULL`).
- Once the profile has been published for the first time (`first_published_at` set), the username is **immutable**. Unpublishing does not unlock it.
- Enforced in server-side profile update logic and covered by tests.

### Route structure

Next.js App Router. Static segments take precedence over `/[username]`; the reserved list prevents ambiguity with future routes.

**Public routes**

| Route | Purpose |
|---|---|
| `/` | Product landing page |
| `/[username]` | Public profile homepage (404 if missing or unpublished) |
| `/[username]/writing` | Writing archive, 10 published articles per page |
| `/[username]/writing/[slug]` | Individual published article (404 if missing, draft, or profile unpublished) |
| `/[username]/projects` | All projects archive (404 if profile missing/unpublished) |

**Auth routes**

| Route | Purpose |
|---|---|
| `/signup` | Create account (email, password) |
| `/login` | Sign in |
| `/forgot-password` | Request password reset email |
| `/reset-password` | Set new password after recovery link |
| `/auth/callback` | Exchange Supabase auth codes for a session |

**Authenticated onboarding**

| Route | Purpose |
|---|---|
| `/onboarding` | Claim username and set display name; creates unpublished profile + default sections |

**Dashboard routes (authenticated owner only)**

| Route | Purpose |
|---|---|
| `/dashboard` | Overview: publication status, public URL, quick links |
| `/dashboard/profile` | Edit profile fields, avatar, publish/unpublish, username (locked after first publish) |
| `/dashboard/social` | Manage sidebar social links and up to four social activity cards |
| `/dashboard/projects` | List/manage/order projects |
| `/dashboard/projects/new` | Create project |
| `/dashboard/projects/[id]/edit` | Edit project |
| `/dashboard/posts` | List posts (drafts and published) |
| `/dashboard/posts/new` | Create post |
| `/dashboard/posts/[id]/edit` | Edit post |
| `/dashboard/appearance` | Show/hide and reorder homepage sections |
| `/dashboard/settings` | Account information, password reset, sign out |

The former `/dashboard/integrations` route is intentionally removed for the MVP because social content is manual; `/dashboard/social` replaces it.

### Published profiles and 404 behavior

- A profile is publicly visible only when `profiles.is_published = true`.
- **Unpublished or missing profiles return HTTP 404** on every public route, including `/[username]`, `/writing`, `/writing/[slug]`, and `/projects`.
- Published posts, projects and social data are only reachable when the owning profile is published. A missing profile, missing article, draft article, or missing route returns the app's not-found page with a real 404 status.
- Public lookups lowercase the incoming `[username]` parameter. If the URL contains uppercase letters, respond with a permanent redirect to the canonical lowercase URL.
- Canonical public URLs are lowercase, without trailing slashes.

## Consequences

- **Positive:** stable, shareable URLs; reserved names prevent future route collisions; publishing is an explicit privacy gate; dashboards have a complete route map.
- **Trade-offs:** the reserved list must be maintained whenever static routes are added. Unpublished profiles cost a lookup before returning 404.
- **Verification:** unit tests cover username validation, reserved names, slug rules, and immutability; integration/E2E tests verify 404 status codes and case-normalizing redirects.

## Related

- ADR-001, ADR-004
- `docs/ARCHITECTURE.md`, `docs/DATABASE.md`, `docs/IMPLEMENTATION.md`
