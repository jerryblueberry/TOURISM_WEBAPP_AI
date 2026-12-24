'use client';

import Link from 'next/link';
import Image from '@/components/SiteImage';
import ram from '@/app/assets/team/ram.webp';
import prakash from '@/app/assets/team/prakash.webp';
import sushil from '@/app/assets/team/sushil.webp';
import arjun from '@/app/assets/team/arjun.webp';
import indra from '@/app/assets/team/indra.webp';
import { useTranslation } from '@/hooks/useTranslation';
import { MapPin, Mountain, Flame, Languages, ArrowRight } from 'lucide-react';
import { AboutHero, AboutSectionNav } from '../AboutChrome';

const imageMap = { ram, prakash, sushil };
const guideImgMap = { arjun, indra };

export default function TeamPageClient() {
  const { t } = useTranslation();

  const hero = t('team.hero') || {};
  const intro = t('team.intro') || {};
  const introHighlights = intro.highlights || [];
  const membersData = t('team.members') || [];
  const guidesData = t('team.guides') || {};
  const guidesMembers = guidesData.members || [];
  const cta = t('team.cta') || {};

  const members = membersData.map((member) => ({
    ...member,
    image: imageMap[member.key],
  }));

  return (
    <div className="bg-[var(--yh-snow)]">
      <AboutHero eyebrow={hero?.badge} title={hero?.heading} description={hero?.description} />
      <AboutSectionNav />

      <section className="mx-auto grid max-w-6xl gap-6 px-4 py-8 sm:px-6 lg:grid-cols-[1.15fr_0.85fr] lg:px-8 lg:py-10">
        <div className="rounded-[var(--yh-radius-lg)] border border-[var(--yh-line)] bg-white p-6 sm:p-7">
          <h2 className="yh-brand text-2xl font-bold text-[var(--yh-ink)] sm:text-3xl">{intro?.title}</h2>
          <div className="mt-4 space-y-4 text-base leading-relaxed text-[var(--yh-ink-muted)]">
            {(intro.paragraphs || []).map((paragraph, idx) => (
              <p key={`intro-paragraph-${idx}`}>{paragraph}</p>
            ))}
          </div>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-1">
          {introHighlights.map((highlight, idx) => (
            <div key={`intro-highlight-${idx}`} className="rounded-[var(--yh-radius-lg)] border border-[var(--yh-line)] bg-white p-5">
              <p className="text-sm font-semibold leading-relaxed text-[var(--yh-ink)]">{highlight}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 pb-8 sm:px-6 lg:px-8">
        <div className="mb-6 max-w-3xl">
          <p className="text-sm font-semibold uppercase tracking-[0.14em] text-[var(--yh-copper)]">{t('team.grid.badge')}</p>
          <h2 className="yh-brand mt-2 text-3xl font-bold text-[var(--yh-ink)]">{t('team.grid.title')}</h2>
          <p className="mt-3 text-base leading-relaxed text-[var(--yh-ink-muted)]">{t('team.grid.description')}</p>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          {members.map((member, idx) => (
            <article key={`team-member-${member.key}-${idx}`} className="overflow-hidden rounded-[var(--yh-radius-lg)] border border-[var(--yh-line)] bg-white">
              <div className="relative aspect-[4/5] bg-[var(--yh-mist)]">
                {member.image ? (
                  <Image
                    src={member.image}
                    alt={member?.imageAlt || member?.name || t('team.grid.altFallback')}
                    fill
                    placeholder="blur"
                    priority={idx === 0}
                    sizes="(min-width: 768px) 33vw, 100vw"
                    className="object-cover"
                  />
                ) : null}
              </div>
              <div className="p-5">
                <h3 className="yh-brand text-xl font-bold text-[var(--yh-ink)]">{member?.name}</h3>
                <p className="mt-1 text-sm font-semibold text-[var(--yh-copper-deep)]">{member?.title}</p>
                <p className="mt-3 text-sm leading-relaxed text-[var(--yh-ink-muted)]">{member?.bio}</p>
                <ul className="mt-4 space-y-2 text-sm text-[var(--yh-ink)]">
                  {member?.stats?.experience && (
                    <li className="flex items-start gap-2">
                      <Mountain className="mt-0.5 h-4 w-4 shrink-0 text-[var(--yh-copper)]" aria-hidden />
                      <span>{member.stats.experience}</span>
                    </li>
                  )}
                  {member?.stats?.languages && (
                    <li className="flex items-start gap-2">
                      <Languages className="mt-0.5 h-4 w-4 shrink-0 text-[var(--yh-copper)]" aria-hidden />
                      <span>{member.stats.languages}</span>
                    </li>
                  )}
                  {member?.stats?.focus && (
                    <li className="flex items-start gap-2">
                      <Flame className="mt-0.5 h-4 w-4 shrink-0 text-[var(--yh-copper)]" aria-hidden />
                      <span>{member.stats.focus}</span>
                    </li>
                  )}
                  {member?.stats?.origin && (
                    <li className="flex items-start gap-2">
                      <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[var(--yh-copper)]" aria-hidden />
                      <span>{member.stats.origin}</span>
                    </li>
                  )}
                </ul>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 pb-8 sm:px-6 lg:px-8">
        <div className="mb-6">
          <p className="text-sm font-semibold uppercase tracking-[0.14em] text-[var(--yh-copper)]">{guidesData?.badge}</p>
          <h2 className="yh-brand mt-2 text-3xl font-bold text-[var(--yh-ink)]">{guidesData?.title}</h2>
        </div>
        <div className="mx-auto grid max-w-3xl gap-4 sm:grid-cols-2">
          {guidesMembers.map((guideData, idx) => {
            const guideKey = guideData.name.toLowerCase().includes('arjun') ? 'arjun' : 'indra';
            const image = guideImgMap[guideKey];
            return (
              <article key={`guide-${guideData.name}-${idx}`} className="overflow-hidden rounded-[var(--yh-radius-lg)] border border-[var(--yh-line)] bg-white">
                <div className="relative aspect-[4/5] bg-[var(--yh-mist)]">
                  <Image
                    src={image}
                    alt={guideData.name || `${guidesData?.altFallback || 'Guide'} ${idx + 1}`}
                    fill
                    placeholder="blur"
                    sizes="(min-width: 640px) 40vw, 100vw"
                    className="object-cover"
                  />
                </div>
                <div className="p-5">
                  <h3 className="yh-brand text-xl font-bold text-[var(--yh-ink)]">{guideData.name}</h3>
                  <p className="mt-1 text-sm font-semibold text-[var(--yh-copper-deep)]">{guideData.title}</p>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 pb-12 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-5 rounded-[var(--yh-radius-lg)] border border-[var(--yh-line)] bg-white p-6 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.14em] text-[var(--yh-copper)]">{cta?.badge}</p>
            <h2 className="yh-brand mt-2 text-2xl font-bold text-[var(--yh-ink)]">{cta?.heading}</h2>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[var(--yh-ink-muted)]">{cta?.description}</p>
          </div>
          <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
            <Link href="/contact" className="yh-cta-primary min-h-11">
              {cta?.primaryButton}
              <ArrowRight className="h-4 w-4" aria-hidden />
            </Link>
            <a
              href="https://wa.me/9779851087925"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-11 items-center justify-center rounded-[var(--yh-radius-md)] border border-[var(--yh-line)] px-5 text-sm font-semibold text-[var(--yh-ink)] hover:bg-[var(--yh-snow)]"
            >
              {cta?.secondaryButton}
            </a>
          </div>
        </div>
      </section>
    </div>
  );
}
