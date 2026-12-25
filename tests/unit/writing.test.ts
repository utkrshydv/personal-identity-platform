import { describe, expect, it, vi } from 'vitest';

vi.mock('server-only', () => ({}));

import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { ArticleProse } from '@/components/public/article-prose';
import type { Database } from '@/db';
import {
  SlugImmutableError,
  updateOwnedPost,
} from '@/features/writing/service';
import { resolveUniqueSlug, slugifyTitle } from '@/features/writing/slug';
import {
  computeExcerpt,
  computeReadingTimeMinutes,
  validateTiptapDoc,
} from '@/features/writing/tiptap-validation';

describe('writing validation, renderer, slugs, and immutability (Phase 7 & 8)', () => {
  it('accepts allowlisted Tiptap JSON and rejects disallowed nodes, marks, and links', () => {
    const valid = validateTiptapDoc({
      type: 'doc',
      content: [
        {
          type: 'heading',
          attrs: { level: 2 },
          content: [{ type: 'text', text: 'Section' }],
        },
        {
          type: 'paragraph',
          content: [
            { type: 'text', text: 'Hello ' },
            {
              type: 'text',
              text: 'world',
              marks: [
                { type: 'bold' },
                { type: 'link', attrs: { href: 'https://readmythoughts.in' } },
              ],
            },
          ],
        },
      ],
    });
    expect(valid.type).toBe('doc');

    // Disallowed heading level 1
    expect(() =>
      validateTiptapDoc({
        type: 'doc',
        content: [{ type: 'heading', attrs: { level: 1 } }],
      })
    ).toThrow();

    // Disallowed inline image node
    expect(() =>
      validateTiptapDoc({
        type: 'doc',
        content: [
          { type: 'image', attrs: { src: 'https://example.com/a.png' } },
        ],
      })
    ).toThrow();

    // Disallowed javascript: link
    expect(() =>
      validateTiptapDoc({
        type: 'doc',
        content: [
          {
            type: 'paragraph',
            content: [
              {
                type: 'text',
                text: 'Click',
                marks: [
                  { type: 'link', attrs: { href: 'javascript:alert(1)' } },
                ],
              },
            ],
          },
        ],
      })
    ).toThrow();
  });

  it('renders validated Tiptap JSON safely with rel attributes', () => {
    const doc = validateTiptapDoc({
      type: 'doc',
      content: [
        {
          type: 'paragraph',
          content: [
            {
              type: 'text',
              text: 'Link',
              marks: [
                { type: 'link', attrs: { href: 'https://example.com/post' } },
              ],
            },
          ],
        },
      ],
    });

    const html = renderToStaticMarkup(
      React.createElement(ArticleProse, { doc })
    );
    expect(html).toContain('rel="noopener noreferrer nofollow ugc"');
    expect(html).toContain('target="_blank"');
    expect(html).toContain('https://example.com/post');
  });

  it('generates unique slugs and computes reading time (~200 wpm) and excerpts', () => {
    expect(slugifyTitle('Hello, World! — 2026')).toBe('hello-world-2026');
    expect(slugifyTitle('   ')).toBe('post');
    expect(
      resolveUniqueSlug('my-post', new Set(['my-post', 'my-post-2']))
    ).toBe('my-post-3');

    const words = Array.from({ length: 401 }, () => 'word').join(' ');
    const doc = validateTiptapDoc({
      type: 'doc',
      content: [
        { type: 'paragraph', content: [{ type: 'text', text: words }] },
      ],
    });
    expect(computeReadingTimeMinutes(doc)).toBe(3);
    expect(computeExcerpt(doc, 20)).toBe('word word word word...');
  });

  it('rejects slug changes once a post has been published (publishedAt set)', async () => {
    const existingPost = {
      id: '11111111-1111-4111-8111-111111111111',
      userId: '22222222-2222-4222-8222-222222222222',
      title: 'Published',
      slug: 'published-slug',
      contentJson: { type: 'doc', content: [] },
      coverMediaId: null,
      status: 'draft' as const,
      publishedAt: new Date('2026-12-24T12:00:00Z'),
      createdAt: new Date('2026-12-24T10:00:00Z'),
      updatedAt: new Date('2026-12-24T12:00:00Z'),
    };

    const mockDb = {
      select: () => ({
        from: () => ({
          where: () => ({
            limit: async () => [existingPost],
          }),
        }),
      }),
    } as unknown as Database;

    await expect(
      updateOwnedPost(mockDb, existingPost.userId, existingPost.id, {
        title: 'Updated',
        requestedSlug: 'new-slug',
        contentJson: { type: 'doc', content: [] },
        coverMediaId: null,
        status: 'draft',
      })
    ).rejects.toBeInstanceOf(SlugImmutableError);
  });
});
