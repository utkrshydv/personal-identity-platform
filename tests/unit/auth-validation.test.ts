import { describe, expect, it } from 'vitest';
import {
  onboardingSchema,
  resetPasswordSchema,
  sanitizeNextPath,
} from '@/lib/auth/validation';

describe('auth and onboarding validation', () => {
  it('validates onboarding input and normalizes username', () => {
    const parsed = onboardingSchema.parse({
      username: 'Utkarsh-01',
      displayName: '  Utkarsh  ',
    });

    expect(parsed.username).toBe('utkarsh-01');
    expect(parsed.displayName).toBe('Utkarsh');
    expect(() =>
      onboardingSchema.parse({ username: 'dashboard', displayName: 'Test' })
    ).toThrow();
    expect(() =>
      onboardingSchema.parse({ username: 'utkarsh', displayName: '   ' })
    ).toThrow();
  });

  it('validates matching passwords on reset', () => {
    expect(() =>
      resetPasswordSchema.parse({
        password: 'password123',
        confirmPassword: 'different123',
      })
    ).toThrow();

    expect(
      resetPasswordSchema.parse({
        password: 'password123',
        confirmPassword: 'password123',
      }).password
    ).toBe('password123');
  });

  it('sanitizes callback next paths to prevent open redirects', () => {
    expect(sanitizeNextPath('/reset-password')).toBe('/reset-password');
    expect(sanitizeNextPath('https://evil.example/phish')).toBe('/dashboard');
    expect(sanitizeNextPath('//evil.example')).toBe('/dashboard');
    expect(sanitizeNextPath(null)).toBe('/dashboard');
  });
});
