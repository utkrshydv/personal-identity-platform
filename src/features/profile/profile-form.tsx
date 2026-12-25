'use client';

import { useActionState, useRef, useState } from 'react';
import { AvatarPreview } from '@/components/ui/avatar-preview';
import { Button } from '@/components/ui/button';
import { FormError } from '@/components/ui/form-error';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { uploadMediaFile } from '@/features/media/upload-client';
import {
  togglePublicationAction,
  updateProfileAction,
  type ProfileActionState,
} from './actions';

interface ProfileEditorProps {
  userId: string;
  initialProfile: {
    username: string;
    displayName: string;
    greeting?: string | null;
    tagline: string | null;
    bio: string | null;
    location: string | null;
    contactEmail: string | null;
    avatarMediaId: string | null;
    avatarUrl: string | null;
    isPublished: boolean;
    isUsernameLocked: boolean;
  };
}

const INITIAL_STATE: ProfileActionState = { status: 'idle' };

export function ProfileEditor({ userId, initialProfile }: ProfileEditorProps) {
  const [state, action, pending] = useActionState(
    updateProfileAction,
    INITIAL_STATE
  );
  const [pubState, pubAction, pubPending] = useActionState(
    togglePublicationAction,
    INITIAL_STATE
  );

  const [avatarMediaId, setAvatarMediaId] = useState<string>(
    initialProfile.avatarMediaId ?? ''
  );
  const [avatarUrl, setAvatarUrl] = useState<string | null>(
    initialProfile.avatarUrl
  );
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  async function handleFileChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) {
      return;
    }

    setUploadError(null);
    setUploading(true);

    try {
      const result = await uploadMediaFile(file, userId, 'avatars');
      if (!result.ok) {
        setUploadError(result.error);
        return;
      }

      setAvatarMediaId(result.mediaId);
      setAvatarUrl(result.publicUrl);
    } finally {
      setUploading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  }

  function handleRemoveAvatar() {
    setUploadError(null);
    setAvatarMediaId('');
    setAvatarUrl(null);
  }

  return (
    <div className="space-y-8">
      <section className="border-border bg-surface rounded-[var(--radius-card)] border p-6 shadow-[var(--shadow-subtle)]">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="text-text text-lg font-semibold">Publication</h2>
            <p className="text-text-secondary mt-1 text-sm">
              {initialProfile.isPublished
                ? `Your profile is live at readmythoughts.in/${initialProfile.username}.`
                : 'Your profile is currently unpublished and returns 404 on public routes.'}
            </p>
          </div>

          <form action={pubAction}>
            <input
              type="hidden"
              name="isPublished"
              value={initialProfile.isPublished ? 'false' : 'true'}
            />
            <Button
              type="submit"
              variant={initialProfile.isPublished ? 'secondary' : 'primary'}
              disabled={pubPending}
            >
              {pubPending
                ? 'Updating...'
                : initialProfile.isPublished
                  ? 'Unpublish profile'
                  : 'Publish profile'}
            </Button>
          </form>
        </div>

        {pubState.status === 'error' ? (
          <FormError message={pubState.message} className="mt-4" />
        ) : null}
        {pubState.status === 'success' && pubState.message ? (
          <p role="status" className="text-accent mt-4 text-sm">
            {pubState.message}
          </p>
        ) : null}
      </section>

      <section className="border-border bg-surface rounded-[var(--radius-card)] border p-6 shadow-[var(--shadow-subtle)]">
        <h2 className="text-text text-lg font-semibold">Profile details</h2>
        <p className="text-text-secondary mt-1 text-sm">
          Information shown on your personal website sidebar and introduction.
        </p>

        <form action={action} className="mt-6 space-y-5">
          <input type="hidden" name="avatarMediaId" value={avatarMediaId} />

          {state.status === 'error' ? (
            <FormError message={state.message} />
          ) : null}
          {state.status === 'success' && state.message ? (
            <p role="status" className="text-accent text-sm">
              {state.message}
            </p>
          ) : null}

          <div className="space-y-2">
            <Label>Avatar</Label>
            <div className="flex flex-wrap items-center gap-4">
              <AvatarPreview
                src={avatarUrl}
                displayName={initialProfile.displayName}
                size={80}
              />
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handleFileChange}
                    className="sr-only"
                    id="avatar-upload-input"
                  />
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    disabled={uploading}
                    onClick={() => fileInputRef.current?.click()}
                  >
                    {uploading
                      ? 'Uploading...'
                      : avatarUrl
                        ? 'Replace avatar'
                        : 'Upload avatar'}
                  </Button>
                  {avatarUrl ? (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      disabled={uploading}
                      onClick={handleRemoveAvatar}
                    >
                      Remove
                    </Button>
                  ) : null}
                </div>
                <p className="text-text-muted text-xs">
                  JPEG, PNG, or WebP up to 5 MiB. Save profile to apply changes.
                </p>
                {uploadError ? <FormError message={uploadError} /> : null}
              </div>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="profile-username">Username</Label>
            <Input
              id="profile-username"
              name="username"
              type="text"
              defaultValue={initialProfile.username}
              disabled={initialProfile.isUsernameLocked}
              minLength={3}
              maxLength={30}
              required={!initialProfile.isUsernameLocked}
            />
            <p className="text-text-muted text-xs">
              {initialProfile.isUsernameLocked
                ? 'Username is permanently locked after your first publication.'
                : 'Lowercase letters, numbers, and hyphens. Permanently locked once you publish.'}
            </p>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="profile-display-name">Display name</Label>
            <Input
              id="profile-display-name"
              name="displayName"
              type="text"
              defaultValue={initialProfile.displayName}
              maxLength={80}
              required
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="profile-greeting">Hero greeting (optional)</Label>
            <Input
              id="profile-greeting"
              name="greeting"
              type="text"
              defaultValue={initialProfile.greeting ?? ''}
              maxLength={120}
              placeholder={`Hey, I'm ${initialProfile.displayName}`}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="profile-tagline">Tagline (optional)</Label>
            <Input
              id="profile-tagline"
              name="tagline"
              type="text"
              defaultValue={initialProfile.tagline ?? ''}
              maxLength={100}
              placeholder="Developer · Writer · Student"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="profile-bio">Bio (optional)</Label>
            <Textarea
              id="profile-bio"
              name="bio"
              defaultValue={initialProfile.bio ?? ''}
              maxLength={600}
              placeholder="A short introduction about yourself and what you build or write."
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="profile-location">Location (optional)</Label>
              <Input
                id="profile-location"
                name="location"
                type="text"
                defaultValue={initialProfile.location ?? ''}
                maxLength={100}
                placeholder="Bengaluru, India"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="profile-contact-email">
                Public contact email (optional)
              </Label>
              <Input
                id="profile-contact-email"
                name="contactEmail"
                type="email"
                defaultValue={initialProfile.contactEmail ?? ''}
                maxLength={254}
                placeholder="hello@example.com"
              />
            </div>
          </div>

          <div className="pt-2">
            <Button type="submit" disabled={pending || uploading}>
              {pending ? 'Saving...' : 'Save profile'}
            </Button>
          </div>
        </form>
      </section>
    </div>
  );
}
