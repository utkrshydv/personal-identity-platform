import { PostForm } from '@/features/writing/post-form';
import { requireOnboardedUser } from '@/lib/auth/session';

export default async function NewPostPage() {
  const { user } = await requireOnboardedUser();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-text font-serif text-2xl font-semibold">
          New post
        </h1>
        <p className="text-text-secondary mt-1 text-sm">
          Draft an article or publish it immediately.
        </p>
      </div>

      <PostForm userId={user.id} />
    </div>
  );
}
