'use server';

import { revalidatePath } from 'next/cache';
import { getDb } from '@/db';
import { getAuthenticatedUser, getOwnedProfile } from '@/lib/auth/session';
import { saveOwnedSections, saveSectionsSchema } from './service';

export interface AppearanceActionState {
  status: 'idle' | 'success' | 'error';
  message?: string;
}

export async function saveAppearanceAction(
  _prev: AppearanceActionState,
  formData: FormData
): Promise<AppearanceActionState> {
  const user = await getAuthenticatedUser();
  if (!user) {
    return { status: 'error', message: 'Your session has expired.' };
  }

  let parsedPayload: unknown;
  try {
    const raw = formData.get('sectionsJson');
    if (typeof raw !== 'string') {
      throw new Error('Missing section configuration.');
    }
    parsedPayload = JSON.parse(raw);
  } catch {
    return { status: 'error', message: 'Invalid section configuration.' };
  }

  const parsed = saveSectionsSchema.safeParse(parsedPayload);
  if (!parsed.success) {
    return {
      status: 'error',
      message: parsed.error.issues[0]?.message ?? 'Invalid section order.',
    };
  }

  try {
    await saveOwnedSections(getDb(), user.id, parsed.data);
    revalidatePath('/dashboard/appearance');
    const profile = await getOwnedProfile(user.id);
    if (profile) {
      revalidatePath(`/${profile.username}`);
    }

    return {
      status: 'success',
      message: 'Homepage section order and visibility saved.',
    };
  } catch {
    return {
      status: 'error',
      message: 'Unable to save appearance settings right now.',
    };
  }
}
