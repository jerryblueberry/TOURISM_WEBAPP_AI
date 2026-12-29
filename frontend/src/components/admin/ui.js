'use client';

import Link from 'next/link';
import { useEffect, useId, useRef, useState } from 'react';
import { Search, X, Loader2, AlertTriangle, Sparkles, Languages } from 'lucide-react';
import { useFormLang } from './FormLang';

export function PageHeader({ title, description, actions, breadcrumb }) {
  return (
    <header className="mb-5 flex flex-col gap-3 sm:mb-6 sm:flex-row sm:items-center sm:justify-between sm:gap-6">
      <div className="min-w-0 space-y-1">
        {breadcrumb}
        <h1
          className="truncate font-semibold tracking-tight text-[color:var(--admin-fg)]"
          style={{ fontSize: 'var(--admin-text-2xl)', lineHeight: 'var(--admin-leading-tight)' }}
        >
          {title}
        </h1>
        {description && (
          <p className="max-w-xl text-[color:var(--admin-fg-secondary)]" style={{ fontSize: 'var(--admin-text-sm)' }}>
            {description}
          </p>
        )}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
    </header>
  );
}

export function Breadcrumb({ items = [] }) {
  return (
    <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 text-[color:var(--admin-fg-muted)]" style={{ fontSize: 'var(--admin-text-xs)' }}>
      {items.map((item, i) => (
        <span key={item.href || item.label} className="flex items-center gap-1.5">
          {i > 0 && <span aria-hidden>/</span>}
          {item.href ? (
            <Link href={item.href} className="hover:text-[color:var(--admin-accent)]">
              {item.label}
            </Link>
          ) : (
            <span className="text-[color:var(--admin-fg-secondary)]">{item.label}</span>
          )}
        </span>
      ))}
    </nav>
  );
}

export function Surface({ children, className = '' }) {
  return <div className={`admin-surface p-4 sm:p-5 ${className}`}>{children}</div>;
}

