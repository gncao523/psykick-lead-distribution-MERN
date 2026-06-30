'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { api, ApiError } from '@/lib/api';
import type { Client, Distribution } from '@/lib/types';
import PageHeader from '@/components/PageHeader';
import { Loading, ErrorState, Banner } from '@/components/States';
import Modal from '@/components/Modal';
import DistributionEditor from '@/components/DistributionEditor';

export default function DistributionPage() {
  const [distribution, setDistribution] = useState<Distribution | null>(null);
  const [allClients, setAllClients] = useState<Client[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [creating, setCreating] = useState(false);
  const [popup, setPopup] = useState<string | null>(null);

  const load = useCallback(() => {
    api<{ distribution: Distribution | null; allClients: Client[] }>('distribution')
      .then((res) => {
        setDistribution(res.distribution);
        setAllClients(res.allClients);
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  useEffect(load, [load]);

  async function handleCreate() {
    setCreating(true);
    try {
      await api('distribution', { method: 'POST', body: {} });
      load();
    } catch (e) {
      // The spec requires showing this exact message in a popup when no form exists.
      if (e instanceof ApiError) {
        setPopup(e.message);
      } else {
        setPopup('Something went wrong creating the distribution.');
      }
    } finally {
      setCreating(false);
    }
  }

  if (loading) return <Loading />;
  if (error) return <ErrorState message={error} />;

  return (
    <div>
      <PageHeader
        title="Distribution"
        subtitle="The single rule set that assigns leads to clients. Auto-attached to the form."
        action={
          distribution && (
            <Link href="/distribution/detail" className="btn-secondary">
              View distribution detail
            </Link>
          )
        }
      />

      {distribution ? (
        <div className="space-y-6">
          <div className="card p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="font-semibold text-slate-800">{distribution.name}</h3>
                <p className="text-sm text-slate-500">
                  Attached to form: <span className="font-medium">{distribution.form?.name}</span>
                </p>
              </div>
              <span className="badge bg-green-100 text-green-700">active</span>
            </div>
          </div>

          <DistributionEditor
            distribution={distribution}
            allClients={allClients}
            onSaved={load}
          />
        </div>
      ) : (
        <div className="card max-w-xl p-6">
          <Banner kind="info">
            No distribution exists yet. Only one distribution can be created, and a form must
            exist first.
          </Banner>
          <button className="btn-primary mt-4" onClick={handleCreate} disabled={creating}>
            {creating ? 'Creating…' : 'Create distribution'}
          </button>
        </div>
      )}

      <Modal open={popup !== null} title="Cannot create distribution" onClose={() => setPopup(null)}>
        <p className="text-slate-700">{popup}</p>
        <div className="mt-5 flex justify-end gap-2">
          <Link href="/form" className="btn-primary">
            Create a form
          </Link>
          <button className="btn-secondary" onClick={() => setPopup(null)}>
            Close
          </button>
        </div>
      </Modal>
    </div>
  );
}
