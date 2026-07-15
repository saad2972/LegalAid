import { useState } from 'react';
import type { FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { AlertCircle } from 'lucide-react';
import { Button, Input } from '@/components/ui';
import { getErrorEnvelope } from '@/utils/errors';
import { useResetPasswordConfirm } from './hooks/useAuth';
import { AuthCard } from './AuthCard';

export default function ResetPasswordPage() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [matchError, setMatchError] = useState<string | null>(null);
  const resetConfirm = useResetPasswordConfirm();

  const errorEnvelope = getErrorEnvelope(resetConfirm.error);
  const tokenInvalid = errorEnvelope?.code === 'TOKEN_INVALID' || errorEnvelope?.code === 'NOT_FOUND';

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (password !== confirmPassword) {
      setMatchError('Passwords do not match.');
      return;
    }
    setMatchError(null);
    if (token) resetConfirm.mutate({ token, password });
  }

  if (!token || tokenInvalid) {
    return (
      <AuthCard title="Link expired">
        <div className="flex flex-col items-center text-center">
          <AlertCircle className="w-12 h-12 text-warning-solid mb-4" aria-hidden="true" />
          <p className="text-sm text-content-body">This link isn't valid or has expired.</p>
          <Link
            to="/reset-password"
            className="text-sm font-medium text-content-link hover:text-content-link-hover hover:underline mt-6"
          >
            Request a new link
          </Link>
        </div>
      </AuthCard>
    );
  }

  return (
    <AuthCard title="Choose a new password">
      <form onSubmit={handleSubmit} noValidate className="space-y-4" aria-live="polite">
        <Input
          label="New password"
          type="password"
          autoComplete="new-password"
          required
          value={password}
          onChange={(event) => setPassword(event.target.value)}
        />
        <Input
          label="Confirm password"
          type="password"
          autoComplete="new-password"
          required
          value={confirmPassword}
          onChange={(event) => setConfirmPassword(event.target.value)}
          error={matchError ?? undefined}
        />
        <Button type="submit" size="lg" className="w-full" loading={resetConfirm.isPending}>
          Change password
        </Button>
      </form>
    </AuthCard>
  );
}
