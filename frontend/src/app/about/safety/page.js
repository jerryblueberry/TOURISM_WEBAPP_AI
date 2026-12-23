import CompactAppealingNavbar from "@/app/components/CompactAppealingNavbar";
import Footer from "@/app/components/Footer";
import { generateMetadata as generateSEOMetadata, getKeywordsForContent } from '@/lib/seo';
import SafetyPageClient from "./SafetyPageClient";

export const metadata = generateSEOMetadata({
  title: 'Safety & Altitude Sickness Information - Yatra Himalaya',
  description: 'Comprehensive guide on altitude sickness, physical training for trekking, AMS, HAPE, and HACE. Essential safety information for high-altitude adventures.',
  keywords: getKeywordsForContent('home', [
    'altitude sickness',
    'AMS',
    'HAPE',
    'HACE',
    'trekking safety',
    'high altitude training',
    'mountain safety',
    'altitude sickness prevention',
    'trekking preparation',
  ]),
  url: '/about/safety',
  canonical: '/about/safety',
  type: 'website',
});

export default async function SafetyPage() {
  return (
    <>
      <CompactAppealingNavbar />
      <SafetyPageClient />
      <Footer />
    </>
  );
}

