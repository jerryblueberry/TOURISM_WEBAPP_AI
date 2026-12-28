'use client';

import { useId, useRef, useState } from 'react';
import { Plus, Trash2, ArrowUp, ArrowDown, ArrowLeft, ArrowRight, ChevronDown, FileText, Loader2, Upload, X } from 'lucide-react';
import ImageUpload from '@/app/components/ImageUpload';
import { csrfHeadersAsync } from '@/lib/csrf';
import { getAt, MONTHS, newRow } from './paths';


/**
 * Upload folder for an image field: `<scope>/<entity slug>/<suffix>`, e.g. `tours/everest-base-camp/seo`.
 * Keeping each entity's files together makes cleanup (and moving to other storage) a folder operation.
 * The server normalises and sanitises the value, so this only has to be descriptive.
 */
function uploadFolderFor(field, data) {
  const entity = field.folderBy ? String(getAt(data, field.folderBy) || '').trim() : '';
  return [field.folder, entity, field.folderSuffix].filter(Boolean).join('/');
}

/**
 * Renders one schema field in English (bound to `data.<path>`) or French (bound to
 * `data.translations.fr.<path>`, only for fields marked `translate`).
 * All state lives in the parent: `onChange(path, value)` receives full dotted paths.
 */

const cx = (...parts) => parts.filter(Boolean).join(' ');
const hintStyle = { fontSize: 'var(--admin-text-xs)' };

const optionList = (options = []) => options.map((o) => (typeof o === 'string' ? { value: o, label: o } : o));

function Label({ htmlFor, children, required }) {
  return (
    <label htmlFor={htmlFor} className="admin-label">
      {children} {required && <span className="text-[color:var(--admin-danger)]">*</span>}
    </label>
  );
}

function Help({ id, error, hint }) {
  if (error) {
    return (
      <p id={id} role="alert" className="mt-1 text-[color:var(--admin-danger)]" style={hintStyle}>
        {error}
      </p>
    );
  }
  if (hint) {
    return (
      <p id={id} className="mt-1 text-[color:var(--admin-fg-muted)]" style={hintStyle}>
        {hint}
      </p>
    );
  }
  return null;
}

/** Small "EN: …" reference shown above French inputs so the translator sees the source. */
function Source({ value }) {
  const text = Array.isArray(value)
    ? value.map((v) => (typeof v === 'string' ? v : '')).filter(Boolean).join(' · ')
    : typeof value === 'string'
      ? value
      : '';
  if (!text.trim()) return null;
  return (
    <p
      className="mb-1.5 line-clamp-2 rounded-md bg-[color:var(--admin-bg-muted)] px-2.5 py-1.5 text-[color:var(--admin-fg-secondary)]"
      style={hintStyle}
    >
      <span className="font-semibold">EN:</span> {text}
    </p>
  );
}

/* ------------------------------- primitives ------------------------------- */

function TextControl({ field, value, onChange, error, lang }) {
  const id = useId();
  const helpId = `${id}-help`;
  const multiline = field.type === 'textarea';
  const hint = lang === 'en' ? field.hint : undefined;
  const common = {
    id,
    value: value ?? '',
    onChange: (e) => onChange(e.target.value),
    placeholder: field.placeholder,
    'aria-invalid': error ? true : undefined,
    'aria-describedby': error || hint ? helpId : undefined,
    className: cx('admin-input', error && '!border-[color:var(--admin-danger)]'),
  };
  const length = String(value ?? '').length;
  const counter =
    field.counter && lang === 'en' ? (
      <span className={cx('ml-2 font-normal', length > field.counter ? 'text-[color:var(--admin-warning)]' : 'text-[color:var(--admin-fg-muted)]')}>
        {length}/{field.counter}
      </span>
    ) : null;
  return (
    <div>
      <Label htmlFor={id} required={field.required && lang === 'en'}>
        {field.label}
        {counter}
      </Label>
      {multiline ? (
        <textarea {...common} rows={field.rows || 3} maxLength={field.maxLength} />
      ) : (
        <input {...common} type="text" maxLength={field.maxLength} />
      )}
      <Help id={helpId} error={error} hint={hint} />
    </div>
  );
}

