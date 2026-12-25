import { describe, expect, it, vi } from 'vitest';

vi.mock('server-only', () => ({}));

import type { Database } from '@/db';
import {
  createOwnedProject,
  InvalidProjectCoverError,
  ProjectNotFoundError,
  updateOwnedProject,
} from '@/features/projects/service';
import { saveProjectSchema } from '@/features/projects/validation';
import { HOMEPAGE_FEATURED_PROJECTS_LIMIT } from '@/features/public/queries';

describe('projects validation and ownership rules (Phase 6)', () => {
  const userId = '11111111-1111-4111-8111-111111111111';
  const coverId = '22222222-2222-4222-8222-222222222222';

  it('requires cover image and validates optional URLs', () => {
    const parsed = saveProjectSchema.parse({
      title: 'ReadMyThoughts',
      description: 'Personal identity platform',
      coverMediaId: coverId,
      githubUrl: '',
      demoUrl: 'https://readmythoughts.in',
      isFeatured: true,
      position: 0,
    });

    expect(parsed.githubUrl).toBeNull();
    expect(parsed.demoUrl).toBe('https://readmythoughts.in');
    expect(HOMEPAGE_FEATURED_PROJECTS_LIMIT).toBe(4);

    expect(() =>
      saveProjectSchema.parse({
        title: 'No Cover',
        description: 'Missing cover',
        coverMediaId: '',
        githubUrl: '',
        demoUrl: '',
        isFeatured: false,
        position: 0,
      })
    ).toThrow();

    expect(() =>
      saveProjectSchema.parse({
        title: 'Bad URL',
        description: 'Bad scheme',
        coverMediaId: coverId,
        githubUrl: 'javascript:alert(1)',
        demoUrl: '',
        isFeatured: false,
        position: 0,
      })
    ).toThrow();
  });

  it('rejects creating a project with unowned cover media', async () => {
    const mockDb = {
      select: () => ({
        from: () => ({
          where: () => ({
            limit: async () => [],
          }),
        }),
      }),
    } as unknown as Database;

    await expect(
      createOwnedProject(mockDb, userId, {
        title: 'Project',
        description: 'Desc',
        coverMediaId: coverId,
        githubUrl: null,
        demoUrl: null,
        isFeatured: false,
        position: 0,
      })
    ).rejects.toBeInstanceOf(InvalidProjectCoverError);
  });

  it('rejects updating a project not owned by the caller', async () => {
    const mockDb = {
      select: () => ({
        from: () => ({
          where: () => ({
            limit: async () => [],
          }),
        }),
      }),
    } as unknown as Database;

    await expect(
      updateOwnedProject(
        mockDb,
        userId,
        '33333333-3333-4333-8333-333333333333',
        {
          title: 'Project',
          description: 'Desc',
          coverMediaId: coverId,
          githubUrl: null,
          demoUrl: null,
          isFeatured: false,
          position: 0,
        }
      )
    ).rejects.toBeInstanceOf(ProjectNotFoundError);
  });
});
