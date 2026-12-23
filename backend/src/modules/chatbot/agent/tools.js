import { env } from '../../../config/env.js';
import { z } from 'zod';
import { prisma } from '../../../lib/prisma.js';
import { retrieve } from '../retrieval/retriever.js';
import { formatKtmSlotParts, isValidEmail, isValidNepalPhone } from '../../appointments/slots.js';

export const toolSchemas = {
  searchKnowledge: z.object({
    query: z.string().min(1),
    trekSlug: z.string().optional(),
  }),
  getTrekDetails: z.object({ slug: z.string().min(1) }),
  compareTreks: z.object({ slugA: z.string().min(1), slugB: z.string().min(1) }),
  listDepartures: z.object({
    slug: z.string().min(1),
    month: z.string().optional(),
  }),
  createInquiry: z.object({
    name: z.string().min(1),
    email: z.string().email(),
    trekSlug: z.string().optional(),
    message: z.string().min(1),
    confirmed: z.boolean(),
  }),
  listAvailableSlots: z.object({
    from: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    to: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    limit: z.number().int().min(1).max(40).optional(),
  }),
  bookAppointment: z.object({
    name: z.string().min(2),
    email: z.string().refine(isValidEmail, 'Invalid email address'),
    phone: z.string().refine(isValidNepalPhone, 'Invalid Nepali phone number'),
    startsAt: z.string().min(1),
    confirmed: z.boolean(),
    chatSessionId: z.string().optional(),
  }),
  listMyAppointments: z.object({
    email: z.string().refine(isValidEmail, 'Invalid email address'),
    limit: z.number().int().min(1).max(10).optional(),
  }),
  cancelAppointment: z.object({
    id: z.string().min(1),
    email: z.string().refine(isValidEmail, 'Invalid email address'),
    confirmed: z.boolean(),
  }),
  rescheduleAppointment: z.object({
    id: z.string().min(1),
    email: z.string().refine(isValidEmail, 'Invalid email address'),
    startsAt: z.string().min(1),
    confirmed: z.boolean(),
  }),
  listGear: z.object({
    category: z.string().optional(),
    q: z.string().optional(),
  }),
  checkRentalAvailability: z.object({
    pickupDate: z.string(),
    returnDate: z.string(),
    items: z.array(
      z.object({
        gearId: z.string().optional(),
        slug: z.string().optional(),
        qty: z.number().int().min(1).max(20).optional(),
        size: z.string().optional(),
      })
    ),
  }),
  requestRental: z.object({
    name: z.string().min(2),
    email: z.string().refine(isValidEmail, 'Invalid email address'),
    phone: z.string().min(8),
    pickupDate: z.string(),
    returnDate: z.string(),
    notes: z.string().max(2000).optional(),
    chatSessionId: z.string().optional(),
    confirmed: z.boolean(),
    items: z
      .array(
        z.object({
          gearId: z.string().optional(),
          slug: z.string().optional(),
          qty: z.number().int().min(1).max(20).optional(),
          size: z.string().optional(),
        })
      )
      .min(1),
  }),
};

export async function searchKnowledge({ query, trekSlug }) {
  const result = await retrieve({ question: query, trekSlug, k: 5 });
  return result.chunks.map((c) => ({
    title: c.title,
    slug: c.slug,
    preview: c.content.slice(0, 240),
  }));
}

export async function getTrekDetails({ slug }) {
  const trek = await prisma.trek.findFirst({
    where: { slug, deletedAt: null },
    select: {
      title: true,
      slug: true,
      difficulty: true,
      durationDays: true,
      maxAltitudeM: true,
      ...(env.showPublicPrices ? { priceFrom: true, currency: true } : {}),
      bestMonths: true,
      summary: true,
    },
  });
  return trek || { error: 'Trek not found' };
}

export async function compareTreks({ slugA, slugB }) {
  const [a, b] = await Promise.all([getTrekDetails({ slug: slugA }), getTrekDetails({ slug: slugB })]);
  return { a, b };
}

export async function listDepartures({ slug, month }) {
  const trek = await prisma.trek.findFirst({ where: { slug }, select: { id: true, title: true } });
  if (!trek) return { error: 'Trek not found' };
  const deps = await prisma.departure.findMany({
    where: {
      trekId: trek.id,
      status: { in: ['OPEN', 'LIMITED'] },
      ...(month
        ? {
            startDate: {
              gte: new Date(`${month}-01`),
              lt: new Date(new Date(`${month}-01`).setMonth(new Date(`${month}-01`).getMonth() + 1)),
            },
          }
        : {}),
    },
    orderBy: { startDate: 'asc' },
    take: 12,
  });
  return {
    trek: trek.title,
    departures: deps.map((d) => ({
      startDate: d.startDate,
      seatsLeft: d.seatsLeft,
      ...(env.showPublicPrices ? { price: d.price, currency: d.currency } : {}),
      status: d.status,
    })),
  };
}

