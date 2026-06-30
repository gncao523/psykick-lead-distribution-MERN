import type { LeadStatus } from '@/lib/types';

const STYLES: Record<LeadStatus, string> = {
  sent: 'bg-green-100 text-green-700',
  unsent: 'bg-amber-100 text-amber-700',
  duplicate: 'bg-slate-200 text-slate-600',
  failed: 'bg-red-100 text-red-700',
};

export default function StatusBadge({ status }: { status: LeadStatus }) {
  return <span className={`badge ${STYLES[status]}`}>{status}</span>;
}
