import { useState } from 'react';
import type { FormEvent } from 'react';
import { useParams } from 'react-router-dom';
import { AlertTriangle } from 'lucide-react';
import { Button, Input } from '@/components/ui';
import { getErrorEnvelope } from '@/utils/errors';
import { useAcceptInvite } from './hooks/useAuth';
import { AuthCard } from './AuthCard';

// There is no backend route to preview an invite by token before submission (no
// GET /auth/invite/:token on AuthController), so this form is shown directly —
// the user already has the token from the invite link/message they were sent.
export default function InviteAcceptPage() {
  const { token } = useParams<{ token: string }>();
  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const acceptInvite = useAcceptInvite();

  const errorEnvelope = getErrorEnvelope(acceptInvite.error);

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (token) acceptInvite.mutate({ token, name, password });
  }

  if (!token) {
    return (
      <AuthCard title="Invitation link invalid">
        <div className="flex flex-col items-center text-center">
          <AlertTriangle className="w-12 h-12 text-warning-solid mb-4" aria-hidden="true" />
          <p className="text-sm text-content-body">This invitation link is missing its token.</p>
        </div>
      </AuthCard>
    );
  }

  return (
    <AuthCard title="Accept your invitation" description="You've been invited to volunteer with LegalAid.">
      <form onSubmit={handleSubmit} noValidate className="space-y-4" aria-live="polite">
        <Input label="Name" autoComplete="name" required value={name} onChange={(event) => setName(event.target.value)} />
        <Input
          label="Password"
          type="password"
          autoComplete="new-password"
          required
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          helperText="8+ characters"
        />
        {errorEnvelope && (
          <p className="text-sm text-danger-fg" aria-live="polite">
            {errorEnvelope.message}
          </p>
        )}
        <Button type="submit" size="lg" className="w-full" loading={acceptInvite.isPending}>
          Accept invitation and create account
        </Button>
      </form>
    </AuthCard>
  );
}