export function Field({ label, hint, error, children, htmlFor }) {
  return (
    <div className="space-y-1.5">
      {label && (
        <label className="admin-label" htmlFor={htmlFor}>
          {label}
        </label>
      )}
      {children}
      {hint && !error && (
        <p className="text-[color:var(--admin-fg-muted)]" style={{ fontSize: 'var(--admin-text-xs)' }}>
          {hint}
        </p>
      )}
      {error && (
        <p className="text-[color:var(--admin-danger)]" style={{ fontSize: 'var(--admin-text-xs)' }} role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

export function Button({
  variant = 'primary',
  size = 'md',
  loading = false,
  className = '',
  type = 'button',
  disabled,
  children,
  ...props
}) {
  const map = {
    primary: 'admin-btn admin-btn-primary',
    secondary: 'admin-btn admin-btn-secondary',
    ghost: 'admin-btn admin-btn-ghost',
    danger: 'admin-btn admin-btn-danger',
    'danger-solid': 'admin-btn admin-btn-danger-solid',
  };
  const sizes = { md: '', sm: 'admin-btn-sm', icon: 'admin-btn-icon' };
  return (
    <button
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={`${map[variant] || map.primary} ${sizes[size] || ''} ${className}`}
      {...props}
    >
      {loading && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
      {children}
    </button>
  );
}

export function EmptyState({ title, description, action, icon: Icon }) {
  return (
    <div className="admin-surface flex flex-col items-center gap-3 px-6 py-12 text-center sm:py-16">
      {Icon && (
        <span className="flex h-12 w-12 items-center justify-center rounded-full bg-[color:var(--admin-accent-subtle)] text-[color:var(--admin-accent)]">
          <Icon className="h-6 w-6" aria-hidden />
        </span>
      )}
      <h2 className="font-semibold text-[color:var(--admin-fg)]" style={{ fontSize: 'var(--admin-text-lg)' }}>
        {title}
      </h2>
      {description && (
        <p className="max-w-md text-[color:var(--admin-fg-secondary)]" style={{ fontSize: 'var(--admin-text-sm)' }}>
          {description}
        </p>
      )}
      {action && <div className="mt-1">{action}</div>}
    </div>
  );
}

export function StatusPill({ tone = 'neutral', children }) {
  const tones = {
    neutral: 'bg-[color:var(--admin-bg-muted)] text-[color:var(--admin-fg-secondary)]',
    success: 'bg-[color:var(--admin-success-subtle)] text-[color:var(--admin-success)]',
    warning: 'bg-[color:var(--admin-warning-subtle)] text-[color:var(--admin-warning)]',
    danger: 'bg-[color:var(--admin-danger-subtle)] text-[color:var(--admin-danger)]',
    accent: 'bg-[color:var(--admin-accent-subtle)] text-[color:var(--admin-accent)]',
    info: 'bg-[color:var(--admin-info-subtle)] text-[color:var(--admin-info)]',
  };
  return (
    <span
      className={`inline-flex items-center rounded-md px-2 py-0.5 font-semibold ${tones[tone] || tones.neutral}`}
      style={{ fontSize: 'var(--admin-text-xs)' }}
    >
      {children}
    </span>
  );
}

export function Skeleton({ className = '' }) {
  return (
    <div
      className={`animate-pulse rounded-md bg-[color:var(--admin-bg-muted)] ${className}`}
      aria-hidden
    />
  );
}

/** Default admin route loading UI: header + rows. Used by app/admin/loading.js */
export function AdminPageSkeleton() {
  return (
    <div className="mx-auto max-w-6xl" aria-busy="true" aria-live="polite">
      <div className="mb-6 space-y-2">
        <Skeleton className="h-7 w-56" />
        <Skeleton className="h-4 w-80 max-w-full" />
      </div>
      <div className="space-y-3">
        <Skeleton className="h-16 w-full" />
        <Skeleton className="h-16 w-full" />
        <Skeleton className="h-16 w-full" />
        <Skeleton className="h-16 w-full" />
      </div>
      <span className="sr-only">Loading…</span>
    </div>
  );
}


/* ---------------------------------------------------------------------------
 * Patterns added for list pages (see ADMIN_DESIGN.md)
 * ------------------------------------------------------------------------- */

/** Compact KPI tile. `tone` tints only the number. */
export function StatCard({ label, value, hint, icon: Icon }) {
  return (
    <div className="admin-surface flex items-center gap-3 p-4">
      {Icon && (
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[color:var(--admin-accent-subtle)] text-[color:var(--admin-accent)]">
          <Icon className="h-5 w-5" aria-hidden />
        </span>
      )}
      <div className="min-w-0">
        <p className="text-[color:var(--admin-fg-muted)]" style={{ fontSize: 'var(--admin-text-xs)' }}>
          {label}
        </p>
        <p className="font-semibold leading-tight tabular-nums text-[color:var(--admin-fg)]" style={{ fontSize: 'var(--admin-text-xl)' }}>
          {value}
        </p>
        {hint && (
          <p className="truncate text-[color:var(--admin-fg-muted)]" style={{ fontSize: 'var(--admin-text-xs)' }}>
            {hint}
          </p>
        )}
      </div>
    </div>
  );
}

/** Search box with icon and clear button. Controlled. */
/**
 * Dropdown for list-page toolbars. The width is set on the wrapper because `.admin-input` is always
 * `width: 100%` and would override a width class put on the select itself.
 */
export function FilterSelect({ value, onChange, label, className = 'sm:w-48', children }) {
  return (
    <div className={`w-full shrink-0 ${className}`}>
      <select value={value} onChange={(e) => onChange(e.target.value)} aria-label={label} className="admin-input">
        {children}
      </select>
    </div>
  );
}

export function SearchInput({ value, onChange, placeholder = 'Search…', className = '', ...props }) {
  return (
    <div className={`relative ${className}`}>
      <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[color:var(--admin-fg-muted)]" aria-hidden />
      <input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label={placeholder}
        className="admin-input"
        style={{ paddingLeft: '2.25rem', paddingRight: value ? '2.25rem' : undefined }}
        {...props}
      />
      {value && (
        <button
          type="button"
          onClick={() => onChange('')}
          aria-label="Clear search"
          className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-[color:var(--admin-fg-muted)] hover:bg-[color:var(--admin-bg-muted)] hover:text-[color:var(--admin-fg)]"
        >
          <X className="h-4 w-4" />
        </button>
      )}
    </div>
  );
}

/** Pill-style filter tabs. options: [{ value, label, count? }] */
export function SegmentedControl({ options, value, onChange, label = 'Filter' }) {
  return (
    <div
      role="tablist"
      aria-label={label}
      className="inline-flex max-w-full overflow-x-auto rounded-[var(--admin-radius)] border border-[color:var(--admin-border-strong)] bg-[color:var(--admin-bg-elevated)] p-0.5"
    >
      {options.map((o) => {
        const active = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(o.value)}
            className={`whitespace-nowrap rounded-[calc(var(--admin-radius)-2px)] px-3 py-1.5 font-semibold transition-colors ${
              active
                ? 'bg-[color:var(--admin-accent)] text-[color:var(--admin-accent-fg)]'
                : 'text-[color:var(--admin-fg-secondary)] hover:bg-[color:var(--admin-bg-muted)]'
            }`}
            style={{ fontSize: 'var(--admin-text-sm)' }}
          >
            {o.label}
            {typeof o.count === 'number' && (
              <span className={`ml-1.5 tabular-nums ${active ? 'opacity-80' : 'text-[color:var(--admin-fg-muted)]'}`}>{o.count}</span>
            )}
          </button>
        );
      })}
    </div>
  );
}

/** Accessible on/off switch (role="switch"). */
export function Switch({ checked, onChange, label, disabled = false }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      title={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className="admin-switch disabled:opacity-50"
    />
  );
}

/** A setting that is on or off: text on the left, switch on the right. The whole row can be pressed. */
export function ToggleRow({ label, description, checked, onChange, disabled = false }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className="flex min-h-11 w-full items-center justify-between gap-4 rounded-[var(--admin-radius)] py-1.5 text-left disabled:opacity-50"
    >
      <span className="min-w-0">
        <span className="block font-medium text-[color:var(--admin-fg)]" style={{ fontSize: 'var(--admin-text-sm)' }}>
          {label}
        </span>
        {description && (
          <span className="block text-[color:var(--admin-fg-muted)]" style={{ fontSize: 'var(--admin-text-xs)' }}>
            {description}
          </span>
        )}
      </span>
      <span className="admin-switch" aria-checked={checked} aria-hidden="true" />
    </button>
  );
}

/** One choice out of a few, all visible at once. options: [{ value, label, icon? }] (use a select for more than five). */
export function ChoiceGroup({ label, value, onChange, options }) {
  const name = useId();
  return (
    <fieldset className="min-w-0">
      <legend className="admin-label">{label}</legend>
      <div className="grid auto-cols-fr grid-flow-col gap-0.5 rounded-[var(--admin-radius)] border border-[color:var(--admin-border-strong)] bg-[color:var(--admin-bg-elevated)] p-0.5">
        {options.map((option) => {
          const selected = option.value === value;
          return (
            <label
              key={option.value}
              className={`flex min-h-9 cursor-pointer flex-col items-center justify-center gap-1 rounded-[calc(var(--admin-radius)-2px)] px-1 py-1.5 text-center font-semibold transition-colors has-[:focus-visible]:shadow-[var(--admin-focus)] ${
                selected
                  ? 'bg-[color:var(--admin-accent)] text-[color:var(--admin-accent-fg)]'
                  : 'text-[color:var(--admin-fg-secondary)] hover:bg-[color:var(--admin-bg-muted)]'
              }`}
              style={{ fontSize: option.icon ? 'var(--admin-text-xs)' : 'var(--admin-text-sm)' }}
            >
              <input type="radio" name={name} checked={selected} onChange={() => onChange(option.value)} className="sr-only" />
              {option.icon}
              {option.label}
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}

/** Square icon-only button. Always pass `label` (used for aria-label + tooltip). */
export function IconButton({ label, children, className = '', variant = 'ghost', ...props }) {
  return (
    <Button variant={variant} size="icon" aria-label={label} title={label} className={className} {...props}>
      {children}
    </Button>
  );
}

/** Inline error with retry — use instead of silent failures. */
export function ErrorState({ message = 'Something went wrong.', onRetry }) {
  return (
    <div
      role="alert"
      className="flex flex-wrap items-center gap-3 rounded-[var(--admin-radius-lg)] border border-[color:var(--admin-danger)]/30 bg-[color:var(--admin-danger-subtle)] px-4 py-3 text-[color:var(--admin-danger)]"
      style={{ fontSize: 'var(--admin-text-sm)' }}
    >
      <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden />
      <span className="flex-1">{message}</span>
      {onRetry && (
        <Button variant="secondary" size="sm" onClick={onRetry}>
          Try again
        </Button>
      )}
    </div>
  );
}

/**
 * Modal confirm (replaces window.confirm). Closes on Escape / backdrop, focuses Cancel
 * first so Enter never destroys data by accident.
 */
export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  destructive = false,
  loading = false,
  onConfirm,
  onCancel,
}) {
  const cancelRef = useRef(null);
  const titleId = useId();

  useEffect(() => {
    if (!open) return undefined;
    cancelRef.current?.focus();
    const onKey = (e) => e.key === 'Escape' && !loading && onCancel();
    document.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [open, loading, onCancel]);

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center p-4 sm:items-center">
      <button
        type="button"
        aria-label="Close dialog"
        className="absolute inset-0 bg-[#2f1f14]/55"
        onClick={() => !loading && onCancel()}
      />
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="admin-surface relative w-full max-w-md p-5 sm:p-6"
        style={{ boxShadow: 'var(--admin-shadow-lg)' }}
      >
        <h2 id={titleId} className="font-semibold text-[color:var(--admin-fg)]" style={{ fontSize: 'var(--admin-text-lg)' }}>
          {title}
        </h2>
        {description && (
          <p className="mt-2 text-[color:var(--admin-fg-secondary)]" style={{ fontSize: 'var(--admin-text-sm)' }}>
            {description}
          </p>
        )}
        <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button ref={cancelRef} type="button" className="admin-btn admin-btn-secondary" onClick={onCancel} disabled={loading}>
            {cancelLabel}
          </button>
          <Button variant={destructive ? 'danger-solid' : 'primary'} loading={loading} onClick={onConfirm}>
            {confirmLabel}
          </Button>
        </div>
      </div>
    </div>
  );
}


/* ---------------------------------------------------------------------------
 * Tabbed forms (new / edit pages) — see ADMIN_DESIGN.md §7
 * ------------------------------------------------------------------------- */

/**
 * Sticky, horizontally scrollable tab bar for long forms.
 * tabs: [{ id, label, icon?, badge? }]. Arrow keys / Home / End move between tabs.
 */
export function FormTabs({ tabs, active, onChange, label = 'Form sections', toolbar }) {
  const listRef = useRef(null);

  useEffect(() => {
    const el = listRef.current?.querySelector('[aria-selected="true"]');
    el?.scrollIntoView?.({ block: 'nearest', inline: 'center', behavior: 'smooth' });
  }, [active]);

  const onKeyDown = (e) => {
    const i = tabs.findIndex((t) => t.id === active);
    let next = null;
    if (e.key === 'ArrowRight') next = tabs[(i + 1) % tabs.length];
    else if (e.key === 'ArrowLeft') next = tabs[(i - 1 + tabs.length) % tabs.length];
    else if (e.key === 'Home') next = tabs[0];
    else if (e.key === 'End') next = tabs[tabs.length - 1];
    if (next) {
      e.preventDefault();
      onChange(next.id);
      requestAnimationFrame(() => document.getElementById(`tab-${next.id}`)?.focus());
    }
  };

  return (
    <div
      className="sticky z-20 -mx-4 mb-5 border-b border-[color:var(--admin-border)] bg-[color:var(--admin-bg)] px-4 sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8"
      style={{ top: 'var(--admin-sticky-top, 0px)' }}
    >
      <div className="flex flex-col gap-0 sm:flex-row sm:items-center sm:gap-3">
      {toolbar && <div className="order-first shrink-0 pb-1 pt-2 sm:order-last sm:py-1.5">{toolbar}</div>}
      <div
        ref={listRef}
        role="tablist"
        aria-label={label}
        onKeyDown={onKeyDown}
        className="admin-scroll-x flex min-w-0 flex-1 gap-1 overflow-x-auto"
      >
        {tabs.map((t) => {
          const selected = t.id === active;
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              id={`tab-${t.id}`}
              type="button"
              role="tab"
              aria-selected={selected}
              aria-controls={`panel-${t.id}`}
              tabIndex={selected ? 0 : -1}
              onClick={() => onChange(t.id)}
              className={`relative flex shrink-0 items-center gap-1.5 whitespace-nowrap px-3 py-3 font-semibold transition-colors ${
                selected
                  ? 'text-[color:var(--admin-accent)]'
                  : 'text-[color:var(--admin-fg-muted)] hover:text-[color:var(--admin-fg)]'
              }`}
              style={{ fontSize: 'var(--admin-text-sm)' }}
            >
              {Icon && <Icon className="h-4 w-4" aria-hidden />}
              {t.label}
              {t.badge && (
                <span
                  className="rounded-full bg-[color:var(--admin-accent-subtle)] px-1.5 py-px font-semibold text-[color:var(--admin-accent)]"
                  style={{ fontSize: '0.6875rem' }}
                >
                  {t.badge}
                </span>
              )}
              <span
                aria-hidden
                className={`absolute inset-x-2 -bottom-px h-0.5 rounded-full transition-opacity ${
                  selected ? 'bg-[color:var(--admin-accent)] opacity-100' : 'opacity-0'
                }`}
              />
            </button>
          );
        })}
      </div>
      </div>
    </div>
  );
}

/**
 * One tab's content. Mounted lazily on first visit, then kept mounted (hidden) so
 * uploads and unsaved input survive tab switches.
 */
export function TabPanel({ id, active, title, description, icon: Icon, badge, actions, languageNeutral = false, children }) {
  const lang = useFormLang();
  const [mounted, setMounted] = useState(active);
  if (active && !mounted) setMounted(true);
  if (!mounted) return null;
  return (
    <section
      id={`panel-${id}`}
      role="tabpanel"
      aria-labelledby={`tab-${id}`}
      hidden={!active}
      className="admin-surface p-4 sm:p-6"
    >
      <header className="mb-5 flex flex-wrap items-start gap-3 border-b border-[color:var(--admin-border)] pb-4">
        {Icon && (
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[color:var(--admin-accent-subtle)] text-[color:var(--admin-accent)]">
            <Icon className="h-5 w-5" aria-hidden />
          </span>
        )}
        <div className="min-w-[14rem] flex-1">
          <h2
            className="flex flex-wrap items-center gap-2 font-semibold tracking-tight text-[color:var(--admin-fg)]"
            style={{ fontSize: 'var(--admin-text-lg)' }}
          >
            {title}
            {badge && <StatusPill tone="accent">{badge}</StatusPill>}
          </h2>
          {description && (
            <p className="text-[color:var(--admin-fg-secondary)]" style={{ fontSize: 'var(--admin-text-sm)' }}>
              {description}
            </p>
          )}
        </div>
        {actions && <div className="ml-auto flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
      </header>
      {languageNeutral && lang && lang !== 'en' ? (
        <p className="py-6 text-center text-[color:var(--admin-fg-muted)]" style={{ fontSize: 'var(--admin-text-sm)' }}>
          Nothing to translate on this tab. Switch to English to edit it.
        </p>
      ) : (
        children
      )}
    </section>
  );
}

/** Inline notice. tone: info | warning | success */
export function Callout({ tone = 'info', icon: Icon, title, children }) {
  const tones = {
    info: 'bg-[color:var(--admin-info-subtle)] text-[color:var(--admin-info)]',
    warning: 'bg-[color:var(--admin-warning-subtle)] text-[color:var(--admin-warning)]',
    success: 'bg-[color:var(--admin-success-subtle)] text-[color:var(--admin-success)]',
  };
  return (
    <div className={`mb-4 flex gap-3 rounded-lg p-3 ${tones[tone] || tones.info}`} style={{ fontSize: 'var(--admin-text-sm)' }}>
      {Icon && <Icon className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />}
      <div className="min-w-0">
        {title && <p className="font-semibold">{title}</p>}
        <div className={title ? 'opacity-90' : ''}>{children}</div>
      </div>
    </div>
  );
}


/** Compact EN / FR switch for multilingual forms (sits in the FormTabs toolbar). */
export function LanguageSwitch({ value, onChange, languages = [{ value: 'en', label: 'EN', title: 'English' }, { value: 'fr', label: 'FR', title: 'Français' }] }) {
  return (
    <div
      role="group"
      aria-label="Content language"
      className="inline-flex items-center gap-1 rounded-[var(--admin-radius)] border border-[color:var(--admin-border-strong)] bg-[color:var(--admin-bg-elevated)] p-0.5"
    >
      <Languages className="ml-2 mr-1 h-4 w-4 text-[color:var(--admin-fg-muted)]" aria-hidden />
      {languages.map((l) => {
        const active = l.value === value;
        return (
          <button
            key={l.value}
            type="button"
            title={l.title}
            aria-pressed={active}
            onClick={() => onChange(l.value)}
            className={`rounded-[calc(var(--admin-radius)-2px)] px-2.5 py-1 font-semibold transition-colors ${
              active
                ? 'bg-[color:var(--admin-accent)] text-[color:var(--admin-accent-fg)]'
                : 'text-[color:var(--admin-fg-secondary)] hover:bg-[color:var(--admin-bg-muted)]'
            }`}
            style={{ fontSize: 'var(--admin-text-sm)' }}
          >
            {l.label}
          </button>
        );
      })}
    </div>
  );
}

/**
 * "Translate from English" controls for one tab (or the whole form).
 * `missing` = number of empty translation fields that have English content.
 */
export function TranslateActions({ busy = false, missing = 0, onTranslate, onOverwrite, label = 'Translate from English', overwriteLabel = 'Re-translate all' }) {
  const [confirm, setConfirm] = useState(false);
  return (
    <>
      <Button size="sm" variant="secondary" loading={busy} disabled={busy} onClick={onTranslate} title="Fills empty French fields using AI. Existing French text is kept.">
        {!busy && <Sparkles className="h-3.5 w-3.5" aria-hidden />}
        {label}
        {missing > 0 && !busy && (
          <span className="ml-0.5 rounded-full bg-[color:var(--admin-accent-subtle)] px-1.5 py-px font-semibold text-[color:var(--admin-accent)]" style={{ fontSize: '0.6875rem' }}>
            {missing}
          </span>
        )}
      </Button>
      {onOverwrite && (
        <Button size="sm" variant="ghost" disabled={busy} onClick={() => setConfirm(true)}>
          {overwriteLabel}
        </Button>
      )}
      <ConfirmDialog
        open={confirm}
        title="Replace existing French text?"
        description="This re-translates from the English fields and overwrites any French text you have already entered or edited."
        confirmLabel="Re-translate"
        destructive
        onCancel={() => setConfirm(false)}
        onConfirm={() => {
          setConfirm(false);
          onOverwrite();
        }}
      />
    </>
  );
}

/**
 * Draft one English tab from the name or title. Nothing is saved until the editor presses Create or Update.
 */
export function FillTabActions({ busy = false, onFill, onReplace, source = 'trek title' }) {
  const [confirm, setConfirm] = useState(false);
  return (
    <>
      <Button
        size="sm"
        variant="secondary"
        loading={busy}
        disabled={busy}
        onClick={onFill}
        title={`Drafts empty fields on this tab from the ${source}. Text already on the form is kept.`}
      >
        {!busy && <Sparkles className="h-3.5 w-3.5" aria-hidden />}
        Fill this tab
      </Button>
      {onReplace && (
        <Button size="sm" variant="ghost" disabled={busy} onClick={() => setConfirm(true)}>
          Replace filled fields
        </Button>
      )}
      <ConfirmDialog
        open={confirm}
        title="Replace the fields on this tab?"
        description="This writes a new draft over the fields on this tab, including text you already entered. Photos, files, links, and the name stay as they are."
        confirmLabel="Replace fields"
        destructive
        onCancel={() => setConfirm(false)}
        onConfirm={() => {
          setConfirm(false);
          onReplace();
        }}
      />
    </>
  );
}

/** Bar at the bottom of a long form, always in view: what is unsaved on the left, the save button on the right. */
export function FormSaveBar({ status, children }) {
  return (
    <div className="sticky bottom-0 z-10 -mx-4 mt-6 flex items-center justify-between gap-3 border-t border-[color:var(--admin-border)] bg-[color:var(--admin-bg)] px-4 py-3 sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8">
      <p className="min-w-0 truncate text-[color:var(--admin-fg-muted)]" style={{ fontSize: 'var(--admin-text-sm)' }} aria-live="polite">
        {status}
      </p>
      {children}
    </div>
  );
}
