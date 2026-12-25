import { z } from 'zod';

const httpUrlSchema = z
  .string()
  .url()
  .refine(
    (value) => {
      const protocol = new URL(value).protocol;
      return protocol === 'http:' || protocol === 'https:';
    },
    { message: 'Must use http: or https: protocol' }
  );

export const publicEnvSchema = z.object({
  NEXT_PUBLIC_SITE_URL: httpUrlSchema,
  NEXT_PUBLIC_SUPABASE_URL: httpUrlSchema,
  NEXT_PUBLIC_SUPABASE_ANON_KEY: z.string().min(1),
});

export const serverEnvSchema = z.object({
  DATABASE_URL: z.string().min(1),
  DIRECT_DATABASE_URL: z.string().min(1),
});

export type PublicEnv = z.infer<typeof publicEnvSchema>;
export type ServerEnv = z.infer<typeof serverEnvSchema>;

/**
 * Lazily validates public environment variables when accessed.
 * Allows building Phase 1 placeholders without live credentials.
 */
export function getPublicEnv(
  source: Record<string, string | undefined> = process.env
): PublicEnv {
  return publicEnvSchema.parse({
    NEXT_PUBLIC_SITE_URL: source.NEXT_PUBLIC_SITE_URL,
    NEXT_PUBLIC_SUPABASE_URL: source.NEXT_PUBLIC_SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_ANON_KEY: source.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  });
}

/**
 * Lazily validates server-only environment variables when accessed.
 * Throws if called from a browser context.
 */
export function getServerEnv(
  source: Record<string, string | undefined> = process.env
): ServerEnv {
  if (typeof window !== 'undefined') {
    throw new Error('getServerEnv() must only be called on the server');
  }

  return serverEnvSchema.parse({
    DATABASE_URL: source.DATABASE_URL,
    DIRECT_DATABASE_URL: source.DIRECT_DATABASE_URL,
  });
}
