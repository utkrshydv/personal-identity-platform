import type { Metadata } from 'next';
import { ProfileIntroSection } from '@/components/public/profile-intro';
import { FeaturedProjectsSection } from '@/components/public/projects-section';
import { PublicShell } from '@/components/public/public-shell';
import { SocialActivitySection } from '@/components/public/social-activity-section';
import { RecentWritingSection } from '@/components/public/writing-section';
import { getDb } from '@/db';
import {
  getPublishedProfile,
  getPublishedProfileForMetadata,
  HOMEPAGE_FEATURED_PROJECTS_LIMIT,
  HOMEPAGE_RECENT_WRITING_LIMIT,
  listPublishedProjects,
  listPublishedSocialLinks,
  listPublishedSocialPosts,
  listRecentPublishedPosts,
  listVisibleHomepageSections,
} from '@/features/public/queries';
import { buildProfileMetadata } from '@/lib/seo/metadata';

export const dynamic = 'force-dynamic';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ username: string }>;
}): Promise<Metadata> {
  const { username } = await params;
  const found = await getPublishedProfileForMetadata(username);
  if (!found) {
    return { title: 'Profile not found — ReadMyThoughts' };
  }

  return buildProfileMetadata({
    username: found.profile.username,
    displayName: found.profile.displayName,
    tagline: found.profile.tagline,
    bio: found.profile.bio,
    avatarUrl: found.avatarUrl,
  });
}

export default async function PublicProfileHomePage({
  params,
}: {
  params: Promise<{ username: string }>;
}) {
  const { username } = await params;
  const { profile, avatarUrl } = await getPublishedProfile(username);
  const db = getDb();

  const [sections, links, socialCards, featuredProjects, recentWriting] =
    await Promise.all([
      listVisibleHomepageSections(db, profile.userId),
      listPublishedSocialLinks(db, profile.userId),
      listPublishedSocialPosts(db, profile.userId),
      listPublishedProjects(db, profile.userId, {
        featuredOnly: true,
        limit: HOMEPAGE_FEATURED_PROJECTS_LIMIT,
      }),
      listRecentPublishedPosts(
        db,
        profile.userId,
        HOMEPAGE_RECENT_WRITING_LIMIT
      ),
    ]);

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
      activeRoute="home"
    >
      {sections.map((section) => {
        switch (section.sectionType) {
          case 'intro':
            return (
              <ProfileIntroSection
                key={section.id}
                displayName={profile.displayName}
                greeting={profile.greeting}
                tagline={profile.tagline}
                bio={profile.bio}
              />
            );
          case 'social_activity':
            return (
              <SocialActivitySection key={section.id} posts={socialCards} />
            );
          case 'projects':
            return (
              <FeaturedProjectsSection
                key={section.id}
                username={profile.username}
                projects={featuredProjects}
              />
            );
          case 'writing':
            return (
              <RecentWritingSection
                key={section.id}
                username={profile.username}
                posts={recentWriting}
              />
            );
        }
      })}
    </PublicShell>
  );
}
