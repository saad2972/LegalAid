import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertTriangle } from 'lucide-react';
import { Card, Button, Select, Alert } from '@/components/ui';
import { useCityOptions } from '@/api/useCities';

type Step = 1 | 2 | 3;

export function EligibilityChecker() {
  const navigate = useNavigate();
  const CITY_OPTIONS = useCityOptions();
  const [step, setStep] = useState<Step>(1);
  const [incomeEligible, setIncomeEligible] = useState<boolean | null>(null);
  const [inDanger, setInDanger] = useState<boolean | null>(null);
  const [city, setCity] = useState('');
  const [showIncomeNotice, setShowIncomeNotice] = useState(false);

  function handleQ1(answer: boolean) {
    setIncomeEligible(answer);
    if (!answer) {
      setShowIncomeNotice(true);
      return;
    }
    setShowIncomeNotice(false);
    setStep(2);
  }

  function handleQ2(answer: boolean) {
    setInDanger(answer);
    if (answer) {
      navigate('/crisis');
      return;
    }
    setStep(3);
  }

  function handleComplete() {
    if (!city) return;
    navigate(`/register?city=${encodeURIComponent(city)}`);
  }

  return (
    <Card id="eligibility-check" className="max-w-2xl mx-auto">
      <h2 className="text-2xl leading-snug font-semibold text-content-primary mb-1">Check if you qualify</h2>
      <p className="text-sm text-content-secondary mb-6">A few quick questions — takes less than a minute.</p>

      {showIncomeNotice && incomeEligible === false && (
        <Alert
          variant="info"
          title="You may not meet the income threshold for free legal aid"
          description={
            <>
              You can still browse our{' '}
              <a href="/resources" className="text-content-link hover:text-content-link-hover underline">
                resources
              </a>{' '}
              for general guidance, or continue anyway if you'd still like to submit a case.
            </>
          }
          className="mb-6"
        />
      )}

      {step === 1 && (
        <div className="space-y-4" aria-live="polite">
          <p className="text-base font-medium text-content-primary">Is your household income below the eligibility threshold?</p>
          <div className="flex gap-3">
            <Button variant={incomeEligible === true ? 'primary' : 'secondary'} onClick={() => handleQ1(true)}>
              Yes
            </Button>
            <Button variant={incomeEligible === false ? 'primary' : 'secondary'} onClick={() => handleQ1(false)}>
              No
            </Button>
          </div>
          {showIncomeNotice && (
            <Button variant="link" onClick={() => setStep(2)}>
              Continue anyway
            </Button>
          )}
        </div>
      )}

      {step === 2 && (
        <div className="space-y-4" aria-live="polite">
          <div className="flex items-start gap-2 p-3 rounded-lg bg-warning-bg">
            <AlertTriangle className="w-5 h-5 text-warning-fg shrink-0 mt-0.5" aria-hidden="true" />
            <p className="text-sm text-warning-fg">
              If you are in immediate physical danger, please answer honestly — we'll connect you with emergency resources right away.
            </p>
          </div>
          <p className="text-base font-medium text-content-primary">
            Is your issue a criminal law matter, or are you in physical danger?
          </p>
          <div className="flex gap-3">
            <Button variant="danger" onClick={() => handleQ2(true)}>
              Yes
            </Button>
            <Button variant="secondary" onClick={() => handleQ2(false)}>
              No
            </Button>
          </div>
        </div>
      )}

      {step === 3 && (
        <div className="space-y-4" aria-live="polite">
          <Select
            label="Which city are you in?"
            required
            placeholder="Select a city"
            options={CITY_OPTIONS}
            value={city}
            onChange={(event) => setCity(event.target.value)}
          />
          <Button size="lg" onClick={handleComplete} disabled={!city}>
            Continue to registration
          </Button>
        </div>
      )}
    </Card>
  );
}
