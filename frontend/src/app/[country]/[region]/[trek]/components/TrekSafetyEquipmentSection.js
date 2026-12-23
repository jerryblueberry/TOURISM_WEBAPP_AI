"use client";
import { Shield, Award, CheckCircle } from 'lucide-react';
import { useTranslation } from '@/hooks/useTranslation';

/**
 * Trek Safety & Equipment Section Component
 * Displays safety guidelines and required equipment
 * Uses translated content
 */
export default function TrekSafetyEquipmentSection({ trek }) {
  // Use translated content
  const displayTrek = trek;
  const { t } = useTranslation();

  if (!displayTrek.content?.safety && !displayTrek.content?.equipment) {
    return null;
  }

  return (
    <section className="py-20 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-16">
          <h2 className="text-4xl md:text-5xl font-bold text-gray-900 mb-6">
            {t('trek.safetyEquipment.safetyEquipment')}
          </h2>
          <p className="text-xl text-gray-600 max-w-2xl mx-auto">
            {t('trek.safetyEquipment.everythingYouNeed')}
          </p>
        </div>
        
        <div className="grid lg:grid-cols-2 gap-12">
          {displayTrek.content?.safety && (
            <div className="bg-gradient-to-br from-red-50 to-orange-50 border border-red-200 rounded-3xl p-8">
              <div className="flex items-center mb-6">
                <div className="w-12 h-12 bg-gradient-to-br from-red-500 to-red-600 rounded-2xl flex items-center justify-center mr-4">
                  <Shield className="w-6 h-6 text-white" />
                </div>
                <h3 className="text-2xl font-bold text-gray-900">{t('trek.safetyEquipment.safetyGuidelines')}</h3>
              </div>
              <ul className="space-y-4">
                {displayTrek.content.safety.map((item, index) => (
                  <li key={index} className="flex items-start">
                    <div className="w-6 h-6 bg-red-100 rounded-full flex items-center justify-center mr-4 mt-0.5 flex-shrink-0">
                      <CheckCircle className="w-4 h-4 text-red-600" />
                    </div>
                    <span className="text-gray-700 leading-relaxed">{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
          
          {displayTrek.content?.equipment && (
            <div className="bg-gradient-to-br from-blue-50 to-indigo-50 border border-blue-200 rounded-3xl p-8">
              <div className="flex items-center mb-6">
                <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-blue-600 rounded-2xl flex items-center justify-center mr-4">
                  <Award className="w-6 h-6 text-white" />
                </div>
                <h3 className="text-2xl font-bold text-gray-900">{t('trek.safetyEquipment.requiredEquipment')}</h3>
              </div>
              <ul className="space-y-4">
                {displayTrek.content.equipment.map((item, index) => (
                  <li key={index} className="flex items-start">
                    <div className="w-6 h-6 bg-blue-100 rounded-full flex items-center justify-center mr-4 mt-0.5 flex-shrink-0">
                      <CheckCircle className="w-4 h-4 text-blue-600" />
                    </div>
                    <span className="text-gray-700 leading-relaxed">{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

