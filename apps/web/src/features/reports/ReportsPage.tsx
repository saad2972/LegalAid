import { useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
} from 'recharts';
import { Download, BarChart3 } from 'lucide-react';
import { PageHeader, Card, CardHeader, CardTitle, Button, Select, Skeleton, Alert, EmptyState } from '@/components/ui';
import { CHART_COLORS, OUTCOME_COLORS } from '@/lib/chartColors';
import { useReducedMotion } from '@/lib/useReducedMotion';
import { useAuthStore } from '@/stores/authStore';
import { useSupervisorCityLabel } from '@/lib/useSupervisorCityLabel';
import { useCityOptions } from '@/api/useCities';
import { Role } from '@/types';
import {
  useCaseVolumeReport,
  useResolutionTimeReport,
  useOutcomesReport,
  useUtilisationReport,
  downloadReportCsv,
} from './hooks/useReports';
import type { ChartPoint } from '@/types';
import type { ReportFilters, UtilisationPoint } from './api/reports';

function formatDays(value: number): string {
  return `${value} ${value === 1 ? 'day' : 'days'}`;
}

const axisProps = {
  stroke: 'rgb(var(--color-text-secondary))',
  fontSize: 12,
  tickLine: false,
};

type DateRangeOption = 'last-30-days' | 'this-quarter' | 'year-to-date';

const DATE_RANGE_OPTIONS: Array<{ value: DateRangeOption; label: string }> = [
  { value: 'last-30-days', label: 'Last 30 Days' },
  { value: 'this-quarter', label: 'This Quarter' },
  { value: 'year-to-date', label: 'Year-to-Date' },
];

function resolveDateRange(option: DateRangeOption): { from: string; to: string } {
  const now = new Date();
  const to = now.toISOString().slice(0, 10);

  if (option === 'last-30-days') {
    const from = new Date(now);
    from.setDate(from.getDate() - 30);
    return { from: from.toISOString().slice(0, 10), to };
  }

  if (option === 'this-quarter') {
    const quarterStartMonth = Math.floor(now.getMonth() / 3) * 3;
    const from = new Date(now.getFullYear(), quarterStartMonth, 1);
    return { from: from.toISOString().slice(0, 10), to };
  }

  // year-to-date
  const from = new Date(now.getFullYear(), 0, 1);
  return { from: from.toISOString().slice(0, 10), to };
}

interface ChartPanelProps {
  title: string;
  isLoading: boolean;
  isError: boolean;
  isEmpty: boolean;
  onRetry: () => void;
  onExport: () => void;
  children: React.ReactNode;
  tableRows?: Array<{ label: string; value: string }>;
  subtitle?: string;
}

function ChartPanel({ title, isLoading, isError, isEmpty, onRetry, onExport, children, tableRows, subtitle }: ChartPanelProps) {
  return (
    <Card>
      <CardHeader>
        <div>
          <CardTitle>{title}</CardTitle>
          {subtitle && <p className="text-xs text-content-secondary mt-0.5">{subtitle}</p>}
        </div>
        <Button variant="ghost" size="sm" onClick={onExport}>
          <Download className="w-4 h-4" aria-hidden="true" />
          Export CSV
        </Button>
      </CardHeader>

      {isLoading && <Skeleton className="aspect-[16/9] w-full" />}
      {isError && <Alert variant="danger" title="Couldn't load this chart" onRetry={onRetry} />}
      {!isLoading && !isError && isEmpty && (
        <div className="aspect-[16/9] flex items-center justify-center">
          <EmptyState icon={BarChart3} title="No data for this period" />
        </div>
      )}
      {!isLoading && !isError && !isEmpty && (
        <>
          <div className="aspect-[16/9]">
            <ResponsiveContainer width="100%" height="100%">
              {children as React.ReactElement}
            </ResponsiveContainer>
          </div>
          {tableRows && (
            <details className="mt-4">
              <summary className="text-xs font-medium text-content-secondary cursor-pointer">Show data</summary>
              <table className="w-full text-sm mt-2">
                <caption className="sr-only">{title} — data table</caption>
                <thead>
                  <tr className="border-b border-border">
                    <th scope="col" className="text-left py-1.5 font-medium text-content-secondary">
                      Label
                    </th>
                    <th scope="col" className="text-right py-1.5 font-medium text-content-secondary">
                      Value
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {tableRows.map((row) => (
                    <tr key={row.label} className="border-b border-border last:border-0">
                      <td className="py-1.5 text-content-body">{row.label}</td>
                      <td className="py-1.5 text-content-body text-right tabular-nums">{row.value}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </details>
          )}
        </>
      )}
    </Card>
  );
}

function ExportRow({ title, description, onExport }: { title: string; description: string; onExport: () => void }) {
  return (
    <Card compact>
      <div className="flex items-center justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-content-primary">{title}</p>
          <p className="text-xs text-content-secondary mt-0.5">{description}</p>
        </div>
        <Button variant="secondary" size="sm" onClick={onExport}>
          <Download className="w-4 h-4" aria-hidden="true" />
          Export CSV
        </Button>
      </div>
    </Card>
  );
}

export default function ReportsPage() {
  const prefersReducedMotion = useReducedMotion();
  const animation = !prefersReducedMotion;

  const user = useAuthStore((state) => state.user);
  const isAdmin = user?.role === Role.ADMIN;
  const supervisorCityLabel = useSupervisorCityLabel();
  const cityOptions = useCityOptions();

  const [dateRange, setDateRange] = useState<DateRangeOption>('last-30-days');
  const [adminCity, setAdminCity] = useState<string>('');

  const { from, to } = useMemo(() => resolveDateRange(dateRange), [dateRange]);
  const filters: ReportFilters = { from, to, city: isAdmin && adminCity ? adminCity : undefined };
  const cityOnlyFilters = { city: filters.city };

  const caseVolume = useCaseVolumeReport(filters);
  const resolutionTime = useResolutionTimeReport(filters);
  const outcomes = useOutcomesReport(filters);
  const utilisation = useUtilisationReport(cityOnlyFilters);

  const caseVolumeData: ChartPoint[] = caseVolume.data ?? [];
  const resolutionTimeData: ChartPoint[] = resolutionTime.data?.items ?? [];
  const outcomesData: ChartPoint[] = outcomes.data ?? [];
  const utilisationData: UtilisationPoint[] = utilisation.data ?? [];

  const resolutionTimeSubtitle =
    resolutionTime.data && resolutionTimeData.length > 0
      ? `Median: ${formatDays(resolutionTime.data.median)} · P90: ${formatDays(resolutionTime.data.p90)}`
      : undefined;

  const description = isAdmin
    ? 'Performance metrics and impact reporting across the entire system.'
    : `Performance metrics and impact reporting for ${supervisorCityLabel}.`;

  const utilisationChartData = utilisationData.map((d) => ({
    ...d,
    remainingCapacity: Math.max(d.capacity - d.assignedCases, 0),
  }));

  return (
    <div>
      <PageHeader
        title="Reports"
        description={description}
        actions={
          <>
            {isAdmin && (
              <Select
                aria-label="Filter by city"
                value={adminCity}
                onChange={(event) => setAdminCity(event.target.value)}
                options={cityOptions}
                placeholder="All cities"
                className="w-40"
              />
            )}
            <Select
              aria-label="Date range"
              value={dateRange}
              onChange={(event) => setDateRange(event.target.value as DateRangeOption)}
              options={DATE_RANGE_OPTIONS}
              className="w-40"
            />
          </>
        }
      />

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 mt-6">
        <ChartPanel
          title="Case volume by domain"
          isLoading={caseVolume.isLoading}
          isError={caseVolume.isError}
          isEmpty={caseVolumeData.length === 0}
          onRetry={() => caseVolume.refetch()}
          onExport={() => downloadReportCsv('case-volume', filters)}
          tableRows={caseVolumeData.map((d) => ({ label: d.label, value: String(d.value) }))}
        >
          <BarChart data={caseVolumeData}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgb(var(--color-border-default))" />
            <XAxis dataKey="label" {...axisProps} />
            <YAxis {...axisProps} allowDecimals={false} />
            <Tooltip />
            <Bar dataKey="value" fill={CHART_COLORS.primary} radius={[6, 6, 0, 0]} isAnimationActive={animation} />
          </BarChart>
        </ChartPanel>

        <ChartPanel
          title="Resolution time trend"
          isLoading={resolutionTime.isLoading}
          isError={resolutionTime.isError}
          isEmpty={resolutionTimeData.length === 0}
          onRetry={() => resolutionTime.refetch()}
          onExport={() => downloadReportCsv('resolution-time', filters)}
          tableRows={resolutionTimeData.map((d) => ({ label: d.label, value: formatDays(d.value) }))}
          subtitle={resolutionTimeSubtitle}
        >
          <LineChart data={resolutionTimeData}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgb(var(--color-border-default))" />
            <XAxis dataKey="label" {...axisProps} />
            <YAxis {...axisProps} allowDecimals={false} />
            <Tooltip />
            <Line
              type="monotone"
              dataKey="value"
              stroke={CHART_COLORS.primary}
              strokeWidth={2}
              dot={{ r: 3, fill: CHART_COLORS.primary }}
              activeDot={{ r: 5 }}
              isAnimationActive={animation}
            />
          </LineChart>
        </ChartPanel>

        <ChartPanel
          title="Outcome distribution"
          isLoading={outcomes.isLoading}
          isError={outcomes.isError}
          isEmpty={outcomesData.length === 0}
          onRetry={() => outcomes.refetch()}
          onExport={() => downloadReportCsv('outcomes', filters)}
          tableRows={outcomesData.map((d) => ({ label: d.label, value: String(d.value) }))}
        >
          <PieChart>
            <Pie
              data={outcomesData}
              dataKey="value"
              nameKey="label"
              cx="50%"
              cy="50%"
              outerRadius="80%"
              innerRadius="55%"
              stroke="rgb(var(--color-surface-raised))"
              strokeWidth={2}
              isAnimationActive={animation}
            >
              {outcomesData.map((entry) => (
                <Cell key={entry.label} fill={OUTCOME_COLORS[entry.label] ?? OUTCOME_COLORS.Other} />
              ))}
            </Pie>
            <Tooltip />
            <Legend />
          </PieChart>
        </ChartPanel>

        <ChartPanel
          title="Volunteer utilisation"
          isLoading={utilisation.isLoading}
          isError={utilisation.isError}
          isEmpty={utilisationData.length === 0}
          onRetry={() => utilisation.refetch()}
          onExport={() => downloadReportCsv('utilisation', cityOnlyFilters)}
          tableRows={utilisationData.map((d) => ({
            label: d.volunteerName,
            value: `${d.assignedCases} / ${d.capacity} (${d.utilisation}%)`,
          }))}
        >
          <BarChart data={utilisationChartData}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgb(var(--color-border-default))" />
            <XAxis dataKey="volunteerName" {...axisProps} />
            <YAxis {...axisProps} allowDecimals={false} />
            <Tooltip />
            <Legend />
            <Bar
              dataKey="assignedCases"
              name="Assigned cases"
              stackId="capacity"
              fill={CHART_COLORS.primary}
              isAnimationActive={animation}
            />
            <Bar
              dataKey="remainingCapacity"
              name="Remaining capacity"
              stackId="capacity"
              fill={CHART_COLORS.secondary}
              fillOpacity={0.35}
              radius={[6, 6, 0, 0]}
              isAnimationActive={animation}
            />
          </BarChart>
        </ChartPanel>
      </div>

      <div className="mt-8">
        <h2 className="text-sm font-medium text-content-secondary uppercase tracking-wide mb-3">Quick exports</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <ExportRow
            title="Case State History Logs"
            description="Status transition timeline for audit compliance."
            onExport={() => downloadReportCsv('case-state-history', filters)}
          />
          <ExportRow
            title="AI Interaction Logs"
            description="AI accuracy, triage rationale performance, and fallback tracking."
            onExport={() => downloadReportCsv('ai-interaction-log', filters)}
          />
        </div>
      </div>
    </div>
  );
}
