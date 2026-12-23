"use client";
import { Star } from 'lucide-react';
import { useTranslation } from '@/hooks/useTranslation';

/**
 * Trek Testimonials Section Component
 * Displays customer testimonials and reviews
 * Uses translated content
 */
export default function TrekTestimonialsSection({ trek }) {
  // Use translated content
  const displayTrek = trek;
  const { t } = useTranslation();

  if (!displayTrek.content?.testimonials || displayTrek.content.testimonials.length === 0) {
    return null;
  }

  return (
    <section className="py-20 bg-gradient-to-br from-blue-50 to-indigo-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-16">
          <h2 className="text-4xl md:text-5xl font-bold text-gray-900 mb-6">
            {t('trek.testimonials.whatTrekkersSay')}
          </h2>
          <p className="text-xl text-gray-600 max-w-2xl mx-auto">
            {t('trek.testimonials.realExperiences')}
          </p>
        </div>
        
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
          {displayTrek.content.testimonials.map((testimonial, index) => (
            <div key={index} className="bg-white rounded-2xl p-8 shadow-lg border border-gray-100 hover:shadow-xl transition-all duration-300 transform hover:-translate-y-1">
              <div className="flex items-center mb-6">
                <div className="flex text-yellow-400">
                  {[...Array(5)].map((_, i) => (
                    <Star key={i} className="w-5 h-5 fill-current" />
                  ))}
                </div>
              </div>
              <blockquote className="text-gray-700 leading-relaxed mb-6">
                "{testimonial.review}"
              </blockquote>
              <div className="flex items-center">
                <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-blue-600 rounded-full flex items-center justify-center mr-4">
                  <span className="text-white font-bold text-lg">
                    {testimonial.name?.charAt(0) || 'A'}
                  </span>
                </div>
                <div>
                  <div className="font-semibold text-gray-900">{testimonial.name}</div>
                  <div className="text-sm text-gray-600">{testimonial.location}</div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