function NumberControl({ field, value, onChange, error }) {
  const id = useId();
  return (
    <div>
      <Label htmlFor={id}>{field.label}</Label>
      <input
        id={id}
        type="number"
        inputMode="decimal"
        value={value ?? ''}
        min={field.min}
        max={field.max}
        step={field.step}
        onChange={(e) => onChange(e.target.value)}
        placeholder={field.placeholder}
        aria-invalid={error ? true : undefined}
        aria-describedby={error || field.hint ? `${id}-help` : undefined}
        className={cx('admin-input', error && '!border-[color:var(--admin-danger)]')}
      />
      <Help id={`${id}-help`} error={error} hint={field.hint} />
    </div>
  );
}

/** ISO string <-> the local "YYYY-MM-DDTHH:mm" a datetime-local input needs. */
const toLocalInput = (iso) => {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

function DateTimeControl({ field, value, onChange, error }) {
  const id = useId();
  return (
    <div>
      <Label htmlFor={id}>{field.label}</Label>
      <input
        id={id}
        type="datetime-local"
        value={toLocalInput(value)}
        onChange={(e) => onChange(e.target.value ? new Date(e.target.value).toISOString() : '')}
        aria-invalid={error ? true : undefined}
        aria-describedby={error || field.hint ? `${id}-help` : undefined}
        className={cx('admin-input', error && '!border-[color:var(--admin-danger)]')}
      />
      <Help id={`${id}-help`} error={error} hint={field.hint} />
    </div>
  );
}

function SelectControl({ field, value, onChange, error, options, disabled }) {
  const id = useId();
  const list = optionList(options ?? field.options);
  // Keep a value that is not in the list (older data) selectable instead of silently resetting it.
  const hasCurrent = value === '' || value == null || list.some((o) => o.value === value);
  return (
    <div>
      <Label htmlFor={id} required={field.required}>
        {field.label}
      </Label>
      <select
        id={id}
        value={value ?? ''}
        onChange={(e) => onChange(e.target.value)}
        disabled={disabled}
        aria-invalid={error ? true : undefined}
        aria-describedby={error || field.hint ? `${id}-help` : undefined}
        className={cx('admin-input disabled:cursor-not-allowed disabled:opacity-60', error && '!border-[color:var(--admin-danger)]')}
      >
        <option value="">{field.placeholder || 'Not set'}</option>
        {!hasCurrent && <option value={value}>{value}</option>}
        {list.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
      <Help id={`${id}-help`} error={error} hint={field.hint} />
    </div>
  );
}

function CheckboxControl({ field, value, onChange }) {
  const id = useId();
  return (
    <label htmlFor={id} className="flex min-h-[2.5rem] cursor-pointer items-center gap-2 text-[color:var(--admin-fg)]">
      <input
        id={id}
        type="checkbox"
        checked={Boolean(value)}
        onChange={(e) => onChange(e.target.checked)}
        className="h-4 w-4 rounded border-[color:var(--admin-border-strong)] accent-[color:var(--admin-accent)]"
      />
      <span className="font-semibold text-[color:var(--admin-fg-secondary)]" style={{ fontSize: 'var(--admin-text-sm)' }}>
        {field.label}
      </span>
    </label>
  );
}

function ListControl({ field, value, onChange, lang }) {
  const id = useId();
  const items = Array.isArray(value) ? value : [];

  const focusInput = (index) => requestAnimationFrame(() => document.getElementById(`${id}-${index}`)?.focus());

  const onPaste = (e) => {
    if (!field.bulk) return;
    const text = e.clipboardData.getData('text');
    if (!text.includes(',')) return;
    e.preventDefault();
    const parts = text.split(',').map((s) => s.trim()).filter(Boolean);
    onChange([...items.filter((v) => String(v).trim()), ...parts.filter((p) => !items.includes(p))]);
  };

  return (
    <div>
      <span className="admin-label" id={`${id}-label`}>
        {field.label}
        {field.bulk && lang === 'en' && (
          <span className="ml-2 font-normal text-[color:var(--admin-fg-muted)]" style={hintStyle}>
            (paste comma-separated values to add many at once)
          </span>
        )}
      </span>
      <ul className="space-y-2" aria-labelledby={`${id}-label`}>
        {items.map((item, index) => (
          <li key={index} className="flex items-center gap-2">
            <input
              id={`${id}-${index}`}
              type="text"
              value={item ?? ''}
              placeholder={field.placeholder}
              onChange={(e) => onChange(items.map((v, i) => (i === index ? e.target.value : v)))}
              onPaste={index === 0 ? onPaste : undefined}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  if (String(item).trim()) {
                    onChange([...items.slice(0, index + 1), '', ...items.slice(index + 1)]);
                    focusInput(index + 1);
                  }
                }
              }}
              aria-label={`${field.label} ${index + 1}`}
              className="admin-input flex-1"
            />
            <button
              type="button"
              onClick={() => onChange(items.filter((_, i) => i !== index))}
              aria-label={`Remove ${field.label} ${index + 1}`}
              className="shrink-0 rounded-md p-2 text-[color:var(--admin-fg-muted)] transition-colors hover:bg-[color:var(--admin-danger-subtle)] hover:text-[color:var(--admin-danger)]"
            >
              <Trash2 className="h-4 w-4" aria-hidden />
            </button>
          </li>
        ))}
      </ul>
      <button
        type="button"
        onClick={() => {
          onChange([...items, '']);
          focusInput(items.length);
        }}
        className={cx('admin-btn admin-btn-ghost admin-btn-sm -ml-2', items.length && 'mt-1')}
      >
        <Plus className="h-4 w-4" aria-hidden />
        {field.addLabel || `Add ${field.label.toLowerCase()}`}
      </button>
    </div>
  );
}

