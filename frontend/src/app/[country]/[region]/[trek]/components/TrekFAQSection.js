"use client";
import { ChevronDown } from 'lucide-react';
import { useTranslation } from '@/hooks/useTranslation';

/**
 * Trek FAQ Section Component
 * Displays frequently asked questions in an accordion format
 * Uses translated content
 */
export default function TrekFAQSection({ trek }) {
  // Use translated content
  const displayTrek = trek;
  const { t } = useTranslation();

  if (!displayTrek.content?.faq || displayTrek.content.faq.length === 0) {
    return null;
  }

  return (
    <section className="py-20 bg-white">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-16">
          <h2 className="text-4xl md:text-5xl font-bold text-gray-900 mb-6">
            {t('trek.faq.frequentlyAskedQuestions')}
          </h2>
          <p className="text-xl text-gray-600 max-w-2xl mx-auto">
            {t('trek.faq.everythingYouNeed')}
          </p>
        </div>
        
        <div className="space-y-6">
          {displayTrek.content.faq.map((faq, index) => (
            <div key={index} className="bg-white border border-gray-200 rounded-2xl shadow-sm hover:shadow-md transition-shadow duration-300">
              <details className="group">
                <summary className="flex items-center justify-between p-6 cursor-pointer list-none">
                  <h3 className="text-lg font-semibold text-gray-900 pr-8">{faq.question}</h3>
                  <ChevronDown className="w-5 h-5 text-gray-500 group-open:rotate-180 transition-transform duration-300 flex-shrink-0" />
                </summary>
                <div className="px-6 pb-6">
                  <p className="text-gray-700 leading-relaxed">{faq.answer}</p>
                </div>
              </details>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

