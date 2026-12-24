# Database Schema (MVP)

- **Status:** Accepted design — implementation begins in Phase 2 (`docs/IMPLEMENTATION.md`)
- **Database:** PostgreSQL (Supabase)
- **Access layer:** Drizzle ORM, server-only. See ADR-001.

This document defines the proposed PostgreSQL schema for the ReadMyThoughts MVP. It is the source of truth for tables, constraints, indexes, relationships, and ownership rules. Table/column names are canonical for Drizzle schemas and migrations.

## 1. Conventions

- Primary keys: `id uuid PRIMARY KEY DEFAULT gen_random_uuid()`.
- Ownership columns: `user_id uuid NOT NULL` named consistently on every user-owned table.
- Timestamps: `timestamptz` in UTC, `created_at`/`updated_at` default `now()`. `updated_at` is set by server-side writes (application-managed; no DB trigger required).
- Enumerations use `text` + `CHECK` constraints (not PostgreSQL `ENUM` types) for simpler migrations.
- URLs are stored as validated `text` (`http:`/`https:` only, max 2,048 characters) and validated in server actions with Zod.
- Only the Drizzle connection (database owner) accesses these tables. Supabase's Data API is not used for application data. See Section 8 for RLS.

## 2. Entity Overview

```text
auth.users (Supabase-managed)
   │ 1:1
   ▼
profiles ──┬── profile_sections   (4 rows per profile, seeded at onboarding)
           ├── social_links        (one row per supported platform)
           ├── social_posts        (up to 4 activity cards)
           ├── projects            (any number; featured subset on homepage)
           └── posts               (drafts + published articles)

media (owned by auth.users; referenced by profiles/projects/posts/social_posts)
```

All content rows are owned by a profile through `user_id` and cascade-delete with the profile. `media.user_id` references `auth.users(id)` to avoid a circular foreign-key dependency with `profiles.avatar_media_id`; ownership is still the same user UUID.

**Status of `auth.users`:** managed by Supabase Auth; never modified by app migrations beyond adding FK references to `auth.users(id)`.

## 3. Tables

### 3.1 `profiles`

**Purpose:** One row per registered user. Holds public identity fields and publication state.

| Column | Type | Constraints / Notes |
|---|---|---|
| `user_id` | `uuid` | **PK**, `REFERENCES auth.users(id) ON DELETE CASCADE` |
| `username` | `text` | `NOT NULL`, `UNIQUE`, `CHECK (username ~ '^[a-z0-9][a-z0-9-]{1,28}[a-z0-9]$')` (3–30 chars, lowercase, no leading/trailing hyphen) |
| `display_name` | `text` | `NOT NULL`, `CHECK (char_length(display_name) BETWEEN 1 AND 80)` |
| `tagline` | `text` | `NULL`, `CHECK (char_length(tagline) <= 100)` — e.g. "Developer · Writer · Student" |
| `bio` | `text` | `NULL`, `CHECK (char_length(bio) <= 600)` |
| `location` | `text` | `NULL`, `CHECK (char_length(location) <= 100)` |
| `contact_email` | `text` | `NULL`, `CHECK (char_length(contact_email) <= 254)`; format validated by Zod; rendered as `mailto:` only when set |
| `avatar_media_id` | `uuid` | `NULL`, `REFERENCES media(id) ON DELETE SET NULL`; fallback avatar rendered when null |
| `is_published` | `boolean` | `NOT NULL DEFAULT false` |
| `first_published_at` | `timestamptz` | `NULL`; set once on first publication and never cleared; controls username immutability |
| `created_at` | `timestamptz` | `NOT NULL DEFAULT now()` |
| `updated_at` | `timestamptz` | `NOT NULL DEFAULT now()` |

**Indexes / constraints:** unique index on `username` (also serves public lookup). No stored signature/greeting fields: hero greeting is derived as `Hey, I'm {display_name}`.

**Rules:**
- Created during `/onboarding` with `is_published = false` and the default section rows.
- `username` may be updated only while `first_published_at IS NULL`.
- Publishing (`is_published = true`) sets `first_published_at = COALESCE(first_published_at, now())`. Unpublishing sets `is_published = false` only.
- Unpublished profiles are invisible on all public routes.

