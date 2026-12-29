import { asyncHandler } from '../../lib/errors.js';
import { prisma } from '../../lib/prisma.js';
import { publicCompany } from '../../lib/json.js';
import { saveTheme } from './theme.js';
import { saveSeoTask } from './seoChecklist.js';

export const getCurrent = asyncHandler(async (req, res) => {
  const company = await prisma.companySettings.findUnique({ where: { id: 'company' } });
  res.json({
    success: true,
    company: publicCompany(company),
  });
});

export const updateSettings = asyncHandler(async (req, res) => {
  const existing = await prisma.companySettings.findUnique({ where: { id: 'company' } });
  const company = await prisma.companySettings.update({
    where: { id: 'company' },
    data: {
      // Merge so saving one setting never wipes the others (contact details, logo, ...). The theme has its own endpoint.
      branding: (() => {
        const incoming = req.body.branding && typeof req.body.branding === 'object' ? { ...req.body.branding } : {};
        delete incoming.theme;
        return { ...(existing.branding || {}), ...incoming };
      })(),
      // Merged too: the public copy leaves out the chatbot's settings, and saving it back must not erase them.
      features: req.body.features ? { ...(existing.features || {}), ...req.body.features } : existing.features,
      name: req.body.name ?? existing.name,
      defaultLang: req.body.defaultLang ?? existing.defaultLang,
      defaultCurrency: req.body.defaultCurrency ?? existing.defaultCurrency,
    },
  });
  res.json({ success: true, company: publicCompany(company) });
});

export const updateSeoTask = asyncHandler(async (req, res) => {
  const { company, seoChecklist } = await saveSeoTask(req.body || {});
  res.json({ success: true, seoChecklist, company: publicCompany(company) });
});

export const updateTheme = asyncHandler(async (req, res) => {
  const { company, theme } = await saveTheme(req.body || {});
  res.json({ success: true, theme, company: publicCompany(company) });
});
