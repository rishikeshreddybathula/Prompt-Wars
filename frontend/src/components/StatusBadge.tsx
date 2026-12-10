interface Props {
  status: string;
}

const STYLES: Record<string, string> = {
  lost: 'bg-lost-container text-on-lost-container border-lost/20',
  found: 'bg-found-container text-on-found-container border-found/20',
  returned: 'bg-returned-container text-on-returned-container border-returned/20',
  pending: 'bg-surface-container text-on-surface-variant border-outline-variant',
  notified: 'bg-matched-container text-on-matched-container border-matched/20',
  claimed: 'bg-primary-container text-on-primary-container border-primary/20',
  pending_answers: 'bg-found-container text-on-found-container border-found/20',
  under_review: 'bg-matched-container text-on-matched-container border-matched/20',
  approved: 'bg-returned-container text-on-returned-container border-returned/20',
  rejected: 'bg-lost-container text-on-lost-container border-lost/20',
  scheduled: 'bg-matched-container text-on-matched-container border-matched/20',
  completed: 'bg-returned-container text-on-returned-container border-returned/20',
};

export function StatusBadge({ status }: Props) {
  const label = status.replace(/_/g, ' ').toUpperCase();
  const cls = STYLES[status] || 'bg-surface-container text-on-surface-variant border-outline-variant';
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold tracking-wide border ${cls}`}
    >
      {label}
    </span>
  );
}
