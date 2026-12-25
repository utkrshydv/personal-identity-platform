import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { PublicShell } from '@/components/public/public-shell';
import { WritingCard } from '@/components/public/writing-section';
import { buttonVariants } from '@/components/ui/button';
import { getDb } from '@/db';
import {
  getPublishedProfile,
  getPublishedProfileForMetadata,
  listPublishedPosts,
  listPublishedSocialLinks,
  WRITING_ARCHIVE_PAGE_SIZE,
} from '@/features/public/queries';
import { buildWritingArchiveMetadata } from '@/lib/seo/metadata';

export const dynamic = 'force-dynamic';

function parsePageParam(rawPage: string | undefined): number | null {
  if (!rawPage) {
    return 1;
  }
  if (!/^\d+$/.test(rawPage)) {
    return null;
  }
  const num = Number(rawPage);
  return Number.isInteger(num) && num >= 1 ? num : null;
}

export async function generateMetadata({
  params,
  searchParams,
}: {
  params: Promise<{ username: string }>;
  searchParams: Promise<{ page?: string }>;
}): Promise<Metadata> {
  const { username } = await params;
  const { page: rawPage } = await searchParams;
  const found = await getPublishedProfileForMetadata(username);
  if (!found) {
    return { title: 'Profile not found — ReadMyThoughts' };
  }

  const page = parsePageParam(rawPage) ?? 1;
  return buildWritingArchiveMetadata(
    {
      username: found.profile.username,
      displayName: found.profile.displayName,
    },
    page
  );
}

export default async function PublicWritingArchivePage({
  params,
  searchParams,
}: {
  params: Promise<{ username: string }>;
  searchParams: Promise<{ page?: string }>;
}) {
  const { username } = await params;
  const { page: rawPage } = await searchParams;

  const { profile, avatarUrl } = await getPublishedProfile(
    username,
    '/writing'
  );
  const page = parsePageParam(rawPage);
  if (!page) {
    notFound();
  }

  const db = getDb();
  const [links, archive] = await Promise.all([
    listPublishedSocialLinks(db, profile.userId),
    listPublishedPosts(db, profile.userId, {
      page,
      pageSize: WRITING_ARCHIVE_PAGE_SIZE,
    }),
  ]);

  if (page > archive.totalPages) {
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
      <section aria-labelledby="writing-archive-heading" className="space-y-6">
        <div>
          <h1
            id="writing-archive-heading"
            className="text-text font-serif text-3xl font-semibold tracking-tight"
          >
            Thoughts
          </h1>
          <p className="text-text-secondary mt-1.5 text-sm">
            Thoughts by {profile.displayName}.
          </p>
        </div>

        {archive.items.length === 0 ? (
          <div className="border-border bg-surface text-text-secondary rounded-[var(--radius-card)] border p-8 text-sm">
            No thoughts have been published yet.
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
              {archive.items.map((post) => (
                <WritingCard
                  key={post.id}
                  username={profile.username}
                  post={post}
                />
              ))}
            </div>

            {archive.totalPages > 1 ? (
              <nav
                aria-label="Writing pagination"
                className="border-border flex items-center justify-between border-t pt-6"
              >
                <span className="text-text-muted text-sm">
                  Page {page} of {archive.totalPages}
                </span>
                <div className="flex items-center gap-2">
                  {page > 1 ? (
                    <Link
                      href={
                        page === 2
                          ? `/${profile.username}/writing`
                          : `/${profile.username}/writing?page=${page - 1}`
                      }
                      className={buttonVariants({
                        variant: 'secondary',
                        size: 'sm',
                      })}
                    >
                      Previous
                    </Link>
                  ) : null}
                  {page < archive.totalPages ? (
                    <Link
                      href={`/${profile.username}/writing?page=${page + 1}`}
                      className={buttonVariants({
                        variant: 'secondary',
                        size: 'sm',
                      })}
                    >
                      Next
                    </Link>
                  ) : null}
                </div>
              </nav>
            ) : null}
          </>
        )}
      </section>
    </PublicShell>
  );
}
