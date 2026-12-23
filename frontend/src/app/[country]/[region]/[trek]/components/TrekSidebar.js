"use client";
import Link from 'next/link';
import { 
  ArrowRight, 
  CheckCircle, 
  MessageCircle, 
  Shield, 
  Award, 
  Clock, 
  Mountain, 
  Navigation, 
  Users, 
  Sun, 
  Phone, 
  Mail
} from 'lucide-react';
import ItineraryPDFDownload from '@/app/components/ItineraryPDFDownload';
import { useTranslation } from '@/hooks/useTranslation';

/**
 * Trek Sidebar Component
 * Displays booking card, trek facts, and contact information
 * Uses translated content throughout
 */
export default function TrekSidebar({ trek, region }) {
  // Use translated content
  const displayTrek = trek;
  const displayRegion = region;
  const { t } = useTranslation();

  return (
    <div className="lg:col-span-1">
      <div className="sticky top-24 space-y-8">
        {/* Premium Booking Card */}
        <div id="book-now" className="bg-gradient-to-br from-white via-blue-50/30 to-white border-2 border-blue-100 rounded-3xl p-8 shadow-2xl hover:shadow-blue-100/50 transition-shadow duration-300">
          <div className="text-center mb-6">
            <h3 className="text-2xl font-bold text-gray-900 mb-2">{t('trek.sidebar.bookThisTrek')}</h3>
            <p className="text-gray-600">{t('trek.sidebar.startAdventure')}</p>
          </div>

          <div className="space-y-4">
            <Link
              href="/contact"
              className="group w-full bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white py-4 px-6 rounded-2xl font-bold text-center block transition-all duration-300 shadow-lg hover:shadow-xl transform hover:scale-105 hover:-translate-y-0.5"
            >
              <span className="flex items-center justify-center">
                {t('trek.sidebar.getQuoteBook')}
                <ArrowRight className="w-5 h-5 ml-2 group-hover:translate-x-1 transition-transform" />
              </span>
            </Link>
            
            <a
              href="https://wa.me/9779851087925"
              target="_blank"
              rel="noopener noreferrer"
              className="group w-full border-2 border-green-600 text-green-600 hover:bg-green-50 py-4 px-6 rounded-2xl font-semibold text-center block transition-all duration-300 hover:shadow-md"
            >
              <span className="flex items-center justify-center">
                <MessageCircle className="w-5 h-5 mr-2" />
                {t('trek.sidebar.whatsappInquiry')}
              </span>
            </a>
            
            <ItineraryPDFDownload trek={displayTrek} />
          </div>

          {/* Trust Indicators */}
          <div className="mt-8 pt-6 border-t border-gray-200">
            <div className="flex items-center justify-center space-x-4 text-sm text-gray-600">
              <div className="flex items-center">
                <Shield className="w-4 h-4 mr-1 text-green-500" />
                {t('trek.sidebar.secureBooking')}
              </div>
              <div className="flex items-center">
                <Award className="w-4 h-4 mr-1 text-blue-500" />
                {t('trek.sidebar.trustIndicators.expertGuides')}
              </div>
            </div>
          </div>
        </div>

        {/* Enhanced Trek Facts */}
        <div className="bg-white border border-gray-200 rounded-3xl p-8 shadow-lg">
          <h3 className="text-2xl font-bold text-gray-900 mb-6 text-center">{t('trek.sidebar.trekFacts')}</h3>
          <div className="space-y-4">
            <div className="flex items-center justify-between p-4 bg-gray-50 rounded-2xl">
              <div className="flex items-center">
                <Clock className="w-5 h-5 text-blue-500 mr-3" />
                <span className="text-gray-600 font-medium">{t('trek.sidebar.duration')}</span>
              </div>
              <span className="font-bold text-gray-900">{displayTrek.duration} {t('trek.sidebar.days')}</span>
            </div>
            
            <div className="flex items-center justify-between p-4 bg-gray-50 rounded-2xl">
              <div className="flex items-center">
                <Mountain className="w-5 h-5 text-orange-500 mr-3" />
                <span className="text-gray-600 font-medium">{t('trek.quickFacts.difficulty')}</span>
              </div>
              <span className="font-bold text-gray-900">{displayTrek.difficulty}</span>
            </div>
            
            {displayTrek.maxAltitude && (
              <div className="flex items-center justify-between p-4 bg-gray-50 rounded-2xl">
                <div className="flex items-center">
                  <Navigation className="w-5 h-5 text-purple-500 mr-3" />
                  <span className="text-gray-600 font-medium">{t('trek.quickFacts.maxAltitude')}</span>
                </div>
                <span className="font-bold text-gray-900">{displayTrek.maxAltitude.toLocaleString()}m</span>
              </div>
            )}
            
            {displayTrek.groupSize && (
              <div className="flex items-center justify-between p-4 bg-gray-50 rounded-2xl">
                <div className="flex items-center">
                  <Users className="w-5 h-5 text-green-500 mr-3" />
                  <span className="text-gray-600 font-medium">{t('trek.quickFacts.groupSize')}</span>
                </div>
                <span className="font-bold text-gray-900">{displayTrek.groupSize.min}-{displayTrek.groupSize.max} {t('trek.sidebar.people')}</span>
              </div>
            )}
            
            {displayTrek.bestSeason && (
              <div className="flex items-center justify-between p-4 bg-gray-50 rounded-2xl">
                <div className="flex items-center">
                  <Sun className="w-5 h-5 text-yellow-500 mr-3" />
                  <span className="text-gray-600 font-medium">{t('trek.quickFacts.bestSeason')}</span>
                </div>
                <span className="font-bold text-gray-900 text-right">{displayTrek.bestSeason.join(', ')}</span>
              </div>
            )}
            
            {displayTrek.totalDistance && (
              <div className="flex items-center justify-between p-4 bg-gray-50 rounded-2xl">
                <div className="flex items-center">
                  <Navigation className="w-5 h-5 text-indigo-500 mr-3" />
                  <span className="text-gray-600 font-medium">{t('trek.sidebar.totalDistance')}</span>
                </div>
                <span className="font-bold text-gray-900">{displayTrek.totalDistance} {t('trek.sidebar.km')}</span>
              </div>
            )}
            
            {displayTrek.averageWalkingHours && (
              <div className="flex items-center justify-between p-4 bg-gray-50 rounded-2xl">
                <div className="flex items-center">
                  <Clock className="w-5 h-5 text-blue-500 mr-3" />
                  <span className="text-gray-600 font-medium">{t('trek.sidebar.dailyWalking')}</span>
                </div>
                <span className="font-bold text-gray-900">{displayTrek.averageWalkingHours} {t('trek.sidebar.hours')}</span>
              </div>
            )}
            
            {displayTrek.fitnessLevel && (
              <div className="flex items-center justify-between p-4 bg-gray-50 rounded-2xl">
                <div className="flex items-center">
                  <Users className="w-5 h-5 text-green-500 mr-3" />
                  <span className="text-gray-600 font-medium">{t('trek.sidebar.fitnessLevel')}</span>
                </div>
                <span className="font-bold text-gray-900 capitalize">{displayTrek.fitnessLevel}</span>
              </div>
            )}
            
            {displayTrek.category && (
              <div className="flex items-center justify-between p-4 bg-gray-50 rounded-2xl">
                <div className="flex items-center">
                  <Award className="w-5 h-5 text-purple-500 mr-3" />
                  <span className="text-gray-600 font-medium">{t('trek.sidebar.category')}</span>
                </div>
                <span className="font-bold text-gray-900 capitalize">{displayTrek.category}</span>
              </div>
            )}
          </div>
        </div>

        {/* Contact Information */}
        <div className="bg-gradient-to-br from-blue-50 to-indigo-50 border border-blue-200 rounded-3xl p-8">
          <h3 className="text-xl font-bold text-gray-900 mb-6 text-center">{t('trek.sidebar.needHelp')}</h3>
          <div className="space-y-4">
            <a
              href="tel:+9779851087925"
              className="flex items-center p-4 bg-white rounded-2xl shadow-sm hover:shadow-md transition-shadow"
            >
              <Phone className="w-5 h-5 text-blue-500 mr-4" />
              <div className="font-medium text-gray-900">{t('trek.sidebar.callUs')}</div>
              <div className="text-sm text-gray-600">+977 9851134724</div>
            </a>
            
            <a
              href="mailto:info@yatraadventures.com"
              className="flex items-center p-4 bg-white rounded-2xl shadow-sm hover:shadow-md transition-shadow"
            >
              <Mail className="w-5 h-5 text-blue-500 mr-4" />
              <div>
                <div className="font-medium text-gray-900">{t('trek.sidebar.emailUs')}</div>
                <div className="text-sm text-gray-600">yatrahimalaya2008@gmail.com</div>
              </div>
            </a>
            
            <a
              href="https://wa.me/9779851087925"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center p-4 bg-white rounded-2xl shadow-sm hover:shadow-md transition-shadow"
            >
              <MessageCircle className="w-5 h-5 text-green-500 mr-4" />
              <div>
                <div className="font-medium text-gray-900">{t('trek.hero.whatsapp')}</div>
                <div className="text-sm text-gray-600">{t('trek.sidebar.quickResponse')}</div>
              </div>
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}

