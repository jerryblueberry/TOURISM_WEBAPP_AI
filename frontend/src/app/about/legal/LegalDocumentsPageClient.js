"use client";

import { useState } from "react";
import Image from "next/image";
import { useTranslation } from "@/hooks/useTranslation";
import {
  ShieldCheck,
  FileText,
  ZoomIn,
  X,
  Layers,
  BadgeCheck,
} from "lucide-react";

import legalDoc1 from "@/app/assets/legaldocuments/legal1.jpg";
import legalDoc2 from "@/app/assets/legaldocuments/legal2.jpg";
import legalDoc3 from "@/app/assets/legaldocuments/legal3.jpg";
import legalDoc4 from "@/app/assets/legaldocuments/legal4.jpg";
import legalDoc5 from "@/app/assets/legaldocuments/legal5.jpeg";
import legalDoc6 from '@/app/assets/legaldocuments/legal6.png';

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
  const hero = t("legal.hero") || {};
  const overview = t("legal.overview") || {};
  const overviewHighlights = overview.highlights || [];
  const documents = t("legal.documents") || {};
  const documentItems = documents.items || [];
  const cta = t("legal.cta") || {};

  const [activeDocument, setActiveDocument] = useState(null);

  const resolvedDocuments = documentItems.map((item) => ({
    ...item,
    image: documentImageMap[item.key] || legalDoc1,
  }));

  return (
    <div className="min-h-screen bg-gradient-to-b from-amber-50/95 via-orange-50/90 to-amber-50/85">
      {/* Hero */}
      <section className="relative py-16 sm:py-20 md:py-28 lg:py-32 overflow-hidden border-b-2 border-[rgba(227,186,143,0.3)]">
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div
            className="absolute -top-24 -left-24 w-[500px] h-[500px] md:w-[600px] md:h-[600px] rounded-full blur-3xl animate-blob"
            style={{
              background:
                "radial-gradient(circle, rgb(var(--brand-tan-rgb, 227 186 143) / 0.35) 0%, rgb(var(--brand-tan-rgb, 227 186 143) / 0.25) 50%, rgb(var(--brand-tan-rgb, 227 186 143) / 0.15) 100%)",
            }}
          />
          <div
            className="absolute top-1/4 -right-20 w-[450px] h-[450px] md:w-[550px] md:h-[550px] rounded-full blur-3xl animate-blob animation-delay-2000"
            style={{
              background:
                "radial-gradient(circle, rgb(var(--brand-tan-rgb, 227 186 143) / 0.3) 0%, rgb(var(--brand-tan-rgb, 227 186 143) / 0.2) 50%, rgb(var(--brand-tan-rgb, 227 186 143) / 0.1) 100%)",
            }}
          />
        </div>

        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <div
            className="inline-flex items-center gap-2.5 px-5 sm:px-6 py-2.5 sm:py-3 mb-6 sm:mb-8 backdrop-blur-xl border-2 rounded-full text-xs sm:text-sm md:text-base font-bold shadow-lg hover:shadow-xl transition-all duration-500 hover:scale-105"
            style={{
              background: "rgb(var(--brand-tan-rgb, 227 186 143) / 0.25)",
              borderColor: "rgb(var(--brand-tan-rgb, 227 186 143) / 0.5)",
              color: "rgba(80, 60, 45, 1)",
            }}
          >
            <ShieldCheck
              className="w-4 h-4 sm:w-5 sm:h-5 animate-pulse"
              style={{ color: "rgb(var(--brand-tan-rgb, 227 186 143) / 1)" }}
            />
            <span>{hero?.badge}</span>
          </div>

          <h1
            className="text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-display font-bold mb-4 sm:mb-6 leading-tight"
            style={{
              background:
                "linear-gradient(135deg, rgb(var(--brand-ink-rgb, 59 36 22)) 0%, rgb(var(--brand-primary-rgb, 111 63 35)) 50%, rgb(var(--brand-accent-rgb, 156 90 50)) 100%)",
              WebkitBackgroundClip: "text",
              WebkitTextFillColor: "transparent",
              backgroundClip: "text",
            }}
          >
            {hero?.heading}
          </h1>

          <div
            className="w-16 sm:w-20 h-0.5 sm:h-1 mx-auto rounded-full mb-6 sm:mb-8"
            style={{
              background:
                "linear-gradient(90deg, rgb(var(--brand-ink-rgb, 59 36 22)) 0%, rgb(var(--brand-primary-rgb, 111 63 35)) 50%, rgb(var(--brand-accent-rgb, 156 90 50)) 100%)",
            }}
          />

          <p
            className="text-base sm:text-lg md:text-xl mb-8 sm:mb-10 leading-relaxed max-w-3xl mx-auto"
            style={{ color: "rgb(var(--brand-ink-rgb, 59 36 22) / 0.75)" }}
          >
            {hero?.description}
          </p>
        </div>
      </section>

      {/* Overview */}
      <section className="py-12 sm:py-16 md:py-20">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 grid lg:grid-cols-2 gap-10 lg:gap-16 items-center">
          <div className="relative">
            <div className="absolute -top-6 -left-6 w-24 h-24 bg-[rgba(227,186,143,0.25)] rounded-full blur-3xl" />
            <div className="relative bg-white/80 backdrop-blur-sm border-2 border-[rgba(227,186,143,0.3)] rounded-3xl p-6 sm:p-8 shadow-xl">
              <div className="flex items-center gap-4 mb-5">
                <BadgeCheck
                  className="w-10 h-10 text-[rgba(80,60,45,1)]"
                  strokeWidth={1.5}
                />
                <div>
                  <p className="text-sm uppercase tracking-[0.2em] font-semibold text-[rgba(139,69,19,0.8)]">
                    {overview?.badge}
                  </p>
                  <h2
                    className="text-2xl sm:text-3xl font-display font-bold"
                    style={{
                      color: "rgb(var(--brand-ink-rgb, 59 36 22) / 0.95)",
                    }}
                  >
                    {overview?.title}
                  </h2>
                </div>
              </div>
              <div
                className="space-y-4 text-base sm:text-lg leading-relaxed"
                style={{ color: "rgb(var(--brand-ink-rgb, 59 36 22) / 0.85)" }}
              >
                {(overview.paragraphs || []).map((paragraph, idx) => (
                  <p key={`overview-paragraph-${idx}`}>{paragraph}</p>
                ))}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6">
            {overviewHighlights.map((highlight, idx) => (
              <div
                key={`overview-highlight-${idx}`}
                className="p-5 sm:p-6 rounded-2xl border shadow-sm hover:shadow-lg transition-shadow duration-300"
                style={{
                  borderColor: "rgb(var(--brand-tan-rgb, 227 186 143) / 0.4)",
                  background: "rgba(255,255,255,0.7)",
                }}
              >
                <div
                  className="inline-flex items-center justify-center w-12 h-12 rounded-2xl mb-4"
                  style={{
                    background: "rgb(var(--brand-tan-rgb, 227 186 143) / 0.2)",
                    color: "rgba(80, 60, 45, 1)",
                  }}
                >
                  <Layers className="w-6 h-6" />
                </div>
                <p className="text-base sm:text-lg font-semibold" style={{ color: "rgb(var(--brand-ink-rgb, 59 36 22) / 0.95)" }}>
                  {highlight}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Documents */}
      <section className="py-12 sm:py-16 md:py-20 bg-gradient-to-b from-white/80 to-amber-50/80 border-t border-b border-[rgba(227,186,143,0.25)]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto mb-12 sm:mb-16">
            <div
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full border text-xs font-semibold uppercase tracking-[0.25em] mb-4"
              style={{
                borderColor: "rgb(var(--brand-tan-rgb, 227 186 143) / 0.4)",
                color: "rgba(139,69,19,0.9)",
              }}
            >
              <FileText className="w-4 h-4" />
              {documents?.badge}
            </div>
            <h2
              className="text-3xl sm:text-4xl md:text-5xl font-display font-bold mb-4"
              style={{
                background:
                  "linear-gradient(135deg, rgb(var(--brand-ink-rgb, 59 36 22)) 0%, rgb(var(--brand-primary-rgb, 111 63 35)) 50%, rgb(var(--brand-accent-rgb, 156 90 50)) 100%)",
                WebkitBackgroundClip: "text",
                WebkitTextFillColor: "transparent",
              }}
            >
              {documents?.title}
            </h2>
            <p className="text-base sm:text-lg md:text-xl leading-relaxed" style={{ color: "rgb(var(--brand-ink-rgb, 59 36 22) / 0.8)" }}>
              {documents?.description}
            </p>
          </div>

          <div className="grid gap-6 sm:gap-8 md:grid-cols-2">
            {resolvedDocuments.map((doc, idx) => (
              <div
                key={`legal-doc-${idx}`}
                className="group bg-white/80 backdrop-blur-md border-2 rounded-3xl overflow-hidden shadow-lg hover:shadow-2xl transition-all duration-500"
                style={{ borderColor: "rgb(var(--brand-tan-rgb, 227 186 143) / 0.35)" }}
              >
                <div className="relative">
                  <Image
                    src={doc.image}
                    alt={doc?.alt || doc?.title || "Legal document"}
                    className="w-full h-80 object-cover"
                    placeholder="blur"
                    sizes="(max-width: 768px) 100vw, 50vw"
                    priority={idx === 0}
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
                  <div className="absolute inset-x-0 bottom-0 p-4 flex justify-end">
                    <button
                      type="button"
                      onClick={() => setActiveDocument(doc)}
                      className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-semibold text-white shadow-lg hover:shadow-xl transition-all duration-300"
                      style={{
                        background:
                          "linear-gradient(135deg, rgb(var(--brand-ink-rgb, 59 36 22) / 0.95), rgba(108,63,35,0.95))",
                      }}
                      aria-label="Preview document"
                    >
                      <ZoomIn className="w-4 h-4" />
                      {documents?.viewLabel}
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="relative py-16 sm:py-20 md:py-24">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <div
            className="relative overflow-hidden border-2 rounded-3xl px-6 py-10 sm:px-10 sm:py-14 shadow-xl text-center"
            style={{
              borderColor: "rgb(var(--brand-tan-rgb, 227 186 143) / 0.4)",
              background:
                "linear-gradient(135deg, rgba(255,255,255,0.65), rgb(var(--brand-tan-rgb, 227 186 143) / 0.25))",
            }}
          >
            <div className="absolute inset-0 pointer-events-none opacity-60">
              <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,_rgba(227,186,143,0.35),_transparent_55%)]" />
            </div>
            <div className="relative z-10 space-y-6">
              <div
                className="inline-flex items-center gap-2 px-4 py-2 rounded-full border text-xs font-semibold uppercase tracking-[0.25em]"
                style={{
                  borderColor: "rgb(var(--brand-tan-rgb, 227 186 143) / 0.4)",
                  color: "rgba(139,69,19,0.9)",
                }}
              >
                <ShieldCheck className="w-4 h-4" />
                {cta?.badge}
              </div>
              <h2
                className="text-3xl sm:text-4xl md:text-5xl font-display font-bold"
                style={{
                  background:
                    "linear-gradient(135deg, rgb(var(--brand-ink-rgb, 59 36 22)) 0%, rgb(var(--brand-primary-rgb, 111 63 35)) 50%, rgb(var(--brand-accent-rgb, 156 90 50)) 100%)",
                  WebkitBackgroundClip: "text",
                  WebkitTextFillColor: "transparent",
                }}
              >
                {cta?.heading}
              </h2>
              <p className="text-base sm:text-lg md:text-xl leading-relaxed max-w-3xl mx-auto" style={{ color: "rgb(var(--brand-ink-rgb, 59 36 22) / 0.8)" }}>
                {cta?.description}
              </p>
              <div className="flex flex-col sm:flex-row gap-4 justify-center">
                <a
                  href="mailto:info@yatrahimalaya.com"
                  className="px-6 sm:px-8 py-3 rounded-2xl font-semibold text-white shadow-lg hover:shadow-xl transition-all duration-300"
                  style={{
                    background:
                      "linear-gradient(135deg, rgb(var(--brand-ink-rgb, 59 36 22) / 0.95), rgba(108,63,35,0.95))",
                  }}
                >
                  {cta?.primaryButton}
                </a>
                <a
                  href="/contact"
                  className="px-6 sm:px-8 py-3 rounded-2xl font-semibold border"
                  style={{
                    borderColor: "rgb(var(--brand-tan-rgb, 227 186 143) / 0.6)",
                    color: "rgba(80,60,45,1)",
                  }}
                >
                  {cta?.secondaryButton}
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Lightbox */}
      {activeDocument && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="absolute inset-0" onClick={() => setActiveDocument(null)} aria-hidden="true" />
          <div className="relative bg-white rounded-3xl max-w-5xl w-full overflow-hidden shadow-2xl">
            <button
              type="button"
              onClick={() => setActiveDocument(null)}
              className="absolute top-4 right-4 w-10 h-10 rounded-full bg-black/70 text-white flex items-center justify-center hover:bg-black transition-colors"
              aria-label="Close preview"
            >
              <X className="w-5 h-5" />
            </button>
            <div className="h-[75vh] relative bg-black">
              <Image
                src={activeDocument.image}
                alt={activeDocument?.title || "Legal document preview"}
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


