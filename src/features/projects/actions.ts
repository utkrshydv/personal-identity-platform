'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { getDb } from '@/db';
import { deleteMediaIfUnreferenced } from '@/features/media/service';
import { getAuthenticatedUser, getOwnedProfile } from '@/lib/auth/session';
import { createSupabaseServerClient } from '@/lib/auth/supabase-server';
import {
  createOwnedProject,
  deleteOwnedProject,
  InvalidProjectCoverError,
  ProjectNotFoundError,
  updateOwnedProject,
} from './service';
import { saveProjectSchema } from './validation';

export interface ProjectActionState {
  status: 'idle' | 'error';
  message?: string;
}

async function revalidateProjectPaths(userId: string) {
  revalidatePath('/dashboard/projects');
  const profile = await getOwnedProfile(userId);
  if (profile) {
    revalidatePath(`/${profile.username}`);
    revalidatePath(`/${profile.username}/projects`);
  }
}

export async function saveProjectAction(
  _prev: ProjectActionState,
  formData: FormData
): Promise<ProjectActionState> {
  const user = await getAuthenticatedUser();
  if (!user) {
    return { status: 'error', message: 'Your session has expired.' };
  }

  const rawPos = Number(formData.get('position') ?? 0);
  const parsed = saveProjectSchema.safeParse({
    title: formData.get('title'),
    description: formData.get('description'),
    coverMediaId: formData.get('coverMediaId'),
    githubUrl: formData.get('githubUrl') ?? '',
    demoUrl: formData.get('demoUrl') ?? '',
    isFeatured: formData.get('isFeatured') === 'on',
    position: Number.isFinite(rawPos) ? rawPos : 0,
  });

  if (!parsed.success) {
    return {
      status: 'error',
      message: parsed.error.issues[0]?.message ?? 'Invalid project details.',
    };
  }

  const projectId = formData.get('projectId');
  const db = getDb();

  try {
    if (typeof projectId === 'string' && projectId.trim().length > 0) {
      const { previousCoverMediaId } = await updateOwnedProject(
        db,
        user.id,
        projectId.trim(),
        parsed.data
      );

      if (previousCoverMediaId) {
        const supabase = await createSupabaseServerClient();
        await deleteMediaIfUnreferenced(db, supabase, {
          mediaId: previousCoverMediaId,
          userId: user.id,
        });
      }
    } else {
      await createOwnedProject(db, user.id, parsed.data);
    }

    await revalidateProjectPaths(user.id);
  } catch (error) {
    if (
      error instanceof ProjectNotFoundError ||
      error instanceof InvalidProjectCoverError
    ) {
      return { status: 'error', message: error.message };
    }
    return { status: 'error', message: 'Unable to save project right now.' };
  }

  redirect('/dashboard/projects');
}

export async function deleteProjectAction(projectId: string): Promise<void> {
  const user = await getAuthenticatedUser();
  if (!user) {
    redirect('/login');
  }

  const db = getDb();
  const { deletedCoverMediaId } = await deleteOwnedProject(
    db,
    user.id,
    projectId
  );

  if (deletedCoverMediaId) {
    const supabase = await createSupabaseServerClient();
    await deleteMediaIfUnreferenced(db, supabase, {
      mediaId: deletedCoverMediaId,
      userId: user.id,
    });
  }

  await revalidateProjectPaths(user.id);
  redirect('/dashboard/projects');
}

export async function reorderProjectsAction(
  orderedIds: string[]
): Promise<{ ok: boolean }> {
  const user = await getAuthenticatedUser();
  if (!user) {
    return { ok: false };
  }

  if (
    orderedIds.length === 0 ||
    orderedIds.some((id) => !/^[0-9a-f-]{36}$/i.test(id))
  ) {
    return { ok: false };
  }

  const { reorderOwnedProjects } = await import('./service');
  await reorderOwnedProjects(getDb(), user.id, orderedIds);
  await revalidateProjectPaths(user.id);
  return { ok: true };
}
