# ADR-004: Rich-Text Storage, Validation, and Rendering Security

- **Status:** Accepted
- **Date:** 2026-12-24
- **Deciders:** Product owner, Architecture

## Context

Article bodies are authored in a Tiptap rich-text editor and rendered on public pages as user-generated content. Accepting arbitrary HTML or unvalidated editor output would create a stored XSS surface and allow markup outside the approved editorial style. Drafts must remain private, and public rendering must be predictable and accessible.

## Decision

### Storage format

- Store article content as **Tiptap JSON** (ProseMirror document) in `posts.content_json` (`jsonb`, not null).
- Never store or render raw HTML from the client. No `dangerouslySetInnerHTML` for article content.

### Supported schema (explicit allowlist)

**Nodes**

| Node | Notes |
|---|---|
| `doc` | Root; required |
| `paragraph` | Text and inline marks |
| `heading` | Attributes: `level` ∈ {2, 3, 4}. Level 1 is disallowed because the article title is the page `<h1>` |
| `bulletList` | With `listItem` |
| `orderedList` | With `listItem`; optional `start` attribute, positive integer |
| `listItem` | Paragraphs inside lists |
| `blockquote` | Block content |
| `codeBlock` | Plain text; optional `language` attribute matching `[a-z0-9+#.-]{1,30}` |
| `hardBreak` | Inline line break |
| `text` | Text leaf with marks |

**Marks**

- `bold`
- `italic`
- `link` — attributes: `href` only (`http:` or `https:` URLs, maximum 2,048 characters).

Explicitly disallowed: images, inline media, tables, task lists, underline/strike/highlight, mentions, raw HTML blocks, iframes, embeds, scripts, custom styles.

### Server-side validation

- A recursive Zod schema validates the Tiptap document on every save (create and update). Unknown node types, marks, or attributes are rejected, not stripped.
- Validation enforces at least:
  - Root is `{ type: "doc", content?: Node[] }`.
  - Heading levels are 2–4; ordered-list `start` is a positive integer.
  - Link `href` parses as an absolute URL with protocol `http:` or `https:`; `javascript:`, `data:`, `vbscript:`, relative, and malformed URLs are rejected.
  - Content limits: serialized JSON ≤ 100 KiB; ≤ 2,000 nodes; link `href` ≤ 2,048 characters; total text ≤ 50,000 characters.
- The Tiptap editor is configured with extensions/starter kit options matching the allowlist so authors cannot normally create disallowed content. Server validation remains authoritative.
- Content limits, title/slug rules, and validation helpers are shared with tests.

### Rendering

- A server-side renderer maps the validated JSON to React elements:
  - `paragraph` → `<p>`, `heading` → `<h2|h3|h4>`, lists → `<ul>/<ol>/<li>`, `blockquote` → `<blockquote>`, `codeBlock` → `<pre><code>`, `hardBreak` → `<br />`, text renders as a text node with `<strong>`, `<em>`, or `<a>`.
  - Links render as `<a href={href} target="_blank" rel="noopener noreferrer nofollow ugc">`.
  - Unknown nodes/marks are skipped defensively and never rendered as raw HTML.
- Plain text is derived from the JSON for reading time, excerpts, and meta descriptions.

### Derived values

- **Reading time:** computed from the plain-text word count at approximately **200 words per minute**, rounded up, minimum 1 minute. Not stored.
- **Excerpt / meta description:** first ~160 characters of plain text, normalized whitespace. Not stored.

### Slugs and publication

- Slugs use lowercase ASCII letters, digits, and single hyphens: `^[a-z0-9]+(?:-[a-z0-9]+)*$`, 1–80 characters.
- Slugs are generated automatically from the title (fallback `post` if empty). Auto-generation resolves collisions by appending `-2`, `-3`, etc.
- Authors may edit a slug while the post has never been published (`published_at IS NULL`). Manually entered duplicates are rejected for that user.
- After first publication (`published_at` set), the slug is **immutable**; editing the title does not change it. Unpublishing does not unlock the slug.
- Uniqueness is enforced per user by `UNIQUE (user_id, slug)` and handled on conflict.

### Draft privacy in rendering

- Public article queries require both `profiles.is_published = true` AND `posts.status = 'published'`.
- Drafts are loaded only by owner-scoped dashboard queries. Draft content never appears in homepage recent-writing lists, archives, metadata generation, Open Graph data, or sitemap entries.

## Consequences

- **Positive:** stored-XSS risk from article bodies is minimized; allowed formatting matches the editorial design; rendered markup is semantic and consistent; draft privacy is enforced in one query layer.
- **Trade-offs:** adding new formatting requires updating the editor extensions, Zod allowlist, renderer, and tests together. Existing stored documents are validated on save; schema changes to stored content would require a migration/validation pass.
- **Verification:** tests cover rejection of disallowed nodes/marks and unsafe links, correct rendering of all allowed nodes, draft invisibility on public routes, slug immutability after publication, and reading-time calculation.

## Related

- ADR-002, ADR-003
- `docs/DATABASE.md`, `docs/ARCHITECTURE.md`, `docs/PRD.md`
