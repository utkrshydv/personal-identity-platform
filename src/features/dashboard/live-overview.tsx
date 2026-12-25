'use client';

import { useActionState, useState, useTransition } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowDown,
  ArrowUp,
  ArrowUpRight,
  Calendar,
  Clock,
  Eye,
  EyeOff,
  Globe,
  GripVertical,
  MapPin,
  Pencil,
  Plus,
  X as CloseIcon,
} from 'lucide-react';
import {
  GitHubIcon,
  InstagramIcon,
  LinkedInIcon,
  XIcon,
  YouTubeIcon,
} from '@/components/public/brand-icons';
import { GetInTouchControl } from '@/components/public/get-in-touch-control';
import { AvatarPreview } from '@/components/ui/avatar-preview';
import { Button, buttonVariants } from '@/components/ui/button';
import { FormError } from '@/components/ui/form-error';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import type {
  PostStatus,
  SectionType,
  SocialLinkPlatform,
  SocialPostPlatform,
} from '@/db/schema';
import { saveAppearanceAction } from '@/features/appearance/actions';
import { uploadMediaFile } from '@/features/media/upload-client';
import {
  togglePublicationAction,
  updateProfileAction,
  type ProfileActionState,
} from '@/features/profile/actions';
import { reorderProjectsAction } from '@/features/projects/actions';
import {
  reorderSocialPostsAction,
  saveSocialLinksAction,
} from '@/features/social/actions';
import { SOCIAL_LINK_PLATFORMS } from '@/features/social/validation';

export interface LiveOverviewProps {
  userId: string;
  profile: {
    username: string;
    displayName: string;
    greeting: string | null;
    tagline: string | null;
    bio: string | null;
    location: string | null;
    contactEmail: string | null;
    avatarMediaId: string | null;
    avatarUrl: string | null;
    isPublished: boolean;
    isUsernameLocked: boolean;
  };
  sections: Array<{
    sectionType: SectionType;
    position: number;
    isVisible: boolean;
  }>;
  socialLinks: Array<{
    id: string;
    platform: SocialLinkPlatform;
    url: string;
  }>;
  socialPosts: Array<{
    id: string;
    platform: SocialPostPlatform;
    postUrl: string;
    imageUrl: string | null;
    preview: Record<string, unknown>;
  }>;
  projects: Array<{
    id: string;
    title: string;
    description: string;
    coverUrl: string | null;
    githubUrl: string | null;
    demoUrl: string | null;
    isFeatured: boolean;
  }>;
  posts: Array<{
    id: string;
    title: string;
    slug: string;
    status: PostStatus;
    coverUrl: string | null;
    publishedAt: Date;
    readingTimeMinutes: number;
    excerpt: string;
  }>;
}

type ActiveEditor = 'profile' | 'links' | null;

const INITIAL_PROFILE_STATE: ProfileActionState = { status: 'idle' };

