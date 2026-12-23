/**
 * Sync office/contact fields into CompanySettings.branding and re-ingest company RAG docs.
 * Usage: node scripts/sync-company-contact.js
 */
import { prisma } from '../src/lib/prisma.js';
import { ingestKnowledge } from '../src/modules/chatbot/ingest.js';

const CONTACT = {
  contactEmail: 'yatrahimalaya2008@gmail.com',
  contactPhone: '+977-9851134724',
  whatsapp: '+9779851134724',
  contactAddress: 'Tarkeshwar-11 (Ananda Tole), Kathmandu',
  contactAddressLine2: 'PO Box 10696, Kathmandu, Nepal',
  contactCity: 'Kathmandu',
  contactCountry: 'Nepal',
  contactWebsite: 'www.yatrahimalaya.com',
  officeHours: 'Sunday–Friday, business hours (Nepal Time)',
};

const company = await prisma.companySettings.findUnique({ where: { id: 'company' } });
const branding = {
  ...(company?.branding && typeof company.branding === 'object' ? company.branding : {}),
  ...CONTACT,
};

await prisma.companySettings.update({
  where: { id: 'company' },
  data: { branding },
});

console.log('Updated company contact:', CONTACT.contactAddress, CONTACT.contactPhone);
const result = await ingestKnowledge({ entityTypes: ['company'] });
console.log(result);
await prisma.$disconnect();
