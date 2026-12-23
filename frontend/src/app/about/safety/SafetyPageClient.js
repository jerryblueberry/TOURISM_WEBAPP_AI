"use client";

import { useTranslation } from "@/hooks/useTranslation";
import { Shield, AlertTriangle, Activity, Brain, Wind, Mountain, CheckCircle2 } from "lucide-react";

export default function SafetyPageClient() {
  const { t } = useTranslation();

  const hero = t("safety.hero") || {};
  const training = t("safety.training") || {};
  const trainingParagraphs = training.introParagraphs || [];
  const trainingHighlights = training.highlights || [];
  const ams = t("safety.ams") || {};
  const hape = t("safety.hape") || {};
  const hapeSigns = hape.signs || [];
  const hace = t("safety.hace") || {};
  const haceSigns = hace.signs || [];
  const haceActions = hace.actions || [];
  const reminder = t("safety.reminder") || {};

  return (
    <div className="min-h-screen bg-gradient-to-b from-amber-50/95 via-orange-50/90 to-amber-50/85">
      {/* Hero Section */}
      <section className="relative py-16 sm:py-20 md:py-28 lg:py-32 overflow-hidden border-b-2 border-[rgba(227,186,143,0.3)]">
        {/* Animated Background Blobs */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute -top-24 -left-24 w-[500px] h-[500px] md:w-[600px] md:h-[600px] rounded-full blur-3xl animate-blob" 
            style={{ background: 'radial-gradient(circle, rgb(var(--brand-tan-rgb, 227 186 143) / 0.35) 0%, rgb(var(--brand-tan-rgb, 227 186 143) / 0.25) 50%, rgb(var(--brand-tan-rgb, 227 186 143) / 0.15) 100%)' }} />
          <div className="absolute top-1/4 -right-20 w-[450px] h-[450px] md:w-[550px] md:h-[550px] rounded-full blur-3xl animate-blob animation-delay-2000" 
            style={{ background: 'radial-gradient(circle, rgb(var(--brand-tan-rgb, 227 186 143) / 0.30) 0%, rgb(var(--brand-tan-rgb, 227 186 143) / 0.20) 50%, rgb(var(--brand-tan-rgb, 227 186 143) / 0.10) 100%)' }} />
        </div>

        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          {/* Premium Badge */}
          <div 
            className="inline-flex items-center gap-2.5 px-5 sm:px-6 py-2.5 sm:py-3 mb-6 sm:mb-8 backdrop-blur-xl border-2 rounded-full text-xs sm:text-sm md:text-base font-bold shadow-lg hover:shadow-xl transition-all duration-500 hover:scale-105"
            style={{ 
              background: 'rgb(var(--brand-tan-rgb, 227 186 143) / 0.25)', 
              borderColor: 'rgb(var(--brand-tan-rgb, 227 186 143) / 0.5)', 
              color: 'rgba(80, 60, 45, 1)' 
            }}
          >
            <Shield className="w-4 h-4 sm:w-5 sm:h-5 animate-pulse" style={{ color: 'rgb(var(--brand-tan-rgb, 227 186 143) / 1)' }} />
            <span>{hero?.badge}</span>
          </div>

          {/* Main Heading */}
          <h1 
            className="text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-display font-bold mb-4 sm:mb-6 leading-tight"
            style={{
              background: 'linear-gradient(135deg, rgb(var(--brand-ink-rgb, 59 36 22)) 0%, rgb(var(--brand-primary-rgb, 111 63 35)) 50%, rgb(var(--brand-accent-rgb, 156 90 50)) 100%)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              backgroundClip: 'text'
            }}
          >
            {hero?.heading}
          </h1>

          {/* Decorative Line */}
          <div
            className="w-16 sm:w-20 h-0.5 sm:h-1 mx-auto rounded-full mb-6 sm:mb-8"
            style={{
              background: 'linear-gradient(90deg, rgb(var(--brand-ink-rgb, 59 36 22)) 0%, rgb(var(--brand-primary-rgb, 111 63 35)) 50%, rgb(var(--brand-accent-rgb, 156 90 50)) 100%)'
            }}
          />

          {/* Subtitle */}
          <p 
            className="text-base sm:text-lg md:text-xl mb-8 sm:mb-10 leading-relaxed max-w-3xl mx-auto"
            style={{ color: 'rgb(var(--brand-ink-rgb, 59 36 22) / 0.75)' }}
          >
            {hero?.description}
          </p>
        </div>
      </section>

      {/* Main Content */}
      <section className="relative py-12 sm:py-16 md:py-20 lg:py-24">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          
          {/* Physical Training Section */}
          <div className="mb-16 sm:mb-20 md:mb-24">
            <div className="bg-white/80 backdrop-blur-sm rounded-3xl p-6 sm:p-8 md:p-10 lg:p-12 shadow-xl border-2" 
              style={{ borderColor: 'rgb(var(--brand-tan-rgb, 227 186 143) / 0.3)' }}>
              
              {/* Section Header */}
              <div className="flex items-center gap-4 mb-6 sm:mb-8">
                <div className="p-3 sm:p-4 rounded-2xl" 
                  style={{ background: 'rgb(var(--brand-tan-rgb, 227 186 143) / 0.2)' }}>
                  <Activity className="w-6 h-6 sm:w-8 sm:h-8" style={{ color: 'rgba(80, 60, 45, 1)' }} />
                </div>
                <h2 
                  className="text-2xl sm:text-3xl md:text-4xl font-display font-bold"
                  style={{
                    background: 'linear-gradient(135deg, rgb(var(--brand-ink-rgb, 59 36 22)) 0%, rgb(var(--brand-primary-rgb, 111 63 35)) 50%, rgb(var(--brand-accent-rgb, 156 90 50)) 100%)',
                    WebkitBackgroundClip: 'text',
                    WebkitTextFillColor: 'transparent',
                    backgroundClip: 'text'
                  }}
                >
                  {training?.title}
                </h2>
              </div>

              <div className="space-y-4 sm:space-y-5 text-base sm:text-lg leading-relaxed" style={{ color: 'rgb(var(--brand-ink-rgb, 59 36 22) / 0.85)' }}>
                {trainingParagraphs.map((paragraph, idx) => (
                  <p key={`training-paragraph-${idx}`}>
                    {paragraph}
                  </p>
                ))}
              </div>

              {/* Key Points */}
              <div className="mt-8 sm:mt-10 grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6">
                {trainingHighlights.map((highlight, idx) => (
                  <div
                    key={`training-highlight-${idx}`}
                    className="flex items-start gap-3 p-4 sm:p-5 rounded-xl"
                    style={{ background: 'rgb(var(--brand-tan-rgb, 227 186 143) / 0.1)' }}
                  >
                    <CheckCircle2 className="w-5 h-5 sm:w-6 sm:h-6 flex-shrink-0 mt-1" style={{ color: 'rgba(80, 60, 45, 1)' }} />
                    <p className="text-sm sm:text-base font-semibold" style={{ color: 'rgb(var(--brand-ink-rgb, 59 36 22) / 0.9)' }}>
                      {highlight}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Acute Mountain Sickness Section */}
          <div className="mb-16 sm:mb-20 md:mb-24">
            <div className="bg-white/80 backdrop-blur-sm rounded-3xl p-6 sm:p-8 md:p-10 lg:p-12 shadow-xl border-2" 
              style={{ borderColor: 'rgb(var(--brand-tan-rgb, 227 186 143) / 0.3)' }}>
              
              <div className="flex items-center gap-4 mb-6 sm:mb-8">
                <div className="p-3 sm:p-4 rounded-2xl" 
                  style={{ background: 'rgb(var(--brand-tan-rgb, 227 186 143) / 0.2)' }}>
                  <AlertTriangle className="w-6 h-6 sm:w-8 sm:h-8" style={{ color: 'rgba(80, 60, 45, 1)' }} />
                </div>
                <h2 
                  className="text-2xl sm:text-3xl md:text-4xl font-display font-bold"
                  style={{
                    background: 'linear-gradient(135deg, rgb(var(--brand-ink-rgb, 59 36 22)) 0%, rgb(var(--brand-primary-rgb, 111 63 35)) 50%, rgb(var(--brand-accent-rgb, 156 90 50)) 100%)',
                    WebkitBackgroundClip: 'text',
                    WebkitTextFillColor: 'transparent',
                    backgroundClip: 'text'
                  }}
                >
                  {ams?.title}
                </h2>
              </div>

              <div className="space-y-4 sm:space-y-5 text-base sm:text-lg leading-relaxed" style={{ color: 'rgb(var(--brand-ink-rgb, 59 36 22) / 0.85)' }}>
                <p>
                  {ams?.description}
                </p>
              </div>
            </div>
          </div>

          {/* HAPE Section */}
          <div className="mb-16 sm:mb-20 md:mb-24">
            <div className="bg-white/80 backdrop-blur-sm rounded-3xl p-6 sm:p-8 md:p-10 lg:p-12 shadow-xl border-2" 
              style={{ borderColor: 'rgb(var(--brand-tan-rgb, 227 186 143) / 0.3)' }}>
              
              <div className="flex items-center gap-4 mb-6 sm:mb-8">
                <div className="p-3 sm:p-4 rounded-2xl" 
                  style={{ background: 'rgb(var(--brand-tan-rgb, 227 186 143) / 0.2)' }}>
                  <Wind className="w-6 h-6 sm:w-8 sm:h-8" style={{ color: 'rgba(80, 60, 45, 1)' }} />
                </div>
                <h2 
                  className="text-2xl sm:text-3xl md:text-4xl font-display font-bold"
                  style={{
                    background: 'linear-gradient(135deg, rgb(var(--brand-ink-rgb, 59 36 22)) 0%, rgb(var(--brand-primary-rgb, 111 63 35)) 50%, rgb(var(--brand-accent-rgb, 156 90 50)) 100%)',
                    WebkitBackgroundClip: 'text',
                    WebkitTextFillColor: 'transparent',
                    backgroundClip: 'text'
                  }}
                >
                  {hape?.title}
                </h2>
              </div>

              <div className="space-y-4 sm:space-y-5 text-base sm:text-lg leading-relaxed" style={{ color: 'rgb(var(--brand-ink-rgb, 59 36 22) / 0.85)' }}>
                <p>
                  {hape?.description}
                </p>
                <p className="font-semibold" style={{ color: 'rgba(80, 60, 45, 1)' }}>
                  {hape?.note}
                </p>
                <p className="font-semibold text-lg sm:text-xl" style={{ color: 'rgba(139, 69, 19, 1)' }}>
                  {hape?.signsTitle}
                </p>
                <ul className="space-y-3 sm:space-y-4 ml-4 sm:ml-6">
                  {hapeSigns.map((sign, idx) => (
                    <li key={`hape-sign-${idx}`} className="flex items-start gap-3">
                      <AlertTriangle className="w-5 h-5 sm:w-6 sm:h-6 flex-shrink-0 mt-1" style={{ color: 'rgba(220, 38, 38, 0.8)' }} />
                      <span>{sign}</span>
                    </li>
                  ))}
                  {hape?.emergencyNote && (
                    <li className="flex items-start gap-3">
                      <AlertTriangle className="w-5 h-5 sm:w-6 sm:h-6 flex-shrink-0 mt-1" style={{ color: 'rgba(220, 38, 38, 0.8)' }} />
                      <span className="font-bold">{hape.emergencyNote}</span>
                    </li>
                  )}
                </ul>
              </div>
            </div>
          </div>

          {/* HACE Section */}
          <div className="mb-16 sm:mb-20 md:mb-24">
            <div className="bg-white/80 backdrop-blur-sm rounded-3xl p-6 sm:p-8 md:p-10 lg:p-12 shadow-xl border-2" 
              style={{ borderColor: 'rgb(var(--brand-tan-rgb, 227 186 143) / 0.3)' }}>
              
              <div className="flex items-center gap-4 mb-6 sm:mb-8">
                <div className="p-3 sm:p-4 rounded-2xl" 
                  style={{ background: 'rgb(var(--brand-tan-rgb, 227 186 143) / 0.2)' }}>
                  <Brain className="w-6 h-6 sm:w-8 sm:h-8" style={{ color: 'rgba(80, 60, 45, 1)' }} />
                </div>
                <h2 
                  className="text-2xl sm:text-3xl md:text-4xl font-display font-bold"
                  style={{
                    background: 'linear-gradient(135deg, rgb(var(--brand-ink-rgb, 59 36 22)) 0%, rgb(var(--brand-primary-rgb, 111 63 35)) 50%, rgb(var(--brand-accent-rgb, 156 90 50)) 100%)',
                    WebkitBackgroundClip: 'text',
                    WebkitTextFillColor: 'transparent',
                    backgroundClip: 'text'
                  }}
                >
                  {hace?.title}
                </h2>
              </div>

              <div className="space-y-4 sm:space-y-5 text-base sm:text-lg leading-relaxed" style={{ color: 'rgb(var(--brand-ink-rgb, 59 36 22) / 0.85)' }}>
                <p>
                  {hace?.description}
                </p>
                <p>
                  {hace?.note}
                </p>
                <p className="font-semibold text-lg sm:text-xl" style={{ color: 'rgba(139, 69, 19, 1)' }}>
                  {hace?.signsTitle}
                </p>
                <ul className="space-y-3 sm:space-y-4 ml-4 sm:ml-6">
                  {haceSigns.map((sign, idx) => (
                    <li key={`hace-sign-${idx}`} className="flex items-start gap-3">
                      <AlertTriangle className="w-5 h-5 sm:w-6 sm:h-6 flex-shrink-0 mt-1" style={{ color: 'rgba(220, 38, 38, 0.8)' }} />
                      <span>{sign}</span>
                    </li>
                  ))}
                </ul>

                {/* Action to Take Section */}
                <div className="mt-8 sm:mt-10 p-6 sm:p-8 rounded-2xl" 
                  style={{ background: 'rgb(var(--brand-tan-rgb, 227 186 143) / 0.15)', border: '2px solid rgb(var(--brand-tan-rgb, 227 186 143) / 0.3)' }}>
                  <h3 className="text-xl sm:text-2xl font-bold mb-4 sm:mb-6 flex items-center gap-3" 
                    style={{ color: 'rgba(80, 60, 45, 1)' }}>
                    <Shield className="w-6 h-6 sm:w-7 sm:h-7" />
                    {hace?.actionsTitle}
                  </h3>
                  <ul className="space-y-3 sm:space-y-4 ml-4 sm:ml-6">
                    {haceActions.map((action, idx) => (
                      <li key={`hace-action-${idx}`} className="flex items-start gap-3">
                        <CheckCircle2 className="w-5 h-5 sm:w-6 sm:h-6 flex-shrink-0 mt-1" style={{ color: 'rgba(34, 197, 94, 0.8)' }} />
                        <span className="font-semibold">{action}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          </div>

          {/* Important Safety Reminder */}
          <div className="bg-gradient-to-r from-amber-100/90 to-orange-100/90 backdrop-blur-sm rounded-3xl p-6 sm:p-8 md:p-10 lg:p-12 shadow-xl border-2" 
            style={{ borderColor: 'rgb(var(--brand-tan-rgb, 227 186 143) / 0.5)' }}>
            <div className="flex items-start gap-4 sm:gap-6">
              <div className="p-3 sm:p-4 rounded-2xl flex-shrink-0" 
                style={{ background: 'rgb(var(--brand-tan-rgb, 227 186 143) / 0.3)' }}>
                <Mountain className="w-6 h-6 sm:w-8 sm:h-8" style={{ color: 'rgba(80, 60, 45, 1)' }} />
              </div>
              <div>
                <h3 className="text-xl sm:text-2xl md:text-3xl font-bold mb-3 sm:mb-4" 
                  style={{ color: 'rgba(80, 60, 45, 1)' }}>
                  {reminder?.title}
                </h3>
                <p className="text-base sm:text-lg leading-relaxed font-semibold" 
                  style={{ color: 'rgb(var(--brand-ink-rgb, 59 36 22) / 0.9)' }}>
                  {reminder?.description}
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

