'use client';

import { useEffect, useId, useRef, useState } from 'react';
import toast from 'react-hot-toast';
import { X } from 'lucide-react';
import { csrfHeadersAsync } from '@/lib/csrf';
import { describeApiError } from '@/hooks/useEntityGallery';
import { Button, Field, Switch } from '@/components/admin/ui';

const API = '/api/menu/admin/items';

/**
 * Add or edit a menu section or link.
 *   mode: 'section' (top-level bar item) | 'link' (a link inside a dropdown)
 *   item: the stored row when editing, null when adding
 *   parent: the dropdown a new link is added to
 */
export default function MenuItemDialog({ mode, item, parent, icons = [], groups = [], onClose, onSaved }) {
  const editing = Boolean(item);
  const builtin = Boolean(item?.settings?.builtin);
  const isLink = mode === 'link';
  const s = item?.settings || {};
  const titleId = useId();
  const first = useRef(null);

  const [form, setForm] = useState({
    title: item?.title || '',
    type: item?.type === 'dropdown' ? 'dropdown' : 'link',
    href: item?.href || '',
    icon: s.icon || (isLink ? 'ArrowRight' : ''),
    description: s.description || '',
    group: s.group || (isLink ? groups[0] || '' : ''),
    openInNewTab: Boolean(s.openInNewTab),
    titleFr: s.titleFr || '',
    descriptionFr: s.descriptionFr || '',
  });
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const set = (patch) => {
    setForm((f) => ({ ...f, ...patch }));
    setErrors((e) => {
      const next = { ...e };
      Object.keys(patch).forEach((k) => delete next[k]);
      return next;
    });
  };

  useEffect(() => {
    first.current?.focus();
    const onKey = (e) => e.key === 'Escape' && !saving && onClose();
    document.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose, saving]);

  const needsHref = isLink || (form.type === 'link' && !builtin);
  const showHref = !builtin && (isLink || form.type === 'link');

  async function save(e) {
    e.preventDefault();
    const found = {};
    if (!form.title.trim()) found.title = 'Enter a name';
    if (needsHref && !builtin && !form.href.trim()) found.href = 'Enter where this goes, for example /about';
    if (Object.keys(found).length) return setErrors(found);

    setSaving(true);
    try {
      const body = {
        title: form.title,
        ...(showHref ? { href: form.href } : {}),
        settings: {
          titleFr: form.titleFr,
          ...(isLink ? { icon: form.icon, description: form.description, descriptionFr: form.descriptionFr, group: form.group, openInNewTab: form.openInNewTab } : {}),
          ...(!isLink && !builtin && form.type === 'link' ? { openInNewTab: form.openInNewTab } : {}),
        },
      };
      if (!editing) {
        if (isLink) body.parentId = parent.id;
        else body.type = form.type;
      }
      const res = await fetch(editing ? `${API}/${item.id}` : API, {
        method: editing ? 'PATCH' : 'POST',
        credentials: 'include',
        headers: await csrfHeadersAsync({ 'Content-Type': 'application/json' }),
        body: JSON.stringify(body),
      });
      const out = await res.json().catch(() => ({}));
      if (!res.ok) {
        if (out.details?.fields) setErrors(out.details.fields);
        throw new Error(describeApiError(out, 'Could not save'));
      }
      toast.success(editing ? 'Saved' : isLink ? 'Link added' : 'Section added');
      onSaved(out.item || out.data);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  }

  const heading = editing ? (isLink ? 'Edit link' : `Edit ${item.title}`) : isLink ? `Add a link to ${parent?.title}` : 'Add a section';

  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center p-0 sm:items-center sm:p-4">
      <button type="button" aria-label="Close" className="absolute inset-0 bg-[#2f1f14]/55" onClick={() => !saving && onClose()} />
      <form onSubmit={save} noValidate role="dialog" aria-modal="true" aria-labelledby={titleId} className="admin-surface relative flex max-h-[92vh] w-full max-w-lg flex-col overflow-hidden p-0" style={{ boxShadow: 'var(--admin-shadow-lg)' }}>
        <div className="flex items-start justify-between gap-3 border-b border-[color:var(--admin-border)] px-5 py-4">
          <h2 id={titleId} className="font-semibold text-[color:var(--admin-fg)]" style={{ fontSize: 'var(--admin-text-lg)' }}>
            {heading}
          </h2>
          <button type="button" onClick={onClose} aria-label="Close" className="admin-btn admin-btn-ghost admin-btn-icon -mr-2 -mt-1">
            <X className="h-4 w-4" aria-hidden />
          </button>
        </div>

        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-5 py-5">
          {!editing && !isLink && (
            <Field label="What kind of section?" htmlFor="menu-type">
              <select id="menu-type" className="admin-input" value={form.type} onChange={(e) => set({ type: e.target.value })}>
                <option value="link">Link: one page, no dropdown</option>
                <option value="dropdown">Dropdown: a menu of several links</option>
              </select>
            </Field>
          )}

          <Field label="Name" error={errors.title} htmlFor="menu-title">
            <input id="menu-title" ref={first} className="admin-input" value={form.title} maxLength={isLink ? 60 : 40} onChange={(e) => set({ title: e.target.value })} placeholder={isLink ? 'e.g. Our Team' : 'e.g. Resources'} aria-invalid={Boolean(errors.title)} />
          </Field>

          {showHref && (
            <Field label="Goes to" error={errors.href} hint="A page on this site such as /about/team, or a full https:// address." htmlFor="menu-href">
              <input id="menu-href" className="admin-input" value={form.href} onChange={(e) => set({ href: e.target.value })} placeholder="/about/team" aria-invalid={Boolean(errors.href)} />
            </Field>
          )}
          {builtin && item?.href && (
            <p className="rounded-lg bg-[color:var(--admin-bg-muted)] px-3 py-2 text-[color:var(--admin-fg-secondary)]" style={{ fontSize: 'var(--admin-text-sm)' }}>
              This is a built-in section. You can rename, hide or reorder it, but its destination is fixed so the site never loses a page.
            </p>
          )}

          {isLink && (
            <>
              <Field label="Short description" error={errors.description} hint="Shown under the name in the dropdown. Optional." htmlFor="menu-desc">
                <input id="menu-desc" className="admin-input" value={form.description} maxLength={120} onChange={(e) => set({ description: e.target.value })} placeholder="e.g. Meet our expert mountain guides" />
              </Field>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Column heading" hint="Links with the same heading sit together." htmlFor="menu-group">
                  <input id="menu-group" list="menu-groups" className="admin-input" value={form.group} maxLength={40} onChange={(e) => set({ group: e.target.value })} placeholder="Links" />
                  <datalist id="menu-groups">
                    {groups.map((g) => (
                      <option key={g} value={g} />
                    ))}
                  </datalist>
                </Field>
                <Field label="Icon" htmlFor="menu-icon">
                  <select id="menu-icon" className="admin-input" value={form.icon} onChange={(e) => set({ icon: e.target.value })}>
                    {icons.map((i) => (
                      <option key={i} value={i}>
                        {i}
                      </option>
                    ))}
                  </select>
                </Field>
              </div>
            </>
          )}

          {(isLink || (!builtin && form.type === 'link')) && (
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="font-medium text-[color:var(--admin-fg)]" style={{ fontSize: 'var(--admin-text-sm)' }}>
                  Open in a new tab
                </p>
                <p className="text-[color:var(--admin-fg-muted)]" style={{ fontSize: 'var(--admin-text-xs)' }}>
                  Useful for links to other websites.
                </p>
              </div>
              <Switch checked={form.openInNewTab} onChange={(v) => set({ openInNewTab: v })} label="Open in a new tab" />
            </div>
          )}

          <div className="rounded-lg border border-[color:var(--admin-border)] p-4">
            <p className="mb-3 font-semibold text-[color:var(--admin-fg)]" style={{ fontSize: 'var(--admin-text-sm)' }}>
              French version <span className="font-normal text-[color:var(--admin-fg-muted)]">(optional)</span>
            </p>
            <div className="space-y-3">
              <Field label="Name in French" htmlFor="menu-title-fr">
                <input id="menu-title-fr" className="admin-input" value={form.titleFr} maxLength={60} onChange={(e) => set({ titleFr: e.target.value })} />
              </Field>
              {isLink && (
                <Field label="Description in French" htmlFor="menu-desc-fr">
                  <input id="menu-desc-fr" className="admin-input" value={form.descriptionFr} maxLength={120} onChange={(e) => set({ descriptionFr: e.target.value })} />
                </Field>
              )}
            </div>
          </div>
        </div>

        <div className="flex flex-col-reverse gap-2 border-t border-[color:var(--admin-border)] px-5 py-3 sm:flex-row sm:justify-end">
          <button type="button" className="admin-btn admin-btn-secondary" onClick={onClose} disabled={saving}>
            Cancel
          </button>
          <Button type="submit" loading={saving}>
            {editing ? 'Save changes' : isLink ? 'Add link' : 'Add section'}
          </Button>
        </div>
      </form>
    </div>
  );
}
