import CompactAppealingNavbar from "@/app/components/CompactAppealingNavbar";
import Footer from "@/app/components/Footer";
import { generateMetadata as generateSEOMetadata, getKeywordsForContent } from '@/lib/seo';
import TeamPageClient from "./TeamPageClient";

export const metadata = generateSEOMetadata({
  title: "Meet Our Team - Yatra Himalaya",
  description:
    "Discover the experienced leadership behind Yatra Himalaya Adventure. Meet the managers and guides who craft premium Himalayan expeditions.",
  keywords: getKeywordsForContent('home', [
    "Yatra Himalaya team",
    "trekking experts",
    "Sherpa guides",
    "Himalayan tour managers",
    "Nepal trekking guides",
  ]),
  url: '/about/team',
  canonical: '/about/team',
  type: 'website',
});

export default async function TeamPage() {
  return (
    <>
      <CompactAppealingNavbar />
      <TeamPageClient />
      <Footer />
    </>
  );
}


