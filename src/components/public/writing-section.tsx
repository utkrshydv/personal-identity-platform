import Image from 'next/image';
import Link from 'next/link';
import { Calendar, Clock } from 'lucide-react';
import type { PublishedPostSummary } from '@/features/public/queries';

export function formatPublishDate(date: Date): string {
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(date);
}

export function WritingCard({
  username,
  post,
}: {
  username: string;
  post: PublishedPostSummary;
}) {
  return (
    <Link
      href={`/${username}/writing/${post.slug}`}
      className="group border-border bg-surface hover:border-text-muted/60 flex flex-col overflow-hidden rounded-[var(--radius-card)] border shadow-[var(--shadow-subtle)] transition-colors duration-150"
    >
      <div className="border-border bg-background relative aspect-video w-full border-b">
        {post.coverUrl ? (
          <Image
            src={post.coverUrl}
            alt={`Cover image for ${post.title}`}
            fill
            sizes="(max-width: 768px) 100vw, 33vw"
            className="object-cover"
          />
        ) : (
          <div className="text-text-muted flex h-full items-center justify-center text-xs">
            Article
          </div>
        )}
      </div>

      <div className="flex flex-1 flex-col justify-between gap-3 p-5">
        <h3 className="text-text group-hover:text-accent line-clamp-2 text-base font-semibold">
          {post.title}
        </h3>

        <div className="text-text-muted flex flex-wrap items-center gap-3 text-xs">
          <span className="inline-flex items-center gap-1">
            <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{formatPublishDate(post.publishedAt)}</span>
          </span>
          <span className="inline-flex items-center gap-1">
            <Clock className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{post.readingTimeMinutes} min read</span>
          </span>
        </div>
      </div>
    </Link>
  );
}

export function RecentWritingSection({
  username,
  posts,
}: {
  username: string;
  posts: PublishedPostSummary[];
}) {
  if (posts.length === 0) {
    return null;
  }

  return (
    <section aria-labelledby="recent-writing-heading" className="space-y-6">
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <h2
          id="recent-writing-heading"
          className="text-text text-2xl font-bold tracking-tight"
        >
          Recent Thoughts
        </h2>
        <Link
          href={`/${username}/writing`}
          className="text-accent text-sm font-medium hover:underline"
        >
          View all
        </Link>
      </div>

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
        {posts.map((post) => (
          <WritingCard key={post.id} username={username} post={post} />
        ))}
      </div>
    </section>
  );
}
