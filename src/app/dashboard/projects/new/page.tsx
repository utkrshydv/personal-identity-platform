import { ProjectForm } from '@/features/projects/project-form';
import { requireOnboardedUser } from '@/lib/auth/session';

export default async function NewProjectPage() {
  const { user } = await requireOnboardedUser();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-text font-serif text-2xl font-semibold">
          New project
        </h1>
        <p className="text-text-secondary mt-1 text-sm">
          Add a project to your portfolio and projects archive.
        </p>
      </div>

      <ProjectForm userId={user.id} />
    </div>
  );
}
