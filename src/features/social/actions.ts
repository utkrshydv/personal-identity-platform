'use server';

import { revalidatePath } from 'next/cache';
import { getDb } from '@/db';
import { deleteMediaIfUnreferenced } from '@/features/media/service';
import { getAuthenticatedUser, getOwnedProfile } from '@/lib/auth/session';
import { createSupabaseServerClient } from '@/lib/auth/supabase-server';
import {
  createOwnedSocialPost,
  deleteOwnedSocialLink,
  deleteOwnedSocialPost,
  InvalidSocialMediaError,
  SocialCardLimitError,
  SocialCardNotFoundError,
  updateOwnedSocialPost,
  upsertOwnedSocialLink,
} from './service';
import {
  saveSocialPostSchema,
  SOCIAL_LINK_PLATFORMS,
  upsertSocialLinkSchema,
} from './validation';

export interface SocialActionResult {
  ok: boolean;
  message: string;
}

async function revalidateSocialPaths(userId: string) {
  revalidatePath('/dashboard/social');
  const profile = await getOwnedProfile(userId);
  if (profile) {
    revalidatePath(`/${profile.username}`);
  }
}

export async function saveSocialLinksAction(
  _prev: SocialActionResult,
  formData: FormData
): Promise<SocialActionResult> {
  const user = await getAuthenticatedUser();
  if (!user) {
    return { ok: false, message: 'Your session has expired.' };
  }

  const db = getDb();

  try {
    for (let index = 0; index < SOCIAL_LINK_PLATFORMS.length; index += 1) {
      const platform = SOCIAL_LINK_PLATFORMS[index]!;
      const rawUrl = formData.get(`link_${platform}`);
      const trimmed = typeof rawUrl === 'string' ? rawUrl.trim() : '';

      if (trimmed.length === 0) {
        await deleteOwnedSocialLink(db, user.id, platform);
        continue;
      }

      const parsed = upsertSocialLinkSchema.safeParse({
        platform,
        url: trimmed,
        position: index,
      });

      if (!parsed.success) {
        return {
          ok: false,
          message:
            parsed.error.issues[0]?.message ?? `Invalid ${platform} URL.`,
        };
      }

      await upsertOwnedSocialLink(db, user.id, parsed.data);
    }

    await revalidateSocialPaths(user.id);
    return { ok: true, message: 'Social links saved.' };
  } catch {
    return { ok: false, message: 'Unable to save social links right now.' };
  }
}

function parseOptionalInt(
  value: FormDataEntryValue | null
): number | undefined {
  if (typeof value !== 'string' || value.trim().length === 0) {
    return undefined;
  }
  const num = Number(value.trim());
  return Number.isFinite(num) ? num : Number.NaN;
}

function buildSocialPostPayload(formData: FormData) {
  const platform = formData.get('platform');
  const postUrl = formData.get('postUrl');
  const position = parseOptionalInt(formData.get('position')) ?? 0;
  const rawImageId = formData.get('imageMediaId');
  const imageMediaId =
    typeof rawImageId === 'string' && rawImageId.trim().length > 0
      ? rawImageId.trim()
      : null;

  if (platform === 'instagram') {
    return {
      platform: 'instagram',
      postUrl,
      imageMediaId,
      position,
      preview: {
        accountName: formData.get('accountName'),
        caption: formData.get('caption'),
        likes: parseOptionalInt(formData.get('likes')),
        comments: parseOptionalInt(formData.get('comments')),
      },
    };
  }

  if (platform === 'youtube') {
    return {
      platform: 'youtube',
      postUrl,
      imageMediaId,
      position,
      preview: {
        title: formData.get('title'),
        channelName: formData.get('channelName'),
        durationSeconds: parseOptionalInt(formData.get('durationSeconds')),
        views: parseOptionalInt(formData.get('views')),
      },
    };
  }

  if (platform === 'x') {
    return {
      platform: 'x',
      postUrl,
      imageMediaId: null,
      position,
      preview: {
        authorName: formData.get('authorName'),
        text: formData.get('text'),
        publishedOn: formData.get('publishedOn'),
        likes: parseOptionalInt(formData.get('likes')),
        reposts: parseOptionalInt(formData.get('reposts')),
        bookmarks: parseOptionalInt(formData.get('bookmarks')),
      },
    };
  }

  return {
    platform: 'github',
    postUrl,
    imageMediaId: null,
    position,
    preview: {
      repoName: formData.get('repoName'),
      description: formData.get('description'),
      language:
        typeof formData.get('language') === 'string' &&
        (formData.get('language') as string).trim().length > 0
          ? (formData.get('language') as string).trim()
          : undefined,
      stars: parseOptionalInt(formData.get('stars')),
      forks: parseOptionalInt(formData.get('forks')),
    },
  };
}

