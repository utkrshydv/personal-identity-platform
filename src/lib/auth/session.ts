import 'server-only';

import type { User } from '@supabase/supabase-js';
import { eq } from 'drizzle-orm';
import { redirect } from 'next/navigation';
import { getDb } from '@/db';
import { profiles, type Profile } from '@/db/schema';
import { createSupabaseServerClient } from './supabase-server';

/**
 * Resolves the verified Supabase user via auth.getUser().
 * Never trusts client-supplied IDs or unverified cookie payloads.
 */
export async function getAuthenticatedUser(): Promise<User | null> {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.getUser();

  if (error || !data.user) {
    return null;
  }

  return data.user;
}

export async function requireAuthenticatedUser(): Promise<User> {
  const user = await getAuthenticatedUser();
  if (!user) {
    redirect('/login');
  }
  return user;
}

export async function getOwnedProfile(userId: string): Promise<Profile | null> {
  const db = getDb();
  const rows = await db
    .select()
    .from(profiles)
    .where(eq(profiles.userId, userId))
    .limit(1);

  return rows[0] ?? null;
}

export async function requireOnboardedUser(): Promise<{
  user: User;
  profile: Profile;
}> {
  const user = await requireAuthenticatedUser();
  const profile = await getOwnedProfile(user.id);

  if (!profile) {
    redirect('/onboarding');
  }

  return { user, profile };
}
