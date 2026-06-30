'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { api } from '@/lib/api';
import type { Distribution, Lead, LeadStatus } from '@/lib/types';
import PageHeader from '@/components/PageHeader';
import { Loading, ErrorState, EmptyState } from '@/components/States';
import LeadsTable from '@/components/LeadsTable';
import AssignModal from '@/components/AssignModal';

const STATUSES: (LeadStatus | 'all')[] = ['all', 'sent', 'unsent', 'duplicate', 'failed'];

export default function DistributionDetailPage() {
  const [distribution, setDistribution] = useState<Distribution | null>(null);
  const [leads, setLeads] = useState<Lead[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<LeadStatus | 'all'>('all');
  const [assignLead, setAssignLead] = useState<Lead | null>(null);

  const load = useCallback(() => {
    api<{ distribution: Distribution; leads: Lead[] }>('distribution/leads')
      .then((res) => {
        setDistribution(res.distribution);
        setLeads(res.leads);
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  useEffect(load, [load]);

  if (loading) return <Loading />;
  if (error) return <ErrorState message={error} />;

  const filtered = filter === 'all' ? leads : leads.filter((l) => l.status === filter);
  const counts = leads.reduce(
    (acc, l) => {
      acc[l.status] += 1;
      return acc;
    },
    { sent: 0, unsent: 0, duplicate: 0, failed: 0 } as Record<LeadStatus, number>,
  );

  return (
    <div>
      <PageHeader
        title="Distribution Detail"
        subtitle="Complete history of leads that passed through the distribution."
        action={
          <Link href="/distribution" className="btn-secondary">
            ← Back to distribution
          </Link>
        }
      />

      <div className="mb-4 flex flex-wrap gap-2">
        {STATUSES.map((s) => (
          <button
            key={s}
            onClick={() => setFilter(s)}
            className={`rounded-md border px-3 py-1.5 text-sm font-medium capitalize ${
              filter === s
                ? 'border-brand-600 bg-brand-50 text-brand-700'
                : 'border-slate-300 bg-white text-slate-600 hover:bg-slate-100'
            }`}
          >
            {s}
            {s !== 'all' && ` (${counts[s]})`}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <EmptyState title="No leads to show" hint="No leads match this filter yet." />
      ) : (
        <LeadsTable leads={filtered} onAssign={(lead) => setAssignLead(lead)} />
      )}

      <AssignModal lead={assignLead} onClose={() => setAssignLead(null)} onAssigned={load} />
    </div>
  );
}
