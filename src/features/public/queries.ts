import 'server-only';

import { cache } from 'react';
import { and, asc, count, desc, eq } from 'drizzle-orm';
import { notFound, permanentRedirect } from 'next/navigation';
import { getDb, type Database } from '@/db';
import {
  media,
  posts,
  profiles,
  profileSections,
  projects,
  socialLinks,
  socialPosts,
  type Profile,
  type ProfileSection,
  type SocialLink,
} from '@/db/schema';
import { getMediaPublicUrl } from '@/features/media/constants';
import { isReservedUsername, USERNAME_REGEX } from '@/lib/auth/username';
import {
  computeExcerpt,
  computeReadingTimeMinutes,
  type TiptapDoc,
} from '@/features/writing/tiptap-validation';

export interface PublishedProfileView {
  profile: Profile;
  avatarUrl: string | null;
}

export interface PublishedSocialPostView {
  id: string;
  platform: 'instagram' | 'x' | 'github' | 'youtube';
  postUrl: string;
  imageUrl: string | null;
  preview: Record<string, unknown>;
}

export interface PublishedProjectView {
  id: string;
  title: string;
  description: string;
  coverUrl: string | null;
  githubUrl: string | null;
  demoUrl: string | null;
  isFeatured: boolean;
}

export interface PublishedPostSummary {
  id: string;
  title: string;
  slug: string;
  coverUrl: string | null;
  publishedAt: Date;
  readingTimeMinutes: number;
  excerpt: string;
}

export interface PublishedArticleView extends PublishedPostSummary {
  contentJson: TiptapDoc;
}

export const HOMEPAGE_SOCIAL_LIMIT = 4;
export const HOMEPAGE_FEATURED_PROJECTS_LIMIT = 4;
export const HOMEPAGE_RECENT_WRITING_LIMIT = 3;
export const WRITING_ARCHIVE_PAGE_SIZE = 10;

function resolveMediaUrlSafe(objectPath: string | null): string | null {
  if (!objectPath) {
    return null;
  }
  try {
    return getMediaPublicUrl(objectPath);
  } catch {
    return null;
  }
}

export async function findPublishedProfile(
  db: Database,
  rawUsername: string
): Promise<PublishedProfileView | null> {
  const normalized = rawUsername.toLowerCase();
  const rows = await db
    .select({
      profile: profiles,
      avatarObjectPath: media.objectPath,
    })
    .from(profiles)
    .leftJoin(media, eq(profiles.avatarMediaId, media.id))
    .where(
      and(eq(profiles.username, normalized), eq(profiles.isPublished, true))
    )
    .limit(1);

  const row = rows[0];
  if (!row) {
    return null;
  }

  return {
    profile: row.profile,
    avatarUrl: resolveMediaUrlSafe(row.avatarObjectPath),
  };
}

/**
 * Deduplicated per-request via React cache() so generateMetadata and the page
 * share a single database round-trip.
 */
const getCachedPublishedProfile = cache(async (normalizedUsername: string) => {
  if (
    !USERNAME_REGEX.test(normalizedUsername) ||
    isReservedUsername(normalizedUsername)
  ) {
    return null;
  }
  return findPublishedProfile(getDb(), normalizedUsername);
});

/**
 * Enforces lowercase canonical redirect and HTTP 404 for missing or unpublished profiles.
 */
export async function getPublishedProfile(
  rawUsername: string,
  subPath = ''
): Promise<PublishedProfileView> {
  const normalized = rawUsername.toLowerCase();
  if (rawUsername !== normalized) {
    permanentRedirect(`/${normalized}${subPath}`);
  }

  const found = await getCachedPublishedProfile(normalized);
  if (!found) {
    notFound();
  }

  return found;
}

export async function getPublishedProfileForMetadata(
  rawUsername: string
): Promise<PublishedProfileView | null> {
  return getCachedPublishedProfile(rawUsername.toLowerCase());
}

export async function listVisibleHomepageSections(
  db: Database,
  userId: string
): Promise<ProfileSection[]> {
  return db
    .select()
    .from(profileSections)
    .where(
      and(
        eq(profileSections.userId, userId),
        eq(profileSections.isVisible, true)
      )
    )
    .orderBy(asc(profileSections.position));
}

export async function listPublishedSocialLinks(
  db: Database,
  userId: string
): Promise<SocialLink[]> {
  return db
    .select()
    .from(socialLinks)
    .innerJoin(
      profiles,
      and(
        eq(socialLinks.userId, profiles.userId),
        eq(profiles.isPublished, true)
      )
    )
    .where(eq(socialLinks.userId, userId))
    .orderBy(asc(socialLinks.position))
    .then((rows) => rows.map((r) => r.social_links));
}

export async function listPublishedSocialPosts(
  db: Database,
  userId: string
): Promise<PublishedSocialPostView[]> {
  const rows = await db
    .select({
      post: socialPosts,
      imageObjectPath: media.objectPath,
    })
    .from(socialPosts)
    .innerJoin(
      profiles,
      and(
        eq(socialPosts.userId, profiles.userId),
        eq(profiles.isPublished, true)
      )
    )
    .leftJoin(media, eq(socialPosts.imageMediaId, media.id))
    .where(eq(socialPosts.userId, userId))
    .orderBy(asc(socialPosts.position), asc(socialPosts.createdAt))
    .limit(HOMEPAGE_SOCIAL_LIMIT);

  return rows.map((row) => ({
    id: row.post.id,
    platform: row.post.platform,
    postUrl: row.post.postUrl,
    imageUrl: resolveMediaUrlSafe(row.imageObjectPath),
    preview: row.post.preview,
  }));
}

