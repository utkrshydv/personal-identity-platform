'use server';

import crypto from 'node:crypto';
import { getDb } from '@/db';
import {
  buildMediaObjectPath,
  detectImageMimeFromMagicBytes,
  getMediaPublicUrl,
  MAX_MEDIA_SIZE_BYTES,
  MEDIA_BUCKET,
  MIME_TO_EXT,
} from '@/features/media/constants';
import { registerMediaRow } from '@/features/media/service';
import { getAuthenticatedUser } from '@/lib/auth/session';
import { createSupabaseServerClient } from '@/lib/auth/supabase-server';

export type GithubAutofillResult =
  | {
      ok: true;
      data: {
        postUrl: string;
        repoName: string;
        description: string;
        language: string;
        stars: number;
        forks: number;
      };
    }
  | { ok: false; error: string };

export type YoutubeAutofillResult =
  | {
      ok: true;
      data: {
        postUrl: string;
        title: string;
        channelName: string;
        imageMediaId: string;
        imageUrl: string;
      };
    }
  | { ok: false; error: string };

export async function autofillGithubAction(
  rawInput: string
): Promise<GithubAutofillResult> {
  const user = await getAuthenticatedUser();
  if (!user) {
    return { ok: false, error: 'Authentication required.' };
  }

  const trimmed = rawInput.trim();
  if (!trimmed) {
    return { ok: false, error: 'Enter a GitHub username or repository URL.' };
  }

  let apiUrl: string | null = null;
  let isList = false;

  if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
    try {
      const parsed = new URL(trimmed);
      const host = parsed.hostname.toLowerCase();
      if (host !== 'github.com' && host !== 'www.github.com') {
        return { ok: false, error: 'Enter a valid github.com URL.' };
      }
      const segments = parsed.pathname.split('/').filter(Boolean);
      if (segments.length >= 2) {
        apiUrl = `https://api.github.com/repos/${encodeURIComponent(segments[0]!)}/${encodeURIComponent(segments[1]!)}`;
      } else if (segments.length === 1) {
        apiUrl = `https://api.github.com/users/${encodeURIComponent(segments[0]!)}/repos?sort=updated&per_page=1`;
        isList = true;
      }
    } catch {
      return { ok: false, error: 'Invalid GitHub URL.' };
    }
  } else {
    const handle = trimmed.replace(/^@/, '');
    if (!/^[a-zA-Z0-9-]+$/.test(handle)) {
      return { ok: false, error: 'Enter a valid GitHub username.' };
    }
    apiUrl = `https://api.github.com/users/${encodeURIComponent(handle)}/repos?sort=updated&per_page=1`;
    isList = true;
  }

  if (!apiUrl) {
    return { ok: false, error: 'Enter a GitHub username or repository URL.' };
  }

  try {
    const res = await fetch(apiUrl, {
      headers: {
        Accept: 'application/vnd.github+json',
        'User-Agent': 'ReadMyThoughts/1.0',
      },
      signal: AbortSignal.timeout(8000),
    });

    if (!res.ok) {
      return {
        ok: false,
        error: 'Could not fetch from GitHub. Check the username or repo URL.',
      };
    }

    const payload = (await res.json()) as unknown;
    const repo = isList
      ? Array.isArray(payload)
        ? (payload[0] as Record<string, unknown> | undefined)
        : undefined
      : (payload as Record<string, unknown>);

    if (!repo || typeof repo.html_url !== 'string') {
      return { ok: false, error: 'No public repositories found.' };
    }

    return {
      ok: true,
      data: {
        postUrl: repo.html_url,
        repoName: String(repo.full_name ?? repo.name ?? '').slice(0, 100),
        description: String(repo.description ?? 'Repository on GitHub.').slice(
          0,
          300
        ),
        language:
          typeof repo.language === 'string' ? repo.language.slice(0, 40) : '',
        stars:
          typeof repo.stargazers_count === 'number' ? repo.stargazers_count : 0,
        forks: typeof repo.forks_count === 'number' ? repo.forks_count : 0,
      },
    };
  } catch {
    return { ok: false, error: 'GitHub request timed out. Try again.' };
  }
}

