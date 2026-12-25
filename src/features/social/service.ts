import 'server-only';

import { and, asc, count, eq } from 'drizzle-orm';
import type { Database } from '@/db';
import {
  media,
  socialLinks,
  socialPosts,
  type SocialLink,
  type SocialLinkPlatform,
  type SocialPost,
} from '@/db/schema';
import { getOwnedMedia } from '@/features/media/service';
import { MAX_SOCIAL_POSTS, type SaveSocialPostInput } from './validation';

export class SocialCardLimitError extends Error {
  constructor() {
    super(`You can add at most ${MAX_SOCIAL_POSTS} social activity cards.`);
    this.name = 'SocialCardLimitError';
  }
}

export class SocialCardNotFoundError extends Error {
  constructor() {
    super('Social activity card not found.');
    this.name = 'SocialCardNotFoundError';
  }
}

export class InvalidSocialMediaError extends Error {
  constructor() {
    super('Selected preview image does not belong to your account.');
    this.name = 'InvalidSocialMediaError';
  }
}

export async function listOwnedSocialLinks(
  db: Database,
  userId: string
): Promise<SocialLink[]> {
  return db
    .select()
    .from(socialLinks)
    .where(eq(socialLinks.userId, userId))
    .orderBy(asc(socialLinks.position));
}

export async function upsertOwnedSocialLink(
  db: Database,
  userId: string,
  input: { platform: SocialLinkPlatform; url: string; position: number }
): Promise<SocialLink> {
  const now = new Date();
  const rows = await db
    .insert(socialLinks)
    .values({
      userId,
      platform: input.platform,
      url: input.url,
      position: input.position,
      updatedAt: now,
    })
    .onConflictDoUpdate({
      target: [socialLinks.userId, socialLinks.platform],
      set: {
        url: input.url,
        position: input.position,
        updatedAt: now,
      },
    })
    .returning();

  const row = rows[0];
  if (!row) {
    throw new Error('Failed to save social link.');
  }
  return row;
}

export async function deleteOwnedSocialLink(
  db: Database,
  userId: string,
  platform: SocialLinkPlatform
): Promise<void> {
  await db
    .delete(socialLinks)
    .where(
      and(eq(socialLinks.userId, userId), eq(socialLinks.platform, platform))
    );
}

export async function listOwnedSocialPosts(
  db: Database,
  userId: string
): Promise<Array<{ post: SocialPost; imageObjectPath: string | null }>> {
  return db
    .select({
      post: socialPosts,
      imageObjectPath: media.objectPath,
    })
    .from(socialPosts)
    .leftJoin(media, eq(socialPosts.imageMediaId, media.id))
    .where(eq(socialPosts.userId, userId))
    .orderBy(asc(socialPosts.position), asc(socialPosts.createdAt));
}

export async function createOwnedSocialPost(
  db: Database,
  userId: string,
  input: SaveSocialPostInput
): Promise<SocialPost> {
  const countRows = await db
    .select({ total: count() })
    .from(socialPosts)
    .where(eq(socialPosts.userId, userId));

  const total = Number(countRows[0]?.total ?? 0);
  if (total >= MAX_SOCIAL_POSTS) {
    throw new SocialCardLimitError();
  }

  if (input.imageMediaId) {
    const owned = await getOwnedMedia(db, input.imageMediaId, userId);
    if (!owned) {
      throw new InvalidSocialMediaError();
    }
  }

  const rows = await db
    .insert(socialPosts)
    .values({
      userId,
      platform: input.platform,
      postUrl: input.postUrl,
      imageMediaId: input.imageMediaId,
      preview: input.preview as Record<string, unknown>,
      position: input.position,
    })
    .returning();

  const created = rows[0];
  if (!created) {
    throw new Error('Failed to create social activity card.');
  }
  return created;
}

export async function updateOwnedSocialPost(
  db: Database,
  userId: string,
  postId: string,
  input: SaveSocialPostInput
): Promise<{ post: SocialPost; previousImageMediaId: string | null }> {
  const existingRows = await db
    .select()
    .from(socialPosts)
    .where(and(eq(socialPosts.id, postId), eq(socialPosts.userId, userId)))
    .limit(1);

  const existing = existingRows[0];
  if (!existing) {
    throw new SocialCardNotFoundError();
  }

  if (input.imageMediaId && input.imageMediaId !== existing.imageMediaId) {
    const owned = await getOwnedMedia(db, input.imageMediaId, userId);
    if (!owned) {
      throw new InvalidSocialMediaError();
    }
  }

  const updatedRows = await db
    .update(socialPosts)
    .set({
      platform: input.platform,
      postUrl: input.postUrl,
      imageMediaId: input.imageMediaId,
      preview: input.preview as Record<string, unknown>,
      position: input.position,
      updatedAt: new Date(),
    })
    .where(and(eq(socialPosts.id, postId), eq(socialPosts.userId, userId)))
    .returning();

  const updated = updatedRows[0];
  if (!updated) {
    throw new SocialCardNotFoundError();
  }

  return {
    post: updated,
    previousImageMediaId:
      existing.imageMediaId && existing.imageMediaId !== input.imageMediaId
        ? existing.imageMediaId
        : null,
  };
}

export async function deleteOwnedSocialPost(
  db: Database,
  userId: string,
  postId: string
): Promise<{ deletedImageMediaId: string | null }> {
  const deletedRows = await db
    .delete(socialPosts)
    .where(and(eq(socialPosts.id, postId), eq(socialPosts.userId, userId)))
    .returning({ imageMediaId: socialPosts.imageMediaId });

  const deleted = deletedRows[0];
  if (!deleted) {
    throw new SocialCardNotFoundError();
  }

  return { deletedImageMediaId: deleted.imageMediaId };
}

export async function reorderOwnedSocialPosts(
  db: Database,
  userId: string,
  orderedIds: string[]
): Promise<void> {
  const now = new Date();
  await db.transaction(async (tx) => {
    for (let position = 0; position < orderedIds.length; position += 1) {
      const id = orderedIds[position]!;
      await tx
        .update(socialPosts)
        .set({ position, updatedAt: now })
        .where(and(eq(socialPosts.id, id), eq(socialPosts.userId, userId)));
    }
  });
}
