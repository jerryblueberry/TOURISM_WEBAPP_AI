"use client";
import { useTranslation } from '@/hooks/useTranslation';

/**
 * Trek Weather Section Component
 * Displays weather and climate information
 * Uses translated content
 */
export default function TrekWeatherSection({ trek }) {
  // Use translated content
  const displayTrek = trek;
  const { t } = useTranslation();

  if (!displayTrek.content?.weather) {
    return null;
  }

  return (
    <section className="py-20 bg-gradient-to-br from-sky-50 to-blue-50">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-16">
          <h2 className="text-4xl md:text-5xl font-bold text-gray-900 mb-6">
            {t('trek.weather.weatherClimate')}
          </h2>
          <p className="text-xl text-gray-600 max-w-2xl mx-auto">
            {t('trek.weather.whatToExpect')}
          </p>
        </div>
        
        <div className="bg-white rounded-3xl p-8 shadow-lg border border-gray-100">
          <div className="prose prose-lg text-gray-700 max-w-none">
            <p className="text-lg leading-relaxed">{displayTrek.content.weather}</p>
          </div>
        </div>
      </div>
    </section>
  );
}

