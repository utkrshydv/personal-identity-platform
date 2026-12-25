import { notFound } from 'next/navigation';
import { getDb } from '@/db';
import { getMediaPublicUrl } from '@/features/media/constants';
import { ProjectForm } from '@/features/projects/project-form';
import { getOwnedProject } from '@/features/projects/service';
import { requireOnboardedUser } from '@/lib/auth/session';

export default async function EditProjectPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { user } = await requireOnboardedUser();
  const row = await getOwnedProject(getDb(), user.id, id);

  if (!row) {
    notFound();
  }

  const { project, coverObjectPath } = row;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-text font-serif text-2xl font-semibold">
          Edit project
        </h1>
        <p className="text-text-secondary mt-1 text-sm">
          Update your project details, cover image, or featured status.
        </p>
      </div>

      <ProjectForm
        userId={user.id}
        initialProject={{
          id: project.id,
          title: project.title,
          description: project.description,
          coverMediaId: project.coverMediaId,
          coverUrl: coverObjectPath ? getMediaPublicUrl(coverObjectPath) : null,
          githubUrl: project.githubUrl,
          demoUrl: project.demoUrl,
          isFeatured: project.isFeatured,
          position: project.position,
        }}
      />
    </div>
  );
}
