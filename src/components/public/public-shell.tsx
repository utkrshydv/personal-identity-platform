'use client';

import { useEffect, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { Globe, MapPin, Menu, X as CloseIcon } from 'lucide-react';
import {
  GitHubIcon,
  InstagramIcon,
  LinkedInIcon,
  XIcon,
  YouTubeIcon,
} from './brand-icons';
import { GetInTouchControl } from './get-in-touch-control';
import { AvatarPreview } from '@/components/ui/avatar-preview';
import type { SocialLinkPlatform } from '@/db/schema';
import { cn } from '@/lib/utils';

export interface PublicShellProfile {
  username: string;
  displayName: string;
  tagline: string | null;
  bio: string | null;
  location: string | null;
  contactEmail: string | null;
  avatarUrl: string | null;
}

export interface PublicShellSocialLink {
  id: string;
  platform: SocialLinkPlatform;
  url: string;
}

interface PublicShellProps {
  profile: PublicShellProfile;
  socialLinks: PublicShellSocialLink[];
  activeRoute: 'home' | 'projects' | 'writing';
  children: ReactNode;
}

function SocialPlatformIcon({ platform }: { platform: SocialLinkPlatform }) {
  switch (platform) {
    case 'instagram':
      return <InstagramIcon className="h-4 w-4" />;
    case 'x':
      return <XIcon className="h-3.5 w-3.5" />;
    case 'github':
      return <GitHubIcon className="h-4 w-4" />;
    case 'youtube':
      return <YouTubeIcon className="h-4 w-4" />;
    case 'linkedin':
      return <LinkedInIcon className="h-4 w-4" />;
    case 'website':
      return <Globe className="h-4 w-4" aria-hidden="true" />;
  }
}

const PLATFORM_LABELS: Record<SocialLinkPlatform, string> = {
  instagram: 'Instagram',
  x: 'X',
  github: 'GitHub',
  youtube: 'YouTube',
  linkedin: 'LinkedIn',
  website: 'Personal website',
};

function SidebarContent({
  profile,
  socialLinks,
  activeRoute,
  onNavigate,
}: {
  profile: PublicShellProfile;
  socialLinks: PublicShellSocialLink[];
  activeRoute: 'home' | 'projects' | 'writing';
  onNavigate?: () => void;
}) {
  return (
    <div className="flex h-full flex-col justify-between gap-6">
      <div className="space-y-5">
        <Link
          href="/"
          onClick={onNavigate}
          className="text-sidebar-muted hover:text-sidebar-text inline-block text-xs font-medium tracking-wide uppercase"
        >
          <span className="text-accent-on-dark" aria-hidden="true">
            {'// '}
          </span>
          readmythoughts.in
        </Link>

        <AvatarPreview
          src={profile.avatarUrl}
          displayName={profile.displayName}
          size={140}
          className="border-sidebar-border"
        />

        <div>
          <p className="text-sidebar-text text-lg font-semibold">
            {profile.displayName}
          </p>
          <p className="text-sidebar-muted text-sm">@{profile.username}</p>
          {profile.tagline ? (
            <p className="text-sidebar-muted mt-1.5 text-sm">
              {profile.tagline}
            </p>
          ) : null}
        </div>

        {profile.bio ? (
          <p className="text-sidebar-muted text-sm leading-relaxed">
            {profile.bio}
          </p>
        ) : null}

        {profile.location ? (
          <p className="text-sidebar-muted flex items-center gap-1.5 text-xs">
            <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{profile.location}</span>
          </p>
        ) : null}

        {socialLinks.length > 0 ? (
          <div className="flex flex-wrap items-center gap-2">
            {socialLinks.map((link) => (
              <a
                key={link.id}
                href={link.url}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={PLATFORM_LABELS[link.platform]}
                className="border-sidebar-border text-sidebar-muted hover:border-sidebar-muted/50 hover:text-sidebar-text flex h-9 w-9 items-center justify-center rounded-[var(--radius-control)] border transition-colors duration-150"
              >
                <SocialPlatformIcon platform={link.platform} />
              </a>
            ))}
          </div>
        ) : null}

        <div className="border-sidebar-border border-t pt-4">
          <nav aria-label="Profile navigation" className="space-y-1">
            <Link
              href={`/${profile.username}`}
              onClick={onNavigate}
              className={cn(
                'block rounded-[var(--radius-control)] px-3 py-2 text-sm font-medium transition-colors duration-150',
                activeRoute === 'home'
                  ? 'bg-sidebar-active text-sidebar-text'
                  : 'text-sidebar-muted hover:bg-sidebar-active/60 hover:text-sidebar-text'
              )}
            >
              Home
            </Link>
            <Link
              href={`/${profile.username}/writing`}
              onClick={onNavigate}
              className={cn(
                'block rounded-[var(--radius-control)] px-3 py-2 text-sm font-medium transition-colors duration-150',
                activeRoute === 'writing'
                  ? 'bg-sidebar-active text-sidebar-text'
                  : 'text-sidebar-muted hover:bg-sidebar-active/60 hover:text-sidebar-text'
              )}
            >
              Thoughts
            </Link>
            <Link
              href={`/${profile.username}/projects`}
              onClick={onNavigate}
              className={cn(
                'block rounded-[var(--radius-control)] px-3 py-2 text-sm font-medium transition-colors duration-150',
                activeRoute === 'projects'
                  ? 'bg-sidebar-active text-sidebar-text'
                  : 'text-sidebar-muted hover:bg-sidebar-active/60 hover:text-sidebar-text'
              )}
            >
              Projects
            </Link>
            {profile.contactEmail ? (
              <GetInTouchControl
                email={profile.contactEmail}
                onAction={onNavigate}
              />
            ) : null}
          </nav>
        </div>
      </div>
    </div>
  );
}

export function PublicShell({
  profile,
  socialLinks,
  activeRoute,
  children,
}: PublicShellProps) {
  const [drawerOpen, setDrawerOpen] = useState(false);

  useEffect(() => {
    if (!drawerOpen) {
      return;
    }

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setDrawerOpen(false);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [drawerOpen]);

  return (
    <div className="bg-background flex min-h-screen flex-col md:flex-row">
      {/* Mobile compact header */}
      <header className="border-sidebar-border bg-sidebar text-sidebar-text flex items-center justify-between border-b px-4 py-3 md:hidden">
        <Link
          href={`/${profile.username}`}
          className="text-sidebar-muted text-xs font-medium tracking-wide uppercase"
        >
          <span className="text-accent-on-dark" aria-hidden="true">
            {'// '}
          </span>
          readmythoughts.in
        </Link>
        <button
          type="button"
          onClick={() => setDrawerOpen(true)}
          aria-label="Open navigation menu"
          aria-expanded={drawerOpen}
          className="text-sidebar-text hover:bg-sidebar-active flex h-11 w-11 cursor-pointer items-center justify-center rounded-[var(--radius-control)]"
        >
          <Menu className="h-5 w-5" aria-hidden="true" />
        </button>
      </header>

      {/* Mobile slide-over drawer */}
      {drawerOpen ? (
        <div
          className="fixed inset-0 z-50 flex md:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Profile navigation drawer"
        >
          <div
            className="fixed inset-0 bg-black/50"
            onClick={() => setDrawerOpen(false)}
          />
          <aside className="bg-sidebar text-sidebar-text relative z-10 flex h-full w-72 max-w-[85vw] flex-col overflow-y-auto p-6">
            <div className="mb-4 flex justify-end">
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                aria-label="Close navigation menu"
                className="text-sidebar-muted hover:bg-sidebar-active hover:text-sidebar-text flex h-11 w-11 cursor-pointer items-center justify-center rounded-[var(--radius-control)]"
              >
                <CloseIcon className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>
            <SidebarContent
              profile={profile}
              socialLinks={socialLinks}
              activeRoute={activeRoute}
              onNavigate={() => setDrawerOpen(false)}
            />
          </aside>
        </div>
      ) : null}

      {/* Tablet (240px) & Desktop (300px) persistent sidebar */}
      <aside className="md:border-sidebar-border md:bg-sidebar md:text-sidebar-text hidden md:flex md:w-[240px] md:shrink-0 md:flex-col md:border-r md:p-6 lg:w-[300px] lg:p-7">
        <div className="sticky top-7">
          <SidebarContent
            profile={profile}
            socialLinks={socialLinks}
            activeRoute={activeRoute}
          />
        </div>
      </aside>

      {/* Main content */}
      <main className="min-w-0 flex-1 px-5 py-8 md:px-10 md:py-12">
        <div className="mx-auto max-w-[1200px] space-y-12 md:space-y-16">
          {children}
        </div>
      </main>
    </div>
  );
}
