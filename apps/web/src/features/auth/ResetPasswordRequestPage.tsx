import { useState } from 'react';
import type { FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { Mail } from 'lucide-react';
import { Button, Input } from '@/components/ui';
import { useResetPasswordRequest } from './hooks/useAuth';
import { AuthCard } from './AuthCard';

export default function ResetPasswordRequestPage() {
  const [email, setEmail] = useState('');
  const resetRequest = useResetPasswordRequest();

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    resetRequest.mutate({ email });
  }

  // Always show the same success state, even on failure — no email enumeration (FR-009 principle).
  if (resetRequest.isSuccess || resetRequest.isError) {
    return (
      <AuthCard title="Check your inbox">
        <div className="flex flex-col items-center text-center">
          <Mail className="w-12 h-12 text-brand-primary mb-4" aria-hidden="true" />
          <p className="text-sm text-content-body">
            If that email is registered, a reset link is on its way.
          </p>
          <Link to="/login" className="text-sm font-medium text-content-link hover:text-content-link-hover hover:underline mt-6">
            Back to sign in
          </Link>
        </div>
      </AuthCard>
    );
  }

  return (
    <AuthCard title="Reset your password" description="Enter your email and we'll send you a reset link.">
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
        <Button type="submit" size="lg" className="w-full" loading={resetRequest.isPending}>
          Send reset link
        </Button>
      </form>
      <p className="text-center text-sm text-content-secondary mt-6">
        <Link to="/login" className="font-medium text-content-link hover:text-content-link-hover hover:underline">
          Back to sign in
        </Link>
      </p>
    </AuthCard>
  );
}
