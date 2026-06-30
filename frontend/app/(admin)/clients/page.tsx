'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { api } from '@/lib/api';
import type { Client } from '@/lib/types';
import { workingDaysLabel } from '@/lib/constants';
import PageHeader from '@/components/PageHeader';
import { Loading, ErrorState, EmptyState } from '@/components/States';
import Modal from '@/components/Modal';
import ClientForm, { ClientFormValues } from '@/components/ClientForm';

export default function ClientsPage() {
  const [clients, setClients] = useState<Client[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Client | null>(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const load = useCallback(() => {
    setLoading(true);
    api<{ clients: Client[] }>('clients')
      .then((res) => setClients(res.clients))
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  useEffect(load, [load]);

  function openCreate() {
    setEditing(null);
    setFormError(null);
    setModalOpen(true);
  }

  function openEdit(client: Client) {
    setEditing(client);
    setFormError(null);
    setModalOpen(true);
  }

  async function handleSubmit(values: ClientFormValues) {
    setSaving(true);
    setFormError(null);
    try {
      if (editing) {
        await api(`clients/${editing.id}`, { method: 'PUT', body: values });
      } else {
        await api('clients', { method: 'POST', body: values });
      }
      setModalOpen(false);
      load();
    } catch (e) {
      setFormError(e instanceof Error ? e.message : 'Failed to save client');
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(client: Client) {
    if (!confirm(`Delete client "${client.name}"? This cannot be undone.`)) return;
    try {
      await api(`clients/${client.id}`, { method: 'DELETE' });
      load();
    } catch (e) {
      alert(e instanceof Error ? e.message : 'Failed to delete client');
    }
  }

  return (
    <div>
      <PageHeader
        title="Clients"
        subtitle="Receiving accounts that leads can be assigned to."
        action={
          <button className="btn-primary" onClick={openCreate}>
            + New Client
          </button>
        }
      />

      {loading ? (
        <Loading />
      ) : error ? (
        <ErrorState message={error} />
      ) : clients.length === 0 ? (
        <EmptyState title="No clients yet" hint="Create your first client to begin." />
      ) : (
        <div className="card overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Daily cap</th>
                <th className="px-4 py-3">Timezone</th>
                <th className="px-4 py-3">Hours</th>
                <th className="px-4 py-3">Days</th>
                <th className="px-4 py-3">Leads</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {clients.map((c) => (
                <tr key={c.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3 font-medium text-slate-800">{c.name}</td>
                  <td className="px-4 py-3">
                    <span
                      className={`badge ${c.active ? 'bg-green-100 text-green-700' : 'bg-slate-200 text-slate-500'}`}
                    >
                      {c.active ? 'active' : 'inactive'}
                    </span>
                  </td>
                  <td className="px-4 py-3">{c.dailyCap === 0 ? '∞' : c.dailyCap}</td>
                  <td className="px-4 py-3">{c.timezone}</td>
                  <td className="px-4 py-3">
                    {c.openTime}–{c.closeTime}
                  </td>
                  <td className="px-4 py-3">{workingDaysLabel(c.workingDays)}</td>
                  <td className="px-4 py-3">{c._count?.leads ?? 0}</td>
                  <td className="px-4 py-3">
                    <div className="flex justify-end gap-2">
                      <Link href={`/clients/${c.id}`} className="text-brand-600 hover:underline">
                        View
                      </Link>
                      <button onClick={() => openEdit(c)} className="text-slate-600 hover:underline">
                        Edit
                      </button>
                      <button
                        onClick={() => handleDelete(c)}
                        className="text-red-600 hover:underline"
                      >
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal
        open={modalOpen}
        title={editing ? 'Edit Client' : 'New Client'}
        onClose={() => setModalOpen(false)}
      >
        <ClientForm
          initial={editing ?? undefined}
          submitting={saving}
          error={formError}
          onSubmit={handleSubmit}
          onCancel={() => setModalOpen(false)}
        />
      </Modal>
    </div>
  );
}
