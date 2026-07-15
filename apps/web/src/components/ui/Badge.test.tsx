import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { StatusBadge } from './Badge';
import type { CaseStatus } from '@/types';

const EXPECTED: Record<CaseStatus, { label: string; className: string }> = {
  NEW: { label: 'New', className: 'bg-status-new-bg' },
  TRIAGED: { label: 'Triaged', className: 'bg-status-triaged-bg' },
  ASSIGNED: { label: 'Assigned', className: 'bg-status-assigned-bg' },
  IN_PROGRESS: { label: 'In progress', className: 'bg-status-in-progress-bg' },
  AWAITING_CITIZEN: { label: 'Awaiting response', className: 'bg-status-awaiting-citizen-bg' },
  RESOLVED: { label: 'Resolved', className: 'bg-status-resolved-bg' },
  CLOSED: { label: 'Closed', className: 'bg-status-closed-bg' },
};

describe('StatusBadge', () => {
  (Object.keys(EXPECTED) as CaseStatus[]).forEach((status) => {
    it(`renders the correct label and colour token for ${status}`, () => {
      render(<StatusBadge status={status} />);

      const { label, className } = EXPECTED[status];
      const badge = screen.getByLabelText(label);

      expect(badge).toBeInTheDocument();
      expect(badge).toHaveClass(className);
    });
  });
});
