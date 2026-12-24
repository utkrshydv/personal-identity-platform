# Design System: ReadMyThoughts

- **Status:** Approved direction with concrete implementation tokens (2026-12-24)
- **Visual reference:** `docs/reference/profilepage.png` (public homepage mockup)
- **Canonical terminology:** `docs/GLOSSARY.md`

## 1. Design Direction

**Dark Sidebar × Editorial Minimalism**

The product should feel like a premium personal website rather than a conventional SaaS dashboard, blogging platform, or social media aggregator.

The design must be content-first, minimal, expressive, and comfortable to read. The approved homepage mockup is the primary visual reference. One theme is implemented for the MVP; all values below are design tokens so future themes can be added without rewriting content logic.

### Mockup interpretation notes (authoritative)

- **No dark-mode toggle.** The moon icon in the bottom-left of the mockup sidebar is intentionally **removed** for the MVP.
- **Greeting is derived:** the serif hero heading reads "Hey, I'm {display name}". The green flourish beside it is a static decorative brand ornament, **not** an editable profile field (no signature field exists).
- **"Get in touch"** appears only when the owner has set a public contact email; it is a `mailto:` link. No contact form.
- **Social "View all" is removed.** "Around the internet" shows up to four cards with no archive link.
- **"View all projects" is retained** and links to `/[username]/projects`.
- The writing section heading is **"Recent Writing"** (replacing the mockup label "My Blogs"); its "View all" link goes to `/[username]/writing`.
- Sidebar social icons support Instagram, X, GitHub, YouTube, LinkedIn, and an optional personal website.

## 2. Color Tokens

| Token | Value | Usage |
|---|---|---|
| `--color-sidebar` | `#171717` | Sidebar background |
| `--color-sidebar-text` | `#F5F3EF` | Primary text and icons on sidebar |
| `--color-sidebar-muted` | `#B0ACA4` | Secondary text on sidebar |
| `--color-sidebar-active` | `#2B2B2B` | Active navigation item background |
| `--color-sidebar-border` | `#2A2A2A` | Dividers on sidebar |
| `--color-accent-on-dark` | `#6FB58A` | Logo slash mark / accents on dark |
| `--color-background` | `#F8F6F2` | Main warm off-white page background |
| `--color-surface` | `#FCFBF8` | Cards, inputs, raised surfaces |
| `--color-text` | `#171717` | Primary text on light surfaces |
| `--color-text-secondary` | `#5F5A52` | Body copy, descriptions |
| `--color-text-muted` | `#756F65` | Meta text, dates, captions (≥ 4.5:1 on background) |
| `--color-border` | `#E5DFD5` | Warm light-grey borders/dividers |
| `--color-accent` | `#2F6E4F` | Muted forest green: primary buttons, links, focus ring |
| `--color-accent-hover` | `#255A40` | Hover state for accent |
| `--color-accent-soft` | `#E7EFE9` | Soft accent backgrounds |
| `--color-danger` | `#B42318` | Destructive actions/errors |

Additional rules:

- White (`#FFFFFF`) may be used for text on accent buttons. Check contrast for every text/background pair (target WCAG 2.1 AA: 4.5:1 normal text, 3:1 large text/UI boundaries).
- Platform icons and social-card headers may retain recognizable brand colors.
- Technology tags shown in the mockup project cards are **not** an MVP project field and are omitted (see `docs/PRD.md` §11).
- Avoid excessive colors and gradients. No generic purple AI-product aesthetics.

## 3. Typography

| Role | Family | Notes |
|---|---|---|
| Interface / body | **Inter** (sans-serif) | UI elements, body copy, forms, dashboard |
| Editorial display | **Fraunces** (serif) | Hero greeting, article titles, landing display headings; weights 600–700 |

*Font choices are the proposed baseline derived from the mockup and require visual sign-off before Phase 4 UI polish (see `docs/PRD.md` §11).*

Type scale:

| Token | Size / line height | Usage |
|---|---|---|
| `display` | `clamp(2.25rem, 4vw, 3rem)` / 1.1 | Hero greeting, landing hero |
| `h1` | `2rem` / 1.15 | Article title (serif) |
| `h2` | `1.5rem` / 1.25 | Section headings ("Around the internet", "Featured Projects") — sans, 700 |
| `h3` | `1.125rem` / 1.35 | Card titles — sans, 600 |
| `body` | `1rem` / 1.6 | Default body |
| `body-sm` | `0.875rem` / 1.5 | Card descriptions, sidebar secondary |
| `meta` | `0.75rem` / 1.4 | Dates, reading time, captions, labels |
| `article-body` | `1.125rem` / 1.75 | Long-form article prose; max width ~68ch |

