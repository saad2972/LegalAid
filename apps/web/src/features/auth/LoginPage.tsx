import { useState } from 'react';
import type { FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle } from 'lucide-react';
import { Button, Input, Alert } from '@/components/ui';
import { getErrorEnvelope, getRetryAfterSeconds } from '@/utils/errors';
import { useLogin } from './hooks/useAuth';
import { AuthCard } from './AuthCard';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showInviteInput, setShowInviteInput] = useState(false);
  const [inviteToken, setInviteToken] = useState('');
  const login = useLogin();
  const navigate = useNavigate();

  function handleInviteSubmit(event: FormEvent) {
    event.preventDefault();
    if (inviteToken.trim()) navigate(`/invite/${inviteToken.trim()}`);
  }

  const errorEnvelope = getErrorEnvelope(login.error);
  const retryAfter = getRetryAfterSeconds(login.error);

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    login.mutate({ email, password });
  }

  return (
    <AuthCard title="Sign in to LegalAid" description="Access your cases and messages.">
      {errorEnvelope?.code === 'INVALID_CREDENTIALS' && (
        <Alert variant="danger" title="Incorrect email or password" className="mb-4" />
      )}
      {errorEnvelope?.code === 'ACCOUNT_LOCKED' && (
        <Alert
          variant="danger"
          title="Your account is temporarily locked"
          description={
            <>
              Too many failed attempts.{' '}
              {retryAfter
                ? `Try again in ${Math.ceil(retryAfter / 60)} minute(s), or contact an admin for help.`
                : 'Contact an admin for help.'}
            </>
          }
          className="mb-4"
        />
      )}

      <form onSubmit={handleSubmit} noValidate className="space-y-4" aria-live="polite">
        <Input
          label="Email"
          type="email"
          autoFocus
          autoComplete="email"
          required
          value={email}
          onChange={(event) => setEmail(event.target.value)}
        />
        <div>
          <Input
            label="Password"
            type="password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(event) => setPassword(event.target.value)}
          />
          <div className="flex justify-end mt-1">
            <span className="text-xs text-content-secondary">
              Password reset isn't available yet — contact an admin.
            </span>
          </div>
        </div>

        <Button type="submit" size="lg" className="w-full" loading={login.isPending}>
          {login.isPending ? 'Signing in…' : 'Sign in'}
        </Button>
      </form>

      <div className="flex items-center gap-3 my-6">
        <div className="flex-1 h-px bg-border" />
        <span className="text-xs text-content-secondary">or</span>
        <div className="flex-1 h-px bg-border" />
      </div>

      <div className="flex flex-col gap-2">
        <Link
          to="/register"
          className="text-center text-sm font-medium text-content-body hover:bg-surface-hover rounded-lg py-2 transition-colors duration-fast"
        >
          Register as a citizen
        </Link>
        {!showInviteInput ? (
          <button
            type="button"
            onClick={() => setShowInviteInput(true)}
            className="text-center text-sm font-medium text-content-body hover:bg-surface-hover rounded-lg py-2 transition-colors duration-fast"
          >
            I have an invite
          </button>
        ) : (
          <form onSubmit={handleInviteSubmit} className="flex items-center gap-2 pt-1">
            <Input
              aria-label="Invite token"
              placeholder="Paste your invite code"
              value={inviteToken}
              onChange={(event) => setInviteToken(event.target.value)}
              className="flex-1"
            />
            <Button type="submit" variant="secondary" size="md">
              Continue
            </Button>
          </form>
        )}
      </div>

      {errorEnvelope && errorEnvelope.code !== 'INVALID_CREDENTIALS' && errorEnvelope.code !== 'ACCOUNT_LOCKED' && (
        <p className="flex items-center gap-1.5 text-xs text-danger-fg mt-4" aria-live="polite">
          <AlertCircle className="w-3.5 h-3.5" aria-hidden="true" />
          {errorEnvelope.message}
        </p>
      )}
    </AuthCard>
  );
}
