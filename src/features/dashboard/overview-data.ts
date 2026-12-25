import 'server-only';

import type { Database } from '@/db';
import { listOwnedSections } from '@/features/appearance/service';
import { getMediaPublicUrl } from '@/features/media/constants';
import { getOwnedProfileWithAvatar } from '@/features/profile/service';
import { listOwnedProjects } from '@/features/projects/service';
import {
  listOwnedSocialLinks,
  listOwnedSocialPosts,
} from '@/features/social/service';
import { listOwnedPosts } from '@/features/writing/service';
import {
  computeExcerpt,
  computeReadingTimeMinutes,
  type TiptapDoc,
} from '@/features/writing/tiptap-validation';

function safeMediaUrl(objectPath: string | null): string | null {
  if (!objectPath) {
    return null;
  }
  try {
    return getMediaPublicUrl(objectPath);
  } catch {
    return null;
  }
}

export async function getDashboardOverviewData(db: Database, userId: string) {
  const [profileData, sections, links, socialCards, projects, posts] =
    await Promise.all([
      getOwnedProfileWithAvatar(db, userId),
      listOwnedSections(db, userId),
      listOwnedSocialLinks(db, userId),
      listOwnedSocialPosts(db, userId),
      listOwnedProjects(db, userId),
      listOwnedPosts(db, userId),
    ]);

  if (!profileData) {
    return null;
  }

  return {
    profile: {
      username: profileData.profile.username,
      displayName: profileData.profile.displayName,
      greeting: profileData.profile.greeting,
      tagline: profileData.profile.tagline,
      bio: profileData.profile.bio,
      location: profileData.profile.location,
      contactEmail: profileData.profile.contactEmail,
      avatarMediaId: profileData.profile.avatarMediaId,
      avatarUrl: safeMediaUrl(profileData.avatarObjectPath),
      isPublished: profileData.profile.isPublished,
      isUsernameLocked: profileData.profile.firstPublishedAt !== null,
    },
    sections: sections.map((s) => ({
      sectionType: s.sectionType,
      position: s.position,
      isVisible: s.isVisible,
    })),
    socialLinks: links.map((l) => ({
      id: l.id,
      platform: l.platform,
      url: l.url,
    })),
    socialPosts: socialCards.map((item) => ({
      id: item.post.id,
      platform: item.post.platform,
      postUrl: item.post.postUrl,
      imageUrl: safeMediaUrl(item.imageObjectPath),
      preview: item.post.preview,
    })),
    projects: projects.map((item) => ({
      id: item.project.id,
      title: item.project.title,
      description: item.project.description,
      coverUrl: safeMediaUrl(item.coverObjectPath),
      githubUrl: item.project.githubUrl,
      demoUrl: item.project.demoUrl,
      isFeatured: item.project.isFeatured,
    })),
    posts: posts.map((item) => {
      const doc = item.post.contentJson as unknown as TiptapDoc;
      return {
        id: item.post.id,
        title: item.post.title,
        slug: item.post.slug,
        status: item.post.status,
        coverUrl: safeMediaUrl(item.coverObjectPath),
        publishedAt: item.post.publishedAt ?? item.post.updatedAt,
        readingTimeMinutes: computeReadingTimeMinutes(doc),
        excerpt: computeExcerpt(doc),
      };
    }),
  };
}
