"use client";
import CompactAppealingNavbar from '@/app/components/CompactAppealingNavbar';
import Footer from '@/app/components/Footer';
import { useTranslatedContent } from '@/hooks/useTranslatedContent';
import { useTranslation } from '@/hooks/useTranslation';
import { useLanguage } from '@/app/contexts/LanguageContext';

// Import section components
import TrekHeroSection from './components/TrekHeroSection';
import TrekQuickFacts from './components/TrekQuickFacts';
import TrekContentSections from './components/TrekContentSections';
import TrekSidebar from './components/TrekSidebar';
import RelatedTreksSection from './components/RelatedTreksSection';
import TrekFAQSection from './components/TrekFAQSection';
import TrekTestimonialsSection from './components/TrekTestimonialsSection';
import TrekSafetyEquipmentSection from './components/TrekSafetyEquipmentSection';
import TrekWeatherSection from './components/TrekWeatherSection';
import TrekFooterCTA from './components/TrekFooterCTA';
import InquiryForm from '@/components/InquiryForm';
import StickyCtaBar from '@/components/StickyCtaBar';

export default function TrekPageClient({
  trek,
  country,
  region,
  relatedTreks,
  trekGallery,
  resolvedParams
}) {
  // Use real-time translation hook - reacts to language changes
  const { language } = useLanguage();
  const translatedTrek = useTranslatedContent(trek, 'trek');
  const translatedCountry = useTranslatedContent(country, 'country');
  const translatedRegion = useTranslatedContent(region, 'region');
  const { t } = useTranslation(); // UI text translations

  // Use translated trek throughout the component
  const displayTrek = translatedTrek;
  const displayCountry = translatedCountry;
  const displayRegion = translatedRegion;

  // Difficulty colors mapping
  const difficultyColors = {
    'Easy': 'bg-green-500 text-white border-green-500',
    'Moderate': 'bg-yellow-500 text-white border-yellow-500',
    'Hard': 'bg-orange-500 text-white border-orange-500',
    'Expert': 'bg-red-500 text-white border-red-500'
  };

  return (
    <>
      <CompactAppealingNavbar />
      
      {/* Hero Section */}
      <TrekHeroSection
        trek={displayTrek}
        country={displayCountry}
        region={displayRegion}
        resolvedParams={resolvedParams}
        difficultyColors={difficultyColors}
      />

      {/* Quick Facts Section */}
      <TrekQuickFacts trek={displayTrek} />

      {/* Main Content Area */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
        <div className="grid lg:grid-cols-3 gap-16">
          {/* Main Content Sections */}
          <TrekContentSections trek={displayTrek} trekGallery={trekGallery} />

          {/* Sidebar */}
          <div className="lg:col-span-1 space-y-8">
            <InquiryForm
              trekId={displayTrek.id || displayTrek._id}
              whatsappNumber={
                displayTrek.meta?.whatsapp ||
                displayTrek.content?.whatsapp ||
                process.env.NEXT_PUBLIC_WHATSAPP ||
                '9779851087925'
              }
            />
            <TrekSidebar trek={displayTrek} region={displayRegion} />
          </div>
        </div>
      </div>

      {/* Related Treks Section */}
      <RelatedTreksSection
        relatedTreks={relatedTreks}
        resolvedParams={resolvedParams}
        trek={displayTrek}
        difficultyColors={difficultyColors}
      />

      {/* FAQ Section */}
      <TrekFAQSection trek={displayTrek} />

      {/* Testimonials Section */}
      <TrekTestimonialsSection trek={displayTrek} />

      {/* Safety & Equipment Section */}
      <TrekSafetyEquipmentSection trek={displayTrek} />

      {/* Weather Section */}
      <TrekWeatherSection trek={displayTrek} />

      {/* Footer CTA */}
      <TrekFooterCTA trek={displayTrek} />

      <StickyCtaBar
        whatsappNumber={
          displayTrek.meta?.whatsapp ||
          displayTrek.content?.whatsapp ||
          process.env.NEXT_PUBLIC_WHATSAPP ||
          '9779851087925'
        }
        onInquiryClick={() => {
          document.getElementById('book-now')?.scrollIntoView({ behavior: 'smooth' });
        }}
      />

      {/* Structured Data for SEO */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(displayTrek.meta?.structuredData || {
            "@context": "https://schema.org",
            "@type": "TouristTrip",
            "name": displayTrek.title,
            "description": displayTrek.description,
            "duration": `P${displayTrek.duration}D`,
            "offers": displayTrek.pricing?.priceFrom ? {
              "@type": "Offer",
              "price": displayTrek.pricing.priceFrom,
              "priceCurrency": displayTrek.pricing.currency || "USD",
              "availability": "https://schema.org/InStock"
            } : undefined,
            "itinerary": displayTrek.itinerary?.map(day => ({
              "@type": "Action",
              "name": day.title,
              "description": day.description
            })),
            "provider": {
              "@type": "TravelAgency",
              "name": "Yatra Himalaya",
              "url": "https://www.yatrahimalaya.com"
            }
          })
        }}
      />
      
      {/* Footer */}
      <Footer />
    </>
  );
}

