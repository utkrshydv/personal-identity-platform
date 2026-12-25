import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, Calendar, Clock } from 'lucide-react';
import { ArticleProse } from '@/components/public/article-prose';
import { PublicShell } from '@/components/public/public-shell';
import { formatPublishDate } from '@/components/public/writing-section';
import { getDb } from '@/db';
import {
  findPublishedPostBySlug,
  getPublishedProfile,
  getPublishedProfileForMetadata,
  listPublishedSocialLinks,
} from '@/features/public/queries';
import { buildArticleMetadata } from '@/lib/seo/metadata';

export const dynamic = 'force-dynamic';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ username: string; slug: string }>;
}): Promise<Metadata> {
  const { username, slug } = await params;
  const db = getDb();
  const [foundProfile, foundPost] = await Promise.all([
    getPublishedProfileForMetadata(username),
    findPublishedPostBySlug(db, username, slug),
  ]);

  if (!foundProfile || !foundPost) {
    return { title: 'Article not found — ReadMyThoughts' };
  }

  return buildArticleMetadata({
    username: foundProfile.profile.username,
    displayName: foundProfile.profile.displayName,
    slug: foundPost.slug,
    title: foundPost.title,
    excerpt: foundPost.excerpt,
    coverUrl: foundPost.coverUrl,
    publishedAt: foundPost.publishedAt,
  });
}

export default async function PublicArticlePage({
  params,
}: {
  params: Promise<{ username: string; slug: string }>;
}) {
  const { username, slug } = await params;
  const { profile, avatarUrl } = await getPublishedProfile(
    username,
    `/writing/${slug}`
  );
  const db = getDb();

  const [links, article] = await Promise.all([
    listPublishedSocialLinks(db, profile.userId),
    findPublishedPostBySlug(db, profile.username, slug),
  ]);

  if (!article) {
    notFound();
  }

  return (
    <PublicShell
      profile={{
        username: profile.username,
        displayName: profile.displayName,
        tagline: profile.tagline,
        bio: profile.bio,
        location: profile.location,
        contactEmail: profile.contactEmail,
        avatarUrl,
      }}
      socialLinks={links.map((l) => ({
        id: l.id,
        platform: l.platform,
        url: l.url,
      }))}
      activeRoute="writing"
    >
      <article className="mx-auto w-full max-w-[720px] space-y-8">
        <div>
          <Link
            href={`/${profile.username}/writing`}
            className="text-text-secondary hover:text-accent inline-flex items-center gap-1.5 text-sm font-medium"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Back to thoughts</span>
          </Link>

          <h1 className="text-text mt-5 font-serif text-[2rem] leading-[1.15] font-semibold tracking-tight">
            {article.title}
          </h1>

          <div className="text-text-muted mt-4 flex flex-wrap items-center gap-4 text-xs">
            <span className="inline-flex items-center gap-1.5">
              <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{formatPublishDate(article.publishedAt)}</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{article.readingTimeMinutes} min read</span>
            </span>
          </div>
        </div>

        {article.coverUrl ? (
          <div className="border-border bg-background relative aspect-video w-full overflow-hidden rounded-[var(--radius-card)] border">
            <Image
              src={article.coverUrl}
              alt={`Cover image for ${article.title}`}
              fill
              sizes="(max-width: 768px) 100vw, 720px"
              className="object-cover"
              priority
            />
          </div>
        ) : null}

        <ArticleProse doc={article.contentJson} />
      </article>
    </PublicShell>
  );
}
