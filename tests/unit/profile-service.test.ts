import { describe, expect, it, vi } from 'vitest';

vi.mock('server-only', () => ({}));

import type { Database } from '@/db';
import {
  InvalidAvatarOwnershipError,
  setProfilePublicationState,
  updateOwnedProfile,
  UsernameImmutableError,
} from '@/features/profile/service';
import { updateProfileSchema } from '@/features/profile/validation';

function createMockProfile(overrides: Record<string, unknown> = {}) {
  return {
    userId: '11111111-1111-4111-8111-111111111111',
    username: 'utkarsh',
    displayName: 'Utkarsh',
    greeting: null,
    tagline: null,
    bio: null,
    location: null,
    contactEmail: null,
    avatarMediaId: null,
    isPublished: false,
    firstPublishedAt: null,
    createdAt: new Date('2026-12-24T00:00:00Z'),
    updatedAt: new Date('2026-12-24T00:00:00Z'),
    ...overrides,
  };
}

describe('profile validation and service rules', () => {
  it('validates and normalizes optional profile fields', () => {
    const parsed = updateProfileSchema.parse({
      displayName: '  Utkarsh  ',
      tagline: '   ',
      bio: 'Writer and builder',
      location: '',
      contactEmail: ' Hello@Example.com ',
      avatarMediaId: null,
    });

    expect(parsed.displayName).toBe('Utkarsh');
    expect(parsed.tagline).toBeNull();
    expect(parsed.location).toBeNull();
    expect(parsed.contactEmail).toBe('hello@example.com');

    expect(() =>
      updateProfileSchema.parse({
        displayName: 'Utkarsh',
        tagline: '',
        bio: '',
        location: '',
        contactEmail: 'not-an-email',
        avatarMediaId: null,
      })
    ).toThrow();
  });

  it('rejects username changes once firstPublishedAt is set', async () => {
    const existing = createMockProfile({
      firstPublishedAt: new Date('2026-12-24T10:00:00Z'),
    });

    const mockDb = {
      select: () => ({
        from: () => ({
          where: () => ({
            limit: async () => [existing],
          }),
        }),
      }),
    } as unknown as Database;

    await expect(
      updateOwnedProfile(mockDb, existing.userId, {
        username: 'new-name',
        displayName: 'Utkarsh',
        tagline: null,
        bio: null,
        location: null,
        contactEmail: null,
        avatarMediaId: null,
      })
    ).rejects.toBeInstanceOf(UsernameImmutableError);
  });

  it('rejects attaching an avatar mediaId not owned by the caller', async () => {
    const existing = createMockProfile();
    let selectCount = 0;

    const mockDb = {
      select: () => ({
        from: () => ({
          where: () => ({
            limit: async () => {
              selectCount += 1;
              return selectCount === 1 ? [existing] : [];
            },
          }),
        }),
      }),
    } as unknown as Database;

    await expect(
      updateOwnedProfile(mockDb, existing.userId, {
        displayName: 'Utkarsh',
        tagline: null,
        bio: null,
        location: null,
        contactEmail: null,
        avatarMediaId: '33333333-3333-4333-8333-333333333333',
      })
    ).rejects.toBeInstanceOf(InvalidAvatarOwnershipError);
  });

  it('sets firstPublishedAt on first publish and preserves it on unpublish', async () => {
    const unpublished = createMockProfile();
    let capturedSet: Record<string, unknown> | undefined;

    const mockDb = {
      select: () => ({
        from: () => ({
          where: () => ({
            limit: async () => [unpublished],
          }),
        }),
      }),
      update: () => ({
        set: (values: Record<string, unknown>) => {
          capturedSet = values;
          return {
            where: () => ({
              returning: async () => [{ ...unpublished, ...values }],
            }),
          };
        },
      }),
    } as unknown as Database;

    const published = await setProfilePublicationState(
      mockDb,
      unpublished.userId,
      true
    );
    expect(published.isPublished).toBe(true);
    expect(published.firstPublishedAt).toBeInstanceOf(Date);
    expect(capturedSet?.updatedAt).toBeInstanceOf(Date);

    const firstPubDate = published.firstPublishedAt!;
    const mockDbUnpub = {
      select: () => ({
        from: () => ({
          where: () => ({
            limit: async () => [published],
          }),
        }),
      }),
      update: () => ({
        set: (values: Record<string, unknown>) => ({
          where: () => ({
            returning: async () => [{ ...published, ...values }],
          }),
        }),
      }),
    } as unknown as Database;

    const afterUnpublish = await setProfilePublicationState(
      mockDbUnpub,
      unpublished.userId,
      false
    );
    expect(afterUnpublish.isPublished).toBe(false);
    expect(afterUnpublish.firstPublishedAt).toEqual(firstPubDate);
  });
});
