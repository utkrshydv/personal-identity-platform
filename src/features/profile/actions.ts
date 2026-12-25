'use server';

import { revalidatePath } from 'next/cache';
import { getDb } from '@/db';
import { deleteMediaIfUnreferenced } from '@/features/media/service';
import { getAuthenticatedUser } from '@/lib/auth/session';
import { createSupabaseServerClient } from '@/lib/auth/supabase-server';
import {
  InvalidAvatarOwnershipError,
  ProfileNotFoundError,
  setProfilePublicationState,
  updateOwnedProfile,
  UsernameConflictError,
  UsernameImmutableError,
} from './service';
import { setPublicationSchema, updateProfileSchema } from './validation';

export interface ProfileActionState {
  status: 'idle' | 'success' | 'error';
  message?: string;
}

export async function updateProfileAction(
  _prevState: ProfileActionState,
  formData: FormData
): Promise<ProfileActionState> {
  const rawUsername = formData.get('username');
  const rawAvatarMediaId = formData.get('avatarMediaId');

  const rawGreeting = formData.get('greeting');

  const parsed = updateProfileSchema.safeParse({
    username:
      typeof rawUsername === 'string' && rawUsername.trim().length > 0
        ? rawUsername
        : undefined,
    displayName: formData.get('displayName'),
    greeting: typeof rawGreeting === 'string' ? rawGreeting : undefined,
    tagline: formData.get('tagline') ?? '',
    bio: formData.get('bio') ?? '',
    location: formData.get('location') ?? '',
    contactEmail: formData.get('contactEmail') ?? '',
    avatarMediaId:
      typeof rawAvatarMediaId === 'string' && rawAvatarMediaId.trim().length > 0
        ? rawAvatarMediaId.trim()
        : null,
  });

  if (!parsed.success) {
    return {
      status: 'error',
      message: parsed.error.issues[0]?.message ?? 'Invalid profile input.',
    };
  }

  const user = await getAuthenticatedUser();
  if (!user) {
    return {
      status: 'error',
      message: 'Your session has expired. Please sign in again.',
    };
  }

  try {
    const db = getDb();
    const { previousAvatarMediaId } = await updateOwnedProfile(
      db,
      user.id,
      parsed.data
    );

    if (previousAvatarMediaId) {
      const supabase = await createSupabaseServerClient();
      await deleteMediaIfUnreferenced(db, supabase, {
        mediaId: previousAvatarMediaId,
        userId: user.id,
      });
    }

    revalidatePath('/dashboard');
    revalidatePath('/dashboard/profile');

    return {
      status: 'success',
      message: 'Profile saved.',
    };
  } catch (error) {
    if (
      error instanceof UsernameImmutableError ||
      error instanceof UsernameConflictError ||
      error instanceof InvalidAvatarOwnershipError ||
      error instanceof ProfileNotFoundError
    ) {
      return { status: 'error', message: error.message };
    }

    return {
      status: 'error',
      message: 'Unable to save profile right now. Please try again.',
    };
  }
}

export async function togglePublicationAction(
  _prevState: ProfileActionState,
  formData: FormData
): Promise<ProfileActionState> {
  const parsed = setPublicationSchema.safeParse({
    isPublished: formData.get('isPublished') === 'true',
  });

  if (!parsed.success) {
    return { status: 'error', message: 'Invalid publication request.' };
  }

  const user = await getAuthenticatedUser();
  if (!user) {
    return {
      status: 'error',
      message: 'Your session has expired. Please sign in again.',
    };
  }

  try {
    const updated = await setProfilePublicationState(
      getDb(),
      user.id,
      parsed.data.isPublished
    );

    revalidatePath('/dashboard');
    revalidatePath('/dashboard/profile');

    return {
      status: 'success',
      message: updated.isPublished
        ? 'Your profile is now published. Your username is locked.'
        : 'Your profile is now unpublished and hidden from public routes.',
    };
  } catch (error) {
    if (error instanceof ProfileNotFoundError) {
      return { status: 'error', message: error.message };
    }

    return {
      status: 'error',
      message: 'Unable to update publication status right now.',
    };
  }
}
