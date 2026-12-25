import { getDb } from '@/db';
import { AppearanceForm } from '@/features/appearance/appearance-form';
import { listOwnedSections } from '@/features/appearance/service';
import { requireOnboardedUser } from '@/lib/auth/session';

export default async function DashboardAppearancePage() {
  const { user } = await requireOnboardedUser();
  const sections = await listOwnedSections(getDb(), user.id);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-text font-serif text-2xl font-semibold">
          Appearance
        </h1>
        <p className="text-text-secondary mt-1 text-sm">
          Control which sections appear on your homepage and in what order.
        </p>
      </div>

      <AppearanceForm
        initialSections={sections.map((s) => ({
          sectionType: s.sectionType,
          isVisible: s.isVisible,
        }))}
      />
    </div>
  );
}
