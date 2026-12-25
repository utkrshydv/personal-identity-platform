'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { deletePostAction } from './actions';

export function PostDeleteButton({ postId }: { postId: string }) {
  const [deleting, setDeleting] = useState(false);

  async function handleDelete() {
    if (!window.confirm('Delete this post? This cannot be undone.')) {
      return;
    }
    setDeleting(true);
    await deletePostAction(postId);
  }

  return (
    <Button
      type="button"
      variant="danger"
      size="sm"
      disabled={deleting}
      onClick={handleDelete}
    >
      {deleting ? 'Deleting...' : 'Delete'}
    </Button>
  );
}
