'use client';

import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import type { Form } from '@/lib/types';
import PageHeader from '@/components/PageHeader';
import { Loading, ErrorState, Banner } from '@/components/States';
import CopyButton from '@/components/CopyButton';

export default function FormPage() {
  const [form, setForm] = useState<Form | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [name, setName] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [publicUrl, setPublicUrl] = useState('');

  useEffect(() => {
    setPublicUrl(window.location.origin);
    api<{ form: Form | null }>('form')
      .then((res) => setForm(res.form))
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setFormError(null);
    try {
      const res = await api<{ form: Form }>('form', { method: 'POST', body: { name } });
      setForm(res.form);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Failed to create form');
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) return <Loading />;
  if (error) return <ErrorState message={error} />;

  return (
    <div>
      <PageHeader
        title="Lead Form"
        subtitle="A single public form captures leads. Only one form can be created."
      />

      {form ? (
        <div className="card max-w-2xl p-6">
          <Banner kind="success">Your lead form is live.</Banner>
          <dl className="mt-4 space-y-3 text-sm">
            <Row label="Form name" value={form.name} />
            <Row label="URL slug" value={`/${form.slug}`} />
            <Row label="Created" value={new Date(form.createdAt).toLocaleString()} />
          </dl>
          <div className="mt-4">
            <p className="label">Public form URL</p>
            <div className="flex items-center gap-2">
              <code className="flex-1 rounded-md border border-slate-200 bg-slate-50 px-3 py-2 text-sm">
                {publicUrl}/{form.slug}
              </code>
              <CopyButton text={`${publicUrl}/${form.slug}`} />
              <a
                href={`${publicUrl}/${form.slug}`}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-secondary"
              >
                Open
              </a>
            </div>
          </div>
          <p className="mt-4 text-xs text-slate-400">
            A form already exists, so another one cannot be created.
          </p>
        </div>
      ) : (
        <form onSubmit={handleCreate} className="card max-w-md space-y-4 p-6">
          {formError && <Banner kind="error">{formError}</Banner>}
          <div>
            <label className="label">Form name</label>
            <input
              className="input"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. lead-registration"
              required
            />
            <p className="mt-1 text-xs text-slate-400">
              The public URL is generated from this name (e.g. “Lead Registration” →
              <span className="font-mono"> /lead-registration</span>).
            </p>
          </div>
          <button type="submit" className="btn-primary" disabled={submitting}>
            {submitting ? 'Creating…' : 'Create form'}
          </button>
        </form>
      )}
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-4 border-b border-slate-100 pb-2">
      <dt className="text-slate-500">{label}</dt>
      <dd className="font-medium text-slate-800">{value}</dd>
    </div>
  );
}
