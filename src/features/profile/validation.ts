import { z } from 'zod';
import { usernameSchema } from '@/lib/auth/username';

function optionalTrimmedString(max: number, label: string) {
  return z
    .string()
    .trim()
    .max(max, `${label} must be at most ${max} characters.`)
    .transform((val) => (val.length === 0 ? null : val));
}

export const optionalContactEmailSchema = z
  .string()
  .trim()
  .max(254, 'Contact email must be at most 254 characters.')
  .transform((val) => (val.length === 0 ? null : val.toLowerCase()))
  .refine((val) => val === null || z.string().email().safeParse(val).success, {
    message: 'Enter a valid contact email address.',
  });

export const updateProfileSchema = z.object({
  username: usernameSchema.optional(),
  displayName: z
    .string()
    .trim()
    .min(1, 'Display name is required.')
    .max(80, 'Display name must be at most 80 characters.'),
  greeting: optionalTrimmedString(120, 'Greeting').optional(),
  tagline: optionalTrimmedString(100, 'Tagline'),
  bio: optionalTrimmedString(600, 'Bio'),
  location: optionalTrimmedString(100, 'Location'),
  contactEmail: optionalContactEmailSchema,
  avatarMediaId: z.string().uuid('Invalid avatar reference.').nullable(),
});

export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;

export const setPublicationSchema = z.object({
  isPublished: z.boolean(),
});