function MonthsControl({ field, value, onChange, lang }) {
  const selected = Array.isArray(value) ? value : [];
  if (lang === 'fr') {
    // French month names are mapped automatically; they stay editable as plain text.
    return (
      <div>
        <span className="admin-label">{field.label}</span>
        <input
          type="text"
          value={selected.join(', ')}
          onChange={(e) => onChange(e.target.value.split(',').map((s) => s.trim()).filter(Boolean))}
          placeholder="Mars, Avril, Mai"
          aria-label={field.label}
          className="admin-input"
        />
      </div>
    );
  }
  const toggle = (m) => onChange(selected.includes(m) ? selected.filter((x) => x !== m) : [...selected, m]);
  return (
    <div>
      <span className="admin-label">{field.label}</span>
      <div role="group" aria-label={field.label} className="flex flex-wrap gap-1.5">
        {MONTHS.map((m) => {
          const on = selected.includes(m);
          return (
            <button
              key={m}
              type="button"
              aria-pressed={on}
              aria-label={m}
              onClick={() => toggle(m)}
              className={cx(
                'rounded-full border px-3 py-1 font-semibold transition-colors',
                on
                  ? 'border-[color:var(--admin-accent)] bg-[color:var(--admin-accent)] text-[color:var(--admin-accent-fg)]'
                  : 'border-[color:var(--admin-border-strong)] bg-[color:var(--admin-bg-elevated)] text-[color:var(--admin-fg-secondary)] hover:bg-[color:var(--admin-bg-muted)]'
              )}
              style={{ fontSize: 'var(--admin-text-sm)' }}
            >
              {m.slice(0, 3)}
            </button>
          );
        })}
      </div>
    </div>
  );
}

