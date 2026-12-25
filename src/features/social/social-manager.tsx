'use client';

import { useActionState, useRef, useState } from 'react';
import Image from 'next/image';
import { Button } from '@/components/ui/button';
import { FormError } from '@/components/ui/form-error';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import type { SocialLinkPlatform, SocialPostPlatform } from '@/db/schema';
import { uploadMediaFile } from '@/features/media/upload-client';
import {
  deleteSocialPostAction,
  saveSocialLinksAction,
  saveSocialPostAction,
  type SocialActionResult,
} from './actions';
import { autofillGithubAction, autofillYoutubeAction } from './autofill';
import { MAX_SOCIAL_POSTS, SOCIAL_LINK_PLATFORMS } from './validation';

const INITIAL_RESULT: SocialActionResult = { ok: true, message: '' };

const LINK_LABELS: Record<SocialLinkPlatform, string> = {
  instagram: 'Instagram URL',
  x: 'X (Twitter) URL',
  github: 'GitHub URL',
  youtube: 'YouTube URL',
  linkedin: 'LinkedIn URL',
  website: 'Personal website URL',
};

interface SocialManagerProps {
  userId: string;
  initialLinks: Array<{ platform: SocialLinkPlatform; url: string }>;
  initialPosts: Array<{
    id: string;
    platform: SocialPostPlatform;
    postUrl: string;
    imageMediaId: string | null;
    imageUrl: string | null;
    preview: Record<string, unknown>;
    position: number;
  }>;
}

