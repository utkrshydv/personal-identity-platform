'use client';

import { useActionState, useState } from 'react';
import { ArrowDown, ArrowUp } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { FormError } from '@/components/ui/form-error';
import type { SectionType } from '@/db/schema';
import { saveAppearanceAction, type AppearanceActionState } from './actions';

const SECTION_LABELS: Record<
  SectionType,
  { title: string; description: string }
> = {
  intro: {
    title: 'Introduction',
    description: 'Your derived greeting, tagline, and bio.',
  },
  social_activity: {
    title: 'Around the internet',
    description: 'Up to four manually configured social activity cards.',
  },
  projects: {
    title: 'Featured Projects',
    description: 'Featured projects with a link to your projects archive.',
  },
  writing: {
    title: 'Recent Thoughts',
    description: 'Your three most recently published thoughts.',
  },
};

interface SectionItem {
  sectionType: SectionType;
  isVisible: boolean;
}

const INITIAL_STATE: AppearanceActionState = { status: 'idle' };

export function AppearanceForm({
  initialSections,
}: {
  initialSections: SectionItem[];
}) {
  const [sections, setSections] = useState<SectionItem[]>(initialSections);
  const [state, action, pending] = useActionState(
    saveAppearanceAction,
    INITIAL_STATE
  );

  function moveSection(index: number, direction: -1 | 1) {
    const target = index + direction;
    if (target < 0 || target >= sections.length) {
      return;
    }
    const next = [...sections];
    const currentItem = next[index]!;
    const targetItem = next[target]!;
    next[index] = targetItem;
    next[target] = currentItem;
    setSections(next);
  }

  function toggleVisibility(index: number) {
    setSections((prev) =>
      prev.map((item, idx) =>
        idx === index ? { ...item, isVisible: !item.isVisible } : item
      )
    );
  }

  return (
    <form
      action={action}
      className="border-border bg-surface space-y-6 rounded-[var(--radius-card)] border p-6 shadow-[var(--shadow-subtle)]"
    >
      <input
        type="hidden"
        name="sectionsJson"
        value={JSON.stringify(sections)}
      />

      {state.status === 'error' ? <FormError message={state.message} /> : null}
      {state.status === 'success' && state.message ? (
        <p role="status" className="text-accent text-sm">
          {state.message}
        </p>
      ) : null}

      <ul className="space-y-3">
        {sections.map((section, index) => {
          const meta = SECTION_LABELS[section.sectionType];
          return (
            <li
              key={section.sectionType}
              className="border-border bg-background flex flex-wrap items-center justify-between gap-4 rounded-[var(--radius-control)] border p-4"
            >
              <div className="min-w-0 flex-1">
                <p className="text-text font-medium">{meta.title}</p>
                <p className="text-text-secondary text-xs">
                  {meta.description}
                </p>
              </div>

              <div className="flex items-center gap-3">
                <label className="text-text flex cursor-pointer items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={section.isVisible}
                    onChange={() => toggleVisibility(index)}
                    className="h-4 w-4 accent-[var(--color-accent)]"
                  />
                  <span>Visible</span>
                </label>

                <div className="flex items-center gap-1">
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    disabled={index === 0}
                    onClick={() => moveSection(index, -1)}
                    aria-label={`Move ${meta.title} up`}
                  >
                    <ArrowUp className="h-4 w-4" aria-hidden="true" />
                  </Button>
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    disabled={index === sections.length - 1}
                    onClick={() => moveSection(index, 1)}
                    aria-label={`Move ${meta.title} down`}
                  >
                    <ArrowDown className="h-4 w-4" aria-hidden="true" />
                  </Button>
                </div>
              </div>
            </li>
          );
        })}
      </ul>

      <p className="text-text-muted text-xs">
        Hiding Projects or Writing removes them from your homepage only; their
        dedicated archive routes remain accessible.
      </p>

      <Button type="submit" disabled={pending}>
        {pending ? 'Saving...' : 'Save appearance'}
      </Button>
    </form>
  );
}
