'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { api } from '@/lib/api';
import type { Form } from '@/lib/types';
import { Loading, Banner } from '@/components/States';

type LoadState = 'loading' | 'ready' | 'notfound';

export default function PublicFormPage() {
  const params = useParams();
  const slug = params.slug as string;

  const [state, setState] = useState<LoadState>('loading');
  const [form, setForm] = useState<Form | null>(null);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api<{ form: Form }>(`public/form/${slug}`, { auth: false })
      .then((res) => {
        setForm(res.form);
        setState('ready');
      })
      .catch(() => setState('notfound'));
  }, [slug]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      await api(`public/${slug}`, {
        method: 'POST',
        body: { name, email, phone },
        auth: false,
      });
      setSubmitted(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Submission failed. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  if (state === 'loading') return <Loading />;

  if (state === 'notfound') {
    return (
      <main className="flex min-h-screen items-center justify-center px-4">
        <div className="card max-w-md p-8 text-center">
          <h1 className="text-lg font-semibold text-slate-800">Form not found</h1>
          <p className="mt-2 text-sm text-slate-500">
            The form you are looking for does not exist.
          </p>
        </div>
      </main>
    );
  }

  return (
    <main className="flex min-h-screen items-center justify-center px-4 py-10">
      <div className="card w-full max-w-md p-8">
        <h1 className="text-xl font-semibold text-slate-800">{form?.name}</h1>
        <p className="mt-1 text-sm text-slate-500">Fill in your details and we will be in touch.</p>

        {submitted ? (
          <div className="mt-6">
            <Banner kind="success">Thank you! Your details have been submitted.</Banner>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            {error && <Banner kind="error">{error}</Banner>}
            <div>
              <label className="label">Full name</label>
              <input
                className="input"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>
            <div>
              <label className="label">Email</label>
              <input
                type="email"
                className="input"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
            <div>
              <label className="label">Phone</label>
              <input
                className="input"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
              />
            </div>
            <button type="submit" className="btn-primary w-full" disabled={submitting}>
              {submitting ? 'Submitting…' : 'Submit'}
            </button>
          </form>
        )}
      </div>
    </main>
  );
}
