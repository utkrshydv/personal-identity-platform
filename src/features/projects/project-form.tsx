'use client';

import { useActionState, useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { Button, buttonVariants } from '@/components/ui/button';
import { FormError } from '@/components/ui/form-error';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { uploadMediaFile } from '@/features/media/upload-client';
import { saveProjectAction, type ProjectActionState } from './actions';

interface ProjectFormProps {
  userId: string;
  initialProject?: {
    id: string;
    title: string;
    description: string;
    coverMediaId: string | null;
    coverUrl: string | null;
    githubUrl: string | null;
    demoUrl: string | null;
    isFeatured: boolean;
    position: number;
  };
}

const INITIAL_STATE: ProjectActionState = { status: 'idle' };

export function ProjectForm({ userId, initialProject }: ProjectFormProps) {
  const [state, action, pending] = useActionState(
    saveProjectAction,
    INITIAL_STATE
  );
  const [coverMediaId, setCoverMediaId] = useState(
    initialProject?.coverMediaId ?? ''
  );
  const [coverUrl, setCoverUrl] = useState<string | null>(
    initialProject?.coverUrl ?? null
  );
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  async function handleCoverUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) {
      return;
    }

    setUploadError(null);
    setUploading(true);
    try {
      const result = await uploadMediaFile(file, userId, 'projects');
      if (!result.ok) {
        setUploadError(result.error);
        return;
      }
      setCoverMediaId(result.mediaId);
      setCoverUrl(result.publicUrl);
    } finally {
      setUploading(false);
      if (fileRef.current) {
        fileRef.current.value = '';
      }
    }
  }

  return (
    <form
      action={action}
      className="border-border bg-surface space-y-5 rounded-[var(--radius-card)] border p-6 shadow-[var(--shadow-subtle)]"
    >
      {initialProject ? (
        <input type="hidden" name="projectId" value={initialProject.id} />
      ) : null}
      <input type="hidden" name="coverMediaId" value={coverMediaId} />

      {state.status === 'error' ? <FormError message={state.message} /> : null}

      <div className="space-y-2">
        <Label>Cover image (required)</Label>
        {coverUrl ? (
          <div className="border-border relative aspect-[16/10] w-full max-w-sm overflow-hidden rounded-[var(--radius-control)] border">
            <Image
              src={coverUrl}
              alt="Project cover preview"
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
            onChange={handleCoverUpload}
            className="sr-only"
            id="project-cover-input"
          />
          <Button
            type="button"
            variant="secondary"
            size="sm"
            disabled={uploading}
            onClick={() => fileRef.current?.click()}
          >
            {uploading
              ? 'Uploading...'
              : coverUrl
                ? 'Replace cover image'
                : 'Upload cover image'}
          </Button>
        </div>
        <p className="text-text-muted text-xs">
          JPEG, PNG, or WebP up to 5 MiB.
        </p>
        {uploadError ? <FormError message={uploadError} /> : null}
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="project-title">Title</Label>
        <Input
          id="project-title"
          name="title"
          required
          maxLength={120}
          defaultValue={initialProject?.title ?? ''}
        />
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="project-description">Description</Label>
        <Textarea
          id="project-description"
          name="description"
          required
          maxLength={500}
          defaultValue={initialProject?.description ?? ''}
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="project-github">GitHub URL (optional)</Label>
          <Input
            id="project-github"
            name="githubUrl"
            type="url"
            defaultValue={initialProject?.githubUrl ?? ''}
            placeholder="https://github.com/..."
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="project-demo">Demo URL (optional)</Label>
          <Input
            id="project-demo"
            name="demoUrl"
            type="url"
            defaultValue={initialProject?.demoUrl ?? ''}
            placeholder="https://..."
          />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="project-position">Display order</Label>
          <Input
            id="project-position"
            name="position"
            type="number"
            min={0}
            max={1000}
            defaultValue={initialProject?.position ?? 0}
          />
        </div>

        <div className="flex items-center gap-2.5 pt-6">
          <input
            id="project-featured"
            name="isFeatured"
            type="checkbox"
            defaultChecked={initialProject?.isFeatured ?? false}
            className="h-4 w-4 accent-[var(--color-accent)]"
          />
          <Label htmlFor="project-featured" className="cursor-pointer">
            Feature on homepage
          </Label>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3 pt-2">
        <Button type="submit" disabled={pending || uploading}>
          {pending ? 'Saving...' : 'Save project'}
        </Button>
        <Link
          href="/dashboard/projects"
          className={buttonVariants({ variant: 'secondary' })}
        >
          Cancel
        </Link>
      </div>
    </form>
  );
}
