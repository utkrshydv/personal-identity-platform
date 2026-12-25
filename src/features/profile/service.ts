import 'server-only';

import { eq } from 'drizzle-orm';
import type { Database } from '@/db';
import { media, profiles, type Profile } from '@/db/schema';
import { getOwnedMedia } from '@/features/media/service';
import type { UpdateProfileInput } from './validation';

export class ProfileNotFoundError extends Error {
  constructor() {
    super('Profile not found.');
    this.name = 'ProfileNotFoundError';
  }
}

export class UsernameImmutableError extends Error {
  constructor() {
    super('Username cannot be changed after first publication.');
    this.name = 'UsernameImmutableError';
  }
}

export class UsernameConflictError extends Error {
  constructor() {
    super('That username is already taken.');
    this.name = 'UsernameConflictError';
  }
}

export class InvalidAvatarOwnershipError extends Error {
  constructor() {
    super('Selected avatar does not belong to your account.');
    this.name = 'InvalidAvatarOwnershipError';
  }
}

function isPgUniqueViolation(error: unknown): boolean {
  if (typeof error !== 'object' || error === null) {
    return false;
  }
  return (error as { code?: unknown }).code === '23505';
}

export async function getOwnedProfileWithAvatar(
  db: Database,
  userId: string
): Promise<{ profile: Profile; avatarObjectPath: string | null } | null> {
  const rows = await db
    .select({
      profile: profiles,
      avatarObjectPath: media.objectPath,
    })
    .from(profiles)
    .leftJoin(media, eq(profiles.avatarMediaId, media.id))
    .where(eq(profiles.userId, userId))
    .limit(1);

  return rows[0] ?? null;
}

export async function updateOwnedProfile(
  db: Database,
  userId: string,
  input: UpdateProfileInput
): Promise<{ profile: Profile; previousAvatarMediaId: string | null }> {
  const existingRows = await db
    .select()
    .from(profiles)
    .where(eq(profiles.userId, userId))
    .limit(1);

  const existing = existingRows[0];
  if (!existing) {
    throw new ProfileNotFoundError();
  }

  let nextUsername = existing.username;
  if (input.username !== undefined && input.username !== existing.username) {
    if (existing.firstPublishedAt !== null) {
      throw new UsernameImmutableError();
    }
    nextUsername = input.username;
  }

  if (
    input.avatarMediaId !== null &&
    input.avatarMediaId !== existing.avatarMediaId
  ) {
    const ownedMedia = await getOwnedMedia(db, input.avatarMediaId, userId);
    if (!ownedMedia) {
      throw new InvalidAvatarOwnershipError();
    }
  }

  const now = new Date();

  try {
    const updatedRows = await db
      .update(profiles)
      .set({
        username: nextUsername,
        displayName: input.displayName,
        greeting:
          input.greeting !== undefined ? input.greeting : existing.greeting,
        tagline: input.tagline,
        bio: input.bio,
        location: input.location,
        contactEmail: input.contactEmail,
        avatarMediaId: input.avatarMediaId,
        updatedAt: now,
      })
      .where(eq(profiles.userId, userId))
      .returning();

    const updated = updatedRows[0];
    if (!updated) {
      throw new ProfileNotFoundError();
    }

    return {
      profile: updated,
      previousAvatarMediaId:
        existing.avatarMediaId && existing.avatarMediaId !== input.avatarMediaId
          ? existing.avatarMediaId
          : null,
    };
  } catch (error) {
    if (isPgUniqueViolation(error)) {
      throw new UsernameConflictError();
    }
    throw error;
  }
}

export async function setProfilePublicationState(
  db: Database,
  userId: string,
  isPublished: boolean
): Promise<Profile> {
  const existingRows = await db
    .select()
    .from(profiles)
    .where(eq(profiles.userId, userId))
    .limit(1);

  const existing = existingRows[0];
  if (!existing) {
    throw new ProfileNotFoundError();
  }

  const now = new Date();
  const nextFirstPublishedAt = isPublished
    ? (existing.firstPublishedAt ?? now)
    : existing.firstPublishedAt;

  const updatedRows = await db
    .update(profiles)
    .set({
      isPublished,
      firstPublishedAt: nextFirstPublishedAt,
      updatedAt: now,
    })
    .where(eq(profiles.userId, userId))
    .returning();

  const updated = updatedRows[0];
  if (!updated) {
    throw new ProfileNotFoundError();
  }

  return updated;
}
