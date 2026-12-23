"use client";
import { 
  Clock, 
  Mountain, 
  Navigation,
  Users,
  Sun,
  DollarSign
} from 'lucide-react';
import { useTranslation } from '@/hooks/useTranslation';

/**
 * Premium Trek Quick Facts Component
 * Elegant, compact, and highly responsive design with brown/black/white theme
 */
export default function TrekQuickFacts({ trek }) {
  // Use translated content
  const displayTrek = trek;
  const { t } = useTranslation();

  // Build facts array with conditional rendering - Brown theme gradients
  const facts = [
    {
      icon: Clock,
      value: displayTrek.duration,
      unit: t('trek.quickFacts.days'),
      gradient: 'linear-gradient(135deg, #d97706 0%, #f59e0b 100%)',
      label: t('trek.quickFacts.days'),
      show: true
    },
    {
      icon: Mountain,
      value: displayTrek.difficulty,
      gradient: 'linear-gradient(135deg, #ea580c 0%, #d97706 100%)',
      label: t('trek.quickFacts.difficulty'),
      show: true
    },
    {
      icon: Navigation,
      value: displayTrek.maxAltitude ? `${displayTrek.maxAltitude.toLocaleString()}m` : null,
      gradient: 'linear-gradient(135deg, rgb(var(--brand-accent-rgb, 156 90 50)) 0%, rgb(var(--brand-primary-rgb, 111 63 35)) 100%)',
      label: t('trek.quickFacts.maxAltitude'),
      show: !!displayTrek.maxAltitude
    },
    {
      icon: Users,
      value: displayTrek.groupSize ? `${displayTrek.groupSize.min}-${displayTrek.groupSize.max}` : null,
      gradient: 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)',
      label: t('trek.quickFacts.groupSize'),
      show: !!displayTrek.groupSize
    },
    {
      icon: Sun,
      value: displayTrek.bestSeason ? displayTrek.bestSeason.join(', ') : null,
      gradient: 'linear-gradient(135deg, #eab308 0%, #f59e0b 100%)',
      label: t('trek.quickFacts.bestSeason'),
      show: !!displayTrek.bestSeason
    },
    {
      icon: DollarSign,
      value: displayTrek.pricing?.priceFrom ? `$${displayTrek.pricing.priceFrom}` : null,
      gradient: 'linear-gradient(135deg, #059669 0%, #10b981 100%)',
      label: t('trek.quickFacts.startingPrice'),
      show: !!displayTrek.pricing?.priceFrom
    }
  ].filter(fact => fact.show);

  return (
    <section className="py-2 md:py-2.5 lg:py-3 relative overflow-hidden" style={{
      background: 'linear-gradient(180deg, #faf8f5 0%, #f5f1eb 50%, #ede8e0 100%)'
    }}>
      {/* Premium background effects - Subtle brown themed */}
      <div className="absolute inset-0 overflow-hidden">
        <div 
          className="absolute top-0 left-1/4 w-40 h-40 rounded-full mix-blend-multiply filter blur-3xl opacity-3 animate-blob"
          style={{
            background: 'radial-gradient(circle, rgb(var(--brand-tan-rgb, 227 186 143) / 0.3) 0%, transparent 70%)'
          }}
        />
        <div 
          className="absolute top-0 right-1/4 w-40 h-40 rounded-full mix-blend-multiply filter blur-3xl opacity-3 animate-blob animation-delay-2000"
          style={{
            background: 'radial-gradient(circle, rgb(var(--brand-accent-rgb, 156 90 50) / 0.2) 0%, transparent 70%)'
          }}
        />
      </div>

      <div className="max-w-7xl mx-auto px-2 sm:px-3 lg:px-4 relative z-10">
        {/* Header - Minimal */}
        <div className="mb-1.5 md:mb-2 lg:mb-2">
          <h2 
            className="text-base md:text-lg lg:text-xl font-bold mb-0 tracking-tight leading-tight"
            style={{
              background: 'linear-gradient(135deg, rgb(var(--brand-ink-rgb, 59 36 22)) 0%, rgb(var(--brand-primary-rgb, 111 63 35)) 50%, rgb(var(--brand-accent-rgb, 156 90 50)) 100%)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              backgroundClip: 'text'
            }}
          >
            {t('trek.quickFacts.trekOverview')}
          </h2>
          <p className="text-[9px] md:text-[10px] leading-tight" style={{ color: 'rgb(var(--brand-ink-rgb, 59 36 22) / 0.7)' }}>
            {t('trek.quickFacts.essentialInfo')}
          </p>
        </div>

        {/* Facts - Flex on mobile/tablet, Grid on desktop - Minimal Height */}
        <div className="flex flex-wrap gap-1 sm:gap-1.5 md:gap-2 lg:grid lg:grid-cols-3 xl:grid-cols-6">
          {facts.map((fact, idx) => {
            const Icon = fact.icon;
            return (
              <div
                key={idx}
                className="group relative flex-1 min-w-[calc(50%-0.125rem)] sm:min-w-[calc(33.333%-0.25rem)] md:min-w-[calc(25%-0.375rem)] lg:min-w-0"
              >
                {/* Card background - Brown/white theme */}
                <div 
                  className="absolute inset-0 rounded-md opacity-60 group-hover:opacity-80 transition-opacity duration-300"
                  style={{
                    background: 'linear-gradient(135deg, rgba(255, 255, 255, 0.9) 0%, rgb(var(--brand-cream-rgb, 251 245 240) / 0.95) 100%)'
                  }}
                />
                <div 
                  className="absolute inset-0 rounded-md border transition-all duration-300 group-hover:border-opacity-60 group-hover:shadow-sm"
                  style={{
                    borderColor: 'rgb(var(--brand-tan-rgb, 227 186 143) / 0.3)'
                  }}
                />
                
                {/* Content - Minimal flex layout */}
                <div className="relative p-1.5 sm:p-2 md:p-2 lg:p-2.5 flex flex-row lg:flex-col items-center lg:items-start gap-1 sm:gap-1.5 md:gap-1.5 lg:gap-1.5 min-h-[40px] sm:min-h-[44px] md:min-h-[48px] lg:min-h-[60px]">
                  {/* Icon - Minimal */}
                  <div 
                    className="w-5 h-5 sm:w-6 sm:h-6 md:w-7 md:h-7 lg:w-8 lg:h-8 rounded flex items-center justify-center flex-shrink-0 group-hover:scale-110 transition-transform duration-300 shadow-sm"
                    style={{
                      background: fact.gradient
                    }}
                  >
                    <Icon className="w-2.5 h-2.5 sm:w-3 sm:h-3 md:w-3.5 md:h-3.5 lg:w-4 lg:h-4 text-white" strokeWidth={2.5} />
                  </div>

                  {/* Value and Label - Minimal */}
                  <div className="flex-grow lg:flex-grow-0 flex flex-col justify-center lg:justify-start min-w-0">
                    <div 
                      className="text-[11px] sm:text-xs md:text-sm lg:text-base font-bold leading-tight break-words mb-0 truncate lg:truncate-none"
                      style={{ color: 'rgb(var(--brand-ink-rgb, 59 36 22) / 0.95)' }}
                    >
                      {fact.value}
                    </div>
                    <div 
                      className="text-[8px] sm:text-[9px] md:text-[10px] font-medium uppercase tracking-wide truncate lg:truncate-none leading-tight"
                      style={{ color: 'rgb(var(--brand-ink-rgb, 59 36 22) / 0.65)' }}
                    >
                      {fact.label}
                    </div>
                  </div>

                  {/* Hover accent - Brown gradient */}
                  <div 
                    className="absolute top-0 left-0 h-0.5 rounded-full w-0 group-hover:w-full transition-all duration-500"
                    style={{
                      background: 'linear-gradient(90deg, rgb(var(--brand-accent-rgb, 156 90 50)) 0%, rgb(var(--brand-primary-rgb, 111 63 35)) 50%, rgb(var(--brand-accent-rgb, 156 90 50)) 100%)'
                    }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <style jsx>{`
        @keyframes blob {
          0%, 100% { transform: translate(0, 0) scale(1); }
          33% { transform: translate(20px, -30px) scale(1.05); }
          66% { transform: translate(-15px, 15px) scale(0.95); }
        }
        .animate-blob {
          animation: blob 7s infinite;
        }
        .animation-delay-2000 {
          animation-delay: 2s;
        }
        .animation-delay-4000 {
          animation-delay: 4s;
        }
      `}</style>
    </section>
  );
}

