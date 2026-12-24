# Glossary

Canonical product and technical vocabulary for ReadMyThoughts. Documentation, UI copy, code identifiers, and agent instructions should use these terms consistently.

## Product terms

| Term | Definition |
|---|---|
| **ReadMyThoughts** | The personal identity platform at `readmythoughts.in`. Working product name. |
| **Landing page** | The public marketing page at `/`. |
| **Profile** | A user's personal website configuration and record (`profiles` table). Created during onboarding; private until published. |
| **Public profile** | A profile with `is_published = true`, reachable at `/[username]`. |
| **Unpublished profile** | A profile with `is_published = false`; every public route returns HTTP 404. |
| **Username** | The unique, lowercase URL identifier of a profile (`[a-z0-9-]`, 3–30 characters). Immutable after first publication. |
| **Onboarding** | The authenticated first-run flow (`/onboarding`) where a user claims a username and sets a display name. |
| **Display name** | The person's name shown in the sidebar and used to derive the hero greeting ("Hey, I'm {display name}"). |
| **Tagline** | Short role/identity line, e.g. "Developer · Writer · Student". Optional. |
| **Bio** | Short biography text displayed in the sidebar/hero. Optional. |
| **Location** | Optional geographic location shown in the sidebar. |
| **Avatar** | Profile photograph shown in the sidebar. Falls back to a default when unset. |
| **Contact email** | Optional public email rendered as a `mailto:` link. There is no contact form in the MVP. |
| **Owner** | The authenticated user who owns a profile and its content. |
| **Visitor** | An unauthenticated person viewing public pages. |
| **Dashboard** | The authenticated management area at `/dashboard/*`. |
| **Publish / Unpublish** | Toggling `profiles.is_published`. Publishing is required before any public route works. First publication permanently locks the username. |
| **Public shell** | Shared page layout (dark sidebar, warm main area) used by homepage, writing archive, article pages, and projects archive. |

## Homepage terms

| Term | Definition |
|---|---|
| **Homepage** | The public profile page at `/[username]`. |
| **Homepage section** | One of four configurable sections: `intro` (Introduction), `social_activity` (Around the internet), `projects` (Featured Projects), `writing` (Recent Writing). |
| **Section visibility / ordering** | Owner-controlled `is_visible` and `position` values on `profile_sections`. The only customization offered in the MVP. |
| **Featured project** | A project with `is_featured = true`; eligible to appear in the homepage Featured Projects section. |
| **Recent Writing** | The homepage section showing the three most recently published articles. (Replaces the mockup label "My Blogs".) |
| **Around the internet** | The homepage section showing up to four social activity cards. |

## Content terms

| Term | Definition |
|---|---|
| **Social link** | A profile-level link shown as an icon in the sidebar. Supported platforms: Instagram, X, GitHub, YouTube, LinkedIn, and an optional personal website. |
| **Social card** (social activity card) | A manually entered preview of an external post/repository/video, shown on the homepage and linking to the original platform. Platforms: Instagram, X, GitHub, YouTube. Maximum four per profile. |
| **Preview data** | The validated per-platform JSON stored in `social_posts.preview` (caption, author, metrics, etc.). |
| **Project** | A portfolio item with title, description, one cover image, optional GitHub URL, optional demo URL, featured flag, and display order. No individual project page in the MVP. |
| **Projects archive** | The public page at `/[username]/projects` listing all of a profile's projects. |
| **Post** | A written article record in the `posts` table, in `draft` or `published` status. Used in code/dashboard/entities. |
| **Article** | A published post as presented on public pages (`/[username]/writing/[slug]`). |
| **Draft** | A post with `status = 'draft'`; visible only to its owner in the dashboard. |
| **Writing archive** | The public paginated list of a profile's published articles at `/[username]/writing` (10 per page). |
| **Writing** | The public-facing label for a profile's articles (navigation label, section/archive name). Prefer "Writing" in public UI over "Blog". |
| **Slug** | The URL identifier of an article, unique per user, auto-generated from the title, editable before first publication, immutable after publication. |
| **Reading time** | Approximate article duration computed from plain-text word count at 200 words per minute, rounded up, minimum 1 minute. Not stored. |
| **Tiptap JSON** | The validated ProseMirror/Tiptap document stored in `posts.content_json`; the only accepted article content format. |

## Technical terms

| Term | Definition |
|---|---|
| **Reserved name** | A top-level path segment that cannot be claimed as a username (see ADR-002). |
| **Media / asset** | An uploaded image (avatar, project cover, post cover, or social preview) registered in the `media` table and stored in the Supabase Storage `media` bucket. |
| **Media reference** | A foreign key from a content row to `media.id` (`avatar_media_id`, `cover_media_id`, `image_media_id`). |
| **Published-content helper** | Server-only data function that enforces `is_published = true` (and `status = 'published'` for posts) for public reads. |
| **Integration** | Reserved for future automated connections to external platforms. Manual links/cards in the MVP are **not** integrations; the old `/dashboard/integrations` route is replaced by `/dashboard/social`. |
| **Theme** | The single approved visual theme (Dark Sidebar × Editorial Minimalism). No theme switcher, dark-mode toggle, or user-customized colors/fonts in the MVP. |
| **Design tokens** | CSS custom properties and Tailwind theme values implementing the visual system in `docs/DESIGN.md`. |
| **Published-content leak** | Any appearance of draft or unpublished-profile content in public pages, metadata, Open Graph data, or sitemap. Must never happen. |

## Naming rules

- **Public UI:** "Writing" (not "Blog"); "Recent Writing" (not "My Blogs"); "Get in touch" (mailto link); "View all projects" (links to `/[username]/projects`).
- **Code/database:** `posts`, `published`, `is_featured`, `profile_sections`, `social_posts`, `social_links`, `media` — as defined in `docs/DATABASE.md`.
- **Avoid:** "integration" for manual social content, "theme picker" for MVP customization, "signature" as a profile field (the green flourish in the mockup is decorative only), and "connection metadata" (no platform tokens are stored in the MVP).
