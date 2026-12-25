import { notFound } from 'next/navigation';
import { getDb } from '@/db';
import { getMediaPublicUrl } from '@/features/media/constants';
import { PostForm } from '@/features/writing/post-form';
import { getOwnedPost } from '@/features/writing/service';
import { requireOnboardedUser } from '@/lib/auth/session';

export default async function EditPostPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { user } = await requireOnboardedUser();
  const row = await getOwnedPost(getDb(), user.id, id);

  if (!row) {
    notFound();
  }

  const { post, coverObjectPath } = row;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-text font-serif text-2xl font-semibold">
          Edit post
        </h1>
        <p className="text-text-secondary mt-1 text-sm">
          Update your article content, cover image, or publication status.
        </p>
      </div>

      <PostForm
        userId={user.id}
        initialPost={{
          id: post.id,
          title: post.title,
          slug: post.slug,
          contentJson: post.contentJson,
          coverMediaId: post.coverMediaId,
          coverUrl: coverObjectPath ? getMediaPublicUrl(coverObjectPath) : null,
          status: post.status,
          isSlugLocked: post.publishedAt !== null,
        }}
      />
    </div>
  );
}