/** Multi-select shown as toggle chips (e.g. travel styles). Options are `{ value, label }`. */
function ChipsControl({ field, value, onChange, options, loading }) {
  const selected = Array.isArray(value) ? value : [];
  const toggle = (v) => onChange(selected.includes(v) ? selected.filter((x) => x !== v) : [...selected, v]);
  // Keep selected values that are no longer offered so they can still be removed.
  const known = new Set(options.map((o) => o.value));
  const extra = selected.filter((v) => !known.has(v)).map((v) => ({ value: v, label: v }));
  const all = [...options, ...extra];
  return (
    <div>
      <span className="admin-label">{field.label}</span>
      {all.length === 0 ? (
        <p className="text-[color:var(--admin-fg-muted)]" style={{ fontSize: 'var(--admin-text-sm)' }}>
          {loading ? 'Loading…' : field.emptyText || 'Nothing to choose from yet.'}
        </p>
      ) : (
        <div role="group" aria-label={field.label} className="flex flex-wrap gap-1.5">
          {all.map((o) => {
            const on = selected.includes(o.value);
            return (
              <button
                key={o.value}
                type="button"
                aria-pressed={on}
                onClick={() => toggle(o.value)}
                className={cx(
                  'rounded-full border px-3 py-1 font-semibold transition-colors',
                  on
                    ? 'border-[color:var(--admin-accent)] bg-[color:var(--admin-accent)] text-[color:var(--admin-accent-fg)]'
                    : 'border-[color:var(--admin-border-strong)] bg-[color:var(--admin-bg-elevated)] text-[color:var(--admin-fg-secondary)] hover:bg-[color:var(--admin-bg-muted)]'
                )}
                style={{ fontSize: 'var(--admin-text-sm)' }}
              >
                {o.label}
              </button>
            );
          })}
        </div>
      )}
      {field.hint && (
        <p className="mt-1.5 text-[color:var(--admin-fg-muted)]" style={hintStyle}>
          {field.hint}
        </p>
      )}
    </div>
  );
}

/* ---------------------------------- rows ---------------------------------- */

/** One column of a row card. */
function Cell({ col, lang, value, source, onChange }) {
  const field = { label: col.label, placeholder: col.placeholder, rows: 2, type: col.type, options: col.options };
  return (
    <div>
      {lang === 'fr' && <Source value={source} />}
      {col.type === 'months' ? (
        <MonthsControl field={field} value={value} onChange={onChange} lang={lang} />
      ) : col.type === 'select' ? (
        <SelectControl field={field} value={value} onChange={onChange} />
      ) : col.type === 'number' ? (
        <NumberControl field={field} value={value} onChange={onChange} />
      ) : col.type === 'list' ? (
        <ListControl field={{ ...field, addLabel: col.addLabel }} value={value} onChange={onChange} lang={lang} />
      ) : col.type === 'checkbox' ? (
        <CheckboxControl field={field} value={value} onChange={onChange} />
      ) : col.type === 'image' ? (
        <div>
          <span className="admin-label">{col.label}</span>
          <ImageUpload onUpload={(img) => onChange(img?.url || '')} currentImage={value} folder={col.folder || 'general'} placeholder={col.placeholder} />
        </div>
      ) : (
        <TextControl field={field} value={value} onChange={onChange} lang={lang} />
      )}
    </div>
  );
}

const iconBtn =
  'rounded-md p-1.5 text-[color:var(--admin-fg-muted)] transition-colors hover:bg-[color:var(--admin-bg-muted)] hover:text-[color:var(--admin-fg)] disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent';

/** One-line description of a row for its card header, e.g. "Day 3: Namche Bazaar · 3,440 m". */
function rowHeading(field, row, index) {
  const label = `${field.itemLabel || 'Item'} ${index + 1}`;
  const name = row?.name || row?.title || row?.[field.stringKey];
  return name ? `${label}: ${name}` : label;
}