function LinkIcon({ platform }: { platform: SocialLinkPlatform }) {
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

function SectionControlBar({
  title,
  isVisible,
  isFirst,
  isLast,
  saving,
  onToggleVisible,
  onMoveUp,
  onMoveDown,
  rightAction,
}: {
  title: string;
  isVisible: boolean;
  isFirst: boolean;
  isLast: boolean;
  saving: boolean;
  onToggleVisible: () => void;
  onMoveUp: () => void;
  onMoveDown: () => void;
  rightAction?: React.ReactNode;
}) {
  return (
    <div className="border-border/80 bg-surface/90 mb-3 flex flex-wrap items-center justify-between gap-2 rounded-[var(--radius-control)] border px-3 py-1.5 text-xs">
      <div className="flex items-center gap-2">
        <GripVertical
          className="text-text-muted h-4 w-4 cursor-grab active:cursor-grabbing"
          aria-hidden="true"
        />
        <span className="text-text font-semibold">{title}</span>
        {!isVisible ? (
          <span className="border-border bg-background text-text-muted rounded-[var(--radius-pill)] border px-2 py-0.5 text-[11px]">
            Hidden on public page
          </span>
        ) : null}
      </div>

      <div className="flex flex-wrap items-center gap-1.5">
        {rightAction}
        <button
          type="button"
          disabled={saving}
          onClick={onToggleVisible}
          title={isVisible ? 'Hide section' : 'Show section'}
          className="border-border bg-background text-text-secondary hover:text-text inline-flex h-7 cursor-pointer items-center gap-1 rounded border px-2 disabled:opacity-50"
        >
          {isVisible ? (
            <>
              <Eye className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Visible</span>
            </>
          ) : (
            <>
              <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Hidden</span>
            </>
          )}
        </button>
        <button
          type="button"
          disabled={saving || isFirst}
          onClick={onMoveUp}
          aria-label={`Move ${title} up`}
          className="border-border bg-background text-text-secondary hover:text-text inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded border disabled:opacity-40"
        >
          <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
        <button
          type="button"
          disabled={saving || isLast}
          onClick={onMoveDown}
          aria-label={`Move ${title} down`}
          className="border-border bg-background text-text-secondary hover:text-text inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded border disabled:opacity-40"
        >
          <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}

export function LiveOverview({
  userId,
  profile,
  sections: initialSections,
  socialLinks,
  socialPosts: initialSocialPosts,
  projects,
  posts,
}: LiveOverviewProps) {
  const router = useRouter();
  const [activeEditor, setActiveEditor] = useState<ActiveEditor>(null);
  const [sections, setSections] = useState(initialSections);
  const [socialPosts, setSocialPosts] = useState(initialSocialPosts);
  const [featuredProjects, setFeaturedProjects] = useState(() =>
    projects.filter((p) => p.isFeatured)
  );
  const [draggedSectionIdx, setDraggedSectionIdx] = useState<number | null>(
    null
  );
  const [draggedSocialIdx, setDraggedSocialIdx] = useState<number | null>(null);
  const [draggedProjectIdx, setDraggedProjectIdx] = useState<number | null>(
    null
  );
  const [savingSections, startSavingSections] = useTransition();

  const [pubState, pubAction, pubPending] = useActionState(
    togglePublicationAction,
    INITIAL_PROFILE_STATE
  );
  const [profileState, profileAction, profilePending] = useActionState(
    async (prev: ProfileActionState, fd: FormData) => {
      const res = await updateProfileAction(prev, fd);
      if (res.status === 'success') {
        setActiveEditor(null);
        router.refresh();
      }
      return res;
    },
    INITIAL_PROFILE_STATE
  );

  const [linkState, linkAction, linkPending] = useActionState(
    async (prev: { ok: boolean; message: string }, fd: FormData) => {
      const res = await saveSocialLinksAction(prev, fd);
      if (res.ok) {
        setActiveEditor(null);
        router.refresh();
      }
      return res;
    },
    { ok: true, message: '' }
  );

  const [avatarMediaId, setAvatarMediaId] = useState(
    profile.avatarMediaId ?? ''
  );
  const [avatarUrl, setAvatarUrl] = useState<string | null>(profile.avatarUrl);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [editingHeading, setEditingHeading] = useState(false);
  const defaultGreeting = `Hey, I'm ${profile.displayName}`;
  const [headingText, setHeadingText] = useState(
    profile.greeting ?? defaultGreeting
  );
  const [savingHeading, startSavingHeading] = useTransition();

  async function persistSections(nextSections: typeof sections) {
    setSections(nextSections);
    startSavingSections(async () => {
      const fd = new FormData();
      fd.set(
        'sectionsJson',
        JSON.stringify(
          nextSections.map((s) => ({
            sectionType: s.sectionType,
            isVisible: s.isVisible,
          }))
        )
      );
      await saveAppearanceAction({ status: 'idle' }, fd);
      router.refresh();
    });
  }

  function handleMoveSection(index: number, delta: -1 | 1) {
    const target = index + delta;
    if (target < 0 || target >= sections.length) {
      return;
    }
    const next = [...sections];
    const currentItem = next[index]!;
    next[index] = next[target]!;
    next[target] = currentItem;
    void persistSections(next);
  }

  function handleToggleSection(index: number) {
    const next = sections.map((item, i) =>
      i === index ? { ...item, isVisible: !item.isVisible } : item
    );
    void persistSections(next);
  }

  function handleSaveHeading(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = headingText.trim();
    startSavingHeading(async () => {
      const fd = new FormData();
      fd.set('displayName', profile.displayName);
      fd.set('greeting', trimmed);
      fd.set('tagline', profile.tagline ?? '');
      fd.set('bio', profile.bio ?? '');
      fd.set('location', profile.location ?? '');
      fd.set('contactEmail', profile.contactEmail ?? '');
      fd.set('avatarMediaId', avatarMediaId);
      const res = await updateProfileAction(INITIAL_PROFILE_STATE, fd);
      if (res.status === 'success') {
        setEditingHeading(false);
        router.refresh();
      }
    });
  }

  async function handleAvatarChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) {
      return;
    }
    setUploadingAvatar(true);
    try {
      const res = await uploadMediaFile(file, userId, 'avatars');
      if (res.ok) {
        setAvatarMediaId(res.mediaId);
        setAvatarUrl(res.publicUrl);
      }
    } finally {
      setUploadingAvatar(false);
    }
  }

  const linkMap = new Map(socialLinks.map((l) => [l.platform, l.url]));

  function reorderList<T>(list: T[], from: number, to: number): T[] {
    const next = [...list];
    const [moved] = next.splice(from, 1);
    if (moved !== undefined) {
      next.splice(to, 0, moved);
    }
    return next;
  }

  function handleSectionDrop(targetIdx: number) {
    if (draggedSectionIdx === null || draggedSectionIdx === targetIdx) {
      setDraggedSectionIdx(null);
      return;
    }
    const next = reorderList(sections, draggedSectionIdx, targetIdx);
    setDraggedSectionIdx(null);
    void persistSections(next);
  }

  function handleSocialDrop(targetIdx: number) {
    if (draggedSocialIdx === null || draggedSocialIdx === targetIdx) {
      setDraggedSocialIdx(null);
      return;
    }
    const next = reorderList(socialPosts, draggedSocialIdx, targetIdx);
    setSocialPosts(next);
    setDraggedSocialIdx(null);
    startSavingSections(async () => {
      await reorderSocialPostsAction(next.map((item) => item.id));
      router.refresh();
    });
  }

  function handleProjectDrop(targetIdx: number) {
    if (draggedProjectIdx === null || draggedProjectIdx === targetIdx) {
      setDraggedProjectIdx(null);
      return;
    }
    const next = reorderList(featuredProjects, draggedProjectIdx, targetIdx);
    setFeaturedProjects(next);
    setDraggedProjectIdx(null);
    startSavingSections(async () => {
      const nonFeaturedIds = projects
        .filter((p) => !p.isFeatured)
        .map((p) => p.id);
      await reorderProjectsAction([
        ...next.map((item) => item.id),
        ...nonFeaturedIds,
      ]);
      router.refresh();
    });
  }

  return (
    <div className="space-y-5">
      {/* Top toolbar */}
      <div className="border-border bg-surface flex flex-wrap items-center justify-between gap-4 rounded-[var(--radius-card)] border px-5 py-4 shadow-[var(--shadow-subtle)]">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-text font-serif text-xl font-semibold">
              Live Overview
            </h1>
            <span
              className={
                profile.isPublished
                  ? 'border-accent/30 bg-accent-soft text-accent rounded-[var(--radius-pill)] border px-2.5 py-0.5 text-xs font-medium'
                  : 'border-border bg-background text-text-secondary rounded-[var(--radius-pill)] border px-2.5 py-0.5 text-xs font-medium'
              }
            >
              {profile.isPublished ? 'Published' : 'Draft (private)'}
            </span>
          </div>
          <p className="text-text-secondary mt-0.5 text-xs">
            Previewing your full page. Click any section&apos;s edit controls to
            update it live.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {profile.isPublished ? (
            <Link
              href={`/${profile.username}`}
              target="_blank"
              className={buttonVariants({ variant: 'secondary', size: 'sm' })}
            >
              <span>View public page</span>
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          ) : null}

          <form action={pubAction}>
            <input
              type="hidden"
              name="isPublished"
              value={profile.isPublished ? 'false' : 'true'}
            />
            <Button
              type="submit"
              variant={profile.isPublished ? 'secondary' : 'primary'}
              size="sm"
              disabled={pubPending}
            >
              {pubPending
                ? 'Updating...'
                : profile.isPublished
                  ? 'Unpublish'
                  : 'Publish page'}
            </Button>
          </form>
        </div>
      </div>

      {pubState.status === 'error' ? (
        <FormError message={pubState.message} />
      ) : null}

      {/* Inline Editor Drawer / Panel */}
      {activeEditor === 'profile' ? (
        <section className="border-accent/40 bg-surface rounded-[var(--radius-card)] border p-6 shadow-[var(--shadow-subtle)]">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-text text-base font-semibold">
              Edit profile &amp; introduction
            </h2>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setActiveEditor(null)}
            >
              <CloseIcon className="h-4 w-4" aria-hidden="true" />
              <span>Close</span>
            </Button>
          </div>

          <form action={profileAction} className="space-y-4">
            <input type="hidden" name="avatarMediaId" value={avatarMediaId} />
            {profileState.status === 'error' ? (
              <FormError message={profileState.message} />
            ) : null}

            <div className="flex flex-wrap items-center gap-4">
              <AvatarPreview
                src={avatarUrl}
                displayName={profile.displayName}
                size={64}
              />
              <div className="flex flex-wrap items-center gap-2">
                <label className="border-border bg-background text-text hover:bg-surface inline-flex cursor-pointer items-center rounded-[var(--radius-control)] border px-3 py-1.5 text-xs font-medium">
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handleAvatarChange}
                    className="sr-only"
                  />
                  {uploadingAvatar ? 'Uploading...' : 'Change avatar'}
                </label>
                {avatarUrl ? (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      setAvatarMediaId('');
                      setAvatarUrl(null);
                    }}
                  >
                    Remove
                  </Button>
                ) : null}
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1">
                <Label htmlFor="inline-display-name">Display name</Label>
                <Input
                  id="inline-display-name"
                  name="displayName"
                  defaultValue={profile.displayName}
                  required
                  maxLength={80}
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="inline-username">Username</Label>
                <Input
                  id="inline-username"
                  name="username"
                  defaultValue={profile.username}
                  disabled={profile.isUsernameLocked}
                  maxLength={30}
                />
              </div>
            </div>

            <div className="space-y-1">
              <Label htmlFor="inline-greeting">Hero greeting (optional)</Label>
              <Input
                id="inline-greeting"
                name="greeting"
                defaultValue={profile.greeting ?? ''}
                placeholder={defaultGreeting}
                maxLength={120}
              />
            </div>

            <div className="space-y-1">
              <Label htmlFor="inline-tagline">Tagline</Label>
              <Input
                id="inline-tagline"
                name="tagline"
                defaultValue={profile.tagline ?? ''}
                maxLength={100}
              />
            </div>

            <div className="space-y-1">
              <Label htmlFor="inline-bio">Bio</Label>
              <Textarea
                id="inline-bio"
                name="bio"
                defaultValue={profile.bio ?? ''}
                maxLength={600}
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1">
                <Label htmlFor="inline-location">Location</Label>
                <Input
                  id="inline-location"
                  name="location"
                  defaultValue={profile.location ?? ''}
                  maxLength={100}
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="inline-email">Public contact email</Label>
                <Input
                  id="inline-email"
                  name="contactEmail"
                  type="email"
                  defaultValue={profile.contactEmail ?? ''}
                  maxLength={254}
                />
              </div>
            </div>

            <div className="flex gap-2">
              <Button
                type="submit"
                size="sm"
                disabled={profilePending || uploadingAvatar}
              >
                {profilePending ? 'Saving...' : 'Save changes'}
              </Button>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => setActiveEditor(null)}
              >
                Cancel
              </Button>
            </div>
          </form>
        </section>
      ) : null}

      {activeEditor === 'links' ? (
        <section className="border-accent/40 bg-surface rounded-[var(--radius-card)] border p-6 shadow-[var(--shadow-subtle)]">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-text text-base font-semibold">
              Edit sidebar social links
            </h2>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setActiveEditor(null)}
            >
              <CloseIcon className="h-4 w-4" aria-hidden="true" />
              <span>Close</span>
            </Button>
          </div>

          <form action={linkAction} className="space-y-4">
            {!linkState.ok && linkState.message ? (
              <FormError message={linkState.message} />
            ) : null}

            <div className="grid gap-3 sm:grid-cols-2">
              {SOCIAL_LINK_PLATFORMS.map((plat) => (
                <div key={plat} className="space-y-1">
                  <Label htmlFor={`inline-link-${plat}`} className="capitalize">
                    {plat}
                  </Label>
                  <Input
                    id={`inline-link-${plat}`}
                    name={`link_${plat}`}
                    type="url"
                    defaultValue={linkMap.get(plat) ?? ''}
                    placeholder="https://..."
                  />
                </div>
              ))}
            </div>

            <div className="flex gap-2">
              <Button type="submit" size="sm" disabled={linkPending}>
                {linkPending ? 'Saving...' : 'Save links'}
              </Button>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => setActiveEditor(null)}
              >
                Cancel
              </Button>
            </div>
          </form>
        </section>
      ) : null}

      {/* Live Preview Canvas matching PublicShell */}
      <div className="border-border bg-background overflow-hidden rounded-[var(--radius-card)] border shadow-[var(--shadow-subtle)]">
        <div className="flex flex-col lg:flex-row">
          {/* Dark Sidebar Preview */}
          <aside className="border-sidebar-border bg-sidebar text-sidebar-text flex flex-col justify-between gap-5 border-b p-6 lg:w-[270px] lg:shrink-0 lg:border-r lg:border-b-0">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-sidebar-muted text-xs font-medium tracking-wide uppercase">
                  <span className="text-accent-on-dark" aria-hidden="true">
                    {'// '}
                  </span>
                  readmythoughts.in
                </span>
                <button
                  type="button"
                  onClick={() => setActiveEditor('profile')}
                  className="border-sidebar-border text-sidebar-muted hover:text-sidebar-text inline-flex cursor-pointer items-center gap-1 rounded-[var(--radius-control)] border px-2 py-1 text-[11px]"
                >
                  <Pencil className="h-3 w-3" aria-hidden="true" />
                  <span>Edit</span>
                </button>
              </div>

              <AvatarPreview
                src={avatarUrl}
                displayName={profile.displayName}
                size={120}
                className="border-sidebar-border"
              />

              <div>
                <p className="text-sidebar-text text-lg font-semibold">
                  {profile.displayName}
                </p>
                <p className="text-sidebar-muted text-xs">
                  @{profile.username}
                </p>
                {profile.tagline ? (
                  <p className="text-sidebar-muted mt-1 text-xs">
                    {profile.tagline}
                  </p>
                ) : null}
              </div>

              {profile.bio ? (
                <p className="text-sidebar-muted text-xs leading-relaxed">
                  {profile.bio}
                </p>
              ) : null}

              {profile.location ? (
                <p className="text-sidebar-muted flex items-center gap-1.5 text-xs">
                  <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>{profile.location}</span>
                </p>
              ) : null}

              <div className="space-y-2 pt-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  {socialLinks.map((link) => (
                    <span
                      key={link.id}
                      className="border-sidebar-border text-sidebar-muted flex h-8 w-8 items-center justify-center rounded-[var(--radius-control)] border"
                    >
                      <LinkIcon platform={link.platform} />
                    </span>
                  ))}
                  <button
                    type="button"
                    onClick={() => setActiveEditor('links')}
                    className="border-sidebar-border text-sidebar-muted hover:text-sidebar-text inline-flex h-8 cursor-pointer items-center gap-1 rounded-[var(--radius-control)] border border-dashed px-2.5 text-[11px]"
                  >
                    <Pencil className="h-3 w-3" aria-hidden="true" />
                    <span>Links</span>
                  </button>
                </div>
              </div>

              <div className="border-sidebar-border space-y-1 border-t pt-3 text-xs">
                <div className="bg-sidebar-active text-sidebar-text rounded-[var(--radius-control)] px-3 py-1.5 font-medium">
                  Home
                </div>
                <div className="text-sidebar-muted px-3 py-1.5">Thoughts</div>
                <div className="text-sidebar-muted px-3 py-1.5">Projects</div>
                {profile.contactEmail ? (
                  <GetInTouchControl email={profile.contactEmail} />
                ) : null}
              </div>
            </div>
          </aside>

          {/* Main Content Preview */}
          <div className="min-w-0 flex-1 space-y-10 p-6 md:p-8">
            {sections.map((section, index) => {
              const isFirst = index === 0;
              const isLast = index === sections.length - 1;
              const dimmed = !section.isVisible ? 'opacity-55' : '';

              if (section.sectionType === 'intro') {
                return (
                  <div
                    key="intro"
                    draggable
                    onDragStart={() => setDraggedSectionIdx(index)}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={() => handleSectionDrop(index)}
                    onDragEnd={() => setDraggedSectionIdx(null)}
                    className={`${dimmed} ${draggedSectionIdx === index ? 'opacity-40' : ''}`}
                  >
                    <SectionControlBar
                      title="Introduction"
                      isVisible={section.isVisible}
                      isFirst={isFirst}
                      isLast={isLast}
                      saving={savingSections}
                      onToggleVisible={() => handleToggleSection(index)}
                      onMoveUp={() => handleMoveSection(index, -1)}
                      onMoveDown={() => handleMoveSection(index, 1)}
                      rightAction={
                        <button
                          type="button"
                          onClick={() => setActiveEditor('profile')}
                          className="border-border bg-background text-text hover:border-accent inline-flex h-7 cursor-pointer items-center gap-1 rounded border px-2"
                        >
                          <Pencil className="h-3 w-3" aria-hidden="true" />
                          <span>Edit intro</span>
                        </button>
                      }
                    />
                    {editingHeading ? (
                      <form
                        onSubmit={handleSaveHeading}
                        className="flex flex-wrap items-center gap-2"
                      >
                        <Input
                          value={headingText}
                          onChange={(e) => setHeadingText(e.target.value)}
                          maxLength={120}
                          placeholder={defaultGreeting}
                          aria-label="Hero greeting"
                          className="max-w-lg font-serif text-2xl font-semibold"
                        />
                        <Button
                          type="submit"
                          size="sm"
                          disabled={savingHeading}
                        >
                          {savingHeading ? 'Saving...' : 'Save'}
                        </Button>
                        <Button
                          type="button"
                          variant="secondary"
                          size="sm"
                          onClick={() => {
                            setHeadingText(profile.greeting ?? defaultGreeting);
                            setEditingHeading(false);
                          }}
                        >
                          Cancel
                        </Button>
                      </form>
                    ) : (
                      <div className="flex flex-wrap items-center gap-2.5">
                        <h2 className="text-text font-serif text-3xl font-semibold tracking-tight">
                          {profile.greeting || defaultGreeting}
                        </h2>
                        <button
                          type="button"
                          onClick={() => {
                            setHeadingText(profile.greeting ?? defaultGreeting);
                            setEditingHeading(true);
                          }}
                          aria-label="Edit hero greeting"
                          className="border-border bg-surface text-text-muted hover:text-text inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded border"
                        >
                          <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    )}
                    {profile.tagline ? (
                      <p className="text-text-secondary mt-2 text-base font-medium">
                        {profile.tagline}
                      </p>
                    ) : null}
                    {profile.bio ? (
                      <p className="text-text-secondary mt-3 max-w-2xl text-sm leading-relaxed">
                        {profile.bio}
                      </p>
                    ) : null}
                  </div>
                );
              }

              if (section.sectionType === 'social_activity') {
                return (
                  <div
                    key="social_activity"
                    draggable
                    onDragStart={() => setDraggedSectionIdx(index)}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={() => handleSectionDrop(index)}
                    onDragEnd={() => setDraggedSectionIdx(null)}
                    className={`${dimmed} ${draggedSectionIdx === index ? 'opacity-40' : ''}`}
                  >
                    <SectionControlBar
                      title="Around the internet"
                      isVisible={section.isVisible}
                      isFirst={isFirst}
                      isLast={isLast}
                      saving={savingSections}
                      onToggleVisible={() => handleToggleSection(index)}
                      onMoveUp={() => handleMoveSection(index, -1)}
                      onMoveDown={() => handleMoveSection(index, 1)}
                      rightAction={
                        <Link
                          href="/dashboard/social"
                          className="border-border bg-background text-text hover:border-accent inline-flex h-7 items-center gap-1 rounded border px-2"
                        >
                          <Pencil className="h-3 w-3" aria-hidden="true" />
                          <span>Manage cards</span>
                        </Link>
                      }
                    />
                    <h2 className="text-text mb-4 text-xl font-bold">
                      Around the internet
                    </h2>
                    {socialPosts.length === 0 ? (
                      <p className="border-border text-text-muted rounded-[var(--radius-control)] border border-dashed p-4 text-xs">
                        No social activity cards yet.
                      </p>
                    ) : (
                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
                        {socialPosts.map((sp, cardIdx) => (
                          <div
                            key={sp.id}
                            draggable
                            onDragStart={(e) => {
                              e.stopPropagation();
                              setDraggedSocialIdx(cardIdx);
                            }}
                            onDragOver={(e) => {
                              e.preventDefault();
                              e.stopPropagation();
                            }}
                            onDrop={(e) => {
                              e.stopPropagation();
                              handleSocialDrop(cardIdx);
                            }}
                            onDragEnd={() => setDraggedSocialIdx(null)}
                            className={`border-border bg-surface flex cursor-grab flex-col justify-between gap-2 rounded-[var(--radius-card)] border p-3 text-xs active:cursor-grabbing ${draggedSocialIdx === cardIdx ? 'opacity-40' : ''}`}
                          >
                            <div className="text-text-muted flex items-center justify-between text-[11px] font-medium uppercase">
                              <span className="inline-flex items-center gap-1">
                                <GripVertical
                                  className="h-3 w-3"
                                  aria-hidden="true"
                                />
                                <span>{sp.platform}</span>
                              </span>
                              <ArrowUpRight
                                className="h-3 w-3"
                                aria-hidden="true"
                              />
                            </div>
                            {sp.imageUrl ? (
                              <div className="border-border relative aspect-[16/10] w-full overflow-hidden rounded-[var(--radius-control)] border">
                                <Image
                                  src={sp.imageUrl}
                                  alt={sp.platform}
                                  fill
                                  className="object-cover"
                                />
                              </div>
                            ) : null}
                            <p className="text-text-secondary line-clamp-2">
                              {String(
                                sp.preview.caption ??
                                  sp.preview.text ??
                                  sp.preview.description ??
                                  sp.preview.title ??
                                  ''
                              )}
                            </p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              }

              if (section.sectionType === 'projects') {
                return (
                  <div
                    key="projects"
                    draggable
                    onDragStart={() => setDraggedSectionIdx(index)}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={() => handleSectionDrop(index)}
                    onDragEnd={() => setDraggedSectionIdx(null)}
                    className={`${dimmed} ${draggedSectionIdx === index ? 'opacity-40' : ''}`}
                  >
                    <SectionControlBar
                      title="Featured Projects"
                      isVisible={section.isVisible}
                      isFirst={isFirst}
                      isLast={isLast}
                      saving={savingSections}
                      onToggleVisible={() => handleToggleSection(index)}
                      onMoveUp={() => handleMoveSection(index, -1)}
                      onMoveDown={() => handleMoveSection(index, 1)}
                      rightAction={
                        <Link
                          href="/dashboard/projects/new"
                          className="border-border bg-background text-text hover:border-accent inline-flex h-7 items-center gap-1 rounded border px-2"
                        >
                          <Plus className="h-3 w-3" aria-hidden="true" />
                          <span>New project</span>
                        </Link>
                      }
                    />
                    <div className="mb-4 flex items-baseline justify-between">
                      <h2 className="text-text text-xl font-bold">
                        Featured Projects
                      </h2>
                      <Link
                        href="/dashboard/projects"
                        className="text-accent text-xs font-medium hover:underline"
                      >
                        Manage all ({projects.length})
                      </Link>
                    </div>
                    {featuredProjects.length === 0 ? (
                      <p className="border-border text-text-muted rounded-[var(--radius-control)] border border-dashed p-4 text-xs">
                        No featured projects yet.
                      </p>
                    ) : (
                      <div className="space-y-3">
                        {featuredProjects.slice(0, 4).map((proj, projIdx) => (
                          <div
                            key={proj.id}
                            draggable
                            onDragStart={(e) => {
                              e.stopPropagation();
                              setDraggedProjectIdx(projIdx);
                            }}
                            onDragOver={(e) => {
                              e.preventDefault();
                              e.stopPropagation();
                            }}
                            onDrop={(e) => {
                              e.stopPropagation();
                              handleProjectDrop(projIdx);
                            }}
                            onDragEnd={() => setDraggedProjectIdx(null)}
                            className={`border-border bg-surface flex cursor-grab flex-col overflow-hidden rounded-[var(--radius-card)] border active:cursor-grabbing sm:flex-row ${draggedProjectIdx === projIdx ? 'opacity-40' : ''}`}
                          >
                            <div className="bg-background relative aspect-[16/10] w-full shrink-0 sm:w-44">
                              {proj.coverUrl ? (
                                <Image
                                  src={proj.coverUrl}
                                  alt={proj.title}
                                  fill
                                  className="object-cover"
                                />
                              ) : null}
                            </div>
                            <div className="flex flex-1 items-start justify-between gap-4 p-4">
                              <div>
                                <h3 className="text-text font-semibold">
                                  {proj.title}
                                </h3>
                                <p className="text-text-secondary mt-1 line-clamp-2 text-xs">
                                  {proj.description}
                                </p>
                              </div>
                              <Link
                                href={`/dashboard/projects/${proj.id}/edit`}
                                className={buttonVariants({
                                  variant: 'secondary',
                                  size: 'sm',
                                })}
                              >
                                Edit
                              </Link>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              }

              return (
                <div
                  key="writing"
                  draggable
                  onDragStart={() => setDraggedSectionIdx(index)}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={() => handleSectionDrop(index)}
                  onDragEnd={() => setDraggedSectionIdx(null)}
                  className={`${dimmed} ${draggedSectionIdx === index ? 'opacity-40' : ''}`}
                >
                  <SectionControlBar
                    title="Recent Thoughts"
                    isVisible={section.isVisible}
                    isFirst={isFirst}
                    isLast={isLast}
                    saving={savingSections}
                    onToggleVisible={() => handleToggleSection(index)}
                    onMoveUp={() => handleMoveSection(index, -1)}
                    onMoveDown={() => handleMoveSection(index, 1)}
                    rightAction={
                      <Link
                        href="/dashboard/posts/new"
                        className="border-border bg-background text-text hover:border-accent inline-flex h-7 items-center gap-1 rounded border px-2"
                      >
                        <Plus className="h-3 w-3" aria-hidden="true" />
                        <span>New thought</span>
                      </Link>
                    }
                  />
                  <div className="mb-4 flex items-baseline justify-between">
                    <h2 className="text-text text-xl font-bold">
                      Recent Thoughts
                    </h2>
                    <Link
                      href="/dashboard/posts"
                      className="text-accent text-xs font-medium hover:underline"
                    >
                      Manage all ({posts.length})
                    </Link>
                  </div>
                  {posts.length === 0 ? (
                    <p className="border-border text-text-muted rounded-[var(--radius-control)] border border-dashed p-4 text-xs">
                      No thoughts written yet.
                    </p>
                  ) : (
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                      {posts.slice(0, 3).map((post) => (
                        <Link
                          key={post.id}
                          href={`/dashboard/posts/${post.id}/edit`}
                          className="group border-border bg-surface hover:border-accent flex flex-col overflow-hidden rounded-[var(--radius-card)] border"
                        >
                          <div className="border-border bg-background relative aspect-video w-full border-b">
                            {post.coverUrl ? (
                              <Image
                                src={post.coverUrl}
                                alt={post.title}
                                fill
                                className="object-cover"
                              />
                            ) : null}
                            <span className="bg-surface/90 text-text absolute top-2 right-2 rounded-[var(--radius-pill)] px-2 py-0.5 text-[10px] font-medium">
                              {post.status === 'published'
                                ? 'Published'
                                : 'Draft'}
                            </span>
                          </div>
                          <div className="space-y-2 p-3.5">
                            <h3 className="text-text group-hover:text-accent line-clamp-2 text-sm font-semibold">
                              {post.title}
                            </h3>
                            <div className="text-text-muted flex items-center gap-3 text-[11px]">
                              <span className="inline-flex items-center gap-1">
                                <Calendar
                                  className="h-3 w-3"
                                  aria-hidden="true"
                                />
                                <span>
                                  {post.publishedAt.toLocaleDateString(
                                    'en-US',
                                    {
                                      month: 'short',
                                      day: 'numeric',
                                      year: 'numeric',
                                    }
                                  )}
                                </span>
                              </span>
                              <span className="inline-flex items-center gap-1">
                                <Clock className="h-3 w-3" aria-hidden="true" />
                                <span>{post.readingTimeMinutes} min</span>
                              </span>
                            </div>
                          </div>
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
