import { z } from 'zod';

export const SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
export const MAX_SLUG_LENGTH = 80;

export const slugSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(1, 'Slug is required.')
  .max(MAX_SLUG_LENGTH, `Slug must be at most ${MAX_SLUG_LENGTH} characters.`)
  .regex(
    SLUG_REGEX,
    'Slug may only contain lowercase letters, numbers, and single hyphens.'
  );

export function slugifyTitle(title: string): string {
  const normalized = title
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, MAX_SLUG_LENGTH)
    .replace(/-+$/g, '');

  return normalized.length > 0 ? normalized : 'post';
}

export function resolveUniqueSlug(
  baseSlug: string,
  existingSlugs: ReadonlySet<string>
): string {
  const cleanBase = slugifyTitle(baseSlug);
  if (!existingSlugs.has(cleanBase)) {
    return cleanBase;
  }

  let counter = 2;
  while (counter < 10_000) {
    const suffix = `-${counter}`;
    const candidate = `${cleanBase.slice(0, MAX_SLUG_LENGTH - suffix.length)}${suffix}`;
    if (!existingSlugs.has(candidate)) {
      return candidate;
    }
    counter += 1;
  }

  return `${cleanBase.slice(0, 70)}-${Date.now().toString(36)}`;
}
