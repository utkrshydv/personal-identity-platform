import 'server-only';

import { and, asc, eq } from 'drizzle-orm';
import { z } from 'zod';
import type { Database } from '@/db';
import {
  profileSections,
  SECTION_TYPES,
  type ProfileSection,
  type SectionType,
} from '@/db/schema';

export const saveSectionsSchema = z
  .array(
    z.object({
      sectionType: z.enum(SECTION_TYPES),
      isVisible: z.boolean(),
    })
  )
  .length(SECTION_TYPES.length)
  .refine(
    (items) => {
      const seen = new Set(items.map((item) => item.sectionType));
      return seen.size === SECTION_TYPES.length;
    },
    { message: 'All four homepage sections must be present exactly once.' }
  );

export type SectionOrderInput = Array<{
  sectionType: SectionType;
  isVisible: boolean;
}>;

export async function listOwnedSections(
  db: Database,
  userId: string
): Promise<ProfileSection[]> {
  return db
    .select()
    .from(profileSections)
    .where(eq(profileSections.userId, userId))
    .orderBy(asc(profileSections.position));
}

export async function saveOwnedSections(
  db: Database,
  userId: string,
  sections: SectionOrderInput
): Promise<void> {
  const validated = saveSectionsSchema.parse(sections);
  const now = new Date();

  await db.transaction(async (tx) => {
    for (let position = 0; position < validated.length; position += 1) {
      const item = validated[position]!;
      await tx
        .update(profileSections)
        .set({
          position,
          isVisible: item.isVisible,
          updatedAt: now,
        })
        .where(
          and(
            eq(profileSections.userId, userId),
            eq(profileSections.sectionType, item.sectionType)
          )
        );
    }
  });
}