function decodeXmlEntities(text: string): string {
  return text
    .replaceAll('&amp;', '&')
    .replaceAll('&lt;', '<')
    .replaceAll('&gt;', '>')
    .replaceAll('&quot;', '"')
    .replaceAll('&#39;', "'");
}

function extractYoutubeVideoId(url: URL): string | null {
  const host = url.hostname.toLowerCase();
  if (host === 'youtu.be') {
    return url.pathname.split('/').filter(Boolean)[0] ?? null;
  }
  if (
    host === 'youtube.com' ||
    host === 'www.youtube.com' ||
    host === 'm.youtube.com'
  ) {
    const v = url.searchParams.get('v');
    if (v) {
      return v;
    }
    const parts = url.pathname.split('/').filter(Boolean);
    if (parts[0] === 'shorts' && parts[1]) {
      return parts[1];
    }
  }
  return null;
}

async function importYoutubeThumbnail(
  userId: string,
  thumbnailUrl: string
): Promise<{ mediaId: string; publicUrl: string } | null> {
  try {
    const parsed = new URL(thumbnailUrl);
    if (
      parsed.protocol !== 'https:' ||
      (!parsed.hostname.endsWith('.ytimg.com') &&
        parsed.hostname !== 'i.ytimg.com')
    ) {
      return null;
    }

    const imgRes = await fetch(parsed.toString(), {
      signal: AbortSignal.timeout(8000),
    });
    if (!imgRes.ok) {
      return null;
    }

    const buffer = new Uint8Array(await imgRes.arrayBuffer());
    if (buffer.byteLength <= 0 || buffer.byteLength > MAX_MEDIA_SIZE_BYTES) {
      return null;
    }

    const detectedMime = detectImageMimeFromMagicBytes(buffer.slice(0, 12));
    if (!detectedMime) {
      return null;
    }

    const ext = MIME_TO_EXT[detectedMime];
    const objectPath = buildMediaObjectPath(
      userId,
      'social',
      crypto.randomUUID(),
      ext
    );

    const supabase = await createSupabaseServerClient();
    const { error: uploadError } = await supabase.storage
      .from(MEDIA_BUCKET)
      .upload(objectPath, buffer, {
        contentType: detectedMime,
        upsert: false,
      });

    if (uploadError) {
      return null;
    }

    const row = await registerMediaRow(getDb(), {
      userId,
      objectPath,
      mimeType: detectedMime,
      sizeBytes: buffer.byteLength,
    });

    return {
      mediaId: row.id,
      publicUrl: getMediaPublicUrl(row.objectPath),
    };
  } catch {
    return null;
  }
}

