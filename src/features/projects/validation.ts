import { z } from 'zod';
import { httpUrlSchema } from '@/features/social/validation';

function optionalHttpUrlSchema() {
  return z
    .string()
    .trim()
    .transform((val) => (val.length === 0 ? null : val))
    .refine((val) => val === null || httpUrlSchema.safeParse(val).success, {
      message: 'Enter a valid http:// or https:// URL.',
    });
}

export const saveProjectSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, 'Project title is required.')
    .max(120, 'Project title must be at most 120 characters.'),
  description: z
    .string()
    .trim()
    .min(1, 'Project description is required.')
    .max(500, 'Project description must be at most 500 characters.'),
  coverMediaId: z.string().uuid('A cover image is required.'),
  githubUrl: optionalHttpUrlSchema(),
  demoUrl: optionalHttpUrlSchema(),
  isFeatured: z.boolean(),
  position: z.number().int().min(0).max(1000),
});

export type SaveProjectInput = z.infer<typeof saveProjectSchema>;
