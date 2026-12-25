import Link from 'next/link';
import { buttonVariants } from '@/components/ui/button';
import { getDb } from '@/db';
import { PostDeleteButton } from '@/features/writing/post-delete-button';
import { listOwnedPosts } from '@/features/writing/service';
import { requireOnboardedUser } from '@/lib/auth/session';

export default async function DashboardPostsPage() {
  const { user } = await requireOnboardedUser();
  const rows = await listOwnedPosts(getDb(), user.id);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-text font-serif text-2xl font-semibold">
            Thoughts
          </h1>
          <p className="text-text-secondary mt-1 text-sm">
            Write drafts and publish articles to your personal site.
          </p>
        </div>
        <Link
          href="/dashboard/posts/new"
          className={buttonVariants({ variant: 'primary' })}
        >
          New post
        </Link>
      </div>

      {rows.length === 0 ? (
        <section className="border-border bg-surface rounded-[var(--radius-card)] border p-8 text-center shadow-[var(--shadow-subtle)]">
          <p className="text-text-secondary text-sm">
            You haven&apos;t written any posts yet.
          </p>
          <div className="mt-4">
            <Link
              href="/dashboard/posts/new"
              className={buttonVariants({ variant: 'secondary', size: 'sm' })}
            >
              Write your first post
            </Link>
          </div>
        </section>
      ) : (
        <ul className="space-y-4">
          {rows.map(({ post }) => (
            <li
              key={post.id}
              className="border-border bg-surface flex flex-wrap items-center justify-between gap-4 rounded-[var(--radius-card)] border p-5 shadow-[var(--shadow-subtle)]"
            >
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-text truncate font-semibold">
                    {post.title}
                  </p>
                  <span
                    className={
                      post.status === 'published'
                        ? 'border-accent/30 bg-accent-soft text-accent rounded-[var(--radius-pill)] border px-2.5 py-0.5 text-[11px] font-medium'
                        : 'border-border bg-background text-text-secondary rounded-[var(--radius-pill)] border px-2.5 py-0.5 text-[11px] font-medium'
                    }
                  >
                    {post.status === 'published' ? 'Published' : 'Draft'}
                  </span>
                </div>
                <p className="text-text-muted mt-1 text-xs">
                  /{post.slug} · Updated{' '}
                  {post.updatedAt.toLocaleDateString('en-US', {
                    month: 'short',
                    day: 'numeric',
                    year: 'numeric',
                  })}
                </p>
              </div>

              <div className="flex items-center gap-2">
                <Link
                  href={`/dashboard/posts/${post.id}/edit`}
                  className={buttonVariants({
                    variant: 'secondary',
                    size: 'sm',
                  })}
                >
                  Edit
                </Link>
                <PostDeleteButton postId={post.id} />
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
