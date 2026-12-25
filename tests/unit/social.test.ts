import { describe, expect, it, vi } from 'vitest';

vi.mock('server-only', () => ({}));

import type { Database } from '@/db';
import {
  createOwnedSocialPost,
  SocialCardLimitError,
} from '@/features/social/service';
import {
  isHostForPlatform,
  MAX_SOCIAL_POSTS,
  saveSocialPostSchema,
  upsertSocialLinkSchema,
} from '@/features/social/validation';

describe('social validation and service rules (Phase 5)', () => {
  const mediaId = '11111111-1111-4111-8111-111111111111';

  it('validates platform-specific URL hosts and rejects unsafe schemes', () => {
    expect(isHostForPlatform('https://github.com/utkarsh', 'github')).toBe(
      true
    );
    expect(isHostForPlatform('https://youtu.be/abc123', 'youtube')).toBe(true);
    expect(isHostForPlatform('https://evil.com/utkarsh', 'github')).toBe(false);

    expect(() =>
      upsertSocialLinkSchema.parse({
        platform: 'website',
        url: 'javascript:alert(1)',
        position: 0,
      })
    ).toThrow();
  });

  it('enforces per-platform preview schemas and image requirements', () => {
    const ig = saveSocialPostSchema.parse({
      platform: 'instagram',
      postUrl: 'https://www.instagram.com/p/abc/',
      imageMediaId: mediaId,
      preview: { accountName: 'utkarsh', caption: 'Hello world', likes: 12 },
      position: 0,
    });
    expect(ig.platform).toBe('instagram');

    // Instagram without image must fail
    expect(() =>
      saveSocialPostSchema.parse({
        platform: 'instagram',
        postUrl: 'https://www.instagram.com/p/abc/',
        imageMediaId: null,
        preview: { accountName: 'utkarsh', caption: 'Hello world' },
        position: 0,
      })
    ).toThrow();

    // Unknown preview keys must be rejected (.strict())
    expect(() =>
      saveSocialPostSchema.parse({
        platform: 'github',
        postUrl: 'https://github.com/a/b',
        imageMediaId: null,
        preview: { repoName: 'a/b', description: 'desc', injected: true },
        position: 0,
      })
    ).toThrow();

    // Invalid calendar date on X must be rejected
    expect(() =>
      saveSocialPostSchema.parse({
        platform: 'x',
        postUrl: 'https://x.com/u/status/1',
        imageMediaId: null,
        preview: {
          authorName: 'Utkarsh',
          text: 'Hello',
          publishedOn: '2026-02-30',
        },
        position: 0,
      })
    ).toThrow();
  });

  it('rejects creating a fifth social card (max 4)', async () => {
    const mockDb = {
      select: () => ({
        from: () => ({
          where: async () => [{ total: MAX_SOCIAL_POSTS }],
        }),
      }),
    } as unknown as Database;

    await expect(
      createOwnedSocialPost(mockDb, '22222222-2222-4222-8222-222222222222', {
        platform: 'github',
        postUrl: 'https://github.com/a/b',
        imageMediaId: null,
        preview: { repoName: 'a/b', description: 'desc' },
        position: 0,
      })
    ).rejects.toBeInstanceOf(SocialCardLimitError);
  });
});
