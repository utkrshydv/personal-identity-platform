import { getDb } from '@/db';
import { getMediaPublicUrl } from '@/features/media/constants';
import { ProfileEditor } from '@/features/profile/profile-form';
import { getOwnedProfileWithAvatar } from '@/features/profile/service';
import { requireOnboardedUser } from '@/lib/auth/session';

export default async function DashboardProfilePage() {
  const { user } = await requireOnboardedUser();
  const data = await getOwnedProfileWithAvatar(getDb(), user.id);

  if (!data) {
    return null;
  }

  const { profile, avatarObjectPath } = data;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-text font-serif text-2xl font-semibold">Profile</h1>
        <p className="text-text-secondary mt-1 text-sm">
          Customize your public identity and control when your page is live.
        </p>
      </div>

      <ProfileEditor
        userId={user.id}
        initialProfile={{
          username: profile.username,
          displayName: profile.displayName,
          greeting: profile.greeting,
          tagline: profile.tagline,
          bio: profile.bio,
          location: profile.location,
          contactEmail: profile.contactEmail,
          avatarMediaId: profile.avatarMediaId,
          avatarUrl: avatarObjectPath
            ? getMediaPublicUrl(avatarObjectPath)
            : null,
          isPublished: profile.isPublished,
          isUsernameLocked: profile.firstPublishedAt !== null,
        }}
      />
    </div>
  );
}