export async function listPublishedProjects(
  db: Database,
  userId: string,
  options: { featuredOnly?: boolean; limit?: number } = {}
): Promise<PublishedProjectView[]> {
  const conditions = [eq(projects.userId, userId)];
  if (options.featuredOnly) {
    conditions.push(eq(projects.isFeatured, true));
  }

  const baseQuery = db
    .select({
      project: projects,
      coverObjectPath: media.objectPath,
    })
    .from(projects)
    .innerJoin(
      profiles,
      and(eq(projects.userId, profiles.userId), eq(profiles.isPublished, true))
    )
    .leftJoin(media, eq(projects.coverMediaId, media.id))
    .where(and(...conditions))
    .orderBy(asc(projects.position), asc(projects.createdAt));

  const rows = options.limit
    ? await baseQuery.limit(options.limit)
    : await baseQuery;

  return rows.map((row) => ({
    id: row.project.id,
    title: row.project.title,
    description: row.project.description,
    coverUrl: resolveMediaUrlSafe(row.coverObjectPath),
    githubUrl: row.project.githubUrl,
    demoUrl: row.project.demoUrl,
    isFeatured: row.project.isFeatured,
  }));
}

export async function listRecentPublishedPosts(
  db: Database,
  userId: string,
  limit = HOMEPAGE_RECENT_WRITING_LIMIT
): Promise<PublishedPostSummary[]> {
  const rows = await db
    .select({
      post: posts,
      coverObjectPath: media.objectPath,
    })
    .from(posts)
    .innerJoin(
      profiles,
      and(eq(posts.userId, profiles.userId), eq(profiles.isPublished, true))
    )
    .leftJoin(media, eq(posts.coverMediaId, media.id))
    .where(and(eq(posts.userId, userId), eq(posts.status, 'published')))
    .orderBy(desc(posts.publishedAt), desc(posts.createdAt))
    .limit(limit);

  return rows.map((row) => {
    const doc = row.post.contentJson as unknown as TiptapDoc;
    return {
      id: row.post.id,
      title: row.post.title,
      slug: row.post.slug,
      coverUrl: resolveMediaUrlSafe(row.coverObjectPath),
      publishedAt: row.post.publishedAt ?? row.post.createdAt,
      readingTimeMinutes: computeReadingTimeMinutes(doc),
      excerpt: computeExcerpt(doc),
    };
  });
}

export async function listPublishedPosts(
  db: Database,
  userId: string,
  options: { page?: number; pageSize?: number } = {}
): Promise<{
  items: PublishedPostSummary[];
  totalCount: number;
  totalPages: number;
}> {
  const page = options.page ?? 1;
  const pageSize = options.pageSize ?? WRITING_ARCHIVE_PAGE_SIZE;
  const offset = (page - 1) * pageSize;

  const whereCondition = and(
    eq(posts.userId, userId),
    eq(posts.status, 'published'),
    eq(profiles.isPublished, true)
  );

  const [countRows, rows] = await Promise.all([
    db
      .select({ total: count() })
      .from(posts)
      .innerJoin(profiles, eq(posts.userId, profiles.userId))
      .where(whereCondition),
    db
      .select({
        post: posts,
        coverObjectPath: media.objectPath,
      })
      .from(posts)
      .innerJoin(profiles, eq(posts.userId, profiles.userId))
      .leftJoin(media, eq(posts.coverMediaId, media.id))
      .where(whereCondition)
      .orderBy(desc(posts.publishedAt), desc(posts.createdAt))
      .limit(pageSize)
      .offset(offset),
  ]);

  const totalCount = Number(countRows[0]?.total ?? 0);
  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));

  const items: PublishedPostSummary[] = rows.map((row) => {
    const doc = row.post.contentJson as unknown as TiptapDoc;
    return {
      id: row.post.id,
      title: row.post.title,
      slug: row.post.slug,
      coverUrl: resolveMediaUrlSafe(row.coverObjectPath),
      publishedAt: row.post.publishedAt ?? row.post.createdAt,
      readingTimeMinutes: computeReadingTimeMinutes(doc),
      excerpt: computeExcerpt(doc),
    };
  });

  return { items, totalCount, totalPages };
}

export async function findPublishedPostBySlug(
  db: Database,
  rawUsername: string,
  slug: string
): Promise<PublishedArticleView | null> {
  const normalizedUsername = rawUsername.toLowerCase();

  const rows = await db
    .select({
      post: posts,
      coverObjectPath: media.objectPath,
    })
    .from(posts)
    .innerJoin(
      profiles,
      and(
        eq(posts.userId, profiles.userId),
        eq(profiles.username, normalizedUsername),
        eq(profiles.isPublished, true)
      )
    )
    .leftJoin(media, eq(posts.coverMediaId, media.id))
    .where(and(eq(posts.slug, slug), eq(posts.status, 'published')))
    .limit(1);

  const row = rows[0];
  if (!row) {
    return null;
  }

  const doc = row.post.contentJson as unknown as TiptapDoc;
  return {
    id: row.post.id,
    title: row.post.title,
    slug: row.post.slug,
    coverUrl: resolveMediaUrlSafe(row.coverObjectPath),
    publishedAt: row.post.publishedAt ?? row.post.createdAt,
    readingTimeMinutes: computeReadingTimeMinutes(doc),
    excerpt: computeExcerpt(doc),
    contentJson: doc,
  };
}
