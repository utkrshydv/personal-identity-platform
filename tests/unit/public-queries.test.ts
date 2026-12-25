import { describe, expect, it, vi } from 'vitest';

vi.mock('server-only', () => ({}));

import type { Database } from '@/db';
import { findPublishedProfile } from '@/features/public/queries';
import {
  buildProfileMetadata,
  buildProjectsArchiveMetadata,
} from '@/lib/seo/metadata';

describe('public profile queries and metadata (Phase 4 & 6)', () => {
  it('returns null when profile is missing or unpublished', async () => {
    const mockDb = {
      select: () => ({
        from: () => ({
          leftJoin: () => ({
            where: () => ({
              limit: async () => [],
            }),
          }),
        }),
      }),
    } as unknown as Database;

    const result = await findPublishedProfile(mockDb, 'Utkarsh');
    expect(result).toBeNull();
  });

  it('builds canonical lowercase metadata for profile and projects archive', () => {
    const profileMeta = buildProfileMetadata({
      username: 'utkarsh',
      displayName: 'Utkarsh',
      tagline: 'Developer & Writer',
      bio: null,
      avatarUrl: null,
    });

    expect(profileMeta.title).toBe('Utkarsh — ReadMyThoughts');
    expect(profileMeta.alternates?.canonical).toBe(
      'https://readmythoughts.in/utkarsh'
    );

    const archiveMeta = buildProjectsArchiveMetadata({
      username: 'utkarsh',
      displayName: 'Utkarsh',
    });

    expect(archiveMeta.title).toBe('Projects — Utkarsh');
    expect(archiveMeta.alternates?.canonical).toBe(
      'https://readmythoughts.in/utkarsh/projects'
    );
  });
});
