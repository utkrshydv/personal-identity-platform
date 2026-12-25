'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { deleteProjectAction } from './actions';

export function ProjectDeleteButton({ projectId }: { projectId: string }) {
  const [deleting, setDeleting] = useState(false);

  async function handleDelete() {
    if (!window.confirm('Delete this project? This cannot be undone.')) {
      return;
    }
    setDeleting(true);
    await deleteProjectAction(projectId);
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
