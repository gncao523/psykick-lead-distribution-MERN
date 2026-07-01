'use client';

import { useState } from 'react';

/** Copies `text` without relying on the (secure-context-only) Clipboard API. */
function legacyCopy(text: string): boolean {
  const textarea = document.createElement('textarea');
  textarea.value = text;
  textarea.style.position = 'fixed';
  textarea.style.opacity = '0';
  document.body.appendChild(textarea);
  textarea.focus();
  textarea.select();
  let ok = false;
  try {
    ok = document.execCommand('copy');
  } catch {
    ok = false;
  }
  document.body.removeChild(textarea);
  return ok;
}

/** Small button that copies the given text to the clipboard and shows feedback. */
export default function CopyButton({ text }: { text: string }) {
  const [status, setStatus] = useState<'idle' | 'copied' | 'failed'>('idle');

  async function copy() {
    // `navigator.clipboard` only exists in secure contexts (HTTPS or localhost),
    // so a VPS served over plain HTTP needs the execCommand fallback below.
    let ok = false;
    if (navigator.clipboard?.writeText) {
      try {
        await navigator.clipboard.writeText(text);
        ok = true;
      } catch {
        ok = false;
      }
    }
    if (!ok) ok = legacyCopy(text);

    setStatus(ok ? 'copied' : 'failed');
    setTimeout(() => setStatus('idle'), 1500);
  }

  return (
    <button type="button" onClick={copy} className="btn-secondary">
      {status === 'copied' ? 'Copied!' : status === 'failed' ? 'Copy failed' : 'Copy'}
    </button>
  );
}
