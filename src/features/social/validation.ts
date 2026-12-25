import { z } from 'zod';
import {
  SOCIAL_LINK_PLATFORMS,
  SOCIAL_POST_PLATFORMS,
  type SocialLinkPlatform,
} from '@/db/schema';

export const MAX_SOCIAL_POSTS = 4;

export const httpUrlSchema = z
  .string()
  .trim()
  .max(2048, 'URL must be at most 2,048 characters.')
  .url('Enter a valid URL.')
  .refine(
    (value) => {
      try {
        const protocol = new URL(value).protocol;
        return protocol === 'http:' || protocol === 'https:';
      } catch {
        return false;
      }
    },
    { message: 'URL must start with http:// or https://.' }
  );

const PLATFORM_ALLOWED_HOSTS: Record<
  Exclude<SocialLinkPlatform, 'website'>,
  readonly string[]
> = {
  instagram: ['instagram.com'],
  x: ['x.com', 'twitter.com'],
  github: ['github.com'],
  youtube: ['youtube.com', 'youtu.be'],
  linkedin: ['linkedin.com'],
};

export function isHostForPlatform(
  urlString: string,
  platform: SocialLinkPlatform
): boolean {
  if (platform === 'website') {
    return true;
  }

  try {
    const hostname = new URL(urlString).hostname.toLowerCase();
    const allowed = PLATFORM_ALLOWED_HOSTS[platform];
    return allowed.some(
      (domain) => hostname === domain || hostname.endsWith(`.${domain}`)
    );
  } catch {
    return false;
  }
}

export function platformUrlSchema(platform: SocialLinkPlatform) {
  return httpUrlSchema.refine((url) => isHostForPlatform(url, platform), {
    message: `URL host does not match ${platform}.`,
  });
}

const optionalMetricInt = z
  .number()
  .int('Metric must be a whole number.')
  .min(0, 'Metric cannot be negative.')
  .max(1_000_000_000, 'Metric is too large.')
  .optional();

function isValidCalendarDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }
  const [y, m, d] = value.split('-').map(Number);
  if (!y || !m || !d) {
    return false;
  }
  const date = new Date(Date.UTC(y, m - 1, d));
  return (
    date.getUTCFullYear() === y &&
    date.getUTCMonth() === m - 1 &&
    date.getUTCDate() === d
  );
}

export const instagramPreviewSchema = z
  .object({
    accountName: z.string().trim().min(1).max(60),
    caption: z.string().trim().min(1).max(500),
    likes: optionalMetricInt,
    comments: optionalMetricInt,
  })
  .strict();

export const xPreviewSchema = z
  .object({
    authorName: z.string().trim().min(1).max(60),
    text: z.string().trim().min(1).max(500),
    publishedOn: z
      .string()
      .trim()
      .refine(isValidCalendarDate, 'Enter a valid YYYY-MM-DD date.'),
    likes: optionalMetricInt,
    reposts: optionalMetricInt,
    bookmarks: optionalMetricInt,
  })
  .strict();

export const githubPreviewSchema = z
  .object({
    repoName: z.string().trim().min(1).max(100),
    description: z.string().trim().min(1).max(300),
    language: z.string().trim().min(1).max(40).optional(),
    stars: z.number().int().min(0).max(1_000_000_000).optional(),
    forks: z.number().int().min(0).max(1_000_000_000).optional(),
  })
  .strict();

export const youtubePreviewSchema = z
  .object({
    title: z.string().trim().min(1).max(120),
    channelName: z.string().trim().min(1).max(80),
    durationSeconds: z.number().int().min(1).max(86_400).optional(),
    views: optionalMetricInt,
  })
  .strict();

export type InstagramPreview = z.infer<typeof instagramPreviewSchema>;
export type XPreview = z.infer<typeof xPreviewSchema>;
export type GithubPreview = z.infer<typeof githubPreviewSchema>;
export type YoutubePreview = z.infer<typeof youtubePreviewSchema>;

export const upsertSocialLinkSchema = z
  .object({
    platform: z.enum(SOCIAL_LINK_PLATFORMS),
    url: httpUrlSchema,
    position: z.number().int().min(0).max(20).default(0),
  })
  .refine((data) => isHostForPlatform(data.url, data.platform), {
    message: 'URL host does not match the selected platform.',
    path: ['url'],
  });

export const saveSocialPostSchema = z.discriminatedUnion('platform', [
  z.object({
    platform: z.literal('instagram'),
    postUrl: platformUrlSchema('instagram'),
    imageMediaId: z.string().uuid('Instagram cards require an uploaded image.'),
    preview: instagramPreviewSchema,
    position: z.number().int().min(0).max(10).default(0),
  }),
  z.object({
    platform: z.literal('youtube'),
    postUrl: platformUrlSchema('youtube'),
    imageMediaId: z
      .string()
      .uuid('YouTube cards require an uploaded thumbnail.'),
    preview: youtubePreviewSchema,
    position: z.number().int().min(0).max(10).default(0),
  }),
  z.object({
    platform: z.literal('x'),
    postUrl: platformUrlSchema('x'),
    imageMediaId: z.null(),
    preview: xPreviewSchema,
    position: z.number().int().min(0).max(10).default(0),
  }),
  z.object({
    platform: z.literal('github'),
    postUrl: platformUrlSchema('github'),
    imageMediaId: z.null(),
    preview: githubPreviewSchema,
    position: z.number().int().min(0).max(10).default(0),
  }),
]);

export type SaveSocialPostInput = z.infer<typeof saveSocialPostSchema>;
export { SOCIAL_LINK_PLATFORMS, SOCIAL_POST_PLATFORMS };