export async function createInquiry({ name, email, trekSlug, message, confirmed }) {
  if (!confirmed) {
    return {
      needsConfirmation: true,
      prompt: `Shall I send this inquiry to our team for ${trekSlug || 'your trip'}? Reply yes to confirm.`,
    };
  }
  let trekId = null;
  if (trekSlug) {
    const trek = await prisma.trek.findFirst({ where: { slug: trekSlug }, select: { id: true } });
    trekId = trek?.id || null;
  }
  const inquiry = await prisma.inquiry.create({
    data: { name, email, message, trekId, landingPath: '/chatbot' },
  });
  return { created: true, inquiryId: inquiry.id };
}

export async function listAvailableSlotsTool(args) {
  const { listAvailableSlots } = await import('../../appointments/availability.js');
  const slots = await listAvailableSlots({
    from: args.from,
    to: args.to,
    limit: args.limit || 8,
  });
  return { timezone: 'Asia/Kathmandu', slots };
}

export async function bookAppointmentTool(args) {
  if (!args.confirmed) {
    const parts = formatKtmSlotParts(args.startsAt);
    return {
      needsConfirmation: true,
      prompt: `Please confirm this office appointment:\n- **${args.name}**\n- ${args.email}\n- ${args.phone}\n- **${parts.dateLabel} · ${parts.time12}** (Asia/Kathmandu)\n\nClick **Yes, confirm** or reply **yes** to book.`,
      draft: {
        name: args.name,
        email: args.email,
        phone: args.phone,
        startsAt: args.startsAt,
      },
    };
  }
  const { bookAppointment } = await import('../../appointments/availability.js');
  try {
    const result = await bookAppointment({
      name: args.name,
      email: args.email,
      phone: args.phone,
      startsAt: args.startsAt,
      chatSessionId: args.chatSessionId,
      source: 'CHAT',
    });
    return {
      created: true,
      appointmentId: result.appointment.id,
      inquiryId: result.inquiry.id,
      startsAt: result.appointment.startsAt,
      endsAt: result.appointment.endsAt,
    };
  } catch (err) {
    return { created: false, error: err.message, code: err.code || 'BOOK_FAILED' };
  }
}

export async function listMyAppointmentsTool(args) {
  const { listUpcomingByEmail } = await import('../../appointments/availability.js');
  try {
    const appointments = await listUpcomingByEmail(args.email, { limit: args.limit || 5 });
    return { appointments };
  } catch (err) {
    return { appointments: [], error: err.message, code: err.code || 'LIST_FAILED' };
  }
}

export async function cancelAppointmentTool(args) {
  const { utcToKtmLabel } = await import('../../appointments/slots.js');
  const { listUpcomingByEmail, cancelAppointmentByEmail } = await import(
    '../../appointments/availability.js'
  );
  const listed = await listUpcomingByEmail(args.email, { limit: 10 });
  const match = listed.find((a) => a.id === args.id);
  if (!match) {
    return { cancelled: false, error: 'No matching upcoming appointment for that email.', code: 'NOT_FOUND' };
  }
  if (!args.confirmed) {
    return {
      needsConfirmation: true,
      prompt: `Please confirm cancellation:\n- **${match.name}**\n- ${match.email}\n- **${match.label}** (Asia/Kathmandu)\n\nReply **yes** to cancel, or tell me if you’d rather **reschedule**.`,
      draft: {
        email: args.email,
        selectedAppointmentId: args.id,
        action: 'cancel',
        mode: 'manage',
      },
    };
  }
  try {
    const row = await cancelAppointmentByEmail({ id: args.id, email: args.email });
    return {
      cancelled: true,
      appointmentId: row.id,
      startsAt: row.startsAt,
      label: utcToKtmLabel(row.startsAt),
    };
  } catch (err) {
    return { cancelled: false, error: err.message, code: err.code || 'CANCEL_FAILED' };
  }
}

