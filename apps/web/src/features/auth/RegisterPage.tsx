import { useState } from 'react';
import type { FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Button, Input, Checkbox, Alert } from '@/components/ui';
import { getErrorEnvelope } from '@/utils/errors';
import { useRegister } from './hooks/useAuth';
import { AuthCard } from './AuthCard';

export default function RegisterPage() {
  const [searchParams] = useSearchParams();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');
  const prefilledCity = searchParams.get('city');
  const [consent, setConsent] = useState(false);
  const register = useRegister();

  const errorEnvelope = getErrorEnvelope(register.error);
  const fieldErrors = errorEnvelope?.code === 'VALIDATION_FAILED' ? errorEnvelope.fieldErrors ?? {} : {};

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    register.mutate({ name, email, password, phone: phone || undefined });
  }

  return (
    <AuthCard title="Create your citizen account.">
      {errorEnvelope && errorEnvelope.code !== 'VALIDATION_FAILED' && (
        <Alert variant="danger" title={errorEnvelope.message} className="mb-4" />
      )}

      {prefilledCity && (
        <Alert
          variant="info"
          title={`Continuing for ${prefilledCity}`}
          description="You'll be able to submit your case details, including your city, right after creating your account."
          className="mb-4"
        />
      )}

      <form onSubmit={handleSubmit} noValidate className="space-y-4" aria-live="polite">
        <Input
          label="Name"
          autoComplete="name"
          required
          value={name}
          onChange={(event) => setName(event.target.value)}
          error={fieldErrors.name}
        />
        <Input
          label="Email"
          type="email"
          autoComplete="email"
          required
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          error={fieldErrors.email}
        />
        <Input
          label="Password"
          type="password"
          autoComplete="new-password"
          required
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          helperText="8+ characters"
          error={fieldErrors.password}
        />
        <Input
          label="Phone (optional)"
          type="tel"
          autoComplete="tel"
          value={phone}
          onChange={(event) => setPhone(event.target.value)}
          error={fieldErrors.phone}
        />

        <Checkbox
          label="I agree that my information may be shared with assigned volunteers to assist with my case."
          required
          checked={consent}
          onChange={(event) => setConsent(event.target.checked)}
        />

        <Button type="submit" size="lg" className="w-full" loading={register.isPending} disabled={!consent}>
          {register.isPending ? 'Creating account…' : 'Create account'}
        </Button>
      </form>

      <p className="text-center text-sm text-content-secondary mt-6">
        Already have an account?{' '}
        <Link to="/login" className="font-medium text-content-link hover:text-content-link-hover hover:underline">
          Sign in
        </Link>
      </p>
    </AuthCard>
  );
}
