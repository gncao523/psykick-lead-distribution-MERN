'use client';

import { useState } from 'react';
import type { Client } from '@/lib/types';
import { TIMEZONES, WEEKDAYS, parseWorkingDays } from '@/lib/constants';
import { Banner } from '@/components/States';

export interface ClientFormValues {
  name: string;
  active: boolean;
  dailyCap: number;
  timezone: string;
  openTime: string;
  closeTime: string;
  workingDays: string;
}

interface Props {
  initial?: Client;
  submitting: boolean;
  error?: string | null;
  onSubmit: (values: ClientFormValues) => void;
  onCancel: () => void;
}

export default function ClientForm({ initial, submitting, error, onSubmit, onCancel }: Props) {
  const [name, setName] = useState(initial?.name ?? '');
  const [active, setActive] = useState(initial?.active ?? true);
  const [dailyCap, setDailyCap] = useState(initial?.dailyCap ?? 10);
  const [timezone, setTimezone] = useState(initial?.timezone ?? 'UTC');
  const [openTime, setOpenTime] = useState(initial?.openTime ?? '09:00');
  const [closeTime, setCloseTime] = useState(initial?.closeTime ?? '18:00');
  const [days, setDays] = useState<number[]>(
    initial ? parseWorkingDays(initial.workingDays) : [1, 2, 3, 4, 5],
  );

  function toggleDay(value: number) {
    setDays((prev) =>
      prev.includes(value) ? prev.filter((d) => d !== value) : [...prev, value].sort(),
    );
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    onSubmit({
      name: name.trim(),
      active,
      dailyCap: Number(dailyCap),
      timezone,
      openTime,
      closeTime,
      workingDays: [...days].sort((a, b) => a - b).join(','),
    });
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {error && <Banner kind="error">{error}</Banner>}

      <div>
        <label className="label">Client name</label>
        <input className="input" value={name} onChange={(e) => setName(e.target.value)} required />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="label">Daily cap (0 = unlimited)</label>
          <input
            type="number"
            min={0}
            className="input"
            value={dailyCap}
            onChange={(e) => setDailyCap(Number(e.target.value))}
          />
        </div>
        <div>
          <label className="label">Timezone</label>
          <select className="input" value={timezone} onChange={(e) => setTimezone(e.target.value)}>
            {TIMEZONES.map((tz) => (
              <option key={tz} value={tz}>
                {tz}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="label">Opening time</label>
          <input
            type="time"
            className="input"
            value={openTime}
            onChange={(e) => setOpenTime(e.target.value)}
            required
          />
        </div>
        <div>
          <label className="label">Closing time</label>
          <input
            type="time"
            className="input"
            value={closeTime}
            onChange={(e) => setCloseTime(e.target.value)}
            required
          />
        </div>
      </div>

      <div>
        <label className="label">Working days</label>
        <div className="flex flex-wrap gap-2">
          {WEEKDAYS.map((d) => (
            <button
              type="button"
              key={d.value}
              onClick={() => toggleDay(d.value)}
              className={`rounded-md border px-3 py-1.5 text-sm font-medium ${
                days.includes(d.value)
                  ? 'border-brand-600 bg-brand-50 text-brand-700'
                  : 'border-slate-300 bg-white text-slate-500'
              }`}
            >
              {d.label}
            </button>
          ))}
        </div>
      </div>

      <label className="flex items-center gap-2 text-sm text-slate-700">
        <input type="checkbox" checked={active} onChange={(e) => setActive(e.target.checked)} />
        Active
      </label>

      <div className="flex justify-end gap-2 pt-2">
        <button type="button" className="btn-secondary" onClick={onCancel}>
          Cancel
        </button>
        <button type="submit" className="btn-primary" disabled={submitting}>
          {submitting ? 'Saving…' : 'Save client'}
        </button>
      </div>
    </form>
  );
}
