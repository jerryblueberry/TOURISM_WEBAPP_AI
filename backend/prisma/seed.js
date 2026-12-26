import bcrypt from 'bcryptjs';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const isProduction = process.env.NODE_ENV === 'production';

/** Local development logins only — reset on every seed so login always works. Never created in production. */
export const SEED_ACCOUNTS = {
  admin: {
    email: 'admin@yatrahimalaya.com',
    password: 'admin123456',
    name: 'Yatra Admin',
    role: 'OWNER',
  },
  owner: {
    email: 'owner@yatrahimalaya.com',
    password: 'owner123456',
    name: 'Yatra Owner',
    role: 'OWNER',
  },
};

const branding = {
  siteName: 'Yatra Himalaya',
  logoUrl: null,
  primaryColor: '#1e293b',
  secondaryColor: '#f8fafc',
  accentColor: '#c2410c',
  fontHeading: 'Georgia, serif',
  fontBody: 'system-ui, sans-serif',
  // Contact / office — single source for website + chatbot RAG
  contactEmail: 'yatrahimalaya2008@gmail.com',
  contactPhone: '+977-9851134724',
  whatsapp: '+9779851134724',
  contactAddress: 'Tarkeshwar-11 (Ananda Tole), Kathmandu',
  contactAddressLine2: 'PO Box 10696, Kathmandu, Nepal',
  contactCity: 'Kathmandu',
  contactCountry: 'Nepal',
  contactWebsite: 'www.yatrahimalaya.com',
  officeHours: 'Sunday–Friday, business hours (Nepal Time)',
  social: { facebook: '', instagram: '', youtube: '' },
};

/**
 * Production gets one admin from SEED_ADMIN_EMAIL / SEED_ADMIN_PASSWORD.
 * If that inbox is new and exactly one admin already exists, that account moves to the new email
 * and takes the seed password once. Later deploys leave the password alone, so a reset sticks.
 */
async function seedProductionAdmin() {
  const email = (process.env.SEED_ADMIN_EMAIL || SEED_ACCOUNTS.admin.email).trim().toLowerCase();
  const existing = await prisma.admin.findUnique({ where: { email } });
  if (existing) {
    console.log(`Admin ${email} already exists — left unchanged.`);
    return;
  }

  const passwordHash = await bcrypt.hash(process.env.SEED_ADMIN_PASSWORD, 12);
  const admins = await prisma.admin.findMany({ orderBy: { createdAt: 'asc' }, select: { id: true, email: true } });
  if (admins.length === 1) {
    await prisma.admin.update({
      where: { id: admins[0].id },
      data: { email, passwordHash, passwordChangedAt: new Date(), isActive: true },
    });
    console.log(`Admin email set to ${email}.`);
    return;
  }
  if (admins.length > 1) {
    throw new Error('Several admin accounts exist. Point SEED_ADMIN_EMAIL at one of them.');
  }

  await prisma.admin.create({
    data: {
      email,
      name: SEED_ACCOUNTS.admin.name,
      passwordHash,
      role: SEED_ACCOUNTS.admin.role,
      isActive: true,
    },
  });
  console.log(`Admin ${email} created with SEED_ADMIN_PASSWORD.`);
}

async function seedDevAdmins() {
  for (const account of [SEED_ACCOUNTS.admin, SEED_ACCOUNTS.owner]) {
    const passwordHash = await bcrypt.hash(account.password, 12);
    const data = { name: account.name, passwordHash, role: account.role, isActive: true };
    await prisma.admin.upsert({
      where: { email: account.email },
      update: data,
      create: { email: account.email, ...data },
    });
    console.log(`Dev login (/admin/login): ${account.email} / ${account.password}`);
  }
}

async function main() {
  if (isProduction && (process.env.SEED_ADMIN_PASSWORD || '').length < 12) {
    throw new Error('Set SEED_ADMIN_PASSWORD (at least 12 characters) before seeding production.');
  }

  await prisma.companySettings.upsert({
    where: { id: 'company' },
    // Re-seeding production must not overwrite what was edited in the admin
    update: isProduction ? {} : {
      name: 'Yatra Himalaya',
      branding,
      features: { blog: true, tours: true, travelStyles: true, multiLanguage: true },
      defaultLang: 'en',
      defaultCurrency: 'USD',
    },
    create: {
      id: 'company',
      name: 'Yatra Himalaya',
      branding,
      features: { blog: true, tours: true, travelStyles: true, multiLanguage: true },
      defaultLang: 'en',
      defaultCurrency: 'USD',
    },
  });

  await (isProduction ? seedProductionAdmin() : seedDevAdmins());

  await prisma.page.upsert({
    where: { slug: 'privacy' },
    update: {},
    create: {
      slug: 'privacy',
      title: 'Privacy Policy',
      body: {
        html: '<p>We process traveler inquiries on behalf of this agency (data controller). Contact us to export or delete your data.</p>',
      },
      status: 'PUBLISHED',
      publishedAt: new Date(),
    },
  });

  console.log('Seed complete.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
