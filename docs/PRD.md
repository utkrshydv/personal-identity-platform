# Product Requirements Document (PRD)

- **Product:** ReadMyThoughts
- **Domain:** `readmythoughts.in`
- **Status:** MVP scope finalized (2026-12-24). Architecture decisions in `docs/decisions/`; terms in `docs/GLOSSARY.md`.

## 1. Product Overview

ReadMyThoughts is a personal identity platform that allows individuals to create their own customizable personal website.

Every user gets a unique URL: `readmythoughts.in/username`.

The website brings together their personal information, social media presence, projects, and original written content.

It is **not** a social network or a centralized content-discovery platform.

## 2. Problem Statement

An individual's online identity is scattered across multiple platforms. Their professional work may exist on GitHub, thoughts on X, photographs on Instagram, videos on YouTube, and longer writing elsewhere.

There is no simple, unified personal space that brings these different aspects together while allowing individuals to express themselves through their own website.

## 3. Product Goals

- Make personal website creation accessible to everyone.
- Centralize an individual's online presence.
- Provide a dedicated space for personal writing.
- Allow users to express their identity through lightweight homepage customization.
- Make publishing and maintaining a personal website simple.

## 4. Target Users

- Developers and designers
- Writers and bloggers
- Students
- Creators
- Freelancers
- Professionals
- Anyone interested in maintaining a personal online presence

## 5. Core User Experience

A visitor opens `readmythoughts.in/utkarsh` and sees:

1. A persistent sidebar with the platform mark, avatar, display name, tagline, bio, optional location, social links, and primary navigation.
2. A homepage main area with:
   - **Introduction** — greeting derived from the display name ("Hey, I'm Utkarsh"), tagline/subtitle, and bio.
   - **Around the internet** — up to four social activity preview cards linking to the original posts/repositories/videos.
   - **Featured Projects** — two to four featured project cards (see §11 open question on the hard limit), with a "View all projects" link to the projects archive.
   - **Recent Writing** — the three most recently published articles, with a link to the writing archive.
3. A "Get in touch" action: if the owner set a public contact email, it opens a `mailto:` link. There is no contact form.

Social activity cards link to their original platforms. ReadMyThoughts does not recreate platform functionality. Visitors never need to authenticate.

## 6. MVP Features

### 6.1 Accounts and Authentication

- Email and password registration and login.
- Email verification required before dashboard access.
- Password reset via email.
- No social/OAuth login in the MVP.
- Account deletion is out of scope for the MVP.
- Onboarding after first sign-in: claim a unique username and set a display name, creating an unpublished profile and default homepage sections.
- Secure sessions via Supabase Auth and `@supabase/ssr`.

### 6.2 Username Rules

- 3–30 characters.
- Lowercase letters (`a-z`), numbers (`0-9`), and hyphens only.
- No leading or trailing hyphens; consecutive hyphens allowed.
- Case-insensitive uniqueness (stored lowercase).
- Reserved username/route list prevents collisions with app routes (ADR-002).
- Username may be changed only before first publication; **immutable after the first publication**.

### 6.3 Profile and Publication

- Profile fields:
  - Display name (required)
  - Tagline/roles (e.g., "Developer · Writer · Student")
  - Bio
  - Location (optional)
  - Avatar (optional; default fallback when unset)
  - Public contact email (optional; rendered as `mailto:` when set)
- Hero greeting is derived from the display name; no editable decorative signature field.
- Profiles are **unpublished by default**. The owner publishes/unpublishes from the dashboard.
- Username is locked after the first publication; unpublishing does not unlock it.
- An unpublished or missing profile returns HTTP 404 on all public routes.

### 6.4 Public Profile Homepage

- Public shell: persistent sidebar on desktop; responsive compact navigation and stacked layout on mobile.
- Sidebar: platform mark, avatar, display name, tagline, bio, location (when set), social links (Instagram, X, GitHub, YouTube, LinkedIn, optional personal website), Home/Writing navigation and "Get in touch" when contact email exists.
- Main sections, in the owner-configured order (default: Introduction, Social Activity, Featured Projects, Recent Writing):
  - Introduction
  - Social Activity (up to 4 cards)
  - Featured Projects (2–4 featured projects; see §11)
  - Recent Writing (3 most recent published articles)
- Hidden sections are omitted from the homepage only; dedicated routes (`/writing`, `/projects`) remain accessible.

### 6.5 Social Activity

- **Social links (sidebar):** one link per supported platform — Instagram, X, GitHub, YouTube, LinkedIn, and optional personal website.
- **Social activity cards (homepage):** manually entered previews for **Instagram, X, GitHub, YouTube**.
  - Instagram: image, caption, account name, optional likes/comments, link to post.
  - X: text content, author information, publication date, optional likes/reposts/bookmarks, link to post.
  - GitHub: repository name, description, optional language, optional stars/forks, link to repository.
  - YouTube: uploaded thumbnail, title, channel name, optional duration/views, link to video.
- Users upload preview images (Instagram/YouTube). No automated fetching, scraping, or oEmbed in the MVP.
- Optional metrics are hidden when not provided.
- Cards link directly to the original external platform.
- Maximum four social cards per profile; homepage displays up to four. No social archive page.

### 6.6 Featured Projects

- Project fields: title, description, one cover image (no gallery), optional GitHub URL, optional demo URL, featured flag, display order.
- Homepage "Featured Projects" shows featured projects in display order (2–4 target; limit in §11). "View all projects" links to the projects archive.
- Projects archive at `/[username]/projects` lists all projects in display order.
- No individual project pages in the MVP.

### 6.7 Writing

