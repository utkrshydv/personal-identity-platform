# ADR-003: Media Storage and Upload Security

- **Status:** Accepted
- **Date:** 2026-12-24
- **Deciders:** Product owner, Architecture

## Context

Profiles, projects, articles, and social cards display user-uploaded images (avatars, project covers, article covers, social preview images). Uploads must be authenticated, bounded per user, validated, and cleanable. Public pages need stable, fast image URLs. Draft or unpublished images should not be exposed through any public page.

## Decision

### Storage layout

- One Supabase Storage bucket named **`media`**.
- Bucket is **public-read** (public pages render images directly from the CDN). Object keys are random UUIDs and never enumerable.
- Object path format: `{userId}/{category}/{uuid}.{ext}`
  - `userId` — Supabase Auth user UUID, matching the first folder segment exactly.
  - `category` — one of `avatars`, `projects`, `posts`, `social`.
  - `ext` — `jpg`, `png`, or `webp`.
- Public URLs are derived from the stored `object_path` at render time (e.g., via Supabase's public URL helper); full URLs are never stored in the database.
- Objects are immutable: replacing an image uploads a new object, updates the owning record, then deletes the old object.

### Storage access policies (Storage API)

Configured on `storage.objects` for this bucket:

- **SELECT:** public read for `bucket_id = 'media'`.
- **INSERT:** authenticated users may upload only when `bucket_id = 'media'` and `(storage.foldername(name))[1] = auth.uid()::text`.
- **DELETE:** authenticated users may delete only objects under their own `auth.uid()` prefix.
- **UPDATE:** no policy (objects are immutable).

The bucket itself is configured with:
- Allowed MIME types: `image/jpeg`, `image/png`, `image/webp`.
- Maximum file size: **5 MiB** (`5,242,880` bytes).

### Upload flow

1. The authenticated owner selects a file in the dashboard. The browser validates type/size for fast feedback.
2. The browser generates the object path (`userId` from the current verified session as resolved through the app) and uploads directly to Supabase Storage using the `@supabase/ssr` browser client. Storage RLS and bucket settings reject writes outside the user's prefix or outside the allowed type/size limits. Uploads do not pass through Vercel functions, avoiding serverless payload limits.
3. The client calls a server action to register the upload by passing the `objectPath` and `category`.
4. The server action:
   - Authenticates the caller and verifies the path prefix equals their `userId` and the category is valid.
   - Verifies the object exists, matches the declared size limit, and has an allowed content type (and file signature where feasible).
   - Inserts a row in `media` owned by the user and returns its id.
   - On any failure, deletes the uploaded object and returns a validation error.
5. The owning record is updated in a separate server action (e.g., set `avatar_media_id`, `cover_media_id`, or `image_media_id`) after verifying that the referenced `media.user_id` matches the caller.

### File validation rules

| Rule | Value |
|---|---|
| Formats | JPEG, PNG, WebP |
| Rejected formats | SVG, GIF, PDF, video, audio, archives, any non-image |
| Max size | 5 MiB per image |
| Parameters | Filename extensions/MIME types are not trusted alone; stored `mime_type` is from the allowlist |
| Counts | One avatar usage, one cover per project/article, one image per social card (limits enforced by schema and app) |

Limits live in one shared constants module mirrored in the bucket configuration; changing them requires updating both.

### Replacing and deleting images

- On replacement: register the new media row, update the owning record, then best-effort delete the old Storage object and its `media` row.
- On deletion of a project/post/social card: delete its media references as part of the delete/replace flow, then remove objects that are no longer referenced.
- A `media` row must not be deleted while still referenced; the server checks references (FKs use `ON DELETE SET NULL` for owner columns).
- **Orphan handling:**
  - Failed registrations are deleted immediately in the server action.
  - Abandoned uploads (uploaded to Storage but never registered) are swept by an idempotent maintenance script that lists objects older than 24 hours without a matching `media` row and deletes them. This can be run manually or on a schedule after deployment; it is not part of user-facing flows.
  - `media` rows with zero references can be swept by the same maintenance script.

### Delivery and optimization

- Render public images with `next/image`; add the Supabase Storage hostname to `images.remotePatterns`.
- Vercel image optimization and Supabase image transformations have plan limits; the default is `next/image` optimization, revisited only if usage limits require it.
- Images are public once uploaded to the public bucket. Draft cover images are not linked from any public page but are technically retrievable by anyone who knows the random URL.

## Trade-offs

- A public bucket keeps delivery fast and simple; private buckets with signed URLs were rejected for MVP complexity. Users must not upload sensitive images; random UUID paths and the absence of public links are the privacy boundary for unpublished assets.
- Direct browser uploads keep Vercel functions out of the binary path but require correct Storage RLS and a registration step; both are covered by tests.

## Consequences

- **Positive:** per-user isolation at the Storage layer, strict allowlist of image types, bounded sizes, no service-role key in the browser, deterministic cleanup.
- **Negative:** a maintenance script is needed for abandoned uploads; public bucket provides no access control for unlinked draft images.
- **Verification:** tests must confirm uploads outside the user's prefix fail, disallowed MIME types and oversized files are rejected, registration rejects paths not owned by the caller, and replacing/removing an image deletes the previous object.

## Related

- ADR-001, ADR-004
- `docs/DATABASE.md` (`media` table), `docs/ARCHITECTURE.md`
