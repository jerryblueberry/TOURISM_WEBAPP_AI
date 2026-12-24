import { prisma } from '../../lib/prisma.js';
import { isValidEmail, ktmWallToUtc } from '../appointments/slots.js';

const HOLDING = ['REQUESTED', 'CONFIRMED', 'OUT'];

export function slugify(title) {
  return String(title || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
}

export function isLoosePhone(phone) {
  const digits = String(phone || '').replace(/\D/g, '');
  return digits.length >= 8 && digits.length <= 15;
}

export function rentalDays(pickupAt, returnAt) {
  const ms = new Date(returnAt).getTime() - new Date(pickupAt).getTime();
  return Math.max(1, Math.ceil(ms / (24 * 60 * 60 * 1000)));
}

export function parseRentalDates(pickupDate, returnDate) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(pickupDate || '')) || !/^\d{4}-\d{2}-\d{2}$/.test(String(returnDate || ''))) {
    const err = new Error('Pickup and return dates must be YYYY-MM-DD.');
    err.code = 'VALIDATION';
    throw err;
  }
  if (returnDate <= pickupDate) {
    const err = new Error('Return date must be after pickup date.');
    err.code = 'VALIDATION';
    throw err;
  }
  const pickupAt = ktmWallToUtc(pickupDate, 9, 0);
  const returnAt = ktmWallToUtc(returnDate, 18, 0);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  if (pickupAt < new Date(today.getTime() - 24 * 60 * 60 * 1000)) {
    const err = new Error('Pickup date cannot be in the past.');
    err.code = 'VALIDATION';
    throw err;
  }
  return { pickupAt, returnAt, days: rentalDays(pickupAt, returnAt) };
}

function mapGear(row, availableQty) {
  const sizes = Array.isArray(row.sizes) ? row.sizes : [];
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    description: row.description,
    category: row.category,
    sizes,
    dailyRate: row.dailyRate,
    currency: row.currency,
    deposit: row.deposit,
    stockQty: row.stockQty,
    availableQty: availableQty ?? row.stockQty,
    imageUrl: row.imageUrl,
    status: row.status,
    visible: row.visible,
    sortOrder: row.sortOrder,
  };
}

export async function listPublicGear({ category, q } = {}) {
  const where = { status: 'PUBLISHED', visible: true };
  if (category && category !== 'all') where.category = category;
  if (q) {
    where.OR = [
      { title: { contains: q, mode: 'insensitive' } },
      { description: { contains: q, mode: 'insensitive' } },
    ];
  }
  const rows = await prisma.gearItem.findMany({
    where,
    orderBy: [{ sortOrder: 'asc' }, { title: 'asc' }],
  });
  return rows.map((r) => mapGear(r));
}

export async function getPublicGear(slug) {
  const row = await prisma.gearItem.findFirst({
    where: { slug, status: 'PUBLISHED', visible: true },
  });
  return row ? mapGear(row) : null;
}

async function heldQtyForGear(gearId, pickupAt, returnAt, { excludeRentalId } = {}) {
  const lines = await prisma.rentalLine.findMany({
    where: {
      gearId,
      rental: {
        status: { in: HOLDING },
        pickupAt: { lt: returnAt },
        returnAt: { gt: pickupAt },
        ...(excludeRentalId ? { id: { not: excludeRentalId } } : {}),
      },
    },
    select: { qty: true },
  });
  return lines.reduce((sum, l) => sum + l.qty, 0);
}

export async function checkAvailability({ pickupDate, returnDate, items = [] }) {
  const { pickupAt, returnAt, days } = parseRentalDates(pickupDate, returnDate);
  const results = [];
  for (const item of items) {
    const gear = await prisma.gearItem.findFirst({
      where: { id: item.gearId || undefined, slug: item.slug || undefined, status: 'PUBLISHED', visible: true },
    });
    if (!gear) {
      results.push({ gearId: item.gearId, slug: item.slug, ok: false, error: 'Gear not found' });
      continue;
    }
    const qty = Math.max(1, Number(item.qty) || 1);
    const held = await heldQtyForGear(gear.id, pickupAt, returnAt);
    const availableQty = Math.max(0, gear.stockQty - held);
    results.push({
      ...mapGear(gear, availableQty),
      qty,
      ok: qty <= availableQty,
      days,
      lineTotal: Number((gear.dailyRate * qty * days).toFixed(2)),
    });
  }
  const estimatedTotal = results.reduce((s, r) => s + (r.lineTotal || 0), 0);
  return { pickupAt, returnAt, days, items: results, estimatedTotal, ok: results.every((r) => r.ok) };
}

