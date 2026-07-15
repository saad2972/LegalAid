import { FileText, HelpCircle } from 'lucide-react';
import { Card, SectionHeader } from '@/components/ui';

// Neither destination exists as a route yet (no drafting shortcut or help
// center page) — surfaced as disabled placeholders rather than wired to a
// route that doesn't exist, per product decision to ship the layout now and
// wire these up once those pages are built.
const QUICK_LINKS = [
  { label: 'Draft Advice', icon: FileText },
  { label: 'Help Center', icon: HelpCircle },
];

export function QuickLinksCard() {
  return (
    <Card compact>
      <SectionHeader title="Quick Actions" />
      <div className="space-y-2 mt-2">
        {QUICK_LINKS.map(({ label, icon: Icon }) => (
          <button
            key={label}
            type="button"
            disabled
            title="Coming soon"
            className="w-full flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium text-content-secondary bg-surface-hover/50 cursor-not-allowed"
          >
            <Icon className="w-4 h-4" aria-hidden="true" />
            {label}
          </button>
        ))}
      </div>
    </Card>
  );
}
