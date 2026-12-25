import Image from 'next/image';
import { ArrowUpRight } from 'lucide-react';
import type { PublishedSocialPostView } from '@/features/public/queries';
import { GitHubIcon, InstagramIcon, XIcon, YouTubeIcon } from './brand-icons';

function formatDuration(seconds: number): string {
  const hrs = Math.floor(seconds / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  const secs = seconds % 60;
  if (hrs > 0) {
    return `${hrs}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${mins}:${String(secs).padStart(2, '0')}`;
}

function formatXDate(dateStr: string): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  if (!y || !m || !d) {
    return dateStr;
  }
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(Date.UTC(y, m - 1, d)));
}

function SocialCardHeader({
  platform,
  subtitle,
}: {
  platform: PublishedSocialPostView['platform'];
  subtitle: string;
}) {
  const labels = {
    instagram: 'Instagram',
    x: 'X',
    github: 'GitHub',
    youtube: 'YouTube',
  };

  return (
    <div className="text-text-muted flex items-center justify-between gap-1.5 text-[11px]">
      <div className="flex min-w-0 items-center gap-1.5">
        {platform === 'instagram' ? (
          <InstagramIcon className="text-text h-3.5 w-3.5 shrink-0" />
        ) : null}
        {platform === 'x' ? (
          <XIcon className="text-text h-3 w-3 shrink-0" />
        ) : null}
        {platform === 'github' ? (
          <GitHubIcon className="text-text h-3.5 w-3.5 shrink-0" />
        ) : null}
        {platform === 'youtube' ? (
          <YouTubeIcon className="text-text h-3.5 w-3.5 shrink-0" />
        ) : null}
        <span className="text-text font-medium">{labels[platform]}</span>
        <span className="truncate">· {subtitle}</span>
      </div>
      <ArrowUpRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
    </div>
  );
}

function SocialCard({ post }: { post: PublishedSocialPostView }) {
  const p = post.preview;

  return (
    <a
      href={post.postUrl}
      target="_blank"
      rel="noopener noreferrer"
      className="group border-border bg-surface hover:border-text-muted/60 flex flex-col justify-between gap-2.5 rounded-[var(--radius-card)] border p-3.5 shadow-[var(--shadow-subtle)] transition-colors duration-150"
    >
      {post.platform === 'instagram' ? (
        <>
          <SocialCardHeader
            platform="instagram"
            subtitle={String(p.accountName ?? '')}
          />
          {post.imageUrl ? (
            <div className="border-border bg-background relative aspect-[16/10] w-full overflow-hidden rounded-[var(--radius-control)] border">
              <Image
                src={post.imageUrl}
                alt={`Instagram post by ${String(p.accountName ?? 'author')}`}
                fill
                sizes="(max-width: 768px) 100vw, 25vw"
                className="object-cover"
              />
            </div>
          ) : null}
          <p className="text-text-secondary line-clamp-2 text-xs leading-relaxed">
            {String(p.caption ?? '')}
          </p>
          {typeof p.likes === 'number' || typeof p.comments === 'number' ? (
            <div className="text-text-muted flex flex-wrap gap-2.5 text-[11px]">
              {typeof p.likes === 'number' ? (
                <span>{p.likes.toLocaleString()} likes</span>
              ) : null}
              {typeof p.comments === 'number' ? (
                <span>{p.comments.toLocaleString()} comments</span>
              ) : null}
            </div>
          ) : null}
        </>
      ) : null}

      {post.platform === 'x' ? (
        <>
          <SocialCardHeader
            platform="x"
            subtitle={String(p.authorName ?? '')}
          />
          <p className="text-text line-clamp-4 text-xs leading-relaxed">
            {String(p.text ?? '')}
          </p>
          <div className="text-text-muted flex flex-wrap items-center justify-between gap-1.5 text-[11px]">
            <span>{formatXDate(String(p.publishedOn ?? ''))}</span>
            <div className="flex flex-wrap gap-2">
              {typeof p.likes === 'number' ? (
                <span>{p.likes.toLocaleString()} likes</span>
              ) : null}
              {typeof p.reposts === 'number' ? (
                <span>{p.reposts.toLocaleString()} reposts</span>
              ) : null}
              {typeof p.bookmarks === 'number' ? (
                <span>{p.bookmarks.toLocaleString()} bookmarks</span>
              ) : null}
            </div>
          </div>
        </>
      ) : null}

      {post.platform === 'github' ? (
        <>
          <SocialCardHeader
            platform="github"
            subtitle={String(p.repoName ?? '')}
          />
          <div>
            <h3 className="text-text group-hover:text-accent truncate text-sm font-semibold">
              {String(p.repoName ?? '')}
            </h3>
            <p className="text-text-secondary mt-1 line-clamp-3 text-xs leading-relaxed">
              {String(p.description ?? '')}
            </p>
          </div>
          {typeof p.language === 'string' ||
          typeof p.stars === 'number' ||
          typeof p.forks === 'number' ? (
            <div className="text-text-muted flex flex-wrap items-center gap-2 text-[11px]">
              {typeof p.language === 'string' ? (
                <span className="border-border bg-background text-text-secondary rounded-[var(--radius-pill)] border px-2 py-0.5">
                  {p.language}
                </span>
              ) : null}
              {typeof p.stars === 'number' ? (
                <span>{p.stars.toLocaleString()} stars</span>
              ) : null}
              {typeof p.forks === 'number' ? (
                <span>{p.forks.toLocaleString()} forks</span>
              ) : null}
            </div>
          ) : null}
        </>
      ) : null}

      {post.platform === 'youtube' ? (
        <>
          <SocialCardHeader
            platform="youtube"
            subtitle={String(p.channelName ?? '')}
          />
          {post.imageUrl ? (
            <div className="border-border bg-background relative aspect-[16/10] w-full overflow-hidden rounded-[var(--radius-control)] border">
              <Image
                src={post.imageUrl}
                alt={`Thumbnail for ${String(p.title ?? 'YouTube video')}`}
                fill
                sizes="(max-width: 768px) 100vw, 25vw"
                className="object-cover"
              />
              {typeof p.durationSeconds === 'number' ? (
                <span className="bg-sidebar/90 text-sidebar-text absolute right-1.5 bottom-1.5 rounded px-1.5 py-0.5 text-[10px] font-medium">
                  {formatDuration(p.durationSeconds)}
                </span>
              ) : null}
            </div>
          ) : null}
          <div>
            <h3 className="text-text group-hover:text-accent line-clamp-2 text-sm font-semibold">
              {String(p.title ?? '')}
            </h3>
            {typeof p.views === 'number' ? (
              <p className="text-text-muted mt-1 text-[11px]">
                {p.views.toLocaleString()} views
              </p>
            ) : null}
          </div>
        </>
      ) : null}
    </a>
  );
}

export function SocialActivitySection({
  posts,
}: {
  posts: PublishedSocialPostView[];
}) {
  if (posts.length === 0) {
    return null;
  }

  return (
    <section aria-labelledby="around-internet-heading" className="space-y-5">
      <h2
        id="around-internet-heading"
        className="text-text text-2xl font-bold tracking-tight"
      >
        Around the internet
      </h2>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {posts.map((post) => (
          <SocialCard key={post.id} post={post} />
        ))}
      </div>
    </section>
  );
}
