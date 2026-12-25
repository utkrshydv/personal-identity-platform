import 'server-only';

import { and, asc, eq } from 'drizzle-orm';
import type { Database } from '@/db';
import { media, projects, type Project } from '@/db/schema';
import { getOwnedMedia } from '@/features/media/service';
import type { SaveProjectInput } from './validation';

export class ProjectNotFoundError extends Error {
  constructor() {
    super('Project not found.');
    this.name = 'ProjectNotFoundError';
  }
}

export class InvalidProjectCoverError extends Error {
  constructor() {
    super('Selected cover image does not belong to your account.');
    this.name = 'InvalidProjectCoverError';
  }
}

export async function listOwnedProjects(
  db: Database,
  userId: string
): Promise<Array<{ project: Project; coverObjectPath: string | null }>> {
  return db
    .select({
      project: projects,
      coverObjectPath: media.objectPath,
    })
    .from(projects)
    .leftJoin(media, eq(projects.coverMediaId, media.id))
    .where(eq(projects.userId, userId))
    .orderBy(asc(projects.position), asc(projects.createdAt));
}

export async function getOwnedProject(
  db: Database,
  userId: string,
  projectId: string
): Promise<{ project: Project; coverObjectPath: string | null } | null> {
  const rows = await db
    .select({
      project: projects,
      coverObjectPath: media.objectPath,
    })
    .from(projects)
    .leftJoin(media, eq(projects.coverMediaId, media.id))
    .where(and(eq(projects.id, projectId), eq(projects.userId, userId)))
    .limit(1);

  return rows[0] ?? null;
}

export async function createOwnedProject(
  db: Database,
  userId: string,
  input: SaveProjectInput
): Promise<Project> {
  const ownedCover = await getOwnedMedia(db, input.coverMediaId, userId);
  if (!ownedCover) {
    throw new InvalidProjectCoverError();
  }

  const rows = await db
    .insert(projects)
    .values({
      userId,
      title: input.title,
      description: input.description,
      coverMediaId: input.coverMediaId,
      githubUrl: input.githubUrl,
      demoUrl: input.demoUrl,
      isFeatured: input.isFeatured,
      position: input.position,
    })
    .returning();

  const created = rows[0];
  if (!created) {
    throw new Error('Failed to create project.');
  }
  return created;
}

export async function updateOwnedProject(
  db: Database,
  userId: string,
  projectId: string,
  input: SaveProjectInput
): Promise<{ project: Project; previousCoverMediaId: string | null }> {
  const existingRows = await db
    .select()
    .from(projects)
    .where(and(eq(projects.id, projectId), eq(projects.userId, userId)))
    .limit(1);

  const existing = existingRows[0];
  if (!existing) {
    throw new ProjectNotFoundError();
  }

  if (input.coverMediaId !== existing.coverMediaId) {
    const ownedCover = await getOwnedMedia(db, input.coverMediaId, userId);
    if (!ownedCover) {
      throw new InvalidProjectCoverError();
    }
  }

  const updatedRows = await db
    .update(projects)
    .set({
      title: input.title,
      description: input.description,
      coverMediaId: input.coverMediaId,
      githubUrl: input.githubUrl,
      demoUrl: input.demoUrl,
      isFeatured: input.isFeatured,
      position: input.position,
      updatedAt: new Date(),
    })
    .where(and(eq(projects.id, projectId), eq(projects.userId, userId)))
    .returning();

  const updated = updatedRows[0];
  if (!updated) {
    throw new ProjectNotFoundError();
  }

  return {
    project: updated,
    previousCoverMediaId:
      existing.coverMediaId && existing.coverMediaId !== input.coverMediaId
        ? existing.coverMediaId
        : null,
  };
}

export async function deleteOwnedProject(
  db: Database,
  userId: string,
  projectId: string
): Promise<{ deletedCoverMediaId: string | null }> {
  const deletedRows = await db
    .delete(projects)
    .where(and(eq(projects.id, projectId), eq(projects.userId, userId)))
    .returning({ coverMediaId: projects.coverMediaId });

  const deleted = deletedRows[0];
  if (!deleted) {
    throw new ProjectNotFoundError();
  }

  return { deletedCoverMediaId: deleted.coverMediaId };
}

export async function reorderOwnedProjects(
  db: Database,
  userId: string,
  orderedIds: string[]
): Promise<void> {
  const now = new Date();
  await db.transaction(async (tx) => {
    for (let position = 0; position < orderedIds.length; position += 1) {
      const id = orderedIds[position]!;
      await tx
        .update(projects)
        .set({ position, updatedAt: now })
        .where(and(eq(projects.id, id), eq(projects.userId, userId)));
    }
  });
}
