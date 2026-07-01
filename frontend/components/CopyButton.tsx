'use client';

import { useState } from 'react';

/** Small button that copies the given text to the clipboard and shows feedback. */
export default function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // Clipboard may be unavailable (e.g. non-HTTPS context); ignore silently.
    }
  }

  return (
    <button type="button" onClick={copy} className="btn-secondary">
      {copied ? 'Copied!' : 'Copy'}
    </button>
  );
}
