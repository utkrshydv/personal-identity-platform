import type { Metadata } from 'next';
import { ProjectCard } from '@/components/public/projects-section';
import { PublicShell } from '@/components/public/public-shell';
import { getDb } from '@/db';
import {
  getPublishedProfile,
  getPublishedProfileForMetadata,
  listPublishedProjects,
  listPublishedSocialLinks,
} from '@/features/public/queries';
import { buildProjectsArchiveMetadata } from '@/lib/seo/metadata';

export const dynamic = 'force-dynamic';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ username: string }>;
}): Promise<Metadata> {
  const { username } = await params;
  const found = await getPublishedProfileForMetadata(username);
  if (!found) {
    return { title: 'Profile not found — ReadMyThoughts' };
  }
  return buildProjectsArchiveMetadata({
    username: found.profile.username,
    displayName: found.profile.displayName,
  });
}

export default async function PublicProjectsArchivePage({
  params,
}: {
  params: Promise<{ username: string }>;
}) {
  const { username } = await params;
  const { profile, avatarUrl } = await getPublishedProfile(
    username,
    '/projects'
  );
  const db = getDb();

  const [links, allProjects] = await Promise.all([
    listPublishedSocialLinks(db, profile.userId),
    listPublishedProjects(db, profile.userId),
  ]);

  return (
    <PublicShell
      profile={{
        username: profile.username,
        displayName: profile.displayName,
        tagline: profile.tagline,
        bio: profile.bio,
        location: profile.location,
        contactEmail: profile.contactEmail,
        avatarUrl,
      }}
      socialLinks={links.map((l) => ({
        id: l.id,
        platform: l.platform,
        url: l.url,
      }))}
      activeRoute="projects"
    >
      <section aria-labelledby="projects-archive-heading" className="space-y-6">
        <div>
          <h1
            id="projects-archive-heading"
            className="text-text font-serif text-3xl font-semibold tracking-tight"
          >
            Projects
          </h1>
          <p className="text-text-secondary mt-1.5 text-sm">
            All projects by {profile.displayName}.
          </p>
        </div>

        {allProjects.length === 0 ? (
          <div className="border-border bg-surface text-text-secondary rounded-[var(--radius-card)] border p-8 text-sm">
            No projects have been added yet.
          </div>
        ) : (
          <div className="space-y-5">
            {allProjects.map((project) => (
              <ProjectCard key={project.id} project={project} />
            ))}
          </div>
        )}
      </section>
    </PublicShell>
  );
}
