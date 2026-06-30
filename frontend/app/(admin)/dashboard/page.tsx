'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { api } from '@/lib/api';
import type { LeadStats } from '@/lib/types';
import PageHeader from '@/components/PageHeader';
import { Loading, ErrorState } from '@/components/States';

const STATUS_CARDS: { key: keyof LeadStats['byStatus']; label: string; color: string }[] = [
  { key: 'sent', label: 'Sent', color: 'text-green-600' },
  { key: 'unsent', label: 'Unsent', color: 'text-amber-600' },
  { key: 'duplicate', label: 'Duplicate', color: 'text-slate-500' },
  { key: 'failed', label: 'Failed', color: 'text-red-600' },
];

export default function DashboardPage() {
  const [stats, setStats] = useState<LeadStats | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api<LeadStats>('leads/stats')
      .then(setStats)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <Loading />;
  if (error) return <ErrorState message={error} />;
  if (!stats) return null;

  return (
    <div>
      <PageHeader title="Dashboard" subtitle="Overview of leads and platform setup." />

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
        <Stat label="Total Leads" value={stats.totalLeads} color="text-slate-800" />
        <Stat label="Clients" value={stats.totalClients} color="text-brand-600" />
        {STATUS_CARDS.map((c) => (
          <Stat key={c.key} label={c.label} value={stats.byStatus[c.key]} color={c.color} />
        ))}
      </div>

      <div className="mt-8 grid gap-4 sm:grid-cols-2">
        <SetupCard
          ok={stats.hasForm}
          title="Lead Form"
          okText="A form has been created."
          missingText="No form yet — create one to start capturing leads."
          href="/form"
          cta="Go to Lead Form"
        />
        <SetupCard
          ok={stats.hasDistribution}
          title="Distribution"
          okText="A distribution is configured."
          missingText="No distribution yet — create one to assign leads to clients."
          href="/distribution"
          cta="Go to Distribution"
        />
      </div>
    </div>
  );
}

function Stat({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <div className="card p-4">
      <p className="text-xs uppercase tracking-wide text-slate-400">{label}</p>
      <p className={`mt-1 text-2xl font-semibold ${color}`}>{value}</p>
    </div>
  );
}

function SetupCard({
  ok,
  title,
  okText,
  missingText,
  href,
  cta,
}: {
  ok: boolean;
  title: string;
  okText: string;
  missingText: string;
  href: string;
  cta: string;
}) {
  return (
    <div className="card p-5">
      <div className="flex items-center justify-between">
        <h3 className="font-semibold text-slate-800">{title}</h3>
        <span className={`badge ${ok ? 'bg-green-100 text-green-700' : 'bg-amber-100 text-amber-700'}`}>
          {ok ? 'Ready' : 'Not set up'}
        </span>
      </div>
      <p className="mt-2 text-sm text-slate-500">{ok ? okText : missingText}</p>
      <Link href={href} className="btn-secondary mt-4">
        {cta}
      </Link>
    </div>
  );
}
