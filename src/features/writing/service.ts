import 'server-only';

import { and, desc, eq } from 'drizzle-orm';
import type { Database } from '@/db';
import { media, posts, type Post, type PostStatus } from '@/db/schema';
import { getOwnedMedia } from '@/features/media/service';
import { resolveUniqueSlug } from './slug';
import type { TiptapDoc } from './tiptap-validation';

export class PostNotFoundError extends Error {
  constructor() {
    super('Post not found.');
    this.name = 'PostNotFoundError';
  }
}

export class SlugImmutableError extends Error {
  constructor() {
    super('Slug cannot be changed after first publication.');
    this.name = 'SlugImmutableError';
  }
}

export class SlugConflictError extends Error {
  constructor() {
    super('You already have a post with that slug.');
    this.name = 'SlugConflictError';
  }
}

export class InvalidPostCoverError extends Error {
  constructor() {
    super('Selected cover image does not belong to your account.');
    this.name = 'InvalidPostCoverError';
  }
}

function isPgUniqueViolation(error: unknown): boolean {
  if (typeof error !== 'object' || error === null) {
    return false;
  }
  return (error as { code?: unknown }).code === '23505';
}

export async function listOwnedPosts(
  db: Database,
  userId: string
): Promise<Array<{ post: Post; coverObjectPath: string | null }>> {
  return db
    .select({
      post: posts,
      coverObjectPath: media.objectPath,
    })
    .from(posts)
    .leftJoin(media, eq(posts.coverMediaId, media.id))
    .where(eq(posts.userId, userId))
    .orderBy(desc(posts.updatedAt));
}

export async function getOwnedPost(
  db: Database,
  userId: string,
  postId: string
): Promise<{ post: Post; coverObjectPath: string | null } | null> {
  const rows = await db
    .select({
      post: posts,
      coverObjectPath: media.objectPath,
    })
    .from(posts)
    .leftJoin(media, eq(posts.coverMediaId, media.id))
    .where(and(eq(posts.id, postId), eq(posts.userId, userId)))
    .limit(1);

  return rows[0] ?? null;
}

export async function createOwnedPost(
  db: Database,
  userId: string,
  input: {
    title: string;
    requestedSlug?: string;
    contentJson: TiptapDoc;
    coverMediaId: string | null;
    status: PostStatus;
  }
): Promise<Post> {
  if (input.coverMediaId) {
    const ownedCover = await getOwnedMedia(db, input.coverMediaId, userId);
    if (!ownedCover) {
      throw new InvalidPostCoverError();
    }
  }

  let slug: string;
  if (input.requestedSlug) {
    slug = input.requestedSlug;
  } else {
    const existingRows = await db
      .select({ slug: posts.slug })
      .from(posts)
      .where(eq(posts.userId, userId));
    slug = resolveUniqueSlug(
      input.title,
      new Set(existingRows.map((r) => r.slug))
    );
  }

  const now = new Date();
  const publishedAt = input.status === 'published' ? now : null;

  try {
    const rows = await db
      .insert(posts)
      .values({
        userId,
        title: input.title,
        slug,
        contentJson: input.contentJson as unknown as Record<string, unknown>,
        coverMediaId: input.coverMediaId,
        status: input.status,
        publishedAt,
        updatedAt: now,
      })
      .returning();

    const created = rows[0];
    if (!created) {
      throw new Error('Failed to create post.');
    }
    return created;
  } catch (error) {
    if (isPgUniqueViolation(error)) {
      throw new SlugConflictError();
    }
    throw error;
  }
}

export async function updateOwnedPost(
  db: Database,
  userId: string,
  postId: string,
  input: {
    title: string;
    requestedSlug?: string;
    contentJson: TiptapDoc;
    coverMediaId: string | null;
    status: PostStatus;
  }
): Promise<{ post: Post; previousCoverMediaId: string | null }> {
  const existingRows = await db
    .select()
    .from(posts)
    .where(and(eq(posts.id, postId), eq(posts.userId, userId)))
    .limit(1);

  const existing = existingRows[0];
  if (!existing) {
    throw new PostNotFoundError();
  }

  let nextSlug = existing.slug;
  if (
    input.requestedSlug !== undefined &&
    input.requestedSlug !== existing.slug
  ) {
    if (existing.publishedAt !== null) {
      throw new SlugImmutableError();
    }
    nextSlug = input.requestedSlug;
  }

  if (input.coverMediaId && input.coverMediaId !== existing.coverMediaId) {
    const ownedCover = await getOwnedMedia(db, input.coverMediaId, userId);
    if (!ownedCover) {
      throw new InvalidPostCoverError();
    }
  }

  const now = new Date();
  const nextPublishedAt =
    input.status === 'published' ? now : existing.publishedAt;

  try {
    const updatedRows = await db
      .update(posts)
      .set({
        title: input.title,
        slug: nextSlug,
        contentJson: input.contentJson as unknown as Record<string, unknown>,
        coverMediaId: input.coverMediaId,
        status: input.status,
        publishedAt: nextPublishedAt,
        updatedAt: now,
      })
      .where(and(eq(posts.id, postId), eq(posts.userId, userId)))
      .returning();

    const updated = updatedRows[0];
    if (!updated) {
      throw new PostNotFoundError();
    }

    return {
      post: updated,
      previousCoverMediaId:
        existing.coverMediaId && existing.coverMediaId !== input.coverMediaId
          ? existing.coverMediaId
          : null,
    };
  } catch (error) {
    if (isPgUniqueViolation(error)) {
      throw new SlugConflictError();
    }
    throw error;
  }
}

export async function deleteOwnedPost(
  db: Database,
  userId: string,
  postId: string
): Promise<{ deletedCoverMediaId: string | null }> {
  const deletedRows = await db
    .delete(posts)
    .where(and(eq(posts.id, postId), eq(posts.userId, userId)))
    .returning({ coverMediaId: posts.coverMediaId });

  const deleted = deletedRows[0];
  if (!deleted) {
    throw new PostNotFoundError();
  }

  return { deletedCoverMediaId: deleted.coverMediaId };
}
