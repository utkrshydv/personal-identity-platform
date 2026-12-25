import 'server-only';

import type { Database } from '@/db';
import {
  DEFAULT_PROFILE_SECTIONS,
  profiles,
  profileSections,
} from '@/db/schema';

export class UsernameTakenError extends Error {
  constructor() {
    super('That username is already taken.');
    this.name = 'UsernameTakenError';
  }
}

export class ProfileAlreadyExistsError extends Error {
  constructor() {
    super('Profile already exists for this account.');
    this.name = 'ProfileAlreadyExistsError';
  }
}

function isPgUniqueViolation(error: unknown): {
  isUnique: boolean;
  constraint?: string;
} {
  if (typeof error !== 'object' || error === null) {
    return { isUnique: false };
  }

  const record = error as { code?: unknown; constraint?: unknown };
  if (record.code === '23505') {
    return {
      isUnique: true,
      constraint:
        typeof record.constraint === 'string' ? record.constraint : undefined,
    };
  }

  return { isUnique: false };
}

export async function createProfileWithDefaultSections(
  db: Database,
  input: {
    userId: string;
    username: string;
    displayName: string;
  }
): Promise<void> {
  try {
    await db.transaction(async (tx) => {
      await tx.insert(profiles).values({
        userId: input.userId,
        username: input.username,
        displayName: input.displayName,
        isPublished: false,
      });

      await tx.insert(profileSections).values(
        DEFAULT_PROFILE_SECTIONS.map((section) => ({
          userId: input.userId,
          sectionType: section.sectionType,
          position: section.position,
          isVisible: section.isVisible,
        }))
      );
    });
  } catch (error) {
    const unique = isPgUniqueViolation(error);
    if (unique.isUnique) {
      if (unique.constraint === 'profiles_username_unique_idx') {
        throw new UsernameTakenError();
      }
      if (unique.constraint === 'profiles_pkey') {
        throw new ProfileAlreadyExistsError();
      }
      throw new UsernameTakenError();
    }
    throw error;
  }
}
