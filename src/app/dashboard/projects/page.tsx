import Image from 'next/image';
import Link from 'next/link';
import { buttonVariants } from '@/components/ui/button';
import { getDb } from '@/db';
import { getMediaPublicUrl } from '@/features/media/constants';
import { ProjectDeleteButton } from '@/features/projects/project-delete-button';
import { listOwnedProjects } from '@/features/projects/service';
import { requireOnboardedUser } from '@/lib/auth/session';

export default async function DashboardProjectsPage() {
  const { user } = await requireOnboardedUser();
  const rows = await listOwnedProjects(getDb(), user.id);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-text font-serif text-2xl font-semibold">
            Projects
          </h1>
          <p className="text-text-secondary mt-1 text-sm">
            Manage your projects and choose which ones are featured on your
            homepage.
          </p>
        </div>
        <Link
          href="/dashboard/projects/new"
          className={buttonVariants({ variant: 'primary' })}
        >
          New project
        </Link>
      </div>

      {rows.length === 0 ? (
        <section className="border-border bg-surface rounded-[var(--radius-card)] border p-8 text-center shadow-[var(--shadow-subtle)]">
          <p className="text-text-secondary text-sm">
            You haven&apos;t added any projects yet.
          </p>
          <div className="mt-4">
            <Link
              href="/dashboard/projects/new"
              className={buttonVariants({ variant: 'secondary', size: 'sm' })}
            >
              Add your first project
            </Link>
          </div>
        </section>
      ) : (
        <ul className="space-y-4">
          {rows.map(({ project, coverObjectPath }) => {
            const coverUrl = coverObjectPath
              ? getMediaPublicUrl(coverObjectPath)
              : null;

            return (
              <li
                key={project.id}
                className="border-border bg-surface flex flex-wrap items-center justify-between gap-4 rounded-[var(--radius-card)] border p-4 shadow-[var(--shadow-subtle)]"
              >
                <div className="flex min-w-0 flex-1 items-center gap-4">
                  <div className="border-border bg-background relative h-16 w-24 shrink-0 overflow-hidden rounded-[var(--radius-control)] border">
                    {coverUrl ? (
                      <Image
                        src={coverUrl}
                        alt={project.title}
                        fill
                        className="object-cover"
                      />
                    ) : null}
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-text truncate font-semibold">
                        {project.title}
                      </p>
                      {project.isFeatured ? (
                        <span className="border-accent/30 bg-accent-soft text-accent rounded-[var(--radius-pill)] border px-2 py-0.5 text-[11px] font-medium">
                          Featured
                        </span>
                      ) : null}
                    </div>
                    <p className="text-text-muted mt-0.5 text-xs">
                      Order: {project.position}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <Link
                    href={`/dashboard/projects/${project.id}/edit`}
                    className={buttonVariants({
                      variant: 'secondary',
                      size: 'sm',
                    })}
                  >
                    Edit
                  </Link>
                  <ProjectDeleteButton projectId={project.id} />
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