**Ownership / access:** owner reads/updates own row. Public reads only through the published-profile helper (`is_published = true`).

---

### 3.2 `profile_sections`

**Purpose:** Per-profile homepage section visibility and ordering. Fixed set of four section types; no user-created sections in MVP.

| Column | Type | Constraints / Notes |
|---|---|---|
| `id` | `uuid` | **PK** `DEFAULT gen_random_uuid()` |
| `user_id` | `uuid` | `NOT NULL`, `REFERENCES profiles(user_id) ON DELETE CASCADE` |
| `section_type` | `text` | `NOT NULL`, `CHECK (section_type IN ('intro','social_activity','projects','writing'))` |
| `position` | `smallint` | `NOT NULL`, `CHECK (position >= 0)` |
| `is_visible` | `boolean` | `NOT NULL DEFAULT true` |
| `created_at` | `timestamptz` | `NOT NULL DEFAULT now()` |
| `updated_at` | `timestamptz` | `NOT NULL DEFAULT now()` |

**Indexes / constraints:** `UNIQUE (user_id, section_type)`; index `(user_id, position)`.

**Default rows (created with the profile):**

| `section_type` | `position` | `is_visible` |
|---|---|---|
| `intro` | 0 | true |
| `social_activity` | 1 | true |
| `projects` | 2 | true |
| `writing` | 3 | true |

**Rules:**
- Exactly four rows exist per profile. `position` values are contiguous `0..3` and unique per user; reordering updates all four rows in one transaction from the server action (no DB uniqueness on `position` to avoid transient conflicts).
- Hidden sections are omitted from the homepage only. Dedicated routes (`/writing`, `/projects`) remain accessible for a published profile even when the corresponding section is hidden. `intro` and `social_activity` have no dedicated routes.

**Ownership / access:** owner reads/updates own rows; public homepage reads rows for the published profile only.

---

### 3.3 `social_links`

**Purpose:** Profile-level social links shown as icons in the sidebar.

| Column | Type | Constraints / Notes |
|---|---|---|
| `id` | `uuid` | **PK** `DEFAULT gen_random_uuid()` |
| `user_id` | `uuid` | `NOT NULL`, `REFERENCES profiles(user_id) ON DELETE CASCADE` |
| `platform` | `text` | `NOT NULL`, `CHECK (platform IN ('instagram','x','github','youtube','linkedin','website'))` |
| `url` | `text` | `NOT NULL`, `CHECK (char_length(url) <= 2048)`; `http:`/`https:` validated by Zod; host validation per platform (e.g. instagram.com, x.com/twitter.com, github.com, youtube.com/youtu.be, linkedin.com) |
| `position` | `smallint` | `NOT NULL DEFAULT 0`, `CHECK (position >= 0)` |
| `created_at` | `timestamptz` | `NOT NULL DEFAULT now()` |
| `updated_at` | `timestamptz` | `NOT NULL DEFAULT now()` |

**Indexes / constraints:** `UNIQUE (user_id, platform)` — at most one link per supported platform; index `(user_id, position)`.

**Rules:** `website` is a generic external personal site; all links open in a new tab with `rel="noopener noreferrer"`.

**Ownership / access:** owner CRUD on own rows; public reads for a published profile only.

---

### 3.4 `social_posts`

**Purpose:** Manually entered social activity preview cards displayed on the homepage ("Around the internet").

| Column | Type | Constraints / Notes |
|---|---|---|
| `id` | `uuid` | **PK** `DEFAULT gen_random_uuid()` |
| `user_id` | `uuid` | `NOT NULL`, `REFERENCES profiles(user_id) ON DELETE CASCADE` |
| `platform` | `text` | `NOT NULL`, `CHECK (platform IN ('instagram','x','github','youtube'))` |
| `post_url` | `text` | `NOT NULL`, `CHECK (char_length(post_url) <= 2048)`; `http:`/`https:` + platform host validated by Zod |
| `image_media_id` | `uuid` | `NULL`, `REFERENCES media(id) ON DELETE SET NULL` |
| `preview` | `jsonb` | `NOT NULL`; validated against the per-platform schema below (Zod), unknown keys rejected |
| `position` | `smallint` | `NOT NULL DEFAULT 0`, `CHECK (position >= 0)` |
| `created_at` | `timestamptz` | `NOT NULL DEFAULT now()` |
| `updated_at` | `timestamptz` | `NOT NULL DEFAULT now()` |

