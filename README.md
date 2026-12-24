# ReadMyThoughts

A personal identity platform for creating personalized websites that bring together an individual's online identity, social presence, projects, and writing.

- **Working product name:** ReadMyThoughts
- **Domain:** readmythoughts.in
- **Status:** Architecture and MVP specification finalized — implementation starts with Phase 1 of `docs/IMPLEMENTATION.md` after approval.

## Product

Every user gets a personal page accessible through a unique URL: `readmythoughts.in/username`.

The page acts as a central hub for their digital presence:

- Personal profile, avatar, tagline, bio, optional location, and optional public contact email (`mailto:`)
- Social activity previews for Instagram, X, GitHub, and YouTube (manually configured in the MVP)
- Featured projects with a projects archive
- Personal writing with drafts, publishing, an archive, and article pages
- Homepage section visibility and ordering within one approved visual theme
- Simple dashboard to manage everything

ReadMyThoughts is not a social network or discovery feed. Visitors never need an account.

## Stack

- Next.js (App Router), TypeScript, Tailwind CSS, shadcn/ui
- Supabase (PostgreSQL, Auth, Storage), Drizzle ORM
- Tiptap rich-text editor (validated JSON)
- Vercel hosting, GitHub

## Documentation

All specifications are tracked in Git:

- `AGENTS.md` — instructions for coding agents
- `docs/PRD.md` — product requirements and scope
- `docs/DESIGN.md` — design system and tokens
- `docs/ARCHITECTURE.md` — technical architecture
- `docs/DATABASE.md` — database schema and access rules
- `docs/IMPLEMENTATION.md` — phased roadmap and definition of done
- `docs/GLOSSARY.md` — canonical terminology
- `docs/decisions/` — Architecture Decision Records (ADR-001…ADR-004)
- `docs/reference/profilepage.png` — approved homepage mockup

## Development Philosophy

This project is developed using an AI-first, agentic software engineering workflow. AI agents assist with planning, UI/UX, backend, reviews, documentation, and deployment. Human oversight is maintained for architectural decisions, product scope, and implementation approval.
