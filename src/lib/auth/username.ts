import { z } from 'zod';

export const USERNAME_MIN_LENGTH = 3;
export const USERNAME_MAX_LENGTH = 30;
export const USERNAME_REGEX = /^[a-z0-9][a-z0-9-]{1,28}[a-z0-9]$/;

export const RESERVED_USERNAMES = new Set<string>([
  // App & auth routes
  'login',
  'signup',
  'register',
  'logout',
  'signin',
  'signout',
  'forgot-password',
  'reset-password',
  'verify-email',
  'auth',
  'onboarding',
  'dashboard',
  'settings',
  'account',
  'appearance',
  'integrations',
  // Framework / platform
  'api',
  '_next',
  'static',
  'assets',
  'public',
  'images',
  'media',
  'favicon',
  'robots',
  'sitemap',
  'manifest',
  'icon',
  'apple-icon',
  'opengraph-image',
  'twitter-image',
  // Product & future static routes
  'about',
  'pricing',
  'terms',
  'privacy',
  'legal',
  'cookies',
  'security',
  'contact',
  'support',
  'help',
  'docs',
  'blog',
  'writing',
  'projects',
  'posts',
  'new',
  'edit',
  'explore',
  'discover',
  'features',
  'changelog',
  'status',
  'careers',
  'press',
  'brand',
  'search',
  'feed',
  'notifications',
  'messages',
  'activity',
  'u',
  'user',
  'users',
  'profile',
  'profiles',
  'me',
  'www',
  'mail',
  'readmythoughts',
]);

export function normalizeUsername(input: string): string {
  return input.trim().toLowerCase();
}

export function isReservedUsername(username: string): boolean {
  return RESERVED_USERNAMES.has(normalizeUsername(username));
}

export const usernameSchema = z
  .string()
  .transform(normalizeUsername)
  .refine((value) => value.length >= USERNAME_MIN_LENGTH, {
    message: `Username must be at least ${USERNAME_MIN_LENGTH} characters.`,
  })
  .refine((value) => value.length <= USERNAME_MAX_LENGTH, {
    message: `Username must be at most ${USERNAME_MAX_LENGTH} characters.`,
  })
  .refine((value) => USERNAME_REGEX.test(value), {
    message:
      'Username may only contain lowercase letters, numbers, and hyphens, and cannot start or end with a hyphen.',
  })
  .refine((value) => !isReservedUsername(value), {
    message: 'This username is reserved and cannot be claimed.',
  });
