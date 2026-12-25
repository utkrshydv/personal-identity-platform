import { describe, expect, it } from 'vitest';
import {
  buildMediaObjectPath,
  detectImageMimeFromMagicBytes,
  isAllowedMediaMimeType,
  MAX_MEDIA_SIZE_BYTES,
  parseMediaObjectPath,
} from '@/features/media/constants';

describe('media path and file signature validation (ADR-003)', () => {
  const userId = '11111111-1111-4111-8111-111111111111';
  const fileId = '22222222-2222-4222-8222-222222222222';

  it('builds and parses valid user-scoped object paths', () => {
    const path = buildMediaObjectPath(userId, 'avatars', fileId, 'webp');
    expect(path).toBe(`${userId}/avatars/${fileId}.webp`);
    expect(parseMediaObjectPath(path)).toEqual({
      userId,
      category: 'avatars',
      uuid: fileId,
      ext: 'webp',
    });
  });

  it('rejects traversal, invalid categories, and disallowed extensions', () => {
    expect(
      parseMediaObjectPath(`../${userId}/avatars/${fileId}.png`)
    ).toBeNull();
    expect(parseMediaObjectPath(`${userId}/unknown/${fileId}.png`)).toBeNull();
    expect(parseMediaObjectPath(`${userId}/avatars/${fileId}.svg`)).toBeNull();
    expect(parseMediaObjectPath(`${userId}/avatars/${fileId}.gif`)).toBeNull();
    expect(isAllowedMediaMimeType('image/svg+xml')).toBe(false);
    expect(isAllowedMediaMimeType('image/gif')).toBe(false);
    expect(MAX_MEDIA_SIZE_BYTES).toBe(5 * 1024 * 1024);
  });

  it('detects JPEG, PNG, and WebP from magic bytes and rejects others', () => {
    const jpeg = new Uint8Array([
      0xff, 0xd8, 0xff, 0xe0, 0, 0, 0, 0, 0, 0, 0, 0,
    ]);
    const png = new Uint8Array([
      0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0,
    ]);
    const webp = new Uint8Array([
      0x52, 0x49, 0x46, 0x46, 0, 0, 0, 0, 0x57, 0x45, 0x42, 0x50,
    ]);
    const svg = new TextEncoder().encode(
      '<svg xmlns="http://w3.org/2000/svg">'
    );

    expect(detectImageMimeFromMagicBytes(jpeg)).toBe('image/jpeg');
    expect(detectImageMimeFromMagicBytes(png)).toBe('image/png');
    expect(detectImageMimeFromMagicBytes(webp)).toBe('image/webp');
    expect(detectImageMimeFromMagicBytes(svg)).toBeNull();
  });
});
