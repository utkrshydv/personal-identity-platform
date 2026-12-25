'use server';

import { z } from 'zod';
import { getDb } from '@/db';
import { getAuthenticatedUser } from '@/lib/auth/session';
import { createSupabaseServerClient } from '@/lib/auth/supabase-server';
import {
  detectImageMimeFromMagicBytes,
  EXT_TO_MIME,
  getMediaPublicUrl,
  MAX_MEDIA_SIZE_BYTES,
  MEDIA_BUCKET,
  MEDIA_CATEGORIES,
  parseMediaObjectPath,
} from './constants';
import { registerMediaRow } from './service';

const registerMediaSchema = z.object({
  objectPath: z.string().min(1).max(255),
  category: z.enum(MEDIA_CATEGORIES),
});

export type RegisterMediaResult =
  | { ok: true; mediaId: string; objectPath: string; publicUrl: string }
  | { ok: false; error: string };

export async function registerMediaAction(input: {
  objectPath: string;
  category: string;
}): Promise<RegisterMediaResult> {
  const parsed = registerMediaSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: 'Invalid upload metadata.' };
  }

  const user = await getAuthenticatedUser();
  if (!user) {
    return { ok: false, error: 'Authentication required.' };
  }

  const parsedPath = parseMediaObjectPath(parsed.data.objectPath);
  if (
    !parsedPath ||
    parsedPath.userId.toLowerCase() !== user.id.toLowerCase() ||
    parsedPath.category !== parsed.data.category
  ) {
    return { ok: false, error: 'Invalid media path or folder ownership.' };
  }

  const supabase = await createSupabaseServerClient();

  const cleanupInvalidUpload = async () => {
    await supabase.storage.from(MEDIA_BUCKET).remove([parsed.data.objectPath]);
  };

  const { data: blob, error: downloadError } = await supabase.storage
    .from(MEDIA_BUCKET)
    .download(parsed.data.objectPath);

  if (downloadError || !blob) {
    return { ok: false, error: 'Uploaded file could not be verified.' };
  }

  if (blob.size <= 0 || blob.size > MAX_MEDIA_SIZE_BYTES) {
    await cleanupInvalidUpload();
    return {
      ok: false,
      error: 'Image must be larger than 0 bytes and at most 5 MiB.',
    };
  }

  const headerBytes = new Uint8Array(await blob.slice(0, 12).arrayBuffer());
  const detectedMime = detectImageMimeFromMagicBytes(headerBytes);
  const expectedMime = EXT_TO_MIME[parsedPath.ext];

  if (!detectedMime || detectedMime !== expectedMime) {
    await cleanupInvalidUpload();
    return {
      ok: false,
      error: 'Only valid JPEG, PNG, and WebP images are allowed.',
    };
  }

  try {
    const row = await registerMediaRow(getDb(), {
      userId: user.id,
      objectPath: parsed.data.objectPath,
      mimeType: detectedMime,
      sizeBytes: blob.size,
    });

    return {
      ok: true,
      mediaId: row.id,
      objectPath: row.objectPath,
      publicUrl: getMediaPublicUrl(row.objectPath),
    };
  } catch {
    await cleanupInvalidUpload();
    return { ok: false, error: 'Failed to register uploaded image.' };
  }
}