**Check constraint:** `image_media_id` is required for image-based cards and absent for text-based cards:
`CHECK ((platform IN ('instagram','youtube') AND image_media_id IS NOT NULL) OR (platform IN ('x','github') AND image_media_id IS NULL))`.

**Indexes:** `(user_id, position, created_at)`.

**Homepage limit:** at most **4** social cards per profile, enforced in server validation (`max 4`). Homepage renders them ordered by `position`, `created_at`, up to 4. There is no social archive page.

**`preview` JSON schemas** (all limits enforced in Zod):

| Platform | Required fields | Optional fields (hidden when absent) |
|---|---|---|
| `instagram` | `accountName` (1–60), `caption` (1–500) | `likes`, `comments` (integer 0–1,000,000,000) |
| `x` | `authorName` (1–60), `text` (1–500), `publishedOn` (`YYYY-MM-DD` valid calendar date) | `likes`, `reposts`, `bookmarks` (integer 0–1,000,000,000) |
| `github` | `repoName` (1–100), `description` (1–300) | `language` (1–40), `stars`, `forks` (integer ≥ 0) |
| `youtube` | `title` (1–120), `channelName` (1–80) | `durationSeconds` (integer 1–86,400; rendered `m:ss`/`h:mm:ss`), `views` (integer 0–1,000,000,000) |

No metric is fabricated or fetched automatically. Optional metrics are omitted from the card when null/absent.

**Ownership / access:** owner CRUD on own rows; public reads for a published profile only.

---

### 3.5 `projects`

**Purpose:** Featured and archive projects.

| Column | Type | Constraints / Notes |
|---|---|---|
| `id` | `uuid` | **PK** `DEFAULT gen_random_uuid()` |
| `user_id` | `uuid` | `NOT NULL`, `REFERENCES profiles(user_id) ON DELETE CASCADE` |
| `title` | `text` | `NOT NULL`, `CHECK (char_length(title) BETWEEN 1 AND 120)` |
| `description` | `text` | `NOT NULL`, `CHECK (char_length(description) BETWEEN 1 AND 500)` |
| `cover_media_id` | `uuid` | `NULL`, `REFERENCES media(id) ON DELETE SET NULL`; **required by application validation** (one cover image; no gallery in MVP) |
| `github_url` | `text` | `NULL`, `CHECK (char_length(github_url) <= 2048)`; optional, `http:`/`https:` |
| `demo_url` | `text` | `NULL`, `CHECK (char_length(demo_url) <= 2048)`; optional, `http:`/`https:` |
| `is_featured` | `boolean` | `NOT NULL DEFAULT false` |
| `position` | `smallint` | `NOT NULL DEFAULT 0`, `CHECK (position >= 0)` |
| `created_at` | `timestamptz` | `NOT NULL DEFAULT now()` |
| `updated_at` | `timestamptz` | `NOT NULL DEFAULT now()` |

**Indexes:** `(user_id, position, created_at)`; partial index `(user_id, position) WHERE is_featured`.

**Rules:**
- No individual project page in MVP and no slug.
- Homepage "Featured Projects" shows only `is_featured = true`, ordered by `position`, `created_at`. **Working default: up to 4 featured projects.** See the open question in `docs/PRD.md` (the brief states both "two to four featured projects" and "maximum six projects on the homepage"); the limit is a single shared constant so it can be adjusted without schema changes.
- `/[username]/projects` lists **all** projects ordered by `position`, `created_at`; the homepage keeps a "View all projects" link to this archive. Remove a project's cover to replace it; validation requires a cover on create/update.

**Ownership / access:** owner CRUD on own rows; public reads for a published profile only.

---

### 3.6 `posts`

**Purpose:** Articles in draft or published state; supports the writing archive and homepage recent writing.

