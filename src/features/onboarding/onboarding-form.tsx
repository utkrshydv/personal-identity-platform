'use client';

import { useActionState } from 'react';
import { Button } from '@/components/ui/button';
import { FormError } from '@/components/ui/form-error';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  createOnboardingProfileAction,
  type OnboardingActionState,
} from './actions';

const INITIAL_STATE: OnboardingActionState = { status: 'idle' };

export function OnboardingForm() {
  const [state, action, pending] = useActionState(
    createOnboardingProfileAction,
    INITIAL_STATE
  );

  return (
    <form action={action} className="space-y-4">
      {state.status === 'error' ? <FormError message={state.message} /> : null}

      <div className="space-y-1.5">
        <Label htmlFor="onboarding-username">Username</Label>
        <Input
          id="onboarding-username"
          name="username"
          type="text"
          autoComplete="username"
          required
          minLength={3}
          maxLength={30}
          placeholder="your-name"
        />
        <p className="text-text-muted text-xs">
          Your public URL will be{' '}
          <span className="text-text-secondary font-medium">
            readmythoughts.in/username
          </span>
          . Lowercase letters, numbers, and hyphens only. Permanent after your
          first publication.
        </p>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="onboarding-display-name">Display name</Label>
        <Input
          id="onboarding-display-name"
          name="displayName"
          type="text"
          autoComplete="name"
          required
          maxLength={80}
          placeholder="Utkarsh"
        />
      </div>

      <Button type="submit" className="w-full" disabled={pending}>
        {pending ? 'Creating profile...' : 'Continue to dashboard'}
      </Button>
    </form>
  );
}
