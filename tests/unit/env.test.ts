import { describe, expect, it } from 'vitest';
import { getPublicEnv, getServerEnv } from '@/lib/env';

describe('lazy environment validation', () => {
  it('validates public env variables when all required values are valid', () => {
    const parsed = getPublicEnv({
      NEXT_PUBLIC_SITE_URL: 'https://readmythoughts.in',
      NEXT_PUBLIC_SUPABASE_URL: 'https://example.supabase.co',
      NEXT_PUBLIC_SUPABASE_ANON_KEY: 'anon-key-value',
    });

    expect(parsed.NEXT_PUBLIC_SITE_URL).toBe('https://readmythoughts.in');
    expect(parsed.NEXT_PUBLIC_SUPABASE_URL).toBe('https://example.supabase.co');
    expect(parsed.NEXT_PUBLIC_SUPABASE_ANON_KEY).toBe('anon-key-value');
  });

  it('rejects missing or non-http public env variables', () => {
    expect(() =>
      getPublicEnv({
        NEXT_PUBLIC_SITE_URL: 'ftp://readmythoughts.in',
        NEXT_PUBLIC_SUPABASE_URL: 'https://example.supabase.co',
        NEXT_PUBLIC_SUPABASE_ANON_KEY: 'anon-key-value',
      })
    ).toThrow();

    expect(() => getPublicEnv({})).toThrow();
  });

  it('validates server env variables when provided and rejects missing values', () => {
    const parsed = getServerEnv({
      DATABASE_URL: 'postgresql://user:pass@host:6543/postgres',
      DIRECT_DATABASE_URL: 'postgresql://user:pass@host:5432/postgres',
    });

    expect(parsed.DATABASE_URL).toContain(':6543/');
    expect(parsed.DIRECT_DATABASE_URL).toContain(':5432/');

    expect(() => getServerEnv({})).toThrow();
  });
});
