'use client';

import { useMemo, useState } from 'react';
import type { Client, Distribution } from '@/lib/types';
import { api } from '@/lib/api';
import { Banner } from '@/components/States';

interface Row {
  clientId: number;
  name: string;
  included: boolean;
  active: boolean;
  percentage: number;
}

interface Props {
  distribution: Distribution;
  allClients: Client[];
  onSaved: () => void;
}

/** Lets the admin pick which clients are in the distribution and set their share. */
export default function DistributionEditor({ distribution, allClients, onSaved }: Props) {
  const initialRows = useMemo<Row[]>(() => {
    const settings = new Map(distribution.clients?.map((dc) => [dc.clientId, dc]) ?? []);
    return allClients.map((c) => {
      const dc = settings.get(c.id);
      return {
        clientId: c.id,
        name: c.name,
        included: Boolean(dc),
        active: dc?.active ?? true,
        percentage: dc?.percentage ?? 0,
      };
    });
  }, [distribution, allClients]);

  const [rows, setRows] = useState<Row[]>(initialRows);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  function update(clientId: number, patch: Partial<Row>) {
    setRows((prev) => prev.map((r) => (r.clientId === clientId ? { ...r, ...patch } : r)));
    setSuccess(false);
  }

  const includedRows = rows.filter((r) => r.included);
  const totalPct = includedRows.reduce((sum, r) => sum + (Number(r.percentage) || 0), 0);

  async function handleSave() {
    setSaving(true);
    setError(null);
    try {
      await api('distribution', {
        method: 'PUT',
        body: {
          clients: includedRows.map((r) => ({
            clientId: r.clientId,
            percentage: Number(r.percentage) || 0,
            active: r.active,
          })),
        },
      });
      setSuccess(true);
      onSaved();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to save distribution');
    } finally {
      setSaving(false);
    }
  }

  if (allClients.length === 0) {
    return <Banner kind="info">Create some clients first, then add them to the distribution.</Banner>;
  }

  return (
    <div className="space-y-4">
      {error && <Banner kind="error">{error}</Banner>}
      {success && <Banner kind="success">Distribution settings saved.</Banner>}

      <div className="card overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
            <tr>
              <th className="px-4 py-3">In distribution</th>
              <th className="px-4 py-3">Client</th>
              <th className="px-4 py-3">Percentage</th>
              <th className="px-4 py-3">Active</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rows.map((r) => (
              <tr key={r.clientId} className={r.included ? '' : 'opacity-60'}>
                <td className="px-4 py-3">
                  <input
                    type="checkbox"
                    checked={r.included}
                    onChange={(e) => update(r.clientId, { included: e.target.checked })}
                  />
                </td>
                <td className="px-4 py-3 font-medium text-slate-800">{r.name}</td>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-1">
                    <input
                      type="number"
                      min={0}
                      max={100}
                      step={1}
                      className="input w-24"
                      value={r.percentage}
                      disabled={!r.included}
                      onChange={(e) => update(r.clientId, { percentage: Number(e.target.value) })}
                    />
                    <span className="text-slate-400">%</span>
                  </div>
                </td>
                <td className="px-4 py-3">
                  <input
                    type="checkbox"
                    checked={r.active}
                    disabled={!r.included}
                    onChange={(e) => update(r.clientId, { active: e.target.checked })}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="flex items-center justify-between">
        <p className={`text-sm ${totalPct === 100 ? 'text-green-600' : 'text-slate-500'}`}>
          Total of included clients: <span className="font-semibold">{totalPct}%</span>
          {totalPct !== 100 && ' (does not need to equal 100, but typically should)'}
        </p>
        <button className="btn-primary" onClick={handleSave} disabled={saving}>
          {saving ? 'Saving…' : 'Save settings'}
        </button>
      </div>
    </div>
  );
}
