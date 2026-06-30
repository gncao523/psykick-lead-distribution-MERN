'use client';

import { useEffect, useState } from 'react';
import type { Client, Lead } from '@/lib/types';
import { api } from '@/lib/api';
import Modal from '@/components/Modal';
import { Banner } from '@/components/States';

interface Props {
  lead: Lead | null;
  onClose: () => void;
  onAssigned: () => void;
}

/** Modal to manually assign an unsent lead to a chosen client. */
export default function AssignModal({ lead, onClose, onAssigned }: Props) {
  const [clients, setClients] = useState<Client[]>([]);
  const [clientId, setClientId] = useState<number | ''>('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!lead) return;
    setError(null);
    setClientId('');
    api<{ clients: Client[] }>('clients')
      .then((res) => setClients(res.clients))
      .catch((e) => setError(e.message));
  }, [lead]);

  async function handleAssign() {
    if (clientId === '') return;
    setLoading(true);
    setError(null);
    try {
      await api(`leads/${lead!.id}/assign`, { method: 'POST', body: { clientId } });
      onAssigned();
      onClose();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to assign lead');
    } finally {
      setLoading(false);
    }
  }

  return (
    <Modal open={lead !== null} title="Assign lead to a client" onClose={onClose}>
      {lead && (
        <div className="space-y-4">
          {error && <Banner kind="error">{error}</Banner>}
          <p className="text-sm text-slate-600">
            Assigning <span className="font-medium">{lead.name}</span> ({lead.email}).
          </p>
          <div>
            <label className="label">Client</label>
            <select
              className="input"
              value={clientId}
              onChange={(e) => setClientId(e.target.value ? Number(e.target.value) : '')}
            >
              <option value="">Select a client…</option>
              {clients.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                  {!c.active ? ' (inactive)' : ''}
                </option>
              ))}
            </select>
          </div>
          <div className="flex justify-end gap-2">
            <button className="btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button
              className="btn-primary"
              onClick={handleAssign}
              disabled={loading || clientId === ''}
            >
              {loading ? 'Assigning…' : 'Assign'}
            </button>
          </div>
        </div>
      )}
    </Modal>
  );
}
