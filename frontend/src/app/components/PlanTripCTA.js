"use client";
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { SITE_CONTACT } from '@/lib/siteContact';
import { WhatsAppIcon } from './BrandIcons';

/**
 * Closing "plan your trip" band, shared by every public page that ends with one.
 * @param {{ heading: string, description: string, primaryLabel: string, whatsappLabel: string,
 *   facts: { icon: React.ComponentType, label: string }[] }} props
 */
export default function PlanTripCTA({ heading, description, primaryLabel, whatsappLabel, facts }) {
  return (
    <section className="bg-[var(--yh-slate)] text-white">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-16 lg:px-8 lg:py-20">
        <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end lg:gap-16">
          <div className="max-w-2xl">
            <h2 className="yh-brand text-balance text-3xl font-bold leading-tight sm:text-4xl">{heading}</h2>
            <p className="mt-4 text-base leading-relaxed text-white/75 sm:text-lg">{description}</p>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row">
            <Link href="/contact" className="yh-cta-primary">
              {primaryLabel}
              <ArrowRight className="h-4 w-4 flex-shrink-0" aria-hidden />
            </Link>
            <a href={SITE_CONTACT.whatsappHref} target="_blank" rel="noopener noreferrer" className="yh-cta-secondary">
              <WhatsAppIcon className="h-4 w-4 flex-shrink-0" />
              {whatsappLabel}
            </a>
          </div>
        </div>

        <ul className="mt-10 flex flex-col gap-3 border-t border-white/15 pt-6 text-sm text-white/80 sm:flex-row sm:flex-wrap sm:gap-x-10 lg:mt-12">
          {facts.map(({ icon: Icon, label }) => (
            <li key={label} className="flex items-center gap-2.5">
              <Icon className="h-4 w-4 flex-shrink-0 text-white/60" strokeWidth={1.75} aria-hidden />
              {label}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
