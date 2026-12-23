"use client";

import { useTranslation } from "@/hooks/useTranslation";
import {
  Shield,
  FileText,
  CreditCard,
  AlertTriangle,
  RefreshCcw,
  Lock,
  ChevronRight,
} from "lucide-react";

export default function TermsPageClient() {
  const { t } = useTranslation();

  const hero = t("terms.hero") || {};
  const reservation = t("terms.reservation") || {};
  const reservationParagraphs = reservation.paragraphs || [];
  const cancellation = t("terms.cancellation") || {};
  const cancellationTimeline = cancellation.timeline || [];
  const refund = t("terms.refund") || {};
  const refundParagraphs = refund.paragraphs || [];
  const confidentiality = t("terms.confidentiality") || {};
  const confidentialityParagraphs = confidentiality.paragraphs || [];
  const confidentialityBullets = confidentiality.bullets || [];

  return (
    <div className="min-h-screen bg-gradient-to-b from-amber-50/95 via-orange-50/90 to-amber-50/85">
      {/* Hero Section */}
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
            <FileText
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

      {/* Content Sections */}
      <section className="relative py-12 sm:py-16 md:py-20 lg:py-24">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-16 sm:space-y-20 md:space-y-24">
          {/* Reservation & Payment */}
          <div className="bg-white/80 backdrop-blur-sm rounded-3xl p-6 sm:p-8 md:p-10 lg:p-12 shadow-xl border-2"
            style={{ borderColor: "rgb(var(--brand-tan-rgb, 227 186 143) / 0.3)" }}>
            <div className="flex items-center gap-4 mb-6 sm:mb-8">
              <div
                className="p-3 sm:p-4 rounded-2xl"
                style={{ background: "rgb(var(--brand-tan-rgb, 227 186 143) / 0.2)" }}
              >
                <CreditCard
                  className="w-6 h-6 sm:w-8 sm:h-8"
                  style={{ color: "rgba(80, 60, 45, 1)" }}
                />
              </div>
              <h2
                className="text-2xl sm:text-3xl md:text-4xl font-display font-bold"
                style={{
                  background:
                    "linear-gradient(135deg, rgb(var(--brand-ink-rgb, 59 36 22)) 0%, rgb(var(--brand-primary-rgb, 111 63 35)) 50%, rgb(var(--brand-accent-rgb, 156 90 50)) 100%)",
                  WebkitBackgroundClip: "text",
                  WebkitTextFillColor: "transparent",
                  backgroundClip: "text",
                }}
              >
                {reservation?.title}
              </h2>
            </div>

            <div
              className="space-y-4 sm:space-y-5 text-base sm:text-lg leading-relaxed"
              style={{ color: "rgb(var(--brand-ink-rgb, 59 36 22) / 0.85)" }}
            >
              {reservationParagraphs.map((paragraph, idx) => (
                <p key={`reservation-paragraph-${idx}`}>{paragraph}</p>
              ))}
            </div>

            {reservation?.note && (
              <div
                className="mt-6 sm:mt-8 p-4 sm:p-5 rounded-2xl border"
                style={{ borderColor: "rgb(var(--brand-tan-rgb, 227 186 143) / 0.4)", background: "rgb(var(--brand-tan-rgb, 227 186 143) / 0.08)" }}
              >
                <p className="text-sm sm:text-base font-semibold" style={{ color: "rgba(139, 69, 19, 1)" }}>
                  {reservation.note}
                </p>
              </div>
            )}
          </div>

          {/* Cancellation Policy */}
          <div className="bg-white/80 backdrop-blur-sm rounded-3xl p-6 sm:p-8 md:p-10 lg:p-12 shadow-xl border-2"
            style={{ borderColor: "rgb(var(--brand-tan-rgb, 227 186 143) / 0.3)" }}>
            <div className="flex items-center gap-4 mb-6 sm:mb-8">
              <div
                className="p-3 sm:p-4 rounded-2xl"
                style={{ background: "rgb(var(--brand-tan-rgb, 227 186 143) / 0.2)" }}
              >
                <AlertTriangle
                  className="w-6 h-6 sm:w-8 sm:h-8"
                  style={{ color: "rgba(80, 60, 45, 1)" }}
                />
              </div>
              <h2
                className="text-2xl sm:text-3xl md:text-4xl font-display font-bold"
                style={{
                  background:
                    "linear-gradient(135deg, rgb(var(--brand-ink-rgb, 59 36 22)) 0%, rgb(var(--brand-primary-rgb, 111 63 35)) 50%, rgb(var(--brand-accent-rgb, 156 90 50)) 100%)",
                  WebkitBackgroundClip: "text",
                  WebkitTextFillColor: "transparent",
                  backgroundClip: "text",
                }}
              >
                {cancellation?.title}
              </h2>
            </div>

            <p className="text-base sm:text-lg leading-relaxed mb-6" style={{ color: "rgb(var(--brand-ink-rgb, 59 36 22) / 0.85)" }}>
              {cancellation?.intro}
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6">
              {cancellationTimeline.map((entry, idx) => (
                <div
                  key={`cancellation-entry-${idx}`}
                  className="p-5 sm:p-6 rounded-2xl border shadow-sm"
                  style={{
                    borderColor: "rgb(var(--brand-tan-rgb, 227 186 143) / 0.4)",
                    background: "rgb(var(--brand-tan-rgb, 227 186 143) / 0.07)",
                  }}
                >
                  <p className="text-sm font-semibold uppercase tracking-wide" style={{ color: "rgba(139, 69, 19, 1)" }}>
                    {entry?.label}
                  </p>
                  <p className="text-lg sm:text-xl font-bold mt-2" style={{ color: "rgba(80, 60, 45, 1)" }}>
                    {entry?.value}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Refund Policy */}
          <div className="bg-white/80 backdrop-blur-sm rounded-3xl p-6 sm:p-8 md:p-10 lg:p-12 shadow-xl border-2"
            style={{ borderColor: "rgb(var(--brand-tan-rgb, 227 186 143) / 0.3)" }}>
            <div className="flex items-center gap-4 mb-6 sm:mb-8">
              <div
                className="p-3 sm:p-4 rounded-2xl"
                style={{ background: "rgb(var(--brand-tan-rgb, 227 186 143) / 0.2)" }}
              >
                <RefreshCcw
                  className="w-6 h-6 sm:w-8 sm:h-8"
                  style={{ color: "rgba(80, 60, 45, 1)" }}
                />
              </div>
              <h2
                className="text-2xl sm:text-3xl md:text-4xl font-display font-bold"
                style={{
                  background:
                    "linear-gradient(135deg, rgb(var(--brand-ink-rgb, 59 36 22)) 0%, rgb(var(--brand-primary-rgb, 111 63 35)) 50%, rgb(var(--brand-accent-rgb, 156 90 50)) 100%)",
                  WebkitBackgroundClip: "text",
                  WebkitTextFillColor: "transparent",
                  backgroundClip: "text",
                }}
              >
                {refund?.title}
              </h2>
            </div>

            <div
              className="space-y-4 sm:space-y-5 text-base sm:text-lg leading-relaxed"
              style={{ color: "rgb(var(--brand-ink-rgb, 59 36 22) / 0.85)" }}
            >
              {refundParagraphs.map((paragraph, idx) => (
                <p key={`refund-paragraph-${idx}`}>{paragraph}</p>
              ))}
            </div>

            {refund?.note && (
              <div className="mt-6 sm:mt-8 flex items-start gap-3 p-4 sm:p-5 rounded-2xl border"
                style={{ borderColor: "rgb(var(--brand-tan-rgb, 227 186 143) / 0.4)", background: "rgb(var(--brand-tan-rgb, 227 186 143) / 0.08)" }}>
                <ChevronRight className="w-5 h-5 sm:w-6 sm:h-6 flex-shrink-0 mt-1" style={{ color: "rgba(139, 69, 19, 1)" }} />
                <p className="text-sm sm:text-base font-semibold" style={{ color: "rgba(139, 69, 19, 1)" }}>
                  {refund.note}
                </p>
              </div>
            )}
          </div>

          {/* Confidentiality */}
          <div className="bg-white/80 backdrop-blur-sm rounded-3xl p-6 sm:p-8 md:p-10 lg:p-12 shadow-xl border-2"
            style={{ borderColor: "rgb(var(--brand-tan-rgb, 227 186 143) / 0.3)" }}>
            <div className="flex items-center gap-4 mb-6 sm:mb-8">
              <div
                className="p-3 sm:p-4 rounded-2xl"
                style={{ background: "rgb(var(--brand-tan-rgb, 227 186 143) / 0.2)" }}
              >
                <Lock
                  className="w-6 h-6 sm:w-8 sm:h-8"
                  style={{ color: "rgba(80, 60, 45, 1)" }}
                />
              </div>
              <h2
                className="text-2xl sm:text-3xl md:text-4xl font-display font-bold"
                style={{
                  background:
                    "linear-gradient(135deg, rgb(var(--brand-ink-rgb, 59 36 22)) 0%, rgb(var(--brand-primary-rgb, 111 63 35)) 50%, rgb(var(--brand-accent-rgb, 156 90 50)) 100%)",
                  WebkitBackgroundClip: "text",
                  WebkitTextFillColor: "transparent",
                  backgroundClip: "text",
                }}
              >
                {confidentiality?.title}
              </h2>
            </div>

            <div
              className="space-y-4 sm:space-y-5 text-base sm:text-lg leading-relaxed mb-6"
              style={{ color: "rgb(var(--brand-ink-rgb, 59 36 22) / 0.85)" }}
            >
              {confidentialityParagraphs.map((paragraph, idx) => (
                <p key={`confidentiality-paragraph-${idx}`}>{paragraph}</p>
              ))}
            </div>

            {confidentiality?.bulletTitle && (
              <>
                <p className="text-lg font-semibold mb-4" style={{ color: "rgba(139, 69, 19, 1)" }}>
                  {confidentiality.bulletTitle}
                </p>
                <ul className="space-y-3 ml-4 sm:ml-6">
                  {confidentialityBullets.map((bullet, idx) => (
                    <li key={`confidentiality-bullet-${idx}`} className="flex items-start gap-3">
                      <Shield className="w-5 h-5 sm:w-6 sm:h-6 flex-shrink-0 mt-1" style={{ color: "rgba(80, 60, 45, 1)" }} />
                      <span className="text-base sm:text-lg" style={{ color: "rgb(var(--brand-ink-rgb, 59 36 22) / 0.85)" }}>
                        {bullet}
                      </span>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}


