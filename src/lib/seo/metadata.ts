import type { Metadata } from 'next';

const DEFAULT_SITE_URL = 'https://readmythoughts.in';

export function getCanonicalSiteUrl(): string {
  const configured = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (!configured) {
    return DEFAULT_SITE_URL;
  }
  return configured.replace(/\/+$/, '');
}

export function buildProfileMetadata(profile: {
  username: string;
  displayName: string;
  tagline: string | null;
  bio: string | null;
  avatarUrl: string | null;
}): Metadata {
  const siteUrl = getCanonicalSiteUrl();
  const canonical = `${siteUrl}/${profile.username}`;
  const title = `${profile.displayName} — ReadMyThoughts`;
  const description =
    profile.tagline ||
    profile.bio ||
    `${profile.displayName}'s personal website on ReadMyThoughts.`;

  return {
    title,
    description,
    alternates: { canonical },
    openGraph: {
      type: 'profile',
      title,
      description,
      url: canonical,
      ...(profile.avatarUrl ? { images: [{ url: profile.avatarUrl }] } : {}),
    },
  };
}

export function buildProjectsArchiveMetadata(profile: {
  username: string;
  displayName: string;
}): Metadata {
  const siteUrl = getCanonicalSiteUrl();
  const canonical = `${siteUrl}/${profile.username}/projects`;
  const title = `Projects — ${profile.displayName}`;
  const description = `Projects by ${profile.displayName} on ReadMyThoughts.`;

  return {
    title,
    description,
    alternates: { canonical },
    openGraph: {
      type: 'website',
      title,
      description,
      url: canonical,
    },
  };
}

export function buildWritingArchiveMetadata(
  profile: { username: string; displayName: string },
  page = 1
): Metadata {
  const siteUrl = getCanonicalSiteUrl();
  const canonical =
    page > 1
      ? `${siteUrl}/${profile.username}/writing?page=${page}`
      : `${siteUrl}/${profile.username}/writing`;
  const title =
    page > 1
      ? `Thoughts (Page ${page}) — ${profile.displayName}`
      : `Thoughts — ${profile.displayName}`;
  const description = `Thoughts and articles by ${profile.displayName} on ReadMyThoughts.`;

  return {
    title,
    description,
    alternates: { canonical },
    openGraph: {
      type: 'website',
      title,
      description,
      url: canonical,
    },
  };
}

export function buildArticleMetadata(input: {
  username: string;
  displayName: string;
  slug: string;
  title: string;
  excerpt: string;
  coverUrl: string | null;
  publishedAt: Date;
}): Metadata {
  const siteUrl = getCanonicalSiteUrl();
  const canonical = `${siteUrl}/${input.username}/writing/${input.slug}`;
  const title = `${input.title} — ${input.displayName}`;
  const description =
    input.excerpt || `Read "${input.title}" by ${input.displayName}.`;

  return {
    title,
    description,
    alternates: { canonical },
    openGraph: {
      type: 'article',
      title,
      description,
      url: canonical,
      publishedTime: input.publishedAt.toISOString(),
      ...(input.coverUrl ? { images: [{ url: input.coverUrl }] } : {}),
    },
  };
}