- Create, edit, publish, unpublish, and delete posts (with confirmation).
- Rich-text editor (Tiptap) supporting: bold, italic, headings (H2–H4), bullet lists, numbered lists, blockquotes, code blocks, and links. **No inline images**; article cover images are supported.
- Content stored as validated Tiptap JSON; rendered via an allowlisted server-side renderer.
- Draft and published states. Drafts are private to the owner.
- Cover image support (optional).
- Publication dates shown on cards and articles.
- Slugs auto-generated from titles, editable before first publication, unique per user, immutable after first publication.
- Reading time computed at approximately 200 words per minute.
- Writing archive at `/[username]/writing`, paginated at 10 articles per page.
- Individual article pages at `/[username]/writing/[slug]` with a focused reading layout inside the same public shell.
- Homepage shows the three most recent published articles.

### 6.8 Customization

- One approved visual theme for the MVP (Dark Sidebar × Editorial Minimalism).
- Users control **homepage section visibility and ordering** for the four fixed sections: Introduction, Social Activity, Featured Projects, Recent Writing.
- No custom color, font, or layout controls.
- No dark-mode toggle (the moon icon in the mockup is not implemented).
- No multiple themes, theme switcher, or custom sections.

### 6.9 Dashboard

Authenticated routes and capabilities:

| Route | Capability |
|---|---|
| `/dashboard` | Overview: publication status, public URL, quick links |
| `/dashboard/profile` | Edit profile fields and avatar; publish/unpublish; username (locked after first publish) |
| `/dashboard/social` | Manage sidebar social links and up to four social activity cards |
| `/dashboard/projects` (+ `/new`, `/[id]/edit`) | Create, edit, delete, feature, and order projects |
| `/dashboard/posts` (+ `/new`, `/[id]/edit`) | Create, edit, publish/unpublish, and delete posts |
| `/dashboard/appearance` | Show/hide and reorder homepage sections |
| `/dashboard/settings` | View account email, trigger password reset, sign out |

Dashboard uses a simpler functional version of the public design language.

### 6.10 Public Routes and Landing Page

| Route | Purpose |
|---|---|
| `/` | Product landing page using the same design tokens; sign-up/login calls to action |
| `/[username]` | Public profile homepage |
| `/[username]/writing` | Writing archive (10 per page) |
| `/[username]/writing/[slug]` | Published article |
| `/[username]/projects` | Projects archive |

Unnecessary "View all" links are removed: social activity has no archive, "View all projects" links to `/[username]/projects`, and the writing link goes to `/[username]/writing`.

## 7. Out of Scope for the Initial MVP

- Centralized discovery feed, followers, likes, comments, internal social networking.
- Paid subscriptions, newsletter management, RSS feeds, analytics.
- Custom domains.
- Multiple themes, theme switcher, dark-mode toggle, custom colors/fonts/layout controls, custom sections.
- Social/OAuth login, account deletion, team accounts.
- Contact forms (public contact is `mailto:` only).
- Automated social integrations, scraping, or oEmbed fetching.
- Inline images inside article bodies, galleries, individual project pages.
- Scheduled publishing, post revisions, autosave drafts, search.
- Email notifications beyond auth emails.

## 8. Important Product Rules

- Every username is unique (case-insensitive).
- Username is immutable after first publication.
- Published articles are publicly accessible; draft articles must always remain private.
- Unpublished profiles and their content are never publicly accessible (404 on all public routes).
- Users can only view/modify their own dashboard content.
- Social cards must link to their original sources.
- Public profiles do not require visitor authentication.
- Each user's content remains independent.
- Missing usernames/articles/projects archives and unpublished profiles return an appropriate 404 page.
- Hidden homepage sections remain accessible through their dedicated public routes.
- Optional social metrics are hidden when not provided.

## 9. Success Criteria

The MVP should allow a user to:

1. Register an account with email/password and verify their email.
2. Claim a unique username and set a display name.
3. Create and publish a personal profile.
4. Add external social links and up to four manually configured activity cards.
5. Add featured projects and view them in a projects archive.
6. Write, edit, publish, and organize articles with an archive and individual pages.
7. Show, hide, and reorder homepage sections.
8. Share their personal URL (`readmythoughts.in/username`) publicly.

## 10. Future Possibilities

- Custom domains.
- Additional themes.
- Automated social integrations.
- RSS feeds.
- Newsletter subscriptions.
- Analytics.
- Importing content from existing blogging platforms.
- Account deletion and data export.

## 11. Open Product Questions

These are recorded rather than silently resolved. Working assumptions are used in the architecture and roadmap until the owner confirms.

1. **Homepage project limit.** The decisions state both "Maximum six projects on the homepage" and "Two to four featured projects." Working default: homepage renders up to **4** featured projects (2–4 target); all projects appear on `/[username]/projects`. The limit is a single shared constant so changing it does not affect the schema.
2. **Required profile fields before publishing.** Only username and display name are required to publish; tagline, bio, location, avatar, and contact email are optional (avatar has a fallback). Confirm if tagline/bio should be mandatory.
3. **Landing page copy and content.** The visual language is fixed (same design tokens), but headline, subcopy, feature sections, and footer content need approval before Phase 10.
4. **Final typography and token approval.** `docs/DESIGN.md` proposes Inter + Fraunces and concrete token values derived from the mockup; these require visual sign-off before Phase 4 UI polish.
5. **Technology tags on project cards.** The mockup shows technology tags, but the agreed project fields (title, description, cover image, GitHub URL, demo URL, featured flag, display order) do not include tags. Working default: omit technology tags from the MVP. Confirm if a tags field should be added.