- Strong, consistent heading hierarchy. One `<h1>` per page. Editor headings are H2–H4.
- Typography should feel intentional rather than decorative.

## 4. Spacing, Shape, and Elevation

- Spacing scale (px): `4, 8, 12, 16, 20, 24, 32, 40, 48, 64, 80`.
- Radii: cards `16px`; controls/inputs/buttons `10px`; pills/tags `999px`; sidebar avatar `20px`.
- Borders: 1px `--color-border` on cards, inputs, and dividers. Prefer borders over shadows.
- Shadow: subtle only, e.g. `0 1px 2px rgba(23, 23, 23, 0.04)`.
- Generous whitespace; avoid cramped or dashboard-like public pages.

## 5. Layout

### Public Shell (homepage, writing archive, article pages, projects archive)

- **Desktop (≥ 1024px):** persistent left sidebar `300px` wide, full height, dark `#171717`; main content on `#F8F6F2` with max-width ~`1200px` and `40px` horizontal padding. Main content uses a structured grid with vertical rhythm of `48–64px` between sections.
- **Tablet (768–1023px):** reduced sidebar width `240px`; adaptive grids (social 2×2, projects 2-col, writing 2-col).
- **Mobile (< 768px):** sidebar collapses into a compact top bar (platform mark + menu button). A slide-over drawer contains the profile summary, social links, and Home/Writing navigation. The profile introduction (avatar, name, tagline, bio, contact action) appears at the top of the main content. All card grids become single-column; no horizontal overflow.
- **Article pages:** same public shell and sidebar, with a focused reading layout — the article sits in a narrower column (~680–720px), generous line height, clear title/cover/meta hierarchy, and readable measure (~68ch). Archive and projects pages use the standard main grid.

### Sidebar Contents

1. Platform mark: `// readmythoughts.in` (green `//`, light text).
2. Avatar (rounded square, ~`160px` desktop).
3. Display name.
4. Tagline/roles (e.g., "Developer · Writer · Student").
5. Short bio (italic or regular secondary style as in mockup).
6. Location with pin icon (when set).
7. Social links as icon row (Instagram, X, GitHub, YouTube, LinkedIn, website).
8. Divider.
9. Navigation: Home, Writing, Get in touch (only when contact email is set). Active item uses `--color-sidebar-active` pill.

### Homepage Main Content Order (default; owner-configurable)

1. Personal introduction (hero greeting, tagline/subtitle, bio).
2. Social activity — "Around the internet".
3. Featured projects — "Featured Projects".
4. Recent writing — "Recent Writing".

Section headings use a left-aligned `h2`; optional "View all projects"/archive links sit right-aligned on the same row. Top-right quick navigation (Home / Writing / Get in touch) may appear on desktop home as in the mockup; it must not duplicate semantics for assistive tech (use a single labelled nav per destination group or hide duplicates appropriately).

### Dashboard Layout

A simpler functional version of the public design language — not a marketing surface:

- Same color tokens, Inter typography, warm background, bordered cards, accent primary buttons.
- Compact dark sidebar (or top navigation on mobile) with links: Overview, Profile, Social, Projects, Writing, Appearance, Settings; sign-out at the bottom.
- Focus on clear forms, lists, status badges (Draft/Published, Published/Unpublished), empty states, and confirm dialogs. No editorial hero flourishes.

### Auth and Onboarding Layout

- Centered card on `--color-background`: platform mark, heading, form fields, primary button, secondary link.
- `/onboarding`: single-column form explaining that the username becomes the public URL and is permanent after first publication.

### Landing Page Layout

- Uses the same design tokens, Inter/Fraunces pairing, warm background, dark text, forest-green accent buttons, restrained bordered cards.
- Hero with value proposition and primary "Create your page" (sign-up) + "Log in" actions, 3–4 feature highlights, closing CTA, minimal footer.
- Content/copy requires approval before Phase 10.

## 6. Social Activity Cards

Social activity is a defining feature. Cards share one consistent frame (surface, 1px border, 16px radius, subtle hover) while retaining recognizable platform characteristics (icon/header).

