'use client';

import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { CHATBOT_NOTES_MAX, CONTACT_FIELDS } from '@tourism/shared';
import useAdminData from '@/hooks/useAdminData';
import { useSaveShortcut, useUnsavedWarning } from '@/hooks/useFormGuards';
import { Button, ErrorState, Field, Skeleton, Surface } from '@/components/admin/ui';
import { BASE, send } from './api';

/** The contact details the assistant gives out, and notes it keeps in mind for every answer. */
export default function ContactPanel() {
  const { data, error, mutate, refresh } = useAdminData(`${BASE}/settings`);
  const saved = data?.settings;
  const [form, setForm] = useState(null);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (saved) setForm((f) => f || saved);
  }, [saved]);

  const dirty = Boolean(form && saved && JSON.stringify(form) !== JSON.stringify(saved));
  useUnsavedWarning(dirty);

  async function save() {
    if (!dirty || saving) return;
    setSaving(true);
    try {
      const out = await send('PUT', '/settings', form, 'Could not save');
      setForm(out.settings);
      setErrors({});
      await mutate({ ...data, settings: out.settings }, { revalidate: false });
      toast.success('Saved. The assistant uses this from now on.');
    } catch (e) {
      if (e.fields) setErrors(e.fields);
      toast.error(e.message);
    } finally {
      setSaving(false);
    }
  }
  useSaveShortcut(save);

  if (error) return <ErrorState message="Could not load the contact details." onRetry={refresh} />;
  if (!form) return <Skeleton className="h-80" />;

  const clearError = (id) => setErrors(({ [id]: _gone, ...rest }) => rest);
  const setContact = (id, value) => {
    setForm((f) => ({ ...f, contact: { ...f.contact, [id]: value } }));
    clearError(id);
  };

  return (
    <form
      className="space-y-5"
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        save();
      }}
    >
      <Surface>
        <h2 className="font-semibold text-[color:var(--admin-fg)]" style={{ fontSize: 'var(--admin-text-base)' }}>
          Contact details
        </h2>
        <p className="mb-4 text-[color:var(--admin-fg-secondary)]" style={{ fontSize: 'var(--admin-text-sm)' }}>
          What the assistant tells travellers who ask how to reach you. Leave a field empty and it is never mentioned. This changes the assistant only, not the contact page or footer.
        </p>
        <div className="grid gap-4 sm:grid-cols-2">
          {CONTACT_FIELDS.map((f) => (
            <Field key={f.id} label={f.label} error={errors[f.id]} htmlFor={`bot-${f.id}`}>
              <input
                id={`bot-${f.id}`}
                type={f.type}
                className="admin-input"
                value={form.contact[f.id] || ''}
                maxLength={f.max}
                placeholder={f.placeholder}
                onChange={(e) => setContact(f.id, e.target.value)}
                aria-invalid={Boolean(errors[f.id])}
              />
            </Field>
          ))}
        </div>
      </Surface>

      <Surface>
        <h2 className="font-semibold text-[color:var(--admin-fg)]" style={{ fontSize: 'var(--admin-text-base)' }}>
          Notes it always keeps in mind
        </h2>
        <p className="mb-4 text-[color:var(--admin-fg-secondary)]" style={{ fontSize: 'var(--admin-text-sm)' }}>
          Short facts and guidance for every answer. Travellers may be told what you write here, so leave out anything private. For a full reply to one question, use Team answers.
        </p>
        <Field error={errors.notes}>
          <textarea
            id="bot-notes"
            aria-label="Notes it always keeps in mind"
            className="admin-input min-h-[10rem] resize-y"
            value={form.notes}
            maxLength={CHATBOT_NOTES_MAX}
            onChange={(e) => {
              setForm((f) => ({ ...f, notes: e.target.value }));
              clearError('notes');
            }}
            placeholder={'- The office is closed during Dashain, 10 to 20 October.\n- For families with children, suggest Ghorepani Poon Hill first.\n- We reply to WhatsApp within a few hours.'}
            aria-invalid={Boolean(errors.notes)}
          />
          <p className="text-right tabular-nums text-[color:var(--admin-fg-muted)]" style={{ fontSize: 'var(--admin-text-xs)' }}>
            {form.notes.length} / {CHATBOT_NOTES_MAX}
          </p>
        </Field>
      </Surface>

      <div className="flex items-center justify-end gap-3">
        {dirty && (
          <>
            <span className="mr-auto text-[color:var(--admin-fg-muted)]" style={{ fontSize: 'var(--admin-text-sm)' }}>
              Unsaved changes
            </span>
            <Button
              variant="secondary"
              disabled={saving}
              onClick={() => {
                setForm(saved);
                setErrors({});
              }}
            >
              Discard
            </Button>
          </>
        )}
        <Button type="submit" loading={saving} disabled={!dirty}>
          Save
        </Button>
      </div>
    </form>
  );
}