export async function autofillYoutubeAction(
  rawInput: string
): Promise<YoutubeAutofillResult> {
  const user = await getAuthenticatedUser();
  if (!user) {
    return { ok: false, error: 'Authentication required.' };
  }

  const trimmed = rawInput.trim();
  if (!trimmed) {
    return {
      ok: false,
      error: 'Enter a YouTube video URL, channel URL, or channel ID.',
    };
  }

  try {
    let videoUrl: string | null = null;
    let title = '';
    let channelName = '';
    let thumbnailUrl = '';

    if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
      const parsed = new URL(trimmed);
      const host = parsed.hostname.toLowerCase();
      if (
        host !== 'youtube.com' &&
        host !== 'www.youtube.com' &&
        host !== 'm.youtube.com' &&
        host !== 'youtu.be'
      ) {
        return { ok: false, error: 'Enter a valid YouTube URL.' };
      }

      const videoId = extractYoutubeVideoId(parsed);
      if (videoId) {
        const canonical = `https://www.youtube.com/watch?v=${encodeURIComponent(videoId)}`;
        const oembedRes = await fetch(
          `https://www.youtube.com/oembed?url=${encodeURIComponent(canonical)}&format=json`,
          { signal: AbortSignal.timeout(8000) }
        );
        if (!oembedRes.ok) {
          return { ok: false, error: 'Could not fetch YouTube video.' };
        }
        const oembed = (await oembedRes.json()) as {
          title?: string;
          author_name?: string;
          thumbnail_url?: string;
        };
        videoUrl = canonical;
        title = String(oembed.title ?? '').slice(0, 120);
        channelName = String(oembed.author_name ?? '').slice(0, 80);
        thumbnailUrl = String(oembed.thumbnail_url ?? '');
      } else {
        // Channel URL (/channel/UC... or /@handle)
        let channelId: string | null = null;
        const parts = parsed.pathname.split('/').filter(Boolean);
        if (parts[0] === 'channel' && parts[1]?.startsWith('UC')) {
          channelId = parts[1];
        } else if (parts[0]?.startsWith('@')) {
          const handleRes = await fetch(
            `https://www.youtube.com/${encodeURIComponent(parts[0])}`,
            {
              headers: { 'User-Agent': 'Mozilla/5.0' },
              signal: AbortSignal.timeout(8000),
            }
          );
          if (handleRes.ok) {
            const html = await handleRes.text();
            const match = /"externalId":"(UC[a-zA-Z0-9_-]+)"/.exec(html);
            channelId = match?.[1] ?? null;
          }
        }

        if (!channelId) {
          return {
            ok: false,
            error:
              'Could not resolve YouTube channel ID. Try pasting a video URL or /channel/UC... URL.',
          };
        }

        const feedRes = await fetch(
          `https://www.youtube.com/feeds/videos.xml?channel_id=${encodeURIComponent(channelId)}`,
          { signal: AbortSignal.timeout(8000) }
        );
        if (!feedRes.ok) {
          return { ok: false, error: 'Could not load YouTube channel feed.' };
        }
        const xml = await feedRes.text();
        const entry = /<entry>([\s\S]*?)<\/entry>/.exec(xml)?.[1];
        if (!entry) {
          return { ok: false, error: 'No videos found in channel feed.' };
        }
        const linkMatch = /<link[^>]+href="([^"]+)"/.exec(entry);
        const titleMatch = /<title>([^<]+)<\/title>/.exec(entry);
        const authorMatch = /<name>([^<]+)<\/name>/.exec(entry);
        const thumbMatch = /<media:thumbnail[^>]+url="([^"]+)"/.exec(entry);

        videoUrl = linkMatch?.[1] ?? null;
        title = decodeXmlEntities(titleMatch?.[1] ?? '').slice(0, 120);
        channelName = decodeXmlEntities(authorMatch?.[1] ?? '').slice(0, 80);
        thumbnailUrl = thumbMatch?.[1] ?? '';
      }
    } else if (/^UC[a-zA-Z0-9_-]+$/.test(trimmed)) {
      const feedRes = await fetch(
        `https://www.youtube.com/feeds/videos.xml?channel_id=${encodeURIComponent(trimmed)}`,
        { signal: AbortSignal.timeout(8000) }
      );
      if (!feedRes.ok) {
        return { ok: false, error: 'Could not load YouTube channel feed.' };
      }
      const xml = await feedRes.text();
      const entry = /<entry>([\s\S]*?)<\/entry>/.exec(xml)?.[1];
      if (!entry) {
        return { ok: false, error: 'No videos found in channel feed.' };
      }
      const linkMatch = /<link[^>]+href="([^"]+)"/.exec(entry);
      const titleMatch = /<title>([^<]+)<\/title>/.exec(entry);
      const authorMatch = /<name>([^<]+)<\/name>/.exec(entry);
      const thumbMatch = /<media:thumbnail[^>]+url="([^"]+)"/.exec(entry);

      videoUrl = linkMatch?.[1] ?? null;
      title = decodeXmlEntities(titleMatch?.[1] ?? '').slice(0, 120);
      channelName = decodeXmlEntities(authorMatch?.[1] ?? '').slice(0, 80);
      thumbnailUrl = thumbMatch?.[1] ?? '';
    } else {
      return {
        ok: false,
        error: 'Enter a YouTube video URL, channel URL, or UC... channel ID.',
      };
    }

    if (!videoUrl || !title || !channelName || !thumbnailUrl) {
      return { ok: false, error: 'Incomplete video data returned.' };
    }

    const imported = await importYoutubeThumbnail(user.id, thumbnailUrl);
    if (!imported) {
      return {
        ok: false,
        error: 'Fetched video details, but failed to import thumbnail image.',
      };
    }

    return {
      ok: true,
      data: {
        postUrl: videoUrl,
        title,
        channelName,
        imageMediaId: imported.mediaId,
        imageUrl: imported.publicUrl,
      },
    };
  } catch {
    return { ok: false, error: 'YouTube fetch timed out. Try again.' };
  }
}
