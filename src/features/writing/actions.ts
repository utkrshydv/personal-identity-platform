'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import { getDb } from '@/db';
import { POST_STATUSES } from '@/db/schema';
import { deleteMediaIfUnreferenced } from '@/features/media/service';
import { getAuthenticatedUser, getOwnedProfile } from '@/lib/auth/session';
import { createSupabaseServerClient } from '@/lib/auth/supabase-server';
import {
  createOwnedPost,
  deleteOwnedPost,
  InvalidPostCoverError,
  PostNotFoundError,
  SlugConflictError,
  SlugImmutableError,
  updateOwnedPost,
} from './service';
import { slugSchema } from './slug';
import { validateTiptapDoc } from './tiptap-validation';

export interface PostActionState {
  status: 'idle' | 'error';
  message?: string;
}

const savePostFormSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, 'Post title is required.')
    .max(200, 'Post title must be at most 200 characters.'),
  slug: slugSchema.optional(),
  coverMediaId: z.string().uuid('Invalid cover image reference.').nullable(),
  status: z.enum(POST_STATUSES),
});

async function revalidateWritingPaths(userId: string) {
  revalidatePath('/dashboard/posts');
  const profile = await getOwnedProfile(userId);
  if (profile) {
    revalidatePath(`/${profile.username}`);
    revalidatePath(`/${profile.username}/writing`);
  }
}

export async function savePostAction(
  _prev: PostActionState,
  formData: FormData
): Promise<PostActionState> {
  const user = await getAuthenticatedUser();
  if (!user) {
    return { status: 'error', message: 'Your session has expired.' };
  }

  const rawSlug = formData.get('slug');
  const rawCover = formData.get('coverMediaId');

  const parsedForm = savePostFormSchema.safeParse({
    title: formData.get('title'),
    slug:
      typeof rawSlug === 'string' && rawSlug.trim().length > 0
        ? rawSlug
        : undefined,
    coverMediaId:
      typeof rawCover === 'string' && rawCover.trim().length > 0
        ? rawCover.trim()
        : null,
    status: formData.get('status') === 'published' ? 'published' : 'draft',
  });

  if (!parsedForm.success) {
    return {
      status: 'error',
      message: parsedForm.error.issues[0]?.message ?? 'Invalid post fields.',
    };
  }

  let contentJson;
  try {
    const rawJson = formData.get('contentJson');
    if (typeof rawJson !== 'string') {
      throw new Error('Missing article content.');
    }
    contentJson = validateTiptapDoc(JSON.parse(rawJson));
  } catch (error) {
    return {
      status: 'error',
      message:
        error instanceof Error ? error.message : 'Invalid article content.',
    };
  }

  const postId = formData.get('postId');
  const db = getDb();

  try {
    if (typeof postId === 'string' && postId.trim().length > 0) {
      const { previousCoverMediaId } = await updateOwnedPost(
        db,
        user.id,
        postId.trim(),
        {
          title: parsedForm.data.title,
          requestedSlug: parsedForm.data.slug,
          contentJson,
          coverMediaId: parsedForm.data.coverMediaId,
          status: parsedForm.data.status,
        }
      );

      if (previousCoverMediaId) {
        const supabase = await createSupabaseServerClient();
        await deleteMediaIfUnreferenced(db, supabase, {
          mediaId: previousCoverMediaId,
          userId: user.id,
        });
      }
    } else {
      await createOwnedPost(db, user.id, {
        title: parsedForm.data.title,
        requestedSlug: parsedForm.data.slug,
        contentJson,
        coverMediaId: parsedForm.data.coverMediaId,
        status: parsedForm.data.status,
      });
    }

    await revalidateWritingPaths(user.id);
  } catch (error) {
    if (
      error instanceof PostNotFoundError ||
      error instanceof SlugImmutableError ||
      error instanceof SlugConflictError ||
      error instanceof InvalidPostCoverError
    ) {
      return { status: 'error', message: error.message };
    }
    return { status: 'error', message: 'Unable to save post right now.' };
  }

  redirect('/dashboard/posts');
}

export async function deletePostAction(postId: string): Promise<void> {
  const user = await getAuthenticatedUser();
  if (!user) {
    redirect('/login');
  }

  const db = getDb();
  const { deletedCoverMediaId } = await deleteOwnedPost(db, user.id, postId);

  if (deletedCoverMediaId) {
    const supabase = await createSupabaseServerClient();
    await deleteMediaIfUnreferenced(db, supabase, {
      mediaId: deletedCoverMediaId,
      userId: user.id,
    });
  }

  await revalidateWritingPaths(user.id);
  redirect('/dashboard/posts');
}