export function SocialManager({
  userId,
  initialLinks,
  initialPosts,
}: SocialManagerProps) {
  const [linkState, linkAction, linkPending] = useActionState(
    saveSocialLinksAction,
    INITIAL_RESULT
  );
  const [cardState, cardAction, cardPending] = useActionState(
    saveSocialPostAction,
    INITIAL_RESULT
  );

  const [platform, setPlatform] = useState<SocialPostPlatform>('instagram');
  const [postUrl, setPostUrl] = useState('');
  const [imageMediaId, setImageMediaId] = useState('');
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [autofillQuery, setAutofillQuery] = useState('');
  const [autofilling, setAutofilling] = useState(false);
  const [autofillError, setAutofillError] = useState<string | null>(null);
  const [ghRepoName, setGhRepoName] = useState('');
  const [ghLanguage, setGhLanguage] = useState('');
  const [ghDescription, setGhDescription] = useState('');
  const [ghStars, setGhStars] = useState('');
  const [ghForks, setGhForks] = useState('');
  const [ytTitle, setYtTitle] = useState('');
  const [ytChannelName, setYtChannelName] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);

  async function handleAutofill() {
    setAutofillError(null);
    setAutofilling(true);
    try {
      if (platform === 'github') {
        const res = await autofillGithubAction(autofillQuery);
        if (!res.ok) {
          setAutofillError(res.error);
          return;
        }
        setPostUrl(res.data.postUrl);
        setGhRepoName(res.data.repoName);
        setGhDescription(res.data.description);
        setGhLanguage(res.data.language);
        setGhStars(String(res.data.stars));
        setGhForks(String(res.data.forks));
      } else if (platform === 'youtube') {
        const res = await autofillYoutubeAction(autofillQuery);
        if (!res.ok) {
          setAutofillError(res.error);
          return;
        }
        setPostUrl(res.data.postUrl);
        setYtTitle(res.data.title);
        setYtChannelName(res.data.channelName);
        setImageMediaId(res.data.imageMediaId);
        setImageUrl(res.data.imageUrl);
      }
    } finally {
      setAutofilling(false);
    }
  }

  const linkMap = new Map(initialLinks.map((l) => [l.platform, l.url]));
  const needsImage = platform === 'instagram' || platform === 'youtube';

  async function handleImageUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) {
      return;
    }

    setUploadError(null);
    setUploading(true);
    try {
      const result = await uploadMediaFile(file, userId, 'social');
      if (!result.ok) {
        setUploadError(result.error);
        return;
      }
      setImageMediaId(result.mediaId);
      setImageUrl(result.publicUrl);
    } finally {
      setUploading(false);
      if (fileRef.current) {
        fileRef.current.value = '';
      }
    }
  }

  async function handleDelete(postId: string) {
    if (!window.confirm('Delete this social activity card?')) {
      return;
    }
    setDeletingId(postId);
    try {
      await deleteSocialPostAction(postId);
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div className="space-y-8">
      {/* Sidebar social links */}
      <section className="border-border bg-surface rounded-[var(--radius-card)] border p-6 shadow-[var(--shadow-subtle)]">
        <h2 className="text-text text-lg font-semibold">
          Sidebar social links
        </h2>
        <p className="text-text-secondary mt-1 text-sm">
          Add one link per platform. Leave a field blank to remove it.
        </p>

        <form action={linkAction} className="mt-5 space-y-4">
          {!linkState.ok && linkState.message ? (
            <FormError message={linkState.message} />
          ) : null}
          {linkState.ok && linkState.message ? (
            <p role="status" className="text-accent text-sm">
              {linkState.message}
            </p>
          ) : null}

          <div className="grid gap-4 sm:grid-cols-2">
            {SOCIAL_LINK_PLATFORMS.map((plat) => (
              <div key={plat} className="space-y-1.5">
                <Label htmlFor={`link-${plat}`}>{LINK_LABELS[plat]}</Label>
                <Input
                  id={`link-${plat}`}
                  name={`link_${plat}`}
                  type="url"
                  defaultValue={linkMap.get(plat) ?? ''}
                  placeholder="https://..."
                />
              </div>
            ))}
          </div>

          <Button type="submit" disabled={linkPending}>
            {linkPending ? 'Saving links...' : 'Save social links'}
          </Button>
        </form>
      </section>

      {/* Existing social cards */}
      <section className="border-border bg-surface rounded-[var(--radius-card)] border p-6 shadow-[var(--shadow-subtle)]">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-text text-lg font-semibold">
              Around the internet cards ({initialPosts.length}/
              {MAX_SOCIAL_POSTS})
            </h2>
            <p className="text-text-secondary mt-1 text-sm">
              Manually configured social previews shown on your homepage.
            </p>
          </div>
        </div>

        {initialPosts.length === 0 ? (
          <p className="text-text-muted mt-4 text-sm">
            No social activity cards yet. Add up to {MAX_SOCIAL_POSTS} below.
          </p>
        ) : (
          <ul className="mt-4 space-y-3">
            {initialPosts.map((item) => (
              <li
                key={item.id}
                className="border-border bg-background flex flex-wrap items-center justify-between gap-4 rounded-[var(--radius-control)] border p-4"
              >
                <div className="min-w-0 flex-1">
                  <p className="text-text-muted text-xs font-medium uppercase">
                    {item.platform} · Position {item.position}
                  </p>
                  <p className="text-text truncate text-sm font-medium">
                    {item.postUrl}
                  </p>
                </div>
                <Button
                  type="button"
                  variant="danger"
                  size="sm"
                  disabled={deletingId === item.id}
                  onClick={() => handleDelete(item.id)}
                >
                  {deletingId === item.id ? 'Deleting...' : 'Delete'}
                </Button>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Add new social card */}
      {initialPosts.length < MAX_SOCIAL_POSTS ? (
        <section className="border-border bg-surface rounded-[var(--radius-card)] border p-6 shadow-[var(--shadow-subtle)]">
          <h2 className="text-text text-lg font-semibold">
            Add social activity card
          </h2>

          <form action={cardAction} className="mt-5 space-y-4">
            <input type="hidden" name="imageMediaId" value={imageMediaId} />

            {!cardState.ok && cardState.message ? (
              <FormError message={cardState.message} />
            ) : null}
            {cardState.ok && cardState.message ? (
              <p role="status" className="text-accent text-sm">
                {cardState.message}
              </p>
            ) : null}

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="card-platform">Platform</Label>
                <select
                  id="card-platform"
                  name="platform"
                  value={platform}
                  onChange={(e) => {
                    setPlatform(e.target.value as SocialPostPlatform);
                    setPostUrl('');
                    setImageMediaId('');
                    setImageUrl(null);
                    setAutofillQuery('');
                    setAutofillError(null);
                  }}
                  className="border-border bg-surface text-text flex min-h-11 w-full rounded-[var(--radius-control)] border px-3 py-2 text-sm"
                >
                  <option value="instagram">Instagram</option>
                  <option value="x">X</option>
                  <option value="github">GitHub</option>
                  <option value="youtube">YouTube</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="card-position">Display order</Label>
                <Input
                  id="card-position"
                  name="position"
                  type="number"
                  min={0}
                  max={10}
                  defaultValue={initialPosts.length}
                />
              </div>
            </div>

            {platform === 'github' || platform === 'youtube' ? (
              <div className="border-border bg-background space-y-2 rounded-[var(--radius-control)] border p-3.5">
                <Label htmlFor="autofill-query" className="text-xs">
                  {platform === 'github'
                    ? 'Auto-fill from GitHub (username or repo URL)'
                    : 'Auto-fill from YouTube (video URL, @handle, or channel URL)'}
                </Label>
                <div className="flex flex-wrap gap-2">
                  <Input
                    id="autofill-query"
                    value={autofillQuery}
                    onChange={(e) => setAutofillQuery(e.target.value)}
                    placeholder={
                      platform === 'github'
                        ? 'utkarsh or https://github.com/owner/repo'
                        : 'https://youtube.com/watch?v=... or @handle'
                    }
                    className="flex-1"
                  />
                  <Button
                    type="button"
                    variant="secondary"
                    disabled={autofilling}
                    onClick={handleAutofill}
                  >
                    {autofilling ? 'Fetching...' : 'Fetch'}
                  </Button>
                </div>
                <p className="text-text-muted text-[11px]">
                  Pre-fills the fields below so you can edit anything before
                  saving.
                </p>
                {autofillError ? <FormError message={autofillError} /> : null}
              </div>
            ) : null}

            <div className="space-y-1.5">
              <Label htmlFor="card-url">Original post URL</Label>
              <Input
                id="card-url"
                name="postUrl"
                type="url"
                value={postUrl}
                onChange={(e) => setPostUrl(e.target.value)}
                required
                placeholder="https://..."
              />
            </div>

            {needsImage ? (
              <div className="space-y-2">
                <Label>Preview image (required)</Label>
                {imageUrl ? (
                  <div className="border-border relative h-36 w-56 overflow-hidden rounded-[var(--radius-control)] border">
                    <Image
                      src={imageUrl}
                      alt="Uploaded social preview"
                      fill
                      className="object-cover"
                    />
                  </div>
                ) : null}
                <div>
                  <input
                    ref={fileRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handleImageUpload}
                    className="sr-only"
                    id="social-image-input"
                  />
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    disabled={uploading}
                    onClick={() => fileRef.current?.click()}
                  >
                    {uploading ? 'Uploading...' : 'Upload preview image'}
                  </Button>
                </div>
                {uploadError ? <FormError message={uploadError} /> : null}
              </div>
            ) : null}

            {platform === 'instagram' ? (
              <>
                <div className="space-y-1.5">
                  <Label htmlFor="ig-account">Account name</Label>
                  <Input
                    id="ig-account"
                    name="accountName"
                    required
                    maxLength={60}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="ig-caption">Caption</Label>
                  <Textarea
                    id="ig-caption"
                    name="caption"
                    required
                    maxLength={500}
                  />
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="ig-likes">Likes (optional)</Label>
                    <Input id="ig-likes" name="likes" type="number" min={0} />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="ig-comments">Comments (optional)</Label>
                    <Input
                      id="ig-comments"
                      name="comments"
                      type="number"
                      min={0}
                    />
                  </div>
                </div>
              </>
            ) : null}

            {platform === 'x' ? (
              <>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="x-author">Author name</Label>
                    <Input
                      id="x-author"
                      name="authorName"
                      required
                      maxLength={60}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="x-date">Publication date</Label>
                    <Input
                      id="x-date"
                      name="publishedOn"
                      type="date"
                      required
                    />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="x-text">Post text</Label>
                  <Textarea id="x-text" name="text" required maxLength={500} />
                </div>
                <div className="grid gap-4 sm:grid-cols-3">
                  <div className="space-y-1.5">
                    <Label htmlFor="x-likes">Likes (optional)</Label>
                    <Input id="x-likes" name="likes" type="number" min={0} />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="x-reposts">Reposts (optional)</Label>
                    <Input
                      id="x-reposts"
                      name="reposts"
                      type="number"
                      min={0}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="x-bookmarks">Bookmarks (optional)</Label>
                    <Input
                      id="x-bookmarks"
                      name="bookmarks"
                      type="number"
                      min={0}
                    />
                  </div>
                </div>
              </>
            ) : null}

            {platform === 'github' ? (
              <>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="gh-repo">Repository name</Label>
                    <Input
                      id="gh-repo"
                      name="repoName"
                      value={ghRepoName}
                      onChange={(e) => setGhRepoName(e.target.value)}
                      required
                      maxLength={100}
                      placeholder="owner/repo"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="gh-lang">Language (optional)</Label>
                    <Input
                      id="gh-lang"
                      name="language"
                      value={ghLanguage}
                      onChange={(e) => setGhLanguage(e.target.value)}
                      maxLength={40}
                    />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="gh-desc">Description</Label>
                  <Textarea
                    id="gh-desc"
                    name="description"
                    value={ghDescription}
                    onChange={(e) => setGhDescription(e.target.value)}
                    required
                    maxLength={300}
                  />
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="gh-stars">Stars (optional)</Label>
                    <Input
                      id="gh-stars"
                      name="stars"
                      type="number"
                      min={0}
                      value={ghStars}
                      onChange={(e) => setGhStars(e.target.value)}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="gh-forks">Forks (optional)</Label>
                    <Input
                      id="gh-forks"
                      name="forks"
                      type="number"
                      min={0}
                      value={ghForks}
                      onChange={(e) => setGhForks(e.target.value)}
                    />
                  </div>
                </div>
              </>
            ) : null}

            {platform === 'youtube' ? (
              <>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="yt-title">Video title</Label>
                    <Input
                      id="yt-title"
                      name="title"
                      value={ytTitle}
                      onChange={(e) => setYtTitle(e.target.value)}
                      required
                      maxLength={120}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="yt-channel">Channel name</Label>
                    <Input
                      id="yt-channel"
                      name="channelName"
                      value={ytChannelName}
                      onChange={(e) => setYtChannelName(e.target.value)}
                      required
                      maxLength={80}
                    />
                  </div>
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="yt-duration">
                      Duration in seconds (optional)
                    </Label>
                    <Input
                      id="yt-duration"
                      name="durationSeconds"
                      type="number"
                      min={1}
                      max={86400}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="yt-views">Views (optional)</Label>
                    <Input id="yt-views" name="views" type="number" min={0} />
                  </div>
                </div>
              </>
            ) : null}

            <Button type="submit" disabled={cardPending || uploading}>
              {cardPending ? 'Saving card...' : 'Add social card'}
            </Button>
          </form>
        </section>
      ) : null}
    </div>
  );
}
