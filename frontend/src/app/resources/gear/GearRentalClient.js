'use client';

import { useEffect, useMemo, useState } from 'react';
import { csrfHeadersAsync } from '@/lib/csrf';

const CATEGORIES = [
  { id: 'all', label: 'All' },
  { id: 'CLOTHING', label: 'Clothing' },
  { id: 'SLEEPING', label: 'Sleeping' },
  { id: 'FOOTWEAR', label: 'Footwear' },
  { id: 'TREKKING', label: 'Trekking' },
  { id: 'CLIMBING', label: 'Climbing' },
  { id: 'ACCESSORY', label: 'Accessories' },
];

function daysBetween(a, b) {
  if (!a || !b || b <= a) return 0;
  // Match API: Kathmandu pickup 09:00 → return 18:00, billed in whole days.
  const pickup = new Date(`${a}T09:00:00+05:45`);
  const ret = new Date(`${b}T18:00:00+05:45`);
  return Math.max(1, Math.ceil((ret - pickup) / 86400000));
}

export default function GearRentalClient({ initialItems = null }) {
  const [items, setItems] = useState(initialItems || []);
  const [loading, setLoading] = useState(initialItems == null);
  const [category, setCategory] = useState('all');
  const [cart, setCart] = useState({});
  const [pickupDate, setPickupDate] = useState('');
  const [returnDate, setReturnDate] = useState('');
  const [form, setForm] = useState({ name: '', email: '', phone: '', notes: '' });
  const [error, setError] = useState('');
  const [done, setDone] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (initialItems != null) return; // server already provided the catalog
    fetch('/api/rentals/gear')
      .then((r) => r.json())
      .then((d) => setItems(d.items || []))
      .catch(() => setItems([]))
      .finally(() => setLoading(false));
  }, []);

  const visible = useMemo(
    () => (category === 'all' ? items : items.filter((i) => i.category === category)),
    [items, category]
  );

  const selected = items.filter((i) => cart[i.id]?.qty > 0);
  const days = daysBetween(pickupDate, returnDate);
  const estimate = selected.reduce((s, i) => s + (i.dailyRate || 0) * (cart[i.id]?.qty || 0) * (days || 0), 0);

  function setQty(item, qty) {
    setCart((prev) => ({
      ...prev,
      [item.id]: { qty, size: prev[item.id]?.size || item.sizes?.[0] || '' },
    }));
  }

  async function submit(e) {
    e.preventDefault();
    setError('');
    if (!selected.length) return setError('Please add at least one item.');
    if (!pickupDate || !returnDate) return setError('Please choose pickup and return dates.');
    setBusy(true);
    try {
      const headers = await csrfHeadersAsync({ 'Content-Type': 'application/json' });
      const res = await fetch('/api/rentals/requests', {
        method: 'POST',
        credentials: 'include',
        headers,
        body: JSON.stringify({
          ...form,
          pickupDate,
          returnDate,
          source: 'WEB_FORM',
          items: selected.map((i) => ({
            gearId: i.id,
            qty: cart[i.id].qty,
            size: cart[i.id].size || undefined,
          })),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || data.message || 'Could not send request');
      setDone(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="bg-[color:var(--yh-snow,#F4F7FA)] pb-16 pt-24">
      <div className="mx-auto max-w-6xl px-4">
        <p className="text-sm font-semibold uppercase tracking-wide text-[color:var(--yh-copper,#B85C38)]">
          Kathmandu office
        </p>
        <h1 className="mt-2 text-3xl font-bold text-[color:var(--yh-ink,#0B1220)] sm:text-4xl">Gear rental</h1>
        <p className="mt-3 max-w-2xl text-[15px] leading-relaxed text-[color:var(--yh-ink-muted,#3d4f66)]">
          Reserve trek kit online. We confirm stock, then you pay and collect in Kathmandu — no online payment.
        </p>

        <div className="mt-6 flex flex-wrap gap-2">
          {CATEGORIES.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => setCategory(c.id)}
              className={`rounded-full px-3 py-1.5 text-sm font-medium ${
                category === c.id
                  ? 'bg-[color:var(--yh-copper,#B85C38)] text-white'
                  : 'bg-white text-[color:var(--yh-ink,#0B1220)] ring-1 ring-black/10'
              }`}
            >
              {c.label}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3" aria-busy="true">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <div key={i} className="h-44 animate-pulse rounded-2xl border border-black/5 bg-gray-100" />
            ))}
          </div>
        ) : (
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {visible.map((item) => (
              <article key={item.id} className="rounded-2xl border border-black/5 bg-white p-4 shadow-sm">
                <p className="text-xs font-semibold uppercase tracking-wide text-gray-400">{item.category}</p>
                <h2 className="mt-1 text-lg font-semibold text-gray-900">{item.title}</h2>
                <p className="mt-1 text-sm text-gray-600">{item.description}</p>
                {item.dailyRate > 0 && (
                  <p className="mt-3 text-sm font-semibold text-gray-900">
                    {item.currency} {item.dailyRate}/day
                    {item.deposit ? <span className="font-normal text-gray-500"> · deposit {item.currency} {item.deposit}</span> : null}
                  </p>
                )}
                {item.sizes?.length > 0 && (
                  <select
                    className="mt-3 w-full rounded-lg border border-gray-200 px-2 py-1.5 text-sm"
                    value={cart[item.id]?.size || item.sizes[0]}
                    onChange={(e) =>
                      setCart((prev) => ({
                        ...prev,
                        [item.id]: { qty: prev[item.id]?.qty || 0, size: e.target.value },
                      }))
                    }
                  >
                    {item.sizes.map((s) => (
                      <option key={s} value={s}>
                        Size {s}
                      </option>
                    ))}
                  </select>
                )}
                <div className="mt-3 flex items-center gap-2">
                  <button
                    type="button"
                    className="h-8 w-8 rounded-lg border"
                    onClick={() => setQty(item, Math.max(0, (cart[item.id]?.qty || 0) - 1))}
                  >
                    −
                  </button>
                  <span className="w-6 text-center text-sm font-semibold">{cart[item.id]?.qty || 0}</span>
                  <button
                    type="button"
                    className="h-8 w-8 rounded-lg border"
                    onClick={() => setQty(item, Math.min(item.stockQty, (cart[item.id]?.qty || 0) + 1))}
                  >
                    +
                  </button>
                  <span className="ml-auto text-xs text-gray-400">{item.stockQty} in stock</span>
                </div>
              </article>
            ))}
          </div>
        )}

        <form onSubmit={submit} className="mt-10 rounded-2xl border border-black/5 bg-white p-5 shadow-sm">
          <h2 className="text-xl font-semibold">Request rental</h2>
          {done ? (
            <p className="mt-3 text-sm text-green-700">
              Request received for {done.days} day(s).
              {done.estimatedTotal > 0 ? ` Estimate ${done.rental?.currency || 'USD'} ${done.estimatedTotal}.` : ''} We’ll confirm
              stock and the total by email.
            </p>
          ) : (
            <>
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <label className="text-sm">
                  Pickup date
                  <input
                    type="date"
                    required
                    value={pickupDate}
                    onChange={(e) => setPickupDate(e.target.value)}
                    className="mt-1 w-full rounded-lg border px-3 py-2"
                  />
                </label>
                <label className="text-sm">
                  Return date
                  <input
                    type="date"
                    required
                    value={returnDate}
                    onChange={(e) => setReturnDate(e.target.value)}
                    className="mt-1 w-full rounded-lg border px-3 py-2"
                  />
                </label>
                <input
                  required
                  placeholder="Full name"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="rounded-lg border px-3 py-2"
                />
                <input
                  required
                  type="email"
                  placeholder="Email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  className="rounded-lg border px-3 py-2"
                />
                <input
                  required
                  placeholder="Phone / WhatsApp"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  className="rounded-lg border px-3 py-2 sm:col-span-2"
                />
                <textarea
                  placeholder="Notes (sizes, trek dates…)"
                  value={form.notes}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                  className="rounded-lg border px-3 py-2 sm:col-span-2"
                  rows={3}
                />
              </div>
              <p className="mt-3 text-sm text-gray-600">
                {selected.length} item(s)
                {days ? ` · ${days} day(s)${estimate > 0 ? ` · estimate USD ${estimate.toFixed(2)}` : ''}` : ''}
              </p>
              {error && <p className="mt-2 text-sm text-red-600">{error}</p>}
              <button
                type="submit"
                disabled={busy}
                className="mt-4 rounded-xl bg-[color:var(--yh-copper,#B85C38)] px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50"
              >
                {busy ? 'Sending…' : 'Send rental request'}
              </button>
            </>
          )}
        </form>
      </div>
    </main>
  );
}
