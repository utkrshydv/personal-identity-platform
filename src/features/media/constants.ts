import { getPublicEnv } from '@/lib/env';

export const MEDIA_BUCKET = 'media';
export const MAX_MEDIA_SIZE_BYTES = 5 * 1024 * 1024; // 5 MiB

export const ALLOWED_MEDIA_MIME_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
] as const;

export type AllowedMediaMimeType = (typeof ALLOWED_MEDIA_MIME_TYPES)[number];

export const MEDIA_CATEGORIES = [
  'avatars',
  'projects',
  'posts',
  'social',
] as const;

export type MediaCategory = (typeof MEDIA_CATEGORIES)[number];

export const MIME_TO_EXT: Record<AllowedMediaMimeType, 'jpg' | 'png' | 'webp'> =
  {
    'image/jpeg': 'jpg',
    'image/png': 'png',
    'image/webp': 'webp',
  };

export const EXT_TO_MIME: Record<'jpg' | 'png' | 'webp', AllowedMediaMimeType> =
  {
    jpg: 'image/jpeg',
    png: 'image/png',
    webp: 'image/webp',
  };

const OBJECT_PATH_REGEX =
  /^([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})\/(avatars|projects|posts|social)\/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})\.(jpg|png|webp)$/i;

export function isAllowedMediaMimeType(
  value: string
): value is AllowedMediaMimeType {
  return (ALLOWED_MEDIA_MIME_TYPES as readonly string[]).includes(value);
}

export function buildMediaObjectPath(
  userId: string,
  category: MediaCategory,
  uuid: string,
  ext: 'jpg' | 'png' | 'webp'
): string {
  return `${userId}/${category}/${uuid}.${ext}`;
}

export function parseMediaObjectPath(objectPath: string): {
  userId: string;
  category: MediaCategory;
  uuid: string;
  ext: 'jpg' | 'png' | 'webp';
} | null {
  const match = OBJECT_PATH_REGEX.exec(objectPath);
  if (!match) {
    return null;
  }

  const userId = match[1];
  const category = match[2] as MediaCategory | undefined;
  const uuid = match[3];
  const ext = match[4]?.toLowerCase() as 'jpg' | 'png' | 'webp' | undefined;

  if (!userId || !category || !uuid || !ext) {
    return null;
  }

  return { userId, category, uuid, ext };
}

/**
 * Inspects file header magic bytes to verify actual image format.
 */
export function detectImageMimeFromMagicBytes(
  bytes: Uint8Array
): AllowedMediaMimeType | null {
  if (bytes.length < 12) {
    return null;
  }

  // JPEG: FF D8 FF
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return 'image/jpeg';
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  ) {
    return 'image/png';
  }

  // WebP: "RIFF" .... "WEBP"
  if (
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return 'image/webp';
  }

  return null;
}

export function getMediaPublicUrl(objectPath: string): string {
  const { NEXT_PUBLIC_SUPABASE_URL } = getPublicEnv();
  return `${NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/${MEDIA_BUCKET}/${objectPath}`;
}
