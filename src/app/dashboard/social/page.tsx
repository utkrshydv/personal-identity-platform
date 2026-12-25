import { getDb } from '@/db';
import { getMediaPublicUrl } from '@/features/media/constants';
import {
  listOwnedSocialLinks,
  listOwnedSocialPosts,
} from '@/features/social/service';
import { SocialManager } from '@/features/social/social-manager';
import { requireOnboardedUser } from '@/lib/auth/session';

export default async function DashboardSocialPage() {
  const { user } = await requireOnboardedUser();
  const db = getDb();
  const [links, posts] = await Promise.all([
    listOwnedSocialLinks(db, user.id),
    listOwnedSocialPosts(db, user.id),
  ]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-text font-serif text-2xl font-semibold">Social</h1>
        <p className="text-text-secondary mt-1 text-sm">
          Configure your sidebar social links and up to four activity cards.
        </p>
      </div>

      <SocialManager
        userId={user.id}
        initialLinks={links.map((l) => ({ platform: l.platform, url: l.url }))}
        initialPosts={posts.map((p) => ({
          id: p.post.id,
          platform: p.post.platform,
          postUrl: p.post.postUrl,
          imageMediaId: p.post.imageMediaId,
          imageUrl: p.imageObjectPath
            ? getMediaPublicUrl(p.imageObjectPath)
            : null,
          preview: p.post.preview,
          position: p.post.position,
        }))}
      />
    </div>
  );
}
