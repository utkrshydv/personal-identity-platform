# Agent Instructions

## 1. Project Context

This repository contains **ReadMyThoughts**, a personal identity platform (`readmythoughts.in`). Every user gets a personal site at `/[username]` with a profile, social activity cards, featured projects, and writing.

Specifications are tracked in Git. Before any significant task, read the relevant documents:

- `README.md`
- `docs/PRD.md` — product scope and rules
- `docs/DESIGN.md` — visual system and tokens
- `docs/ARCHITECTURE.md` — system design
- `docs/DATABASE.md` — schema and access rules
- `docs/IMPLEMENTATION.md` — phases, dependencies, definition of done
- `docs/GLOSSARY.md` — canonical terminology
- `docs/decisions/ADR-001…ADR-004` — binding architecture decisions

## 2. Non-Negotiable Invariants

- **Product scope:** implement only the current phase. Do not invent features or change requirements/design/architecture without approval. Record unclear items as open questions instead of guessing.
- **Design:** follow `docs/DESIGN.md` strictly (Dark Sidebar × Editorial Minimalism, single theme). No dark-mode toggle, theme switcher, or color/font/layout pickers.
- **Public visibility:** unpublished profiles and draft posts must return HTTP 404 on all public routes and must never leak through homepage lists, archives, metadata, Open Graph data, or sitemap. Hidden homepage sections do not disable their dedicated routes (`/writing`, `/projects`).
- **Routes & usernames:** all dashboard capabilities follow `docs/ARCHITECTURE.md` / ADR-002. Any new top-level route must be added to the reserved-username list and tests. Usernames are lowercase, 3–30 chars, `[a-z0-9-]`, no leading/trailing hyphen, and immutable after first publication.
- **Auth & database:** use Supabase Auth via `@supabase/ssr`; use Drizzle as the sole server-only application data layer. Always derive `userId` from the verified session and check row ownership before mutation. RLS is default-deny defense-in-depth. Never expose the Supabase service-role key or secrets to the client (ADR-001).
- **Rich text:** store validated Tiptap JSON only; enforce the allowlisted schema on the server; render with a fixed React renderer; never render raw HTML or use `dangerouslySetInnerHTML` on user content; allow `http:`/`https:` links only (ADR-004).
- **Media:** follow ADR-003. Uploads stay inside the user's `{userId}/` prefix; allow only JPEG/PNG/WebP up to 5 MiB; register in `media` and clean up replaced/orphaned objects.
- **External links:** `http:`/`https:` only, with `rel="noopener noreferrer"` (plus `nofollow ugc` in article content).
- **Validation & security:** validate all input with Zod on the server; handle loading, error, empty, and not-found states; keep secrets out of source, logs, and client bundles.

## 3. Working on Tasks

1. Identify the current phase and task in `docs/IMPLEMENTATION.md`.
2. Understand the task, inspect relevant files, and identify dependencies.
3. Prepare a short plan: scope, non-goals, files to modify, verification steps.
4. For significant tasks, stop and wait for human approval before implementation.
5. Implement only the approved scope; keep changes small and scoped.

- Do not commit or push without explicit approval.
- Do not overwrite unrelated changes or refactor unrelated code.
- Do not install dependencies without justification and approval.
- Do not modify `docs/PRD.md`, `docs/DESIGN.md`, `docs/ARCHITECTURE.md`, ADRs, or `docs/DATABASE.md` to fit a shortcut.

## 4. Code Quality

- TypeScript strict; prefer explicit types; avoid unnecessary `any`.
- Prefer simple, maintainable solutions; reuse components and design tokens; avoid unnecessary abstractions and duplicated business logic.
- Use semantic HTML, keyboard-accessible interactions, and WCAG 2.1 AA contrast/focus states.
- Keep pages thin; put data access, validation, and mutations in feature/server modules.
- Add or update tests for the behavior you change (see Definition of Done in `docs/IMPLEMENTATION.md`).

## 5. Verification and Communication

- Run available checks (typecheck, lint, tests, build) before claiming completion; report exact results. Never claim something works without verification.
- When finishing a task, report: what changed, files modified, key decisions, known limitations, and anything needing human review.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