| Platform | Required content | Optional (hidden when absent) | Image |
|---|---|---|---|
| Instagram | Account name, caption | Likes, comments | Uploaded preview image (required) |
| X | Author name, post text, publication date (`MMM D, YYYY` style) | Likes, reposts, bookmarks | None |
| GitHub | Repository name, description | Language tag, stars, forks | None |
| YouTube | Title, channel name | Duration badge, views | Uploaded thumbnail (required) |

- Header row shows platform icon + platform name + account/repo/channel handle where relevant, with an external-link affordance.
- Whole card or its explicit footer link opens the original URL in a new tab (`target="_blank"`, `rel="noopener noreferrer"`); avoid nested interactive elements.
- No engagement metrics are fabricated; missing optional values collapse cleanly.
- Image alt text is derived descriptively (e.g., "Instagram post by {accountName}", "Thumbnail for {title}").

## 7. Project and Writing Cards

- **Project card:** horizontal on desktop (cover image left ~40%, text right) with title, description, optional GitHub/demo icon links. Stacks vertically on mobile. Cover image required. No technology tags in the MVP.
- **Writing card:** vertical card/grid item with 16:9 cover image (placeholder/border if cover missing), title, and meta row: publication date + reading time with small icons.
- **Projects archive:** grid of project cards; empty state when no projects.
- **Writing archive:** 3-column grid on desktop (2 tablet, 1 mobile) with pagination controls.
- **Article page:** cover image (if present), serif title, publication date + reading time, prose rendered from validated Tiptap JSON.

## 8. Components (Inventory)

Reusable components to build (names indicative):

- Layout: `PublicShell`, `Sidebar`, `MobileNav`, `DashboardShell`, `AuthCard`.
- Profile/public: `ProfileHero`, `ProfileIntroSection`, `SectionHeading`, `SocialLinks`, `ContactLink`, `ProjectCard`, `ProjectGrid`, `WritingCard`, `WritingGrid`, `ArticleMeta`, `ArticleProse`, `Pagination`.
- Social: `SocialCard` with variants for Instagram, X, GitHub, YouTube.
- UI primitives: `Button` (primary/secondary/ghost/danger), `IconButton`, `Badge`, `Input`, `Textarea`, `FormField`, `FormError`, `Toggle`, `ConfirmDialog`, `EmptyState`, `NotFoundState`, `MediaUploadField`, `ReorderList`, `TiptapEditor` + `EditorToolbar`.
- Use shadcn/ui primitives where they fit, styled with project tokens; never ship default shadcn colors/rounding.

## 9. Interaction Design

- Subtle hover states (border/background shift), smooth but restrained transitions (`150–200ms ease`).
- Clear external-link affordances (small arrow icon) and visible focus states.
- Consistent focus ring: 2px `--color-accent` outline with 2px offset (`:focus-visible`).
- Respect `prefers-reduced-motion`; disable non-essential transitions/animations.
- Loading states: skeletons or lightweight indicators; error states inline and clear; empty states explain what to do next.
- Destructive actions (delete post/project/social card) require confirmation and show clear error feedback.

## 10. Responsive and Accessibility Requirements

- Semantic HTML landmarks (`header`, `nav`, `main`, `aside`, `article`, `footer`), one `h1` per page, logical heading order.
- Keyboard access for all interactive elements, including mobile drawer focus management, editor toolbar, reorder controls, dialogs.
- Text contrast meets WCAG 2.1 AA; interactive targets at least ~44×44px on touch.
- Meaningful `alt` text for images; decorative icons `aria-hidden`.
- No horizontal overflow at 320px width. Test mobile, tablet, desktop breakpoints.
- Public pages remain usable without JavaScript for core reading (navigation links and content server-rendered).

## 11. Design Restrictions

Avoid:

- Excessive gradients.
- Generic purple AI-product aesthetics.
- Excessive rounded cards.
- Unnecessary animations.
- Cluttered interfaces.
- Recreating entire social media interfaces.
- Dark-mode toggle/moon icon, theme switchers, or user color/font pickers in the MVP.

## 12. Future Theme Support

- Implement all colors, typography, spacing, and radii as CSS custom properties (Tailwind theme tokens) consumed by components.
- Components must never hardcode raw hex colors outside the token definitions.
- The public shell and dashboard consume the same token set; a future theme can override tokens at a root scope without changing content logic.
- No theme switcher UI, theme persistence, or per-user theme settings in the MVP.
