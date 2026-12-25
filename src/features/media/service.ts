import 'server-only';

import type { SupabaseClient } from '@supabase/supabase-js';
import { and, eq } from 'drizzle-orm';
import type { Database } from '@/db';
import { media, posts, profiles, projects, socialPosts } from '@/db/schema';
import { MEDIA_BUCKET, type AllowedMediaMimeType } from './constants';

export async function registerMediaRow(
  db: Database,
  input: {
    userId: string;
    objectPath: string;
    mimeType: AllowedMediaMimeType;
    sizeBytes: number;
  }
): Promise<{ id: string; objectPath: string }> {
  const rows = await db
    .insert(media)
    .values({
      userId: input.userId,
      objectPath: input.objectPath,
      mimeType: input.mimeType,
      sizeBytes: input.sizeBytes,
    })
    .returning({ id: media.id, objectPath: media.objectPath });

  const inserted = rows[0];
  if (!inserted) {
    throw new Error('Failed to register media record.');
  }

  return inserted;
}

export async function getOwnedMedia(
  db: Database,
  mediaId: string,
  userId: string
) {
  const rows = await db
    .select()
    .from(media)
    .where(and(eq(media.id, mediaId), eq(media.userId, userId)))
    .limit(1);

  return rows[0] ?? null;
}

/**
 * Best-effort cleanup of a media object and its registry row when no longer referenced.
 */
export async function deleteMediaIfUnreferenced(
  db: Database,
  supabase: SupabaseClient,
  input: { mediaId: string; userId: string }
): Promise<void> {
  const owned = await getOwnedMedia(db, input.mediaId, input.userId);
  if (!owned) {
    return;
  }

  const [profileRef, socialRef, projectRef, postRef] = await Promise.all([
    db
      .select({ userId: profiles.userId })
      .from(profiles)
      .where(eq(profiles.avatarMediaId, input.mediaId))
      .limit(1),
    db
      .select({ id: socialPosts.id })
      .from(socialPosts)
      .where(eq(socialPosts.imageMediaId, input.mediaId))
      .limit(1),
    db
      .select({ id: projects.id })
      .from(projects)
      .where(eq(projects.coverMediaId, input.mediaId))
      .limit(1),
    db
      .select({ id: posts.id })
      .from(posts)
      .where(eq(posts.coverMediaId, input.mediaId))
      .limit(1),
  ]);

  if (
    profileRef.length > 0 ||
    socialRef.length > 0 ||
    projectRef.length > 0 ||
    postRef.length > 0
  ) {
    return;
  }

  await supabase.storage.from(MEDIA_BUCKET).remove([owned.objectPath]);
  await db
    .delete(media)
    .where(and(eq(media.id, input.mediaId), eq(media.userId, input.userId)));
}
