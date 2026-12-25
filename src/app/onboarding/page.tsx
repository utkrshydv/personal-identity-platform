import { redirect } from 'next/navigation';
import { AuthCard } from '@/components/auth/auth-card';
import { OnboardingForm } from '@/features/onboarding/onboarding-form';
import { getOwnedProfile, requireAuthenticatedUser } from '@/lib/auth/session';

export const dynamic = 'force-dynamic';

export default async function OnboardingPage() {
  const user = await requireAuthenticatedUser();
  const existingProfile = await getOwnedProfile(user.id);

  if (existingProfile) {
    redirect('/dashboard');
  }

  return (
    <AuthCard
      title="Claim your username"
      description="Set up your ReadMyThoughts profile. Your page stays private until you choose to publish it."
    >
      <OnboardingForm />
    </AuthCard>
  );
}
