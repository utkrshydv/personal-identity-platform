import { describe, expect, it } from 'vitest';
import {
  isReservedUsername,
  normalizeUsername,
  RESERVED_USERNAMES,
  usernameSchema,
} from '@/lib/auth/username';

describe('username rules and reserved names (ADR-002)', () => {
  it('accepts valid lowercase usernames and normalizes uppercase input', () => {
    expect(normalizeUsername('  Utkarsh-Dev  ')).toBe('utkarsh-dev');
    expect(usernameSchema.parse('Utkarsh')).toBe('utkarsh');
    expect(usernameSchema.parse('a--b')).toBe('a--b');
    expect(usernameSchema.parse('123')).toBe('123');
    expect(usernameSchema.parse('a'.repeat(30))).toBe('a'.repeat(30));
  });

  it('rejects invalid lengths, leading/trailing hyphens, and disallowed characters', () => {
    expect(() => usernameSchema.parse('ab')).toThrow();
    expect(() => usernameSchema.parse('a'.repeat(31))).toThrow();
    expect(() => usernameSchema.parse('-alice')).toThrow();
    expect(() => usernameSchema.parse('alice-')).toThrow();
    expect(() => usernameSchema.parse('alice_bob')).toThrow();
    expect(() => usernameSchema.parse('alice.bob')).toThrow();
  });

  it('rejects all reserved top-level routes and framework names case-insensitively', () => {
    const requiredReserved = [
      'login',
      'signup',
      'forgot-password',
      'reset-password',
      'auth',
      'onboarding',
      'dashboard',
      'settings',
      'api',
      'writing',
      'projects',
      'robots',
      'sitemap',
    ];

    for (const name of requiredReserved) {
      expect(RESERVED_USERNAMES.has(name)).toBe(true);
      expect(isReservedUsername(name.toUpperCase())).toBe(true);
      expect(() => usernameSchema.parse(name)).toThrow();
      expect(() => usernameSchema.parse(name.toUpperCase())).toThrow();
    }
  });
});
