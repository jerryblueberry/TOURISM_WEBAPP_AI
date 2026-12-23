'use client';

import { useState } from 'react';

export default function AdminPreviewPage() {
  const [token, setToken] = useState('');
  const [path, setPath] = useState('/treks');

  const href = token ? `${path}?preview=${encodeURIComponent(token)}` : path;

  return (
    <div className="p-6 max-w-lg mx-auto">
      <h1 className="text-2xl font-serif mb-4">Draft preview</h1>
      <p className="text-sm text-slate-600 mb-4">
        Enter a draft preview token from revisions or CMS. Opens public route with preview query.
      </p>
      <input
        className="w-full border rounded px-3 py-2 mb-2"
        placeholder="Preview token"
        value={token}
        onChange={(e) => setToken(e.target.value)}
      />
      <input
        className="w-full border rounded px-3 py-2 mb-4"
        placeholder="Path e.g. /treks/example"
        value={path}
        onChange={(e) => setPath(e.target.value)}
      />
      <a
        href={href}
        target="_blank"
        rel="noreferrer"
        className="inline-block rounded bg-slate-900 text-white px-4 py-2 text-sm"
      >
        Open preview
      </a>
    </div>
  );
}