import { formatDistanceToNow, differenceInDays, format } from 'date-fns';

/** "2 hours ago", "3 days ago" — used for timestamps under 7 days old. */
export function formatRelative(iso: string): string {
  return formatDistanceToNow(new Date(iso), { addSuffix: true });
}

/** "12 Feb 2026" — used for timestamps 7 days or older. */
export function formatAbsolute(iso: string): string {
  return format(new Date(iso), 'd MMM yyyy');
}

/** Relative for <7 days, absolute for >=7 days (UI spec §14.3). */
export function formatTimestamp(iso: string): string {
  return differenceInDays(new Date(), new Date(iso)) < 7 ? formatRelative(iso) : formatAbsolute(iso);
}

export interface DisplayTimestamp {
  /** Visible text — relative if <7 days old, absolute otherwise. */
  display: string;
  /** Full absolute date for the `title` attribute, for keyboard/screen-reader users (§14.3). */
  title: string;
}

export function getDisplayTimestamp(iso: string): DisplayTimestamp {
  return { display: formatTimestamp(iso), title: formatAbsolute(iso) };
}
