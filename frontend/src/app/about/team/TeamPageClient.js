"use client";

import Image from "next/image";
import { useTranslation } from "@/hooks/useTranslation";
import {
  Users,
  MapPin,
  Mountain,
  Flame,
  Languages,
  Award,
  Shield,
  Sparkles,
} from "lucide-react";

const imageMap = {
  ram: "https://res.cloudinary.com/dgsphdhns/image/upload/v1764922698/Dad_livkya.jpg",
  prakash: "https://res.cloudinary.com/dgsphdhns/image/upload/v1764917868/prakash_dai_x5wzlf.jpg",
  sushil:
    "https://res.cloudinary.com/dgsphdhns/image/upload/v1763981913/sushil_qc1lb8.jpg",
};
const guideImgMap = {
  arjun: "https://res.cloudinary.com/dgsphdhns/image/upload/v1764917466/arjun_gurung_guide_nef2rt.jpg",
  indra:"https://res.cloudinary.com/dgsphdhns/image/upload/v1764917453/guide_INdra_gurung_e0ft6o.jpg"

}

export default function TeamPageClient() {
  const { t } = useTranslation();

  const hero = t("team.hero") || {};
  const intro = t("team.intro") || {};
  const introHighlights = intro.highlights || [];
  const membersData = t("team.members") || [];
  const guidesData = t("team.guides") || {};
  const guidesMembers = guidesData.members || [];
  const cta = t("team.cta") || {};

  const members = membersData.map((member) => ({
    ...member,
    image: imageMap[member.key],
  }));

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
            <Users className="w-4 h-4 sm:w-5 sm:h-5" style={{ color: "rgb(var(--brand-tan-rgb, 227 186 143) / 1)" }} />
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

      {/* Intro Section */}
      <section className="py-12 sm:py-16 md:py-20">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 grid lg:grid-cols-[1.1fr_0.9fr] gap-10 lg:gap-16 items-center">
          <div className="relative bg-white/80 backdrop-blur-sm border-2 border-[rgba(227,186,143,0.3)] rounded-3xl p-6 sm:p-8 md:p-10 shadow-xl">
            <div className="flex items-center gap-4 mb-6">
              <Sparkles className="w-10 h-10 text-[rgba(80,60,45,1)]" strokeWidth={1.5} />
              <h2
                className="text-2xl sm:text-3xl md:text-4xl font-display font-bold"
                style={{ color: "rgb(var(--brand-ink-rgb, 59 36 22) / 0.95)" }}
              >
                {intro?.title}
              </h2>
            </div>
            <div
              className="space-y-4 text-base sm:text-lg leading-relaxed"
              style={{ color: "rgb(var(--brand-ink-rgb, 59 36 22) / 0.85)" }}
            >
              {(intro.paragraphs || []).map((paragraph, idx) => (
                <p key={`intro-paragraph-${idx}`}>{paragraph}</p>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6">
            {introHighlights.map((highlight, idx) => (
              <div
                key={`intro-highlight-${idx}`}
                className="p-5 sm:p-6 rounded-2xl border shadow-sm hover:shadow-lg transition-shadow duration-300"
                style={{
                  borderColor: "rgb(var(--brand-tan-rgb, 227 186 143) / 0.4)",
                  background: "rgba(255,255,255,0.8)",
                }}
              >
                <div
                  className="inline-flex items-center justify-center w-12 h-12 rounded-2xl mb-4"
                  style={{
                    background: "rgb(var(--brand-tan-rgb, 227 186 143) / 0.2)",
                    color: "rgba(80, 60, 45, 1)",
                  }}
                >
                  {idx % 2 === 0 ? <Mountain className="w-6 h-6" /> : <Shield className="w-6 h-6" />}
                </div>
                <p className="text-base sm:text-lg font-semibold" style={{ color: "rgb(var(--brand-ink-rgb, 59 36 22) / 0.95)" }}>
                  {highlight}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Team Grid */}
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
              <Award className="w-4 h-4" />
              {t("team.grid.badge")}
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
              {t("team.grid.title")}
            </h2>
            <p className="text-base sm:text-lg md:text-xl leading-relaxed" style={{ color: "rgb(var(--brand-ink-rgb, 59 36 22) / 0.8)" }}>
              {t("team.grid.description")}
            </p>
          </div>

          <div className="grid gap-6 sm:gap-8 md:grid-cols-3">
            {members.map((member, idx) => {
              return (
              <div
                key={`team-member-${member.key}-${idx}`}
                className="group bg-white/80 backdrop-blur-md border-2 rounded-3xl overflow-hidden shadow-lg hover:shadow-2xl transition-all duration-500 flex flex-col"
                style={{ borderColor: "rgb(var(--brand-tan-rgb, 227 186 143) / 0.35)" }}
              >
                <div className="relative">
                  <Image
                    src={member.image}
                      alt={member?.imageAlt || member?.name || t("team.grid.altFallback")}
                    className="w-full h-[320px] object-cover"
                    width={400}
                    height={320}
                    sizes="(max-width: 768px) 100vw, 33vw"
                    priority={idx === 0}
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-black/15 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
                  <div className="absolute bottom-4 left-4 right-4 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                    <p className="text-sm font-semibold uppercase tracking-[0.25em] text-white/80">
                      {member?.title}
                    </p>
                  </div>
                </div>
                <div className="p-6 sm:p-8 flex flex-col gap-4">
                  <div>
                    <h3 className="text-2xl font-display font-semibold" style={{ color: "rgb(var(--brand-ink-rgb, 59 36 22) / 0.95)" }}>
                      {member?.name}
                    </h3>
                    <p className="text-sm font-semibold uppercase tracking-[0.25em]" style={{ color: "rgba(139,69,19,0.8)" }}>
                      {member?.title}
                    </p>
                  </div>
                  <p className="text-base leading-relaxed" style={{ color: "rgb(var(--brand-ink-rgb, 59 36 22) / 0.8)" }}>
                    {member?.bio}
                  </p>
                  <div className="grid grid-cols-1 gap-3 text-sm font-semibold">
                    {member?.stats?.experience && (
                      <div className="flex items-center gap-2" style={{ color: "rgba(80,60,45,0.9)" }}>
                        <Mountain className="w-4 h-4" />
                        <span>{member.stats.experience}</span>
                      </div>
                    )}
                    {member?.stats?.languages && (
                      <div className="flex items-center gap-2" style={{ color: "rgba(80,60,45,0.9)" }}>
                        <Languages className="w-4 h-4" />
                        <span>{member.stats.languages}</span>
                      </div>
                    )}
                    {member?.stats?.focus && (
                      <div className="flex items-center gap-2" style={{ color: "rgba(80,60,45,0.9)" }}>
                        <Flame className="w-4 h-4" />
                        <span>{member.stats.focus}</span>
                      </div>
                    )}
                    {member?.stats?.origin && (
                      <div className="flex items-center gap-2" style={{ color: "rgba(80,60,45,0.9)" }}>
                        <MapPin className="w-4 h-4" />
                        <span>{member.stats.origin}</span>
                      </div>
                    )}
                  </div>
                </div>
              </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Guides Section - Premium Compact Design */}
      <section className="py-12 sm:py-16 md:py-20 bg-gradient-to-b from-amber-50/80 to-white/80 border-t border-b border-[rgba(227,186,143,0.25)]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto mb-10 sm:mb-12 md:mb-16">
            <div
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full border text-xs font-semibold uppercase tracking-[0.25em] mb-4 sm:mb-5"
              style={{
                borderColor: "rgb(var(--brand-tan-rgb, 227 186 143) / 0.4)",
                color: "rgba(139,69,19,0.9)",
              }}
            >
              <Mountain className="w-4 h-4" />
              {guidesData?.badge}
            </div>
            <h2
              className="text-3xl sm:text-4xl md:text-5xl font-display font-bold mb-3 sm:mb-4"
              style={{
                background:
                  "linear-gradient(135deg, rgb(var(--brand-ink-rgb, 59 36 22)) 0%, rgb(var(--brand-primary-rgb, 111 63 35)) 50%, rgb(var(--brand-accent-rgb, 156 90 50)) 100%)",
                WebkitBackgroundClip: "text",
                WebkitTextFillColor: "transparent",
              }}
            >
              {guidesData?.title}
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 sm:gap-8 md:gap-10 max-w-4xl mx-auto">
            {guidesMembers.map((guideData, idx) => {
              const guideKey = guideData.name.toLowerCase().includes('arjun') ? 'arjun' : 'indra';
              const guide = {
                name: guideData.name,
                title: guideData.title,
                image: guideImgMap[guideKey]
              };
              return (
              <div
                key={`guide-${idx}`}
                className="group relative bg-white/90 backdrop-blur-md border-2 rounded-2xl sm:rounded-3xl overflow-hidden shadow-lg hover:shadow-2xl transition-all duration-500 hover:-translate-y-1"
                style={{ borderColor: "rgb(var(--brand-tan-rgb, 227 186 143) / 0.35)" }}
              >
                <div className="relative aspect-[4/5] sm:aspect-[3/4] overflow-hidden">
                  <Image
                    src={guide.image}
                    alt={guide.name || `${guidesData?.altFallback || 'Guide'} ${idx + 1}`}
                    className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
                    width={400}
                    height={500}
                    sizes="(max-width: 640px) 100vw, 50vw"
                    priority={idx === 0}
                  />
                  {/* Gradient Overlay - Enhanced on Hover */}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/15 to-transparent group-hover:from-black/80 group-hover:via-black/30 transition-all duration-500" />
                  
                  {/* Content Overlay */}
                  <div className="absolute inset-0 flex flex-col justify-end p-4 sm:p-5 md:p-6 lg:p-8">
                    {/* Title Badge - Animated on Hover */}
                    <div className="transform translate-y-3 sm:translate-y-4 group-hover:translate-y-0 transition-all duration-500 opacity-0 group-hover:opacity-100 mb-2 sm:mb-3">
                      <p className="text-[10px] sm:text-xs md:text-sm font-semibold uppercase tracking-[0.2em] sm:tracking-[0.25em] text-white/95 mb-2 px-2 py-1 rounded-md inline-block backdrop-blur-sm"
                        style={{ 
                          background: 'rgb(var(--brand-tan-rgb, 227 186 143) / 0.3)',
                          border: '1px solid rgba(255, 255, 255, 0.2)'
                        }}
                      >
                        {guide.title}
                      </p>
                    </div>
                    
                    {/* Name and Title - Always Visible with Enhanced Styling */}
                    <div className="mt-auto transform group-hover:translate-y-0 transition-transform duration-500">
                      <h3 
                        className="text-lg sm:text-xl md:text-2xl lg:text-3xl font-display font-bold mb-1 sm:mb-1.5 md:mb-2 text-white drop-shadow-lg leading-tight"
                        style={{ textShadow: '0 2px 12px rgba(0,0,0,0.5), 0 1px 4px rgba(0,0,0,0.3)' }}
                      >
                        {guide.name}
                      </h3>
                      <p 
                        className="text-[10px] sm:text-xs md:text-sm font-semibold uppercase tracking-[0.15em] sm:tracking-[0.2em] text-white/95 opacity-90 group-hover:opacity-100 transition-opacity duration-300"
                        style={{ textShadow: '0 1px 6px rgba(0,0,0,0.4)' }}
                      >
                        {guide.title}
                      </p>
                    </div>
                  </div>
                  
                  {/* Decorative Badge - Enhanced */}
                  <div className="absolute top-3 sm:top-4 md:top-5 right-3 sm:right-4 md:right-5 w-10 h-10 sm:w-12 sm:h-12 md:w-14 md:h-14 rounded-full bg-white/25 backdrop-blur-md border-2 border-white/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all duration-500 transform scale-0 group-hover:scale-100 shadow-xl">
                    <Mountain className="w-5 h-5 sm:w-6 sm:h-6 md:w-7 md:h-7 text-white drop-shadow-lg" />
                  </div>
                  
                  {/* Bottom Accent Line */}
                  <div className="absolute bottom-0 left-0 right-0 h-1 bg-gradient-to-r from-transparent via-white/40 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
                </div>
              </div>
            );
            })}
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
                <Users className="w-4 h-4" />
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
                  href="/contact"
                  className="px-6 sm:px-8 py-3 rounded-2xl font-semibold text-white shadow-lg hover:shadow-xl transition-all duration-300"
                  style={{
                    background:
                      "linear-gradient(135deg, rgb(var(--brand-ink-rgb, 59 36 22) / 0.95), rgba(108,63,35,0.95))",
                  }}
                >
                  {cta?.primaryButton}
                </a>
                <a
                  href="https://wa.me/9779851087925"
                  target="_blank"
                  rel="noopener noreferrer"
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
    </div>
  );
}


