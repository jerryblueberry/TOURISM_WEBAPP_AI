import { Suspense } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { 
  Mountain, 
  Info,
  MapPin,
  DollarSign,
  Globe,
  Clock,
  Calendar,
  Shield
} from 'lucide-react';

// Loading skeleton for hero
function HeroSkeleton() {
  return (
    <section className="relative min-h-[90vh] sm:min-h-[95vh] flex items-center overflow-hidden bg-gray-200 animate-pulse">
      <div className="relative z-10 w-full">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 lg:py-20">
          <div className="text-center mb-8 sm:mb-12">
            <div className="h-16 sm:h-20 md:h-24 bg-gray-300 rounded-lg max-w-2xl mx-auto mb-4"></div>
            <div className="h-6 sm:h-8 bg-gray-300 rounded-lg max-w-3xl mx-auto mb-8"></div>
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4 max-w-5xl mx-auto mb-8">
              {[1, 2, 3, 4].map(i => (
                <div key={i} className="h-20 bg-gray-300 rounded-xl"></div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export default function CountryHero({ 
  translatedCountry, 
  totalTreks, 
  regionCount,
  resolvedParams,
  t 
}) {
  return (
    <Suspense fallback={<HeroSkeleton />}>
      <section className="relative min-h-[90vh] sm:min-h-[95vh] flex items-center overflow-hidden">
        {/* Background Image - Priority load for FCP */}
        {translatedCountry.image && (
          <div className="absolute inset-0 z-0">
            <Image
              src={translatedCountry.image}
              alt={translatedCountry.name}
              fill
              className="object-cover"
              priority
              quality={85}
              sizes="100vw"
              placeholder="blur"
              blurDataURL="data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAYEBQYFBAYGBQYHBwYIChAKCgkJChQODwwQFxQYGBcUFhYaHSUfGhsjHBYWICwgIyYnKSopGR8tMC0oMCUoKSj/2wBDAQcHBwoIChMKChMoGhYaKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCj/wAARCAAIAAoDASIAAhEBAxEB/8QAFQABAQAAAAAAAAAAAAAAAAAAAAv/xAAhEAACAQMDBQAAAAAAAAAAAAABAgMABAUGIWGRkqGx0f/EABUBAQEAAAAAAAAAAAAAAAAAAAMF/8QAGhEAAgIDAAAAAAAAAAAAAAAAAAECEgMRkf/aAAwDAQACEQMRAD8AltJagyeH0AthI5xdrLcNM91BF5pX2HaH9bcfaSXWGaRmknyJckliyjqTzSlT54b6bk+h0R//2Q=="
            />
          </div>
        )}
        
        {/* Hero Content */}
        <div className="relative z-10 w-full">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 lg:py-20">
            <div className="text-center mb-8 sm:mb-12">
              {/* Main Title */}
              <h1 className="text-4xl sm:text-5xl md:text-6xl lg:text-7xl xl:text-8xl font-extrabold mb-4 sm:mb-6 text-white drop-shadow-[0_4px_20px_rgba(0,0,0,0.9)] leading-tight">
                {translatedCountry.name}
              </h1>
              
              {/* Description */}
              <p className="text-lg sm:text-xl md:text-2xl lg:text-3xl mb-8 sm:mb-10 text-white drop-shadow-[0_2px_12px_rgba(0,0,0,0.8)] max-w-4xl mx-auto font-light leading-relaxed px-4">
                {translatedCountry.shortDescription || translatedCountry.description}
              </p>
              
              {/* Premium Stats Cards */}
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4 max-w-5xl mx-auto mb-8 sm:mb-10 px-4">
                <div className="group relative overflow-hidden rounded-xl sm:rounded-2xl backdrop-blur-xl bg-white/10 border border-white/30 p-4 sm:p-6 shadow-[0_8px_32px_rgba(0,0,0,0.4)] hover:bg-white/15 hover:scale-105 transition-all duration-300">
                  <div className="relative z-10">
                    <div className="text-2xl sm:text-3xl md:text-4xl font-black text-white mb-1 sm:mb-2 drop-shadow-[0_2px_8px_rgba(0,0,0,0.8)]">{totalTreks || 0}</div>
                    <div className="text-xs sm:text-sm font-semibold text-white/95 uppercase tracking-wide drop-shadow-[0_1px_4px_rgba(0,0,0,0.8)]">{t('country.stats.trekRoutes')}</div>
                  </div>
                </div>
                <div className="group relative overflow-hidden rounded-xl sm:rounded-2xl backdrop-blur-xl bg-white/10 border border-white/30 p-4 sm:p-6 shadow-[0_8px_32px_rgba(0,0,0,0.4)] hover:bg-white/15 hover:scale-105 transition-all duration-300">
                  <div className="relative z-10">
                    <div className="text-2xl sm:text-3xl md:text-4xl font-black text-white mb-1 sm:mb-2 drop-shadow-[0_2px_8px_rgba(0,0,0,0.8)]">{regionCount || 0}</div>
                    <div className="text-xs sm:text-sm font-semibold text-white/95 uppercase tracking-wide drop-shadow-[0_1px_4px_rgba(0,0,0,0.8)]">{t('country.stats.regions')}</div>
                  </div>
                </div>
                <div className="group relative overflow-hidden rounded-xl sm:rounded-2xl backdrop-blur-xl bg-white/10 border border-white/30 p-4 sm:p-6 shadow-[0_8px_32px_rgba(0,0,0,0.4)] hover:bg-white/15 hover:scale-105 transition-all duration-300 col-span-2 md:col-span-1">
                  <div className="relative z-10">
                    <div className="text-2xl sm:text-3xl md:text-4xl font-black text-white mb-1 sm:mb-2 drop-shadow-[0_2px_8px_rgba(0,0,0,0.8)]">
                      {translatedCountry.topography?.highestElevation ? `${Math.round(translatedCountry.topography.highestElevation/1000)}k` : '8.8k'}
                    </div>
                    <div className="text-xs sm:text-sm font-semibold text-white/95 uppercase tracking-wide drop-shadow-[0_1px_4px_rgba(0,0,0,0.8)]">{t('country.stats.maxAltitude')}</div>
                  </div>
                </div>
              </div>

              {/* Premium CTA Buttons */}
              <div className="flex flex-col sm:flex-row gap-3 sm:gap-4 justify-center px-4">
                <Link
                  href={`/${translatedCountry.slug || resolvedParams.country}/treks`}
                  className="group inline-flex items-center justify-center px-8 sm:px-10 py-4 sm:py-5 bg-white/20 backdrop-blur-xl text-white font-bold rounded-xl sm:rounded-2xl hover:bg-white/30 transition-all duration-300 border-2 border-white/40 shadow-[0_8px_32px_rgba(0,0,0,0.4)] hover:shadow-[0_12px_40px_rgba(0,0,0,0.5)] hover:scale-105 transform"
                >
                  <Mountain className="w-5 h-5 sm:w-6 sm:h-6 mr-2 sm:mr-3 group-hover:rotate-12 transition-transform" />
                  <span className="text-base sm:text-lg">{t('country.fields.exploreTreks')}</span>
                </Link>
                <Link
                  href={`#overview`}
                  className="group inline-flex items-center justify-center px-8 sm:px-10 py-4 sm:py-5 bg-white/15 backdrop-blur-xl text-white font-bold rounded-xl sm:rounded-2xl hover:bg-white/25 transition-all duration-300 border-2 border-white/30 shadow-[0_8px_32px_rgba(0,0,0,0.4)] hover:shadow-[0_12px_40px_rgba(0,0,0,0.5)] hover:scale-105 transform"
                >
                  <Info className="w-5 h-5 sm:w-6 sm:h-6 mr-2 sm:mr-3 group-hover:rotate-12 transition-transform" />
                  <span className="text-base sm:text-lg">Learn More</span>
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>
    </Suspense>
  );
}

