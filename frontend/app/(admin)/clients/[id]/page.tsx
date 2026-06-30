'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { api } from '@/lib/api';
import type { Client, Lead } from '@/lib/types';
import { workingDaysLabel } from '@/lib/constants';
import PageHeader from '@/components/PageHeader';
import { Loading, ErrorState, EmptyState } from '@/components/States';
import LeadsTable from '@/components/LeadsTable';

export default function ClientDetailPage() {
  const params = useParams();
  const id = params.id as string;

  const [client, setClient] = useState<Client | null>(null);
  const [leads, setLeads] = useState<Lead[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api<{ client: Client; leads: Lead[] }>(`clients/${id}/leads`)
      .then((res) => {
        setClient(res.client);
        setLeads(res.leads);
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) return <Loading />;
  if (error) return <ErrorState message={error} />;
  if (!client) return null;

  return (
    <div>
      <PageHeader
        title={client.name}
        subtitle="Leads received by this client."
        action={
          <Link href="/clients" className="btn-secondary">
            ← Back to clients
          </Link>
        }
      />

      <div className="card mb-6 grid grid-cols-2 gap-4 p-5 sm:grid-cols-4">
        <Detail label="Status" value={client.active ? 'Active' : 'Inactive'} />
        <Detail label="Daily cap" value={client.dailyCap === 0 ? 'Unlimited' : String(client.dailyCap)} />
        <Detail label="Timezone" value={client.timezone} />
        <Detail label="Open hours" value={`${client.openTime}–${client.closeTime}`} />
        <Detail label="Working days" value={workingDaysLabel(client.workingDays)} />
        <Detail label="Total leads" value={String(leads.length)} />
      </div>

      {leads.length === 0 ? (
        <EmptyState title="No leads yet" hint="This client has not received any leads." />
      ) : (
        <LeadsTable leads={leads} showClient={false} />
      )}
    </div>
  );
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-xs uppercase tracking-wide text-slate-400">{label}</p>
      <p className="mt-0.5 font-medium text-slate-700">{value}</p>
    </div>
  );
}
