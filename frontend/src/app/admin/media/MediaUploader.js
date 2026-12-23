'use client';

import { useRef, useState } from 'react';
import { AlertCircle, CheckCircle2, Loader2, UploadCloud, X } from 'lucide-react';
import { csrfHeadersAsync } from '@/lib/csrf';
import { SCOPES, formatBytes } from './mediaMeta';

const IMAGE_TYPES = 'image/jpeg,image/png,image/webp,image/avif,image/gif,.heic,.heif';
const MAX_IMAGE = 15 * 1024 * 1024;
const MAX_DOC = 20 * 1024 * 1024;

let seed = 0;

async function send(file, folder) {
  const body = new FormData();
  body.append('file', file);
  body.append('folder', folder);
  const res = await fetch('/api/media', { method: 'POST', credentials: 'include', headers: await csrfHeadersAsync(), body });
  const out = await res.json().catch(() => ({}));
  if (!res.ok || out.success === false) throw new Error(out.error || out.message || `Upload failed (${res.status})`);
  return out;
}

/**
 * Drop zone + upload queue. Files upload one at a time so a bad file only fails itself, and each
 * row shows what happened (uploaded, already in the library, or why it was refused).
 */
export default function MediaUploader({ onUploaded, defaultScope = 'general' }) {
  const input = useRef(null);
  const [scope, setScope] = useState(defaultScope);
  const [over, setOver] = useState(false);
  const [queue, setQueue] = useState([]);
  const running = useRef(false);
  const pending = useRef([]);

  const patch = (id, change) => setQueue((q) => q.map((r) => (r.id === id ? { ...r, ...change } : r)));
  const documents = scope === 'documents';

  async function start(files) {
    const rows = files.map((file) => {
      const limit = file.type === 'application/pdf' ? MAX_DOC : MAX_IMAGE;
      const isPdf = file.type === 'application/pdf';
      let problem = '';
      if (isPdf && !documents) problem = 'PDFs can only go in the Documents area';
      else if (file.size > limit) problem = `Larger than ${limit / 1024 / 1024} MB`;
      return { id: `u${(seed += 1)}`, file, state: problem ? 'error' : 'waiting', message: problem, scope };
    });
    setQueue((q) => [...rows, ...q].slice(0, 30));
    pending.current.push(...rows.filter((r) => r.state === 'waiting'));
    // A run that is already draining the queue picks the new rows up on its next loop
    if (running.current) return;
    running.current = true;
    let uploaded = 0;
    while (pending.current.length) {
      const row = pending.current.shift();
      patch(row.id, { state: 'uploading' });
      try {
        const out = await send(row.file, row.scope);
        const saved = out.optimization?.savedPercent;
        patch(row.id, {
          state: 'done',
          message: out.deduped ? 'Already in the library' : saved > 0 ? `Optimized, ${saved}% smaller` : 'Uploaded',
        });
        uploaded += 1;
      } catch (err) {
        patch(row.id, { state: 'error', message: err.message });
      }
    }
    running.current = false;
    if (uploaded) onUploaded?.(uploaded);
  }

  const pick = (list) => {
    const files = Array.from(list || []);
    if (files.length) start(files);
  };

  const busy = queue.some((r) => r.state === 'uploading' || r.state === 'waiting');
  const finished = queue.filter((r) => r.state === 'done' || r.state === 'error');

  return (
    <div className="admin-surface mb-5 p-4">
      <div className="flex flex-col gap-3 md:flex-row md:items-stretch">
        <button
          type="button"
          onClick={() => input.current?.click()}
          onDragOver={(e) => {
            e.preventDefault();
            setOver(true);
          }}
          onDragLeave={() => setOver(false)}
          onDrop={(e) => {
            e.preventDefault();
            setOver(false);
            pick(e.dataTransfer.files);
          }}
          className={`flex min-h-[5.5rem] flex-1 items-center justify-center gap-3 rounded-[var(--admin-radius-lg)] border-2 border-dashed px-4 py-4 text-left transition-colors ${
            over ? 'border-[color:var(--admin-accent)] bg-[color:var(--admin-accent-subtle)]' : 'border-[color:var(--admin-border-strong)] hover:bg-[color:var(--admin-bg-muted)]'
          }`}
        >
          <UploadCloud className="h-7 w-7 shrink-0 text-[color:var(--admin-accent)]" aria-hidden />
          <span className="min-w-0">
            <span className="block font-semibold text-[color:var(--admin-fg)]">Drop files here or click to upload</span>
            <span className="block text-[color:var(--admin-fg-muted)]" style={{ fontSize: 'var(--admin-text-xs)' }}>
              JPG, PNG, WebP, AVIF, GIF or HEIC up to 15 MB{documents ? ', or PDF up to 20 MB' : ''}. Images are compressed automatically.
            </span>
          </span>
        </button>
        <div className="md:w-56">
          <label className="admin-label" htmlFor="media-scope">
            Save into
          </label>
          <select id="media-scope" className="admin-input" value={scope} onChange={(e) => setScope(e.target.value)}>
            {Object.entries(SCOPES).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
          <p className="mt-1.5 text-[color:var(--admin-fg-muted)]" style={{ fontSize: 'var(--admin-text-xs)' }}>
            Only affects how files are organised.
          </p>
        </div>
      </div>
      <input
        ref={input}
        type="file"
        multiple
        accept={documents ? `${IMAGE_TYPES},application/pdf` : IMAGE_TYPES}
        className="hidden"
        onChange={(e) => {
          const files = Array.from(e.target.files || []);
          e.target.value = '';
          pick(files);
        }}
      />

      {queue.length > 0 && (
        <div className="mt-4">
          <div className="mb-2 flex items-center justify-between gap-2">
            <p className="font-medium text-[color:var(--admin-fg)]" style={{ fontSize: 'var(--admin-text-sm)' }}>
              {busy ? 'Uploading…' : 'Upload finished'}
            </p>
            {!busy && finished.length > 0 && (
              <button type="button" className="admin-btn admin-btn-ghost admin-btn-sm" onClick={() => setQueue([])}>
                Clear list
              </button>
            )}
          </div>
          <ul className="max-h-52 divide-y divide-[color:var(--admin-border)] overflow-y-auto rounded-lg border border-[color:var(--admin-border)]">
            {queue.map((r) => (
              <li key={r.id} className="flex items-center gap-3 px-3 py-2" style={{ fontSize: 'var(--admin-text-sm)' }}>
                {r.state === 'uploading' ? (
                  <Loader2 className="h-4 w-4 shrink-0 animate-spin text-[color:var(--admin-accent)]" aria-label="Uploading" />
                ) : r.state === 'done' ? (
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-[color:var(--admin-success)]" aria-label="Done" />
                ) : r.state === 'error' ? (
                  <AlertCircle className="h-4 w-4 shrink-0 text-[color:var(--admin-danger)]" aria-label="Failed" />
                ) : (
                  <span className="h-4 w-4 shrink-0 rounded-full border border-[color:var(--admin-border-strong)]" aria-label="Waiting" />
                )}
                <span className="min-w-0 flex-1 truncate text-[color:var(--admin-fg)]">{r.file.name}</span>
                <span className="hidden shrink-0 tabular-nums text-[color:var(--admin-fg-muted)] sm:inline">{formatBytes(r.file.size)}</span>
                <span className={`max-w-[45%] shrink-0 truncate ${r.state === 'error' ? 'text-[color:var(--admin-danger)]' : 'text-[color:var(--admin-fg-muted)]'}`} title={r.message}>
                  {r.state === 'waiting' ? 'Waiting' : r.state === 'uploading' ? 'Uploading' : r.message}
                </span>
                {r.state === 'error' && (
                  <button type="button" aria-label={`Dismiss ${r.file.name}`} onClick={() => setQueue((q) => q.filter((x) => x.id !== r.id))} className="shrink-0 text-[color:var(--admin-fg-muted)] hover:text-[color:var(--admin-fg)]">
                    <X className="h-4 w-4" aria-hidden />
                  </button>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