| Column | Type | Constraints / Notes |
|---|---|---|
| `id` | `uuid` | **PK** `DEFAULT gen_random_uuid()` |
| `user_id` | `uuid` | `NOT NULL`, `REFERENCES profiles(user_id) ON DELETE CASCADE` |
| `title` | `text` | `NOT NULL`, `CHECK (char_length(title) BETWEEN 1 AND 200)` |
| `slug` | `text` | `NOT NULL`, `CHECK (char_length(slug) BETWEEN 1 AND 80 AND slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$')` |
| `content_json` | `jsonb` | `NOT NULL`; validated Tiptap JSON (see ADR-004); serialized size ≤ 100 KiB enforced by Zod |
| `cover_media_id` | `uuid` | `NULL`, `REFERENCES media(id) ON DELETE SET NULL`; article cover optional |
| `status` | `text` | `NOT NULL DEFAULT 'draft'`, `CHECK (status IN ('draft','published'))` |
| `published_at` | `timestamptz` | `NULL`; set/updated when published; **not cleared on unpublish** so a non-null value means "has ever been published" (controls slug immutability) |
| `created_at` | `timestamptz` | `NOT NULL DEFAULT now()` |
| `updated_at` | `timestamptz` | `NOT NULL DEFAULT now()` |

**Indexes / constraints:** `UNIQUE (user_id, slug)` (article lookup + uniqueness per user); partial index `(user_id, published_at DESC) WHERE status = 'published'` for archive and recent-writing queries.

**Rules:**
- Slug is auto-generated from the title, editable only while `published_at IS NULL`, unique per user, and immutable after first publication.
- Reading time and excerpt are derived at render time (≈200 words/minute; excerpt from plain text); not stored.
- Draft posts are visible only to their owner in `/dashboard/posts`; they are never returned by public queries.
- Deleting a post hard-deletes the row after confirmation; its cover media is deleted if no longer referenced (ADR-003).

**Ownership / access:** owner CRUD on own rows only. Public reads require a published profile AND `status = 'published'`.

---

### 3.7 `media`

**Purpose:** Registry of uploaded image objects for ownership, validation, and cleanup. See ADR-003.

| Column | Type | Constraints / Notes |
|---|---|---|
| `id` | `uuid` | **PK** `DEFAULT gen_random_uuid()` |
| `user_id` | `uuid` | `NOT NULL`, `REFERENCES auth.users(id) ON DELETE CASCADE` |
| `object_path` | `text` | `NOT NULL`, `UNIQUE`; Storage key in bucket `media`, format `{userId}/{category}/{uuid}.{ext}` where category ∈ `avatars`, `projects`, `posts`, `social` |
| `mime_type` | `text` | `NOT NULL`, `CHECK (mime_type IN ('image/jpeg','image/png','image/webp'))` |
| `size_bytes` | `integer` | `NOT NULL`, `CHECK (size_bytes > 0 AND size_bytes <= 5242880)` |
| `created_at` | `timestamptz` | `NOT NULL DEFAULT now()` |

**Indexes:** unique `object_path`; index `(user_id)`.

**Relationships:** referenced by `profiles.avatar_media_id`, `projects.cover_media_id`, `posts.cover_media_id`, `social_posts.image_media_id` (`ON DELETE SET NULL`).

**Rules:**
- A `media` row is created by a server action only after verifying the caller owns the object path and the stored object meets type/size rules.
- A media row is referenced by at most one owning record in practice; server validation checks ownership before attaching a media id to any record.
- On replace/delete, old objects are removed from Storage and then their `media` rows are deleted if unreferenced. See ADR-003 for orphan sweep.

**Ownership / access:** owner reads own rows via server actions only; storage object public read via bucket policy; app-table RLS deny by default (Section 8).

## 4. Relationships Summary

| From | To | On delete |
|---|---|---|
| `profiles.user_id` | `auth.users.id` | CASCADE |
| `media.user_id` | `auth.users.id` | CASCADE |
| `profile_sections.user_id` | `profiles.user_id` | CASCADE |
| `social_links.user_id` | `profiles.user_id` | CASCADE |
| `social_posts.user_id` | `profiles.user_id` | CASCADE |
| `projects.user_id` | `profiles.user_id` | CASCADE |
| `posts.user_id` | `profiles.user_id` | CASCADE |
| `profiles.avatar_media_id` | `media.id` | SET NULL |
| `projects.cover_media_id` | `media.id` | SET NULL |
| `posts.cover_media_id` | `media.id` | SET NULL |
| `social_posts.image_media_id` | `media.id` | SET NULL |

## 5. Published Content Query Strategy

Public pages never query tables directly. They use a small set of server-only helpers that encode the publication filters once:

1. **Profile lookup** — `getPublishedProfile(username)`: `SELECT ... FROM profiles WHERE username = lower(input) AND is_published = true`. If none, call `notFound()` (HTTP 404). Every public route (profile, writing archive, article, projects) starts here.
2. **Published article** — `getPublishedPost(username, slug)`: join `posts` to the published profile, requiring `posts.status = 'published'` and `posts.slug = slug`. Otherwise `notFound()`.
3. **Published lists** — archive/homepage/sitemap helpers always join to `profiles` with `is_published = true`:
   - Writing archive: `posts` where `user_id = profile.user_id AND status = 'published'`, ordered `published_at DESC`, paginated 10 per page (`LIMIT 10 OFFSET (page-1)*10`); invalid page numbers return 404.
   - Recent writing: same filter, `ORDER BY published_at DESC LIMIT 3`.
   - Featured projects: `projects` where `is_featured = true`, ordered `position, created_at`, limit constant (working default 4).
   - Projects archive: all `projects` for the profile, ordered `position, created_at`.
   - Social activity: `social_posts` ordered `position, created_at LIMIT 4`.
   - Sidebar social links: `social_links` ordered `position`.
4. **Homepage sections** — load `profile_sections` for the profile, ordered by `position`; render only `is_visible = true` sections. Hidden sections still have working dedicated routes because those routes only use helper (1).
5. **Sitemap** — published profiles (`is_published = true`) and published posts of published profiles only. Drafts and unpublished profiles never appear in metadata, Open Graph data, or sitemap entries.

These helpers live in server-only modules and are the only public read path. Dashboard queries use separate owner-scoped helpers (`WHERE user_id = sessionUserId`).

## 6. RLS and Data Access Matrix

| Actor / path | Database access | Storage access |
|---|---|---|
| Visitor / anon | No direct Data API access; sees only server-rendered published content via app helpers | Public read of `media` bucket objects via CDN URL |
| Authenticated user (browser client) | No direct Data API access; all reads/writes go through server actions/pages with ownership checks | Upload/delete only under `{auth.uid()}/...` via Storage RLS |
| Authenticated user (server via Drizzle) | Owner-scoped queries using `userId` from verified session; ownership re-checked before updates/deletes | Server may verify/delete objects in the user's prefix during actions |
| Maintenance script (optional) | Orphan cleanup | Deletes unreferenced objects older than 24h |

**RLS setup:** Enable RLS on all tables in `public` schema and create **no permissive policies** for `anon` or `authenticated` (default deny). In the same migration, `REVOKE ALL` on these tables from `anon` and `authenticated` as defense-in-depth. Storage policies are separate (ADR-003). Application authorization is enforced in the Drizzle data layer; RLS protects against accidental exposure via Supabase's Data API.

## 7. Migrations and Seeding

- Migrations are generated and tracked with Drizzle (`drizzle-kit`) and applied to staging/production using `DIRECT_DATABASE_URL`; runtime uses `DATABASE_URL` through the pooler (ADR-001).
- Phase 2 creates `profiles` and `profile_sections` (plus the `media` table if not created in the same migration; see roadmap); each later phase adds its tables/constraints in its own migration.
- A local-only seed/demo script may populate a demo profile and content for UI development; it is never run against production.

## 8. Open Schema-Related Items

- Homepage project limit (4 vs 6): application-level constant only; no schema change needed. See `docs/PRD.md` §11.
- Whether `tagline` and `bio` must be present before publishing: schema allows null; publication validation can be tightened in Phase 3 without a migration.
