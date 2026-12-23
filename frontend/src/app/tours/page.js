import CompactAppealingNavbar from '@/app/components/CompactAppealingNavbar';
import Footer from '@/app/components/Footer';
import HomeCTASection from '@/app/components/Home/HomeCTASection';
import HomeFeaturedTours from '@/app/components/Home/HomeFeaturedTours';
import { getCachedTours } from '@/lib/cache';
import { toTourCards } from '@/lib/homeCards';
import { generateMetadata as seo } from '@/lib/seo';

export const revalidate = 300;

export const metadata = seo({
  title: 'Tours in Nepal and Bhutan | Yatra Himalaya',
  description: 'Culture, wildlife and city tours in Nepal and Bhutan, led by local guides from our Kathmandu office.',
  url: '/tours',
});

export default async function ToursPage() {
  const tours = await getCachedTours();
  return (
    <>
      <CompactAppealingNavbar />
      <main className="min-h-[50vh] bg-white">
        <HomeFeaturedTours full tours={toTourCards(tours)} />
      </main>
      <HomeCTASection />
      <Footer />
    </>
  );
}
