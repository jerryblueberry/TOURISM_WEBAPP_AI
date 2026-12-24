'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import Image from '@/components/SiteImage';
import { useTranslation } from '@/hooks/useTranslation';
import { ZoomIn, X, ArrowRight } from 'lucide-react';
import { AboutHero, AboutSectionNav } from '../AboutChrome';

import legalDoc1 from '@/app/assets/legaldocuments/legal1.jpg';
import legalDoc2 from '@/app/assets/legaldocuments/legal2.jpg';
import legalDoc3 from '@/app/assets/legaldocuments/legal3.jpg';
import legalDoc4 from '@/app/assets/legaldocuments/legal4.jpg';
import legalDoc5 from '@/app/assets/legaldocuments/legal5.jpeg';
import legalDoc6 from '@/app/assets/legaldocuments/legal6.webp';

const documentImageMap = {
  doc1: legalDoc1,
  doc2: legalDoc2,
  doc3: legalDoc3,
  doc4: legalDoc4,
  doc5: legalDoc5,
  doc6: legalDoc6,
};

export default function LegalDocumentsPageClient() {
  const { t } = useTranslation();
  const hero = t('legal.hero') || {};
  const overview = t('legal.overview') || {};
  const overviewHighlights = overview.highlights || [];
  const documents = t('legal.documents') || {};
  const documentItems = documents.items || [];
  const cta = t('legal.cta') || {};

  const [activeDocument, setActiveDocument] = useState(null);

  useEffect(() => {
    if (!activeDocument) return undefined;
    const onKey = (event) => {
      if (event.key === 'Escape') setActiveDocument(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [activeDocument]);

  const resolvedDocuments = documentItems.map((item) => ({
    ...item,
    image: documentImageMap[item.key] || legalDoc1,
  }));

  return (
    <div className="bg-[var(--yh-snow)]">
      <AboutHero eyebrow={hero?.badge} title={hero?.heading} description={hero?.description} />
      <AboutSectionNav />

      <section className="mx-auto grid max-w-6xl gap-6 px-4 py-8 sm:px-6 lg:grid-cols-[1.15fr_0.85fr] lg:px-8 lg:py-10">
        <div className="rounded-[var(--yh-radius-lg)] border border-[var(--yh-line)] bg-white p-6 sm:p-7">
          <p className="text-sm font-semibold uppercase tracking-[0.14em] text-[var(--yh-copper)]">{overview?.badge}</p>
          <h2 className="yh-brand mt-2 text-2xl font-bold text-[var(--yh-ink)] sm:text-3xl">{overview?.title}</h2>
          <div className="mt-4 space-y-4 text-base leading-relaxed text-[var(--yh-ink-muted)]">
            {(overview.paragraphs || []).map((paragraph, idx) => (
              <p key={`overview-paragraph-${idx}`}>{paragraph}</p>
            ))}
          </div>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-1">
          {overviewHighlights.map((highlight, idx) => (
            <div key={`overview-highlight-${idx}`} className="rounded-[var(--yh-radius-lg)] border border-[var(--yh-line)] bg-white p-5">
              <p className="text-sm font-semibold leading-relaxed text-[var(--yh-ink)]">{highlight}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 pb-8 sm:px-6 lg:px-8">
        <div className="mb-6 max-w-3xl">
          <p className="text-sm font-semibold uppercase tracking-[0.14em] text-[var(--yh-copper)]">{documents?.badge}</p>
          <h2 className="yh-brand mt-2 text-3xl font-bold text-[var(--yh-ink)]">{documents?.title}</h2>
          <p className="mt-3 text-base leading-relaxed text-[var(--yh-ink-muted)]">{documents?.description}</p>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          {resolvedDocuments.map((doc, idx) => (
            <article key={`legal-doc-${doc.key || idx}`} className="overflow-hidden rounded-[var(--yh-radius-lg)] border border-[var(--yh-line)] bg-white">
              <button
                type="button"
                onClick={() => setActiveDocument(doc)}
                className="relative block aspect-[4/3] w-full bg-[var(--yh-mist)]"
                aria-label={`${documents?.viewLabel || 'View'}: ${doc?.title || 'Legal document'}`}
              >
                <Image
                  src={doc.image}
                  alt={doc?.alt || doc?.title || 'Legal document'}
                  fill
                  placeholder="blur"
                  sizes="(min-width: 768px) 50vw, 100vw"
                  className="object-cover"
                />
              </button>
              <div className="p-5">
                <p className="text-xs font-semibold uppercase tracking-wide text-[var(--yh-copper-deep)]">{doc?.category}</p>
                <h3 className="yh-brand mt-1 text-xl font-bold text-[var(--yh-ink)]">{doc?.title}</h3>
                {doc?.description && <p className="mt-2 text-sm leading-relaxed text-[var(--yh-ink-muted)]">{doc.description}</p>}
                {doc?.details && <p className="mt-2 text-sm font-medium text-[var(--yh-ink)]">{doc.details}</p>}
                <button
                  type="button"
                  onClick={() => setActiveDocument(doc)}
                  className="mt-4 inline-flex min-h-11 items-center gap-2 rounded-[var(--yh-radius-md)] border border-[var(--yh-line)] px-4 text-sm font-semibold text-[var(--yh-ink)] hover:bg-[var(--yh-snow)]"
                >
                  <ZoomIn className="h-4 w-4" aria-hidden />
                  {documents?.viewLabel}
                </button>
              </div>
            </article>
          ))}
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
            <a href="mailto:info@yatrahimalaya.com" className="yh-cta-primary min-h-11">
              {cta?.primaryButton}
              <ArrowRight className="h-4 w-4" aria-hidden />
            </a>
            <Link
              href="/contact"
              className="inline-flex min-h-11 items-center justify-center rounded-[var(--yh-radius-md)] border border-[var(--yh-line)] px-5 text-sm font-semibold text-[var(--yh-ink)] hover:bg-[var(--yh-snow)]"
            >
              {cta?.secondaryButton}
            </Link>
          </div>
        </div>
      </section>

      {activeDocument && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[var(--yh-slate)]/80 p-4" role="dialog" aria-modal="true" aria-label={activeDocument?.title || 'Legal document preview'}>
          <button type="button" className="absolute inset-0" onClick={() => setActiveDocument(null)} aria-label="Close preview" />
          <div className="relative w-full max-w-5xl overflow-hidden rounded-[var(--yh-radius-lg)] bg-white">
            <button
              type="button"
              onClick={() => setActiveDocument(null)}
              className="absolute right-3 top-3 z-10 flex h-11 w-11 items-center justify-center rounded-full bg-[var(--yh-slate)] text-white"
              aria-label="Close preview"
            >
              <X className="h-5 w-5" />
            </button>
            <div className="relative h-[75vh] bg-[var(--yh-slate)]">
              <Image
                src={activeDocument.image}
                alt={activeDocument?.title || 'Legal document preview'}
                fill
                className="object-contain"
                sizes="100vw"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
