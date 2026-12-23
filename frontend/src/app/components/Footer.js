"use client";
import Link from 'next/link';
import Image from 'next/image';
import { Facebook, Instagram, Mail, MapPin, Phone } from 'lucide-react';
import { useTranslation } from '@/hooks/useTranslation';
import { SITE_CONTACT } from '@/lib/siteContact';
import { useFooterData } from '../contexts/FooterContext';
import { TiktokIcon, WhatsAppIcon } from './BrandIcons';

import GONLogo from '@/app/assets/footerImages/GON.webp';
import NTBLogo from '@/app/assets/footerImages/NTB.webp';
import TAANLogo from '@/app/assets/footerImages/TAAN.webp';
import HRALogo from '@/app/assets/footerImages/NRA.webp';
import NMALogo from '@/app/assets/footerImages/NMA.webp';
import VisaLogo from '@/app/assets/paymentImages/visa.png';
import MastercardLogo from '@/app/assets/paymentImages/mastercard.png';
import PayPalLogo from '@/app/assets/paymentImages/paypal nopng.png';
import ApplePayLogo from '@/app/assets/paymentImages/apple pay.png';
import GooglePayLogo from '@/app/assets/paymentImages/google pay.png';
import ClickToPayLogo from '@/app/assets/paymentImages/clickTOPay.png';

const LOGO = 'https://res.cloudinary.com/dgsphdhns/image/upload/v1755618092/download_x4xbxz.jpg';

const AGENCIES = [
  { src: GONLogo, altKey: 'siteFooter.agencies.gon' },
  { src: NTBLogo, altKey: 'siteFooter.agencies.ntb' },
  { src: TAANLogo, altKey: 'siteFooter.agencies.taan' },
  { src: HRALogo, altKey: 'siteFooter.agencies.hra' },
  { src: NMALogo, altKey: 'siteFooter.agencies.nma' },
];

const PAYMENTS = [
  { src: VisaLogo, alt: 'Visa' },
  { src: MastercardLogo, alt: 'Mastercard' },
  { src: PayPalLogo, alt: 'PayPal' },
  { src: ApplePayLogo, alt: 'Apple Pay' },
  { src: GooglePayLogo, alt: 'Google Pay' },
  { src: ClickToPayLogo, alt: 'Click to Pay' },
];

const SOCIALS = [
  { name: 'Facebook', href: SITE_CONTACT.facebook, icon: Facebook },
  { name: 'Instagram', href: SITE_CONTACT.instagram, icon: Instagram },
  { name: 'TikTok', href: SITE_CONTACT.tiktok, icon: TiktokIcon },
];

// The built-in About pages have their own translations; links added in the admin carry theirs with them
const ABOUT_LABELS = {
  '/about/team': 'menu.ourTeam',
  '/about/legal': 'menu.legalDocuments',
  '/about/terms': 'menu.termsConditions',
  '/about/safety': 'menu.safetyStandards',
};

const focusRing =
  'rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--yh-copper)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--yh-snow)]';
const linkClass = `text-sm text-[var(--yh-ink-muted)] transition-colors hover:text-[var(--yh-copper)] ${focusRing}`;
const headingClass = 'text-sm font-semibold text-[var(--yh-ink)]';

function FooterLink({ href, children }) {
  return /^https?:\/\//i.test(href) ? (
    <a href={href} target="_blank" rel="noopener noreferrer" className={linkClass}>
      {children}
    </a>
  ) : (
    <Link href={href} className={linkClass}>
      {children}
    </Link>
  );
}

