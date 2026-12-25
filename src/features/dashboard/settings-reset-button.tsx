'use client';

import { useActionState } from 'react';
import { Button } from '@/components/ui/button';
import { FormError } from '@/components/ui/form-error';
import {
  sendAccountPasswordResetAction,
  type SettingsResetState,
} from './actions';

const INITIAL_STATE: SettingsResetState = { status: 'idle' };

export function SettingsResetPasswordButton() {
  const [state, action, pending] = useActionState(
    sendAccountPasswordResetAction,
    INITIAL_STATE
  );

  return (
    <div className="space-y-3">
      <form action={action}>
        <Button type="submit" variant="primary" disabled={pending}>
          {pending ? 'Sending reset email...' : 'Send password reset email'}
        </Button>
      </form>

      {state.status === 'error' ? <FormError message={state.message} /> : null}
      {state.status === 'success' && state.message ? (
        <p role="status" className="text-accent text-sm">
          {state.message}
        </p>
      ) : null}
    </div>
  );
}