export async function rescheduleAppointmentTool(args) {
  const { utcToKtmLabel } = await import('../../appointments/slots.js');
  const { listUpcomingByEmail, rescheduleAppointmentByEmail } = await import(
    '../../appointments/availability.js'
  );
  const listed = await listUpcomingByEmail(args.email, { limit: 10 });
  const match = listed.find((a) => a.id === args.id);
  if (!match) {
    return { rescheduled: false, error: 'No matching upcoming appointment for that email.', code: 'NOT_FOUND' };
  }
  const whenParts = formatKtmSlotParts(args.startsAt);
  const fromLabel = match.dateLabel && match.time12 ? `${match.dateLabel} · ${match.time12}` : match.label;
  if (!args.confirmed) {
    return {
      needsConfirmation: true,
      prompt: `Please confirm reschedule:\n- **${match.name}**\n- From **${fromLabel}** → **${whenParts.dateLabel} · ${whenParts.time12}** (Asia/Kathmandu)\n\nClick **Yes, move it** or reply **yes** to confirm.`,
      draft: {
        email: args.email,
        name: match.name,
        phone: match.phone,
        selectedAppointmentId: args.id,
        action: 'reschedule',
        mode: 'manage',
        startsAt: args.startsAt,
      },
    };
  }
  try {
    const row = await rescheduleAppointmentByEmail({
      id: args.id,
      email: args.email,
      startsAt: args.startsAt,
    });
    return {
      rescheduled: true,
      appointmentId: row.id,
      startsAt: row.startsAt,
      endsAt: row.endsAt,
      label: utcToKtmLabel(row.startsAt),
    };
  } catch (err) {
    return { rescheduled: false, error: err.message, code: err.code || 'RESCHEDULE_FAILED' };
  }
}

export async function runTool(name, args) {
  const schema = toolSchemas[name];
  if (!schema) throw new Error(`Unknown tool: ${name}`);
  const parsed = schema.parse(args);
  switch (name) {
    case 'searchKnowledge':
      return searchKnowledge(parsed);
    case 'getTrekDetails':
      return getTrekDetails(parsed);
    case 'compareTreks':
      return compareTreks(parsed);
    case 'listDepartures':
      return listDepartures(parsed);
    case 'createInquiry':
      return createInquiry(parsed);
    case 'listAvailableSlots':
      return listAvailableSlotsTool(parsed);
    case 'bookAppointment':
      return bookAppointmentTool(parsed);
    case 'listMyAppointments':
      return listMyAppointmentsTool(parsed);
    case 'cancelAppointment':
      return cancelAppointmentTool(parsed);
    case 'rescheduleAppointment':
      return rescheduleAppointmentTool(parsed);
    case 'listGear':
      return listGearTool(parsed);
    case 'checkRentalAvailability':
      return checkRentalAvailabilityTool(parsed);
    case 'requestRental':
      return requestRentalTool(parsed);
    default:
      throw new Error(`Unknown tool: ${name}`);
  }
}

export async function listGearTool(args) {
  const { listPublicGear } = await import('../../rentals/availability.js');
  const items = await listPublicGear({ category: args.category, q: args.q });
  return {
    items: items.map((g) => ({
      id: g.id,
      slug: g.slug,
      title: g.title,
      category: g.category,
      dailyRate: g.dailyRate,
      currency: g.currency,
      deposit: g.deposit,
      sizes: g.sizes,
      stockQty: g.stockQty,
    })),
  };
}

export async function checkRentalAvailabilityTool(args) {
  const { checkAvailability } = await import('../../rentals/availability.js');
  try {
    return await checkAvailability(args);
  } catch (err) {
    return { ok: false, error: err.message, code: err.code || 'CHECK_FAILED' };
  }
}

export async function requestRentalTool(args) {
  const { createRentalRequest } = await import('../../rentals/availability.js');
  if (!args.confirmed) {
    const lines = (args.items || [])
      .map((i) => `- ${i.slug || i.gearId}${i.size ? ` (${i.size})` : ''} × ${i.qty || 1}`)
      .join('\n');
    return {
      needsConfirmation: true,
      prompt: `Please confirm this gear rental request:\n- **${args.name}**\n- ${args.email}\n- ${args.phone}\n- Pickup **${args.pickupDate}** → return **${args.returnDate}**\n${lines}\n\nPay at our Kathmandu office on pickup. Reply **yes** to send the request.`,
      draft: { ...args, mode: 'rental' },
    };
  }
  try {
    const result = await createRentalRequest({
      ...args,
      source: 'CHAT',
    });
    return {
      created: true,
      rentalId: result.rental.id,
      estimatedTotal: result.check.estimatedTotal,
      days: result.check.days,
      currency: result.rental.currency,
    };
  } catch (err) {
    return { created: false, error: err.message, code: err.code || 'RENTAL_FAILED' };
  }
}
