'use client';

import { useCallback, useEffect, useState } from 'react';
import { api } from '@/lib/api';
import type { Lead, LeadStatus } from '@/lib/types';
import PageHeader from '@/components/PageHeader';
import { Loading, ErrorState, EmptyState } from '@/components/States';
import LeadsTable from '@/components/LeadsTable';
import AssignModal from '@/components/AssignModal';

const STATUSES: (LeadStatus | 'all')[] = ['all', 'sent', 'unsent', 'duplicate', 'failed'];

export default function LeadsPage() {
  const [leads, setLeads] = useState<Lead[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<LeadStatus | 'all'>('all');
  const [assignLead, setAssignLead] = useState<Lead | null>(null);

  const load = useCallback(() => {
    api<{ leads: Lead[] }>('leads')
      .then((res) => setLeads(res.leads))
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  useEffect(load, [load]);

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
      <PageHeader title="Leads" subtitle="Every lead submitted through the public form." />

      {loading ? (
        <Loading />
      ) : error ? (
        <ErrorState message={error} />
      ) : (
        <>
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
            <EmptyState
              title="No leads yet"
              hint="Leads will appear here once the public form is submitted."
            />
          ) : (
            <LeadsTable leads={filtered} onAssign={(lead) => setAssignLead(lead)} />
          )}
        </>
      )}

      <AssignModal lead={assignLead} onClose={() => setAssignLead(null)} onAssigned={load} />
    </div>
  );
}
