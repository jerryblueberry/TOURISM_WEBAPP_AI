'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { csrfHeadersAsync } from '@/lib/csrf';
import { revalidatePublic } from '@/lib/revalidateClient';
import { describeApiError } from '@/hooks/useEntityGallery';
import { Field, Button, Surface } from '@/components/admin/ui';

const CATEGORIES = ['CLOTHING', 'SLEEPING', 'FOOTWEAR', 'TREKKING', 'CLIMBING', 'ACCESSORY'];

export default function GearForm({ initial }) {
  const router = useRouter();
  const [form, setForm] = useState({
    title: initial?.title || '',
    slug: initial?.slug || '',
    description: initial?.description || '',
    category: initial?.category || 'ACCESSORY',
    sizes: Array.isArray(initial?.sizes) ? initial.sizes.join(', ') : '',
    dailyRate: initial?.dailyRate ?? 2,
    deposit: initial?.deposit ?? 0,
    stockQty: initial?.stockQty ?? 1,
    imageUrl: initial?.imageUrl || '',
    visible: initial?.visible !== false,
    status: initial?.status || 'PUBLISHED',
    sortOrder: initial?.sortOrder ?? 0,
  });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function onSubmit(e) {
    e.preventDefault();
    setBusy(true);
    setError('');
    const payload = {
      ...form,
      dailyRate: Number(form.dailyRate),
      deposit: Number(form.deposit),
      stockQty: Number(form.stockQty),
      sortOrder: Number(form.sortOrder),
      sizes: form.sizes
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
    };
    const url = initial?.id ? `/api/rentals/admin/gear/${initial.id}` : '/api/rentals/admin/gear';
    const res = await fetch(url, {
      method: initial?.id ? 'PATCH' : 'POST',
      credentials: 'include',
      headers: await csrfHeadersAsync({ 'Content-Type': 'application/json' }),
      body: JSON.stringify(payload),
    });
    const data = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) {
      setError(describeApiError(data, 'Save failed'));
      return;
    }
    revalidatePublic({ paths: ['/resources/gear'] });
    router.push('/admin/gear');
    router.refresh();
  }

  return (
    <Surface>
      <form onSubmit={onSubmit} className="grid gap-4 sm:grid-cols-2">
        <Field label="Title">
          <input className="admin-input w-full" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required />
        </Field>
        <Field label="Slug" hint="Leave blank to auto-generate">
          <input className="admin-input w-full" value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value })} />
        </Field>
        <Field label="Category">
          <select className="admin-input w-full" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
            {CATEGORIES.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </Field>
        <Field label="Sizes" hint="Comma-separated, or leave empty">
          <input className="admin-input w-full" value={form.sizes} onChange={(e) => setForm({ ...form, sizes: e.target.value })} />
        </Field>
        <Field label="Daily rate (USD)">
          <input type="number" step="0.5" className="admin-input w-full" value={form.dailyRate} onChange={(e) => setForm({ ...form, dailyRate: e.target.value })} />
        </Field>
        <Field label="Deposit (USD)">
          <input type="number" step="1" className="admin-input w-full" value={form.deposit} onChange={(e) => setForm({ ...form, deposit: e.target.value })} />
        </Field>
        <Field label="Stock qty">
          <input type="number" className="admin-input w-full" value={form.stockQty} onChange={(e) => setForm({ ...form, stockQty: e.target.value })} />
        </Field>
        <Field label="Sort order">
          <input type="number" className="admin-input w-full" value={form.sortOrder} onChange={(e) => setForm({ ...form, sortOrder: e.target.value })} />
        </Field>
        <div className="sm:col-span-2">
          <Field label="Description">
            <textarea className="admin-input w-full" rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          </Field>
        </div>
        <div className="sm:col-span-2">
          <Field label="Image URL">
            <input className="admin-input w-full" value={form.imageUrl} onChange={(e) => setForm({ ...form, imageUrl: e.target.value })} />
          </Field>
        </div>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={form.visible} onChange={(e) => setForm({ ...form, visible: e.target.checked })} />
          Visible on public catalog
        </label>
        {error && <p className="sm:col-span-2 text-sm text-red-600">{error}</p>}
        <div className="sm:col-span-2">
          <Button type="submit" disabled={busy}>
            {busy ? 'Saving…' : 'Save item'}
          </Button>
        </div>
      </form>
    </Surface>
  );
}