export async function saveSocialPostAction(
  _prev: SocialActionResult,
  formData: FormData
): Promise<SocialActionResult> {
  const user = await getAuthenticatedUser();
  if (!user) {
    return { ok: false, message: 'Your session has expired.' };
  }

  const parsed = saveSocialPostSchema.safeParse(
    buildSocialPostPayload(formData)
  );
  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? 'Invalid social card data.',
    };
  }

  const postId = formData.get('postId');
  const db = getDb();

  try {
    if (typeof postId === 'string' && postId.trim().length > 0) {
      const { previousImageMediaId } = await updateOwnedSocialPost(
        db,
        user.id,
        postId.trim(),
        parsed.data
      );

      if (previousImageMediaId) {
        const supabase = await createSupabaseServerClient();
        await deleteMediaIfUnreferenced(db, supabase, {
          mediaId: previousImageMediaId,
          userId: user.id,
        });
      }
    } else {
      await createOwnedSocialPost(db, user.id, parsed.data);
    }

    await revalidateSocialPaths(user.id);
    return { ok: true, message: 'Social activity card saved.' };
  } catch (error) {
    if (
      error instanceof SocialCardLimitError ||
      error instanceof SocialCardNotFoundError ||
      error instanceof InvalidSocialMediaError
    ) {
      return { ok: false, message: error.message };
    }
    return { ok: false, message: 'Unable to save social card right now.' };
  }
}

export async function deleteSocialPostAction(
  postId: string
): Promise<SocialActionResult> {
  const user = await getAuthenticatedUser();
  if (!user) {
    return { ok: false, message: 'Your session has expired.' };
  }

  const db = getDb();
  try {
    const { deletedImageMediaId } = await deleteOwnedSocialPost(
      db,
      user.id,
      postId
    );
    if (deletedImageMediaId) {
      const supabase = await createSupabaseServerClient();
      await deleteMediaIfUnreferenced(db, supabase, {
        mediaId: deletedImageMediaId,
        userId: user.id,
      });
    }

    await revalidateSocialPaths(user.id);
    return { ok: true, message: 'Social activity card deleted.' };
  } catch (error) {
    if (error instanceof SocialCardNotFoundError) {
      return { ok: false, message: error.message };
    }
    return { ok: false, message: 'Unable to delete social card.' };
  }
}

export async function reorderSocialPostsAction(
  orderedIds: string[]
): Promise<SocialActionResult> {
  const user = await getAuthenticatedUser();
  if (!user) {
    return { ok: false, message: 'Your session has expired.' };
  }

  if (
    orderedIds.length === 0 ||
    orderedIds.some((id) => !/^[0-9a-f-]{36}$/i.test(id))
  ) {
    return { ok: false, message: 'Invalid card order.' };
  }

  const { reorderOwnedSocialPosts } = await import('./service');
  await reorderOwnedSocialPosts(getDb(), user.id, orderedIds);
  await revalidateSocialPaths(user.id);
  return { ok: true, message: 'Social cards reordered.' };
}
