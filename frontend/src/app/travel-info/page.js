import { cookies } from 'next/headers';
import { apiGet, withMongoId, listFromResponse } from '@/lib/apiClient';
import { serializeForClient } from '@/lib/serialization';
import { getLanguageFromCookies } from '@/lib/translationHelpers';
import { generateMetadata as generateSEOMetadata } from '@/lib/seo';
import CompactAppealingNavbar from '@/app/components/CompactAppealingNavbar';
import Footer from '@/app/components/Footer';
import TravelInfoListClient from './TravelInfoListClient';

// Kept inline (not read from the translation JSON) so the server bundle never depends on it.
const META = {
  en: {
    listTitle: 'Travel Information & Guides',
    listDescription: 'Visa guides, trekking permits, health advice, packing lists and practical tips for your Himalayan journey.',
  },
  fr: {
    listTitle: 'Informations et guides de voyage',
    listDescription: "Guides de visa, permis de trekking, conseils de santé, listes d'équipement et astuces pratiques pour votre voyage dans l'Himalaya.",
  },
};

export async function generateMetadata() {
  const language = getLanguageFromCookies(await cookies());
  const meta = META[language] || META.en;
  return generateSEOMetadata({
    title: meta.listTitle,
    description: meta.listDescription,
    keywords: ['travel info', 'nepal visa', 'trekking permits', 'nepal travel tips', 'himalaya packing list'],
    url: '/travel-info',
    canonical: '/travel-info',
  });
}

export default async function TravelInfoListPage({ searchParams }) {
  const params = await searchParams;
  // Cards only: sections, FAQs and practical notes stay on the guide page.
  const res = await apiGet('/travel-info', { limit: 100, view: 'card' });
  const guides = withMongoId(listFromResponse(res));

  return (
    <>
      <CompactAppealingNavbar />
      <TravelInfoListClient
        guides={serializeForClient(guides)}
        activeCategory={typeof params?.category === 'string' ? params.category : ''}
      />
      <Footer />
    </>
  );
}
