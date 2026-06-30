'use client';

import type { Lead } from '@/lib/types';
import StatusBadge from '@/components/StatusBadge';

function formatDate(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

interface Props {
  leads: Lead[];
  /** Show the "Assigned client" column (hidden on a single client's own page). */
  showClient?: boolean;
  /** When provided, unsent leads get an "Assign" action invoking this callback. */
  onAssign?: (lead: Lead) => void;
}

export default function LeadsTable({ leads, showClient = true, onAssign }: Props) {
  return (
    <div className="card overflow-x-auto">
      <table className="w-full text-left text-sm">
        <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
          <tr>
            <th className="px-4 py-3">Name</th>
            <th className="px-4 py-3">Email</th>
            <th className="px-4 py-3">Phone</th>
            <th className="px-4 py-3">IP address</th>
            <th className="px-4 py-3">Form</th>
            {showClient && <th className="px-4 py-3">Client</th>}
            <th className="px-4 py-3">Received</th>
            <th className="px-4 py-3">Status</th>
            {onAssign && <th className="px-4 py-3 text-right">Action</th>}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {leads.map((lead) => (
            <tr key={lead.id} className="hover:bg-slate-50">
              <td className="px-4 py-3 font-medium text-slate-800">{lead.name}</td>
              <td className="px-4 py-3">{lead.email}</td>
              <td className="px-4 py-3">{lead.phone || '—'}</td>
              <td className="px-4 py-3 font-mono text-xs">{lead.ipAddress || '—'}</td>
              <td className="px-4 py-3">{lead.formName}</td>
              {showClient && (
                <td className="px-4 py-3">{lead.client ? lead.client.name : '—'}</td>
              )}
              <td className="px-4 py-3 whitespace-nowrap">{formatDate(lead.createdAt)}</td>
              <td className="px-4 py-3">
                <StatusBadge status={lead.status} />
              </td>
              {onAssign && (
                <td className="px-4 py-3 text-right">
                  {lead.status === 'unsent' ? (
                    <button
                      onClick={() => onAssign(lead)}
                      className="text-brand-600 hover:underline"
                    >
                      Assign
                    </button>
                  ) : (
                    <span className="text-slate-300">—</span>
                  )}
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
