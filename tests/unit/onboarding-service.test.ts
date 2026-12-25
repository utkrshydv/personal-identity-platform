import { describe, expect, it, vi } from 'vitest';

vi.mock('server-only', () => ({}));

import type { Database } from '@/db';
import { DEFAULT_PROFILE_SECTIONS } from '@/db/schema';
import {
  createProfileWithDefaultSections,
  ProfileAlreadyExistsError,
  UsernameTakenError,
} from '@/features/onboarding/service';

describe('onboarding transaction service', () => {
  it('creates an unpublished profile and four default sections in one transaction', async () => {
    const insertedValues: unknown[] = [];
    const mockDb = {
      transaction: async (
        fn: (tx: {
          insert: () => { values: (v: unknown) => Promise<void> };
        }) => Promise<void>
      ) => {
        await fn({
          insert: () => ({
            values: async (v: unknown) => {
              insertedValues.push(v);
            },
          }),
        });
      },
    } as unknown as Database;

    await createProfileWithDefaultSections(mockDb, {
      userId: '11111111-1111-4111-8111-111111111111',
      username: 'utkarsh',
      displayName: 'Utkarsh',
    });

    expect(insertedValues).toHaveLength(2);
    expect(insertedValues[0]).toMatchObject({
      userId: '11111111-1111-4111-8111-111111111111',
      username: 'utkarsh',
      displayName: 'Utkarsh',
      isPublished: false,
    });
    expect(insertedValues[1]).toHaveLength(DEFAULT_PROFILE_SECTIONS.length);
  });

  it('maps unique username conflict (23505) to UsernameTakenError', async () => {
    const mockDb = {
      transaction: async () => {
        throw { code: '23505', constraint: 'profiles_username_unique_idx' };
      },
    } as unknown as Database;

    await expect(
      createProfileWithDefaultSections(mockDb, {
        userId: '11111111-1111-4111-8111-111111111111',
        username: 'utkarsh',
        displayName: 'Utkarsh',
      })
    ).rejects.toBeInstanceOf(UsernameTakenError);
  });

  it('maps duplicate profile primary key (23505) to ProfileAlreadyExistsError', async () => {
    const mockDb = {
      transaction: async () => {
        throw { code: '23505', constraint: 'profiles_pkey' };
      },
    } as unknown as Database;

    await expect(
      createProfileWithDefaultSections(mockDb, {
        userId: '11111111-1111-4111-8111-111111111111',
        username: 'utkarsh',
        displayName: 'Utkarsh',
      })
    ).rejects.toBeInstanceOf(ProfileAlreadyExistsError);
  });
});
