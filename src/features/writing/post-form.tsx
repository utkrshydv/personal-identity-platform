'use client';

import { useActionState, useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { Button, buttonVariants } from '@/components/ui/button';
import { FormError } from '@/components/ui/form-error';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import type { PostStatus } from '@/db/schema';
import { uploadMediaFile } from '@/features/media/upload-client';
import { savePostAction, type PostActionState } from './actions';
import { TiptapEditor } from './tiptap-editor';

const EMPTY_DOC: Record<string, unknown> = {
  type: 'doc',
  content: [{ type: 'paragraph' }],
};

interface PostFormProps {
  userId: string;
  initialPost?: {
    id: string;
    title: string;
    slug: string;
    contentJson: Record<string, unknown>;
    coverMediaId: string | null;
    coverUrl: string | null;
    status: PostStatus;
    isSlugLocked: boolean;
  };
}

const INITIAL_STATE: PostActionState = { status: 'idle' };

export function PostForm({ userId, initialPost }: PostFormProps) {
  const [state, action, pending] = useActionState(
    savePostAction,
    INITIAL_STATE
  );
  const [contentJson, setContentJson] = useState<Record<string, unknown>>(
    initialPost?.contentJson ?? EMPTY_DOC
  );
  const [coverMediaId, setCoverMediaId] = useState(
    initialPost?.coverMediaId ?? ''
  );
  const [coverUrl, setCoverUrl] = useState<string | null>(
    initialPost?.coverUrl ?? null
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
      const result = await uploadMediaFile(file, userId, 'posts');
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
      className="border-border bg-surface space-y-6 rounded-[var(--radius-card)] border p-6 shadow-[var(--shadow-subtle)]"
    >
      {initialPost ? (
        <input type="hidden" name="postId" value={initialPost.id} />
      ) : null}
      <input type="hidden" name="coverMediaId" value={coverMediaId} />
      <input
        type="hidden"
        name="contentJson"
        value={JSON.stringify(contentJson)}
      />

      {state.status === 'error' ? <FormError message={state.message} /> : null}

      <div className="space-y-1.5">
        <Label htmlFor="post-title">Title</Label>
        <Input
          id="post-title"
          name="title"
          required
          maxLength={200}
          defaultValue={initialPost?.title ?? ''}
          placeholder="Writing a thoughtful title"
        />
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="post-slug">Slug (optional on create)</Label>
        <Input
          id="post-slug"
          name="slug"
          maxLength={80}
          disabled={initialPost?.isSlugLocked ?? false}
          defaultValue={initialPost?.slug ?? ''}
          placeholder="auto-generated-from-title"
        />
        <p className="text-text-muted text-xs">
          {initialPost?.isSlugLocked
            ? 'Slug is permanently locked after first publication.'
            : 'Leave blank to auto-generate from the title. Locked after first publish.'}
        </p>
      </div>

      <div className="space-y-2">
        <Label>Cover image (optional)</Label>
        {coverUrl ? (
          <div className="border-border relative aspect-video w-full max-w-md overflow-hidden rounded-[var(--radius-control)] border">
            <Image
              src={coverUrl}
              alt="Article cover preview"
              fill
              className="object-cover"
            />
          </div>
        ) : null}
        <div className="flex flex-wrap items-center gap-2">
          <input
            ref={fileRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={handleCoverUpload}
            className="sr-only"
            id="post-cover-input"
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
                ? 'Replace cover'
                : 'Upload cover'}
          </Button>
          {coverUrl ? (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={uploading}
              onClick={() => {
                setCoverMediaId('');
                setCoverUrl(null);
              }}
            >
              Remove cover
            </Button>
          ) : null}
        </div>
        {uploadError ? <FormError message={uploadError} /> : null}
      </div>

      <div className="space-y-2">
        <Label>Article body</Label>
        <TiptapEditor
          initialContent={initialPost?.contentJson ?? EMPTY_DOC}
          onChange={setContentJson}
        />
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="post-status">Status</Label>
        <select
          id="post-status"
          name="status"
          defaultValue={initialPost?.status ?? 'draft'}
          className="border-border bg-surface text-text flex min-h-11 w-full max-w-xs rounded-[var(--radius-control)] border px-3 py-2 text-sm"
        >
          <option value="draft">Draft (private)</option>
          <option value="published">Published</option>
        </select>
      </div>

      <div className="flex flex-wrap items-center gap-3 pt-2">
        <Button type="submit" disabled={pending || uploading}>
          {pending ? 'Saving...' : 'Save post'}
        </Button>
        <Link
          href="/dashboard/posts"
          className={buttonVariants({ variant: 'secondary' })}
        >
          Cancel
        </Link>
      </div>
    </form>
  );
}