function LinkColumn({ title, links }) {
  if (links.length === 0) return null;
  return (
    <nav aria-label={title}>
      <h2 className={headingClass}>{title}</h2>
      <ul className="mt-4 space-y-3">
        {links.map((link) => (
          <li key={link.href}>
            <FooterLink href={link.href}>{link.label}</FooterLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}

function LogoRow({ title, logos }) {
  return (
    <div>
      <h2 className="text-xs font-medium text-[var(--yh-muted)]">{title}</h2>
      <ul className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-3 sm:gap-x-5">
        {logos.map((logo) => (
          <li key={logo.alt} className="relative h-9 w-11 mix-blend-multiply sm:w-12">
            <Image src={logo.src} alt={logo.alt} title={logo.alt} fill sizes="48px" className="object-contain brightness-110" />
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function Footer() {
  const { t, language } = useTranslation();
  const { destinations, explore, company } = useFooterData();
  const label = (link) => (language === 'fr' && link.titleFr) || link.title;

  const exploreLinks = [
    { href: '/treks', label: t('siteFooter.quickLinks.allTreks') },
    { href: '/travel-styles', label: t('navbar.travelStyles') },
    ...explore.map((link) => ({ href: link.href, label: label(link) })),
  ].filter((link, i, all) => all.findIndex((other) => other.href === link.href) === i);

  const companyLinks = company.map((link) => ({
    href: link.href,
    label: (language === 'fr' && link.titleFr) || (ABOUT_LABELS[link.href] ? t(ABOUT_LABELS[link.href]) : link.title),
  }));

  const contacts = [
    { icon: Phone, href: SITE_CONTACT.phoneHref, label: SITE_CONTACT.phone },
    { icon: WhatsAppIcon, href: SITE_CONTACT.whatsappHref, label: t('navbar.whatsapp'), external: true },
    { icon: Mail, href: `mailto:${SITE_CONTACT.email}`, label: SITE_CONTACT.email },
  ];

  return (
    <footer className="border-t border-[var(--yh-line)] bg-[var(--yh-snow)] text-[var(--yh-ink)]">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid gap-10 py-12 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,2fr)_minmax(0,1.35fr)] xl:gap-12 lg:py-16">
          <div>
            <Link href="/" className={`inline-flex items-center gap-3 ${focusRing}`}>
              <Image src={LOGO} alt="" width={48} height={48} className="h-12 w-12 rounded-lg object-cover" />
              <span>
                <span className="yh-brand block text-lg font-bold leading-tight">Yatra Himalaya</span>
                <span className="block text-sm text-[var(--yh-muted)]">{t('siteFooter.company.tagline')}</span>
              </span>
            </Link>
            <p className="mt-5 max-w-sm text-sm leading-relaxed text-[var(--yh-ink-muted)]">{t('siteFooter.company.description')}</p>
            <ul className="-ml-3 mt-4 flex">
              {SOCIALS.map(({ name, href, icon: Icon }) => (
                <li key={name}>
                  <a
                    href={href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={name}
                    className={`flex h-11 w-11 items-center justify-center text-[var(--yh-ink-muted)] transition-colors hover:text-[var(--yh-copper)] ${focusRing}`}
                  >
                    <Icon className="h-5 w-5" strokeWidth={1.75} aria-hidden />
                  </a>
                </li>
              ))}
            </ul>
          </div>

          <div className="grid grid-cols-2 gap-x-6 gap-y-10 sm:grid-cols-3">
            <LinkColumn title={t('navbar.destinations')} links={destinations.map((link) => ({ href: link.href, label: label(link) }))} />
            <LinkColumn title={t('siteFooter.quickLinks.title')} links={exploreLinks} />
            <LinkColumn title={t('navbar.company')} links={companyLinks} />
          </div>

          <address className="not-italic">
            <h2 className={headingClass}>{t('siteFooter.contact.title')}</h2>
            <ul className="mt-4 space-y-3 text-sm text-[var(--yh-ink-muted)]">
              <li className="flex gap-3">
                <MapPin className="mt-0.5 h-4 w-4 flex-shrink-0" strokeWidth={1.75} aria-hidden />
                <span>
                  {t('siteFooter.contact.address')}, {t('siteFooter.contact.country')}
                </span>
              </li>
              {contacts.map(({ icon: Icon, href, label: text, external }) => (
                <li key={href}>
                  <a
                    href={href}
                    {...(external && { target: '_blank', rel: 'noopener noreferrer' })}
                    className={`inline-flex max-w-full items-start gap-3 ${linkClass}`}
                  >
                    <Icon className="mt-0.5 h-4 w-4 flex-shrink-0" strokeWidth={1.75} aria-hidden />
                    <span className="min-w-0 [overflow-wrap:anywhere]">{text}</span>
                  </a>
                </li>
              ))}
            </ul>
          </address>
        </div>

        <div className="flex flex-col gap-8 border-t border-[var(--yh-line)] py-8 lg:flex-row lg:justify-between">
          <LogoRow title={t('siteFooter.agencies.title')} logos={AGENCIES.map((a) => ({ src: a.src, alt: t(a.altKey) }))} />
          <LogoRow title={t('siteFooter.payment.title')} logos={PAYMENTS} />
        </div>

        <div className="flex flex-col gap-2 border-t border-[var(--yh-line)] py-6 pr-20 text-xs text-[var(--yh-muted)] sm:flex-row sm:justify-between sm:gap-6">
          <p>{t('siteFooter.bottom.copyright', { year: new Date().getFullYear() })}</p>
          <p>
            {t('siteFooter.bottom.developedBy')}{' '}
            <a
              href="https://www.aecustech.com.au/"
              target="_blank"
              rel="noopener"
              className={`font-medium text-[var(--yh-ink-muted)] underline-offset-4 transition-colors hover:text-[var(--yh-copper)] hover:underline ${focusRing}`}
            >
              Aecustech
            </a>
          </p>
        </div>
      </div>
    </footer>
  );
}
