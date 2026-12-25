'use server';

import { redirect } from 'next/navigation';
import { getDb } from '@/db';
import { getAuthenticatedUser, getOwnedProfile } from '@/lib/auth/session';
import { onboardingSchema } from '@/lib/auth/validation';
import {
  createProfileWithDefaultSections,
  ProfileAlreadyExistsError,
  UsernameTakenError,
} from './service';

export interface OnboardingActionState {
  status: 'idle' | 'error';
  message?: string;
}

export async function createOnboardingProfileAction(
  _prevState: OnboardingActionState,
  formData: FormData
): Promise<OnboardingActionState> {
  const parsed = onboardingSchema.safeParse({
    username: formData.get('username'),
    displayName: formData.get('displayName'),
  });

  if (!parsed.success) {
    return {
      status: 'error',
      message: parsed.error.issues[0]?.message ?? 'Invalid profile details.',
    };
  }

  let alreadyExists = false;

  try {
    const user = await getAuthenticatedUser();
    if (!user) {
      return {
        status: 'error',
        message: 'Your session has expired. Please sign in again.',
      };
    }

    const existing = await getOwnedProfile(user.id);
    if (existing) {
      alreadyExists = true;
    } else {
      await createProfileWithDefaultSections(getDb(), {
        userId: user.id,
        username: parsed.data.username,
        displayName: parsed.data.displayName,
      });
    }
  } catch (error) {
    if (error instanceof UsernameTakenError) {
      return {
        status: 'error',
        message: error.message,
      };
    }
    if (error instanceof ProfileAlreadyExistsError) {
      alreadyExists = true;
    } else {
      return {
        status: 'error',
        message: 'Unable to save your profile right now. Please try again.',
      };
    }
  }

  if (alreadyExists) {
    redirect('/dashboard');
  }

  redirect('/dashboard');
}