function RowsControl({ field, data, lang, onChange }) {
  const enRows = Array.isArray(getAt(data, field.path)) ? getAt(data, field.path) : [];
  const frValue = getAt(data.translations?.fr || {}, field.path);
  const frRows = Array.isArray(frValue) ? frValue : [];
  const isFr = lang === 'fr';
  const base = isFr ? `translations.fr.${field.path}` : field.path;
  const frPath = `translations.fr.${field.path}`;
  const [collapsed, setCollapsed] = useState(() => new Set());

  const toggle = (index) =>
    setCollapsed((prev) => {
      const next = new Set(prev);
      if (next.has(index)) next.delete(index);
      else next.add(index);
      return next;
    });

  const setCell = (index, key, value) => {
    const rows = isFr ? enRows.map((_, i) => frRows[i] || {}) : enRows;
    onChange(base, rows.map((r, i) => (i === index ? { ...r, [key]: value } : r)));
  };

  // The French rows line up with the English rows by position, so removing or moving a row moves both.
  const removeRow = (index) => {
    onChange(field.path, enRows.filter((_, i) => i !== index));
    if (frRows.length) onChange(frPath, frRows.filter((_, i) => i !== index));
    setCollapsed(new Set());
  };
  const moveRow = (index, dir) => {
    const to = index + dir;
    if (to < 0 || to >= enRows.length) return;
    const swap = (list) => {
      const next = [...list];
      [next[index], next[to]] = [next[to], next[index]];
      return next;
    };
    onChange(field.path, swap(enRows));
    if (frRows.length) onChange(frPath, swap(enRows.map((_, i) => frRows[i] || {})));
    setCollapsed(new Set());
  };

  const header = (row, index, actions) => {
    const open = !collapsed.has(index);
    return (
      <div className="flex items-center justify-between gap-2">
        {field.collapsible ? (
          <button
            type="button"
            onClick={() => toggle(index)}
            aria-expanded={open}
            className="flex min-w-0 flex-1 items-center gap-2 text-left font-semibold text-[color:var(--admin-fg)]"
            style={{ fontSize: 'var(--admin-text-sm)' }}
          >
            <ChevronDown className={cx('h-4 w-4 shrink-0 transition-transform', !open && '-rotate-90')} aria-hidden />
            <span className="truncate">{rowHeading(field, row, index)}</span>
          </button>
        ) : (
          <p className="min-w-0 flex-1 truncate font-semibold text-[color:var(--admin-fg)]" style={{ fontSize: 'var(--admin-text-sm)' }}>
            {rowHeading(field, row, index)}
          </p>
        )}
        {actions}
      </div>
    );
  };

  if (isFr) {
    const cols = field.fields.filter((c) => c.translate);
    if (!enRows.length) {
      return (
        <div>
          <span className="admin-label">{field.label}</span>
          <p className="text-[color:var(--admin-fg-muted)]" style={{ fontSize: 'var(--admin-text-sm)' }}>
            Add {field.label.toLowerCase()} in English first, then translate them here.
          </p>
        </div>
      );
    }
    return (
      <div>
        <span className="admin-label">{field.label}</span>
        <div className="space-y-3">
          {enRows.map((enRow, index) => (
            <div key={index} className="rounded-lg border border-[color:var(--admin-border)] bg-[color:var(--admin-bg)] p-4">
              {header(enRow, index, null)}
              {!collapsed.has(index) && (
                <div className="mt-3 grid grid-cols-1 gap-4 md:grid-cols-2">
                  {cols.map((col) => (
                    <div key={col.key} className={col.span === 2 ? 'md:col-span-2' : undefined}>
                      <Cell
                        col={col}
                        lang="fr"
                        value={frRows[index]?.[col.key]}
                        source={enRow?.[col.key]}
                        onChange={(v) => setCell(index, col.key, v)}
                      />
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div>
      <span className="admin-label">{field.label}</span>
      <div className="space-y-3">
        {enRows.map((row, index) => (
          <div key={index} className="rounded-lg border border-[color:var(--admin-border)] bg-[color:var(--admin-bg)] p-4">
            {header(
              row,
              index,
              <div className="flex shrink-0 items-center gap-0.5">
                {field.reorder && (
                  <>
                    <button type="button" onClick={() => moveRow(index, -1)} disabled={index === 0} aria-label={`Move ${field.itemLabel || 'item'} ${index + 1} up`} className={iconBtn}>
                      <ArrowUp className="h-4 w-4" aria-hidden />
                    </button>
                    <button type="button" onClick={() => moveRow(index, 1)} disabled={index === enRows.length - 1} aria-label={`Move ${field.itemLabel || 'item'} ${index + 1} down`} className={iconBtn}>
                      <ArrowDown className="h-4 w-4" aria-hidden />
                    </button>
                  </>
                )}
                <button
                  type="button"
                  onClick={() => removeRow(index)}
                  aria-label={`Remove ${field.itemLabel || 'item'} ${index + 1}`}
                  className="rounded-md p-1.5 text-[color:var(--admin-fg-muted)] transition-colors hover:bg-[color:var(--admin-danger-subtle)] hover:text-[color:var(--admin-danger)]"
                >
                  <Trash2 className="h-4 w-4" aria-hidden />
                </button>
              </div>
            )}
            {!collapsed.has(index) && (
              <div className="mt-3 grid grid-cols-1 gap-4 md:grid-cols-2">
                {field.fields.map((col) => (
                  <div key={col.key} className={col.span === 2 ? 'md:col-span-2' : undefined}>
                    <Cell col={col} lang="en" value={row?.[col.key]} onChange={(v) => setCell(index, col.key, v)} />
                  </div>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>
      <button
        type="button"
        onClick={() => onChange(field.path, [...enRows, newRow(field)])}
        className={cx('admin-btn admin-btn-secondary admin-btn-sm', enRows.length && 'mt-3')}
      >
        <Plus className="h-4 w-4" aria-hidden />
        {field.addLabel || 'Add item'}
      </button>
    </div>
  );
}

/* ----------------------------- files and photo lists ----------------------------- */

async function uploadToServer(file, folder) {
  const body = new FormData();
  body.append('file', file);
  if (folder) body.append('folder', folder);
  const res = await fetch('/api/upload', { method: 'POST', credentials: 'include', headers: await csrfHeadersAsync(), body });
  const result = await res.json().catch(() => ({}));
  if (!res.ok || !result.success) throw new Error(result.error || result.message || `Upload failed (${res.status})`);
  return result.data || { url: result.url, publicId: result.publicId };
}

const formatSize = (bytes) => (bytes ? `${(bytes / 1024 / 1024).toFixed(2)} MB` : '');

/** One PDF (e.g. the detailed itinerary). The value is `{ url, name, size, publicId … }`; empty means `url: ''`. */
function FileControl({ field, value, onChange }) {
  const id = useId();
  const input = useRef(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const file = value && typeof value === 'object' ? value : {};
  const maxMb = field.maxMb || 10;

  const pick = async (e) => {
    const chosen = e.target.files?.[0];
    e.target.value = '';
    if (!chosen) return;
    if (!(chosen.type === 'application/pdf' || chosen.name.toLowerCase().endsWith('.pdf'))) return setError('Please choose a PDF file.');
    if (chosen.size > maxMb * 1024 * 1024) return setError(`The file must be smaller than ${maxMb} MB.`);
    setBusy(true);
    setError('');
    try {
      const data = await uploadToServer(chosen, field.folder || 'documents');
      onChange({
        ...file,
        url: data.url,
        publicId: data.publicId || data.public_id || '',
        name: data.name || chosen.name,
        size: data.bytes || chosen.size,
        format: data.format || 'pdf',
        folder: data.folder || field.folder || '',
        resourceType: data.resourceType || 'raw',
      });
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <span className="admin-label" id={`${id}-label`}>
        {field.label}
      </span>
      {file.url ? (
        <div className="flex flex-wrap items-center gap-3 rounded-lg border border-[color:var(--admin-border)] bg-[color:var(--admin-bg)] p-3">
          <FileText className="h-8 w-8 shrink-0 text-[color:var(--admin-accent)]" aria-hidden />
          <div className="min-w-0 flex-1">
            <p className="truncate font-semibold text-[color:var(--admin-fg)]" style={{ fontSize: 'var(--admin-text-sm)' }}>
              {file.name || 'Document'}
            </p>
            {formatSize(file.size) && (
              <p className="text-[color:var(--admin-fg-muted)]" style={hintStyle}>
                {formatSize(file.size)}
              </p>
            )}
          </div>
          <a href={file.url} target="_blank" rel="noreferrer" className="admin-btn admin-btn-secondary admin-btn-sm">
            View
          </a>
          <button type="button" onClick={() => onChange({ ...file, url: '', publicId: '', name: '', size: 0 })} className="admin-btn admin-btn-ghost admin-btn-sm">
            <X className="h-4 w-4" aria-hidden /> Remove
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => input.current?.click()}
          disabled={busy}
          aria-labelledby={`${id}-label`}
          className="flex w-full flex-col items-center justify-center gap-1 rounded-lg border-2 border-dashed border-[color:var(--admin-border-strong)] px-4 py-6 text-[color:var(--admin-fg-muted)] transition-colors hover:bg-[color:var(--admin-bg-muted)] disabled:opacity-60"
        >
          {busy ? <Loader2 className="h-6 w-6 animate-spin" aria-hidden /> : <Upload className="h-6 w-6" aria-hidden />}
          <span className="font-semibold text-[color:var(--admin-fg-secondary)]" style={{ fontSize: 'var(--admin-text-sm)' }}>
            {busy ? 'Uploading…' : field.placeholder || 'Upload a PDF'}
          </span>
          <span style={hintStyle}>PDF · up to {maxMb} MB</span>
        </button>
      )}
      <input ref={input} type="file" accept="application/pdf,.pdf" onChange={pick} className="hidden" />
      <Help id={`${id}-help`} error={error} hint={field.hint} />
    </div>
  );
}

/** A reorderable set of photos, each `{ url, publicId, alt … }` (route maps, elevation profiles …). */
function ImagesControl({ field, data, value, onChange }) {
  const id = useId();
  const input = useRef(null);
  const [busy, setBusy] = useState(0);
  const [error, setError] = useState('');
  const images = Array.isArray(value) ? value : [];
  const max = field.max || 10;

  const pick = async (e) => {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    if (!files.length) return;
    if (images.length + files.length > max) return setError(`You can add up to ${max} images. ${Math.max(0, max - images.length)} more fit.`);
    setError('');
    setBusy(files.length);
    const added = [];
    for (const file of files) {
      try {
        const up = await uploadToServer(file, uploadFolderFor(field, data));
        added.push({
          url: up.url,
          publicId: up.public_id || up.publicId || up.cloudinaryId || '',
          cloudinaryId: up.public_id || up.publicId || up.cloudinaryId || '',
          alt: '',
          caption: '',
          width: up.width,
          height: up.height,
          format: up.format,
          bytes: up.bytes,
          folder: up.folder || '',
        });
      } catch (err) {
        setError(`${file.name}: ${err.message}`);
      }
    }
    setBusy(0);
    if (added.length) onChange([...images, ...added].map((img, i) => ({ ...img, order: i })));
  };

  const move = (index, dir) => {
    const to = index + dir;
    if (to < 0 || to >= images.length) return;
    const next = [...images];
    [next[index], next[to]] = [next[to], next[index]];
    onChange(next.map((img, i) => ({ ...img, order: i })));
  };

  return (
    <div>
      <span className="admin-label" id={`${id}-label`}>
        {field.label}
      </span>
      {images.length > 0 && (
        <ul className="mb-3 grid grid-cols-2 gap-3 md:grid-cols-3" aria-labelledby={`${id}-label`}>
          {images.map((img, index) => (
            <li key={`${index}-${img.publicId || img.url || ''}`} className="overflow-hidden rounded-lg border border-[color:var(--admin-border)] bg-[color:var(--admin-bg)]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={img.url} alt={img.alt || `${field.label} ${index + 1}`} className={`aspect-video w-full ${field.contain ? 'bg-white object-contain' : 'object-cover'}`} />
              {field.captions && (
                <div className="px-2 pt-2">
                  <input
                    type="text"
                    className="admin-input w-full"
                    value={img.caption || ''}
                    maxLength={300}
                    placeholder="Caption (optional)"
                    aria-label={`Caption for image ${index + 1}`}
                    onChange={(event) =>
                      onChange(images.map((item, i) => (i === index ? { ...item, caption: event.target.value } : item)))
                    }
                  />
                </div>
              )}
              <div className="flex items-center justify-between px-2 py-1">
                <span className="font-semibold text-[color:var(--admin-fg-muted)]" style={hintStyle}>
                  {index + 1}
                </span>
                <div className="flex items-center">
                  <button type="button" onClick={() => move(index, -1)} disabled={index === 0} aria-label={`Move image ${index + 1} earlier`} className={iconBtn}>
                    <ArrowLeft className="h-4 w-4" aria-hidden />
                  </button>
                  <button type="button" onClick={() => move(index, 1)} disabled={index === images.length - 1} aria-label={`Move image ${index + 1} later`} className={iconBtn}>
                    <ArrowRight className="h-4 w-4" aria-hidden />
                  </button>
                  <button
                    type="button"
                    onClick={() => onChange(images.filter((_, i) => i !== index).map((x, i) => ({ ...x, order: i })))}
                    aria-label={`Remove image ${index + 1}`}
                    className="rounded-md p-1.5 text-[color:var(--admin-fg-muted)] transition-colors hover:bg-[color:var(--admin-danger-subtle)] hover:text-[color:var(--admin-danger)]"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden />
                  </button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
      {images.length < max && (
        <button type="button" onClick={() => input.current?.click()} disabled={busy > 0} className="admin-btn admin-btn-secondary admin-btn-sm">
          {busy ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <Upload className="h-4 w-4" aria-hidden />}
          {busy ? `Uploading ${busy}…` : field.addLabel || 'Add images'}
        </button>
      )}
      <input ref={input} type="file" accept="image/*,.heic,.heif" multiple onChange={pick} className="hidden" />
      <Help id={`${id}-help`} error={error} hint={`${images.length} of ${max} images. ${field.hint || ''}`.trim()} />
    </div>
  );
}

/* --------------------------------- public --------------------------------- */

export default function FieldRenderer({ field, data, lang, errors = {}, onChange, refs = {} }) {
  const isFr = lang === 'fr';
  if (isFr && !field.translate) return null;

  const path = isFr ? `translations.fr.${field.path}` : field.path;
  const value = getAt(data, path);
  const error = !isFr ? errors[field.path] : undefined;
  const set = (v) => onChange(path, v);
  const source = isFr ? getAt(data, field.path) : undefined;

  let control;
  switch (field.type) {
    case 'rows':
      return <RowsControl field={field} data={data} lang={lang} onChange={onChange} />;
    case 'custom': {
      // A bespoke panel (e.g. the SEO assistant). Receives the whole form so it can read and write any field.
      const Panel = field.component;
      return Panel ? <Panel field={field} data={data} lang={lang} errors={errors} onChange={onChange} refs={refs} /> : null;
    }
    case 'datetime':
      control = <DateTimeControl field={field} value={value} onChange={set} error={error} />;
      break;
    case 'file':
      control = <FileControl field={field} value={value} onChange={set} />;
      break;
    case 'images':
      control = <ImagesControl field={field} data={data} value={value} onChange={set} />;
      break;
    case 'image':
      control = (
        <div>
          <span className="admin-label">{field.label}</span>
          <ImageUpload
            onUpload={(img) => onChange(field.path, img?.url || '')}
            currentImage={getAt(data, field.path)}
            folder={uploadFolderFor(field, data)}
            placeholder={field.placeholder}
          />
          <Help id={`${field.path}-help`} error={error} hint={field.hint} />
        </div>
      );
      break;
    case 'country':
    case 'ref': {
      const refKey = field.refKey || 'country';
      const options = refs[refKey] || [];
      const blocked = field.dependsOn && !getAt(data, field.dependsOn);
      const loading = Boolean(refs[`${refKey}Loading`]);
      const placeholder = blocked
        ? field.blockedPlaceholder || 'Choose the previous field first'
        : options.length
          ? field.placeholder || 'Choose…'
          : loading
            ? field.type === 'country' || refKey === 'country'
              ? 'Loading countries…'
              : 'Loading…'
            : field.emptyPlaceholder || 'Nothing to choose from';
      control = (
        <SelectControl
          field={{ ...field, placeholder: field.type === 'country' && options.length ? 'Choose a country' : placeholder }}
          value={value}
          error={error}
          onChange={set}
          options={options}
          disabled={blocked}
        />
      );
      break;
    }
    case 'select':
      control = <SelectControl field={field} value={value} onChange={set} error={error} />;
      break;
    case 'multiselect':
      control = <ChipsControl field={field} value={value} onChange={set} options={refs[field.refKey] || []} loading={Boolean(refs[`${field.refKey}Loading`])} />;
      break;
    case 'checkbox':
      control = <CheckboxControl field={field} value={value} onChange={set} />;
      break;
    case 'number':
      control = <NumberControl field={field} value={value} onChange={set} error={error} />;
      break;
    case 'list':
      control = <ListControl field={field} value={value} onChange={set} lang={lang} />;
      break;
    case 'months':
      control = <MonthsControl field={field} value={value} onChange={set} lang={lang} />;
      break;
    default:
      control = <TextControl field={field} value={value} onChange={set} error={error} lang={lang} />;
  }

  return (
    <div>
      {isFr && <Source value={source} />}
      {control}
    </div>
  );
}
