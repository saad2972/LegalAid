import { useState } from 'react';
import type { FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { PageHeader, Card, Textarea, Select, Checkbox, Button, Alert, FileUploadZone } from '@/components/ui';
import { getErrorEnvelope } from '@/utils/errors';
import { useCityOptions } from '@/api/useCities';
import { uploadDocument } from '@/features/documents/api/documents';
import { useCreateCase } from './hooks/useCases';

export default function NewCasePage() {
  const navigate = useNavigate();
  const createCase = useCreateCase();
  const CITY_OPTIONS = useCityOptions();
  const [description, setDescription] = useState('');
  const [city, setCity] = useState('');
  const [consent, setConsent] = useState(false);
  const [pendingFile, setPendingFile] = useState<File | null>(null);

  const errorEnvelope = getErrorEnvelope(createCase.error);
  const descriptionTooShort = description.length > 0 && description.length < 50;

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (description.length < 50) return;
    createCase.mutate(
      { description, city },
      {
        onSuccess: async (createdCase) => {
          if (pendingFile) {
            await uploadDocument({ caseId: createdCase.id, file: pendingFile, docType: 'other' });
          }
          navigate(`/cases/${createdCase.id}`);
        },
      },
    );
  }

  return (
    <div>
      <PageHeader title="Submit a new problem" />
      <Card className="max-w-2xl">
        {errorEnvelope && <Alert variant="danger" title={errorEnvelope.message} className="mb-4" />}

        <form onSubmit={handleSubmit} noValidate className="space-y-6" aria-live="polite">
          <Textarea
            label="Description"
            required
            rows={6}
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            helperText={`Describe the problem in your own words — the more you can share, the better we can help. (${description.length}/50 minimum characters)`}
            error={descriptionTooShort ? 'Please share at least 50 characters so a volunteer has enough context.' : undefined}
          />

          <Select label="City" required placeholder="Select a city" options={CITY_OPTIONS} value={city} onChange={(event) => setCity(event.target.value)} />

          <div>
            <p className="text-sm font-medium text-content-primary mb-1">Attach a document (optional)</p>
            <FileUploadZone onFileSelected={setPendingFile} />
          </div>

          <Checkbox
            label="I understand this is a volunteer service and not a substitute for a lawyer-client relationship."
            required
            checked={consent}
            onChange={(event) => setConsent(event.target.checked)}
          />

          <Button type="submit" size="lg" loading={createCase.isPending} disabled={!consent || description.length < 50}>
            Submit
          </Button>
        </form>
      </Card>
    </div>
  );
}