export async function createRentalRequest(input) {
  if (!input.name || String(input.name).trim().length < 2) {
    const err = new Error('Please share your full name.');
    err.code = 'VALIDATION';
    throw err;
  }
  if (!isValidEmail(input.email)) {
    const err = new Error('Please share a valid email address.');
    err.code = 'VALIDATION';
    throw err;
  }
  if (!isLoosePhone(input.phone)) {
    const err = new Error('Please share a valid phone / WhatsApp number.');
    err.code = 'VALIDATION';
    throw err;
  }
  const items = Array.isArray(input.items) ? input.items : [];
  if (!items.length) {
    const err = new Error('Please select at least one gear item.');
    err.code = 'VALIDATION';
    throw err;
  }

  const check = await checkAvailability({
    pickupDate: input.pickupDate,
    returnDate: input.returnDate,
    items,
  });
  if (!check.ok) {
    const err = new Error('One or more items are not available for those dates.');
    err.code = 'UNAVAILABLE';
    err.details = check;
    throw err;
  }

  const email = String(input.email).trim().toLowerCase();
  const name = String(input.name).trim();
  const phone = String(input.phone).trim();

  return prisma.$transaction(async (tx) => {
    const inquiry = await tx.inquiry.create({
      data: {
        name,
        email,
        phone,
        message: `Gear rental request ${input.pickupDate} → ${input.returnDate}. ${input.notes || ''}`.trim(),
        landingPath: input.source === 'CHAT' ? '/chatbot' : '/resources/gear',
        consentAt: new Date(),
      },
    });

    const rental = await tx.rentalRequest.create({
      data: {
        name,
        email,
        phone,
        pickupAt: check.pickupAt,
        returnAt: check.returnAt,
        notes: input.notes || null,
        status: 'REQUESTED',
        source: input.source || 'WEB_FORM',
        estimatedTotal: check.estimatedTotal,
        currency: check.items[0]?.currency || 'USD',
        chatSessionId: input.chatSessionId || null,
        inquiryId: inquiry.id,
        lines: {
          create: check.items.map((line) => ({
            gearId: line.id,
            qty: line.qty,
            size: items.find((i) => i.gearId === line.id || i.slug === line.slug)?.size || null,
            dailyRate: line.dailyRate,
          })),
        },
      },
      include: { lines: { include: { gear: true } } },
    });

    return { rental, inquiry, check };
  });
}

export async function listRentals({ status } = {}) {
  return prisma.rentalRequest.findMany({
    where: status ? { status } : undefined,
    orderBy: { createdAt: 'desc' },
    take: 400,
    select: {
      id: true,
      name: true,
      email: true,
      phone: true,
      pickupAt: true,
      returnAt: true,
      notes: true,
      status: true,
      source: true,
      estimatedTotal: true,
      currency: true,
      createdAt: true,
      lines: { select: { id: true, qty: true, size: true, gear: { select: { id: true, title: true, slug: true } } } },
    },
  });
}

export async function updateRentalStatus(id, status, { notes } = {}) {
  const allowed = ['REQUESTED', 'CONFIRMED', 'OUT', 'RETURNED', 'CANCELLED'];
  if (!allowed.includes(status)) {
    const err = new Error(`Invalid status: ${status}`);
    err.code = 'VALIDATION';
    throw err;
  }
  return prisma.rentalRequest.update({
    where: { id },
    data: { status, ...(notes != null ? { notes } : {}) },
    include: { lines: { include: { gear: true } } },
  });
}
