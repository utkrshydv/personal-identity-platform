import { describe, expect, it, vi } from 'vitest';

vi.mock('server-only', () => ({}));

import type { Database } from '@/db';
import {
  saveOwnedSections,
  saveSectionsSchema,
} from '@/features/appearance/service';

describe('appearance section ordering and visibility (Phase 9)', () => {
  it('requires all four fixed section types without duplicates', () => {
    expect(() =>
      saveSectionsSchema.parse([
        { sectionType: 'intro', isVisible: true },
        { sectionType: 'intro', isVisible: true },
        { sectionType: 'projects', isVisible: true },
        { sectionType: 'writing', isVisible: true },
      ])
    ).toThrow();
  });

  it('updates all four sections with contiguous 0..3 positions in one transaction', async () => {
    const updates: Array<Record<string, unknown>> = [];
    const mockDb = {
      transaction: async (
        fn: (tx: {
          update: () => {
            set: (vals: Record<string, unknown>) => {
              where: () => Promise<void>;
            };
          };
        }) => Promise<void>
      ) => {
        await fn({
          update: () => ({
            set: (vals: Record<string, unknown>) => {
              updates.push(vals);
              return { where: async () => {} };
            },
          }),
        });
      },
    } as unknown as Database;

    await saveOwnedSections(mockDb, '11111111-1111-4111-8111-111111111111', [
      { sectionType: 'writing', isVisible: true },
      { sectionType: 'projects', isVisible: false },
      { sectionType: 'social_activity', isVisible: true },
      { sectionType: 'intro', isVisible: true },
    ]);

    expect(updates).toHaveLength(4);
    expect(updates[0]).toMatchObject({ position: 0, isVisible: true });
    expect(updates[1]).toMatchObject({ position: 1, isVisible: false });
    expect(updates[2]).toMatchObject({ position: 2, isVisible: true });
    expect(updates[3]).toMatchObject({ position: 3, isVisible: true });
  });
});
