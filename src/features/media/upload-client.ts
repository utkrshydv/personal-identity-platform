'use client';

import { createSupabaseBrowserClient } from '@/lib/auth/supabase-browser';
import { registerMediaAction } from './actions';
import {
  buildMediaObjectPath,
  isAllowedMediaMimeType,
  MAX_MEDIA_SIZE_BYTES,
  MEDIA_BUCKET,
  MIME_TO_EXT,
  type MediaCategory,
} from './constants';

export type ClientUploadResult =
  | { ok: true; mediaId: string; objectPath: string; publicUrl: string }
  | { ok: false; error: string };

export async function uploadMediaFile(
  file: File,
  userId: string,
  category: MediaCategory
): Promise<ClientUploadResult> {
  if (!isAllowedMediaMimeType(file.type)) {
    return {
      ok: false,
      error: 'Please choose a JPEG, PNG, or WebP image.',
    };
  }

  if (file.size <= 0 || file.size > MAX_MEDIA_SIZE_BYTES) {
    return {
      ok: false,
      error: 'Image size must be 5 MiB or smaller.',
    };
  }

  const ext = MIME_TO_EXT[file.type];
  const objectPath = buildMediaObjectPath(
    userId,
    category,
    crypto.randomUUID(),
    ext
  );

  const supabase = createSupabaseBrowserClient();
  const { error: uploadError } = await supabase.storage
    .from(MEDIA_BUCKET)
    .upload(objectPath, file, {
      contentType: file.type,
      upsert: false,
    });

  if (uploadError) {
    return {
      ok: false,
      error: 'Upload failed. Please try again.',
    };
  }

  return registerMediaAction({ objectPath, category });
}
