import Image from 'next/image';
import Link from 'next/link';
import { ArrowUpRight, ExternalLink } from 'lucide-react';
import { GitHubIcon } from './brand-icons';
import type { PublishedProjectView } from '@/features/public/queries';

export function ProjectCard({ project }: { project: PublishedProjectView }) {
  return (
    <article className="border-border bg-surface flex flex-col overflow-hidden rounded-[var(--radius-card)] border shadow-[var(--shadow-subtle)] md:flex-row">
      <div className="bg-background relative aspect-[16/10] w-full shrink-0 md:aspect-auto md:min-h-[210px] md:w-[40%]">
        {project.coverUrl ? (
          <Image
            src={project.coverUrl}
            alt={`Cover image for ${project.title}`}
            fill
            sizes="(max-width: 768px) 100vw, 40vw"
            className="object-cover"
          />
        ) : null}
      </div>

      <div className="flex flex-1 flex-col justify-between gap-4 p-6">
        <div>
          <h3 className="text-text text-lg font-semibold">{project.title}</h3>
          <p className="text-text-secondary mt-2 text-sm leading-relaxed">
            {project.description}
          </p>
        </div>

        {project.githubUrl || project.demoUrl ? (
          <div className="flex flex-wrap items-center gap-4 pt-1 text-sm font-medium">
            {project.githubUrl ? (
              <a
                href={project.githubUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-text-secondary hover:text-accent inline-flex items-center gap-1.5"
              >
                <GitHubIcon className="h-4 w-4" />
                <span>Source</span>
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            ) : null}
            {project.demoUrl ? (
              <a
                href={project.demoUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-text-secondary hover:text-accent inline-flex items-center gap-1.5"
              >
                <ExternalLink className="h-4 w-4" aria-hidden="true" />
                <span>Live demo</span>
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            ) : null}
          </div>
        ) : null}
      </div>
    </article>
  );
}

export function FeaturedProjectsSection({
  username,
  projects,
}: {
  username: string;
  projects: PublishedProjectView[];
}) {
  if (projects.length === 0) {
    return null;
  }

  return (
    <section aria-labelledby="featured-projects-heading" className="space-y-6">
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <h2
          id="featured-projects-heading"
          className="text-text text-2xl font-bold tracking-tight"
        >
          Featured Projects
        </h2>
        <Link
          href={`/${username}/projects`}
          className="text-accent text-sm font-medium hover:underline"
        >
          View all projects
        </Link>
      </div>

      <div className="space-y-5">
        {projects.map((project) => (
          <ProjectCard key={project.id} project={project} />
        ))}
      </div>
    </section>
  );
}
