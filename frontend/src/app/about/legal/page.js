import CompactAppealingNavbar from "@/app/components/CompactAppealingNavbar";
import Footer from "@/app/components/Footer";
import { generateMetadata as generateSEOMetadata, getKeywordsForContent } from '@/lib/seo';
import LegalDocumentsPageClient from "./LegalDocumentsPageClient";

export const metadata = generateSEOMetadata({
  title: "Legal Documents & Compliance - Yatra Himalaya",
  description:
    "Review the official legal documents of Yatra Himalaya Adventure. Transparent policies, verified licenses and certified registrations for dependable adventures.",
  keywords: getKeywordsForContent('home', [
    "legal documents",
    "company registration",
    "tourism license",
    "compliance",
    "Yatra Himalaya",
    "Nepal tourism license",
  ]),
  url: '/about/legal',
  canonical: '/about/legal',
  type: 'website',
});

export default async function LegalDocumentsPage() {
  return (
    <>
      <CompactAppealingNavbar />
      <LegalDocumentsPageClient />
      <Footer />
    </>
  );
}


