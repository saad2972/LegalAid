import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { format } from 'date-fns';
import { Inbox } from 'lucide-react';
import { PageHeader, Card, Input, Select, Button, UrgencyBadge, EmptyState, SkeletonList, Alert } from '@/components/ui';
import { useCasesList, useClaimCase } from './hooks/useCases';
import { useClaimErrorHandler } from './utils/claimErrorHandling';

const DOMAIN_OPTIONS = [
  { value: 'family', label: 'Family' },
  { value: 'tenancy', label: 'Tenancy' },
  { value: 'employment', label: 'Employment' },
  { value: 'immigration', label: 'Immigration' },
  { value: 'other', label: 'Other' },
];

const URGENCY_OPTIONS = [
  { value: 'high', label: 'High' },
  { value: 'medium', label: 'Medium' },
  { value: 'low', label: 'Low' },
];

function ClaimButton({ caseId }: { caseId: string }) {
  const claimCase = useClaimCase(caseId);
  const handleClaimError = useClaimErrorHandler();

  return (
    <Button
      size="sm"
      loading={claimCase.isPending}
      onClick={(event) => {
        event.preventDefault();
        event.stopPropagation();
        claimCase.mutate(undefined, { onError: handleClaimError });
      }}
    >
      Claim Case
    </Button>
  );
}

export default function CitizenCasesPage() {
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [domain, setDomain] = useState('');
  const [urgency, setUrgency] = useState('');

  const { data, isLoading, isError, refetch } = useCasesList({
    view: 'queue',
    ...(domain ? { domain } : {}),
    ...(urgency ? { urgency } : {}),
    pageSize: 100,
  });

  const cases = data?.items ?? [];
  const filteredCases = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return cases;
    return cases.filter(
      (c) => c.title.toLowerCase().includes(term) || c.description.toLowerCase().includes(term),
    );
  }, [cases, search]);

  return (
    <div>
      <PageHeader title="Citizen Cases" description="Browse all unclaimed cases submitted in your city" />

      <div className="flex flex-col md:flex-row md:items-center gap-3 mb-6">
        <Input
          aria-label="Search cases"
          placeholder="Search by keyword"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          className="md:w-64"
        />
        <Select
          aria-label="Filter by legal domain"
          placeholder="All domains"
          options={DOMAIN_OPTIONS}
          value={domain}
          onChange={(event) => setDomain(event.target.value)}
          className="md:w-44"
        />
        <Select
          aria-label="Filter by urgency"
          placeholder="All urgency levels"
          options={URGENCY_OPTIONS}
          value={urgency}
          onChange={(event) => setUrgency(event.target.value)}
          className="md:w-44"
        />
      </div>

      {isLoading && <SkeletonList rows={6} label="Loading cases" />}
      {isError && <Alert variant="danger" title="Couldn't load cases" onRetry={() => refetch()} />}
      {!isLoading && !isError && filteredCases.length === 0 && (
        <EmptyState icon={Inbox} title="No cases match your filters" />
      )}

      {!isLoading && filteredCases.length > 0 && (
        <Card className="p-0 overflow-x-auto">
          <table className="w-full text-sm">
            <caption className="sr-only">Unclaimed cases in your city</caption>
            <thead>
              <tr className="border-b border-border">
                <th scope="col" className="text-left px-4 py-3 font-medium text-content-secondary uppercase text-xs tracking-wide">Date Submitted</th>
                <th scope="col" className="text-left px-4 py-3 font-medium text-content-secondary uppercase text-xs tracking-wide">Urgency</th>
                <th scope="col" className="text-left px-4 py-3 font-medium text-content-secondary uppercase text-xs tracking-wide">Domain</th>
                <th scope="col" className="text-left px-4 py-3 font-medium text-content-secondary uppercase text-xs tracking-wide">AI Summary</th>
                <th scope="col" className="text-right px-4 py-3 font-medium text-content-secondary uppercase text-xs tracking-wide">Action</th>
              </tr>
            </thead>
            <tbody>
              {filteredCases.map((c) => (
                <tr
                  key={c.id}
                  onClick={() => navigate(`/cases/${c.id}`)}
                  className="border-b border-border last:border-0 hover:bg-surface-hover transition-colors duration-fast cursor-pointer"
                >
                  <td className="px-4 py-3 text-content-secondary whitespace-nowrap">
                    {format(new Date(c.createdAt), 'MMM d, yyyy')}
                  </td>
                  <td className="px-4 py-3">
                    <UrgencyBadge urgency={c.urgency} size="sm" />
                  </td>
                  <td className="px-4 py-3">
                    {c.domain && (
                      <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-slate-100 text-slate-700 capitalize">
                        {c.domain}
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-content-body max-w-sm truncate">
                    {c.classification?.rationale ?? c.description}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <ClaimButton caseId={c.id} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}
    </div>
  );
}
