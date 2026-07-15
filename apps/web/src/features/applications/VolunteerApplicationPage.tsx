import { useState } from 'react';
import type { FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { CheckCircle2 } from 'lucide-react';
import { Input, Select, Button, Alert, Modal } from '@/components/ui';
import { AuthCard } from '@/features/auth/AuthCard';
import { getErrorEnvelope } from '@/utils/errors';
import { useCityOptions } from '@/api/useCities';
import { useSubmitVolunteerApplication } from './hooks/useApplications';

export default function VolunteerApplicationPage() {
  const navigate = useNavigate();
  const cityOptions = useCityOptions();
  const [fullName, setFullName] = useState('');
  const [barLicenseNumber, setBarLicenseNumber] = useState('');
  const [email, setEmail] = useState('');
  const [city, setCity] = useState('');
  const [password, setPassword] = useState('');
  const submitApplication = useSubmitVolunteerApplication();

  const errorEnvelope = getErrorEnvelope(submitApplication.error);
  const fieldErrors = errorEnvelope?.code === 'VALIDATION_FAILED' ? errorEnvelope.fieldErrors ?? {} : {};
  const duplicateEmail = errorEnvelope?.code === 'VALIDATION_FAILED' && !fieldErrors.email && errorEnvelope.message;

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (!city) return;
    submitApplication.mutate({ fullName, barLicenseNumber, email, city, password });
  }

  function goHome() {
    navigate('/');
  }

  return (
    <>
      <Modal
        open={submitApplication.isSuccess}
        onOpenChange={(open) => {
          if (!open) goHome();
        }}
        title="Application submitted"
        footer={<Button onClick={goHome}>Back to home</Button>}
      >
        <div className="flex items-start gap-3">
          <CheckCircle2 className="w-6 h-6 text-success-solid shrink-0 mt-0.5" aria-hidden="true" />
          <p className="text-sm text-content-body">
            Your application is pending review — a supervisor will check it and contact you at the email provided
            once approved.
          </p>
        </div>
      </Modal>

      <AuthCard title="Apply to volunteer" description="Tell us about yourself — a supervisor will review your application.">
        {duplicateEmail && <Alert variant="danger" title={duplicateEmail} className="mb-4" />}
        {errorEnvelope && errorEnvelope.code !== 'VALIDATION_FAILED' && (
          <Alert variant="danger" title={errorEnvelope.message} className="mb-4" />
        )}

        <form onSubmit={handleSubmit} noValidate className="space-y-4" aria-live="polite">
          <Input
            label="Full name"
            autoComplete="name"
            required
            value={fullName}
            onChange={(event) => setFullName(event.target.value)}
            error={fieldErrors.fullName}
          />
          <Input
            label="Bar license / registration number"
            required
            value={barLicenseNumber}
            onChange={(event) => setBarLicenseNumber(event.target.value)}
            error={fieldErrors.barLicenseNumber}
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
          <Select
            label="City"
            required
            placeholder="Select a city"
            options={cityOptions}
            value={city}
            onChange={(event) => setCity(event.target.value)}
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

          <Button type="submit" size="lg" className="w-full" loading={submitApplication.isPending}>
            {submitApplication.isPending ? 'Submitting…' : 'Submit application'}
          </Button>
        </form>

        <p className="text-center text-sm text-content-secondary mt-6">
          Already have an account?{' '}
          <Link to="/login" className="font-medium text-content-link hover:text-content-link-hover hover:underline">
            Sign in
          </Link>
        </p>
      </AuthCard>
    </>
  );
}
