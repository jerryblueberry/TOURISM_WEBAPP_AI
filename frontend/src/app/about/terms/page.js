import CompactAppealingNavbar from "@/app/components/CompactAppealingNavbar";
import Footer from "@/app/components/Footer";
import { generateMetadata as generateSEOMetadata, getKeywordsForContent } from '@/lib/seo';
import TermsPageClient from "./TermsPageClient";

export const metadata = generateSEOMetadata({
  title: "Formalities & General Conditions - Yatra Himalaya",
  description:
    "Reservation, payment, cancellation, refund and confidentiality policies for Yatra Himalaya. Review our formalities and general booking conditions.",
  keywords: getKeywordsForContent('home', [
    "terms and conditions",
    "reservation policy",
    "cancellation policy",
    "refund policy",
    "Yatra Himalaya formalities",
    "booking conditions",
  ]),
  url: '/about/terms',
  canonical: '/about/terms',
  type: 'website',
});

export default async function TermsPage() {
  return (
    <>
      <CompactAppealingNavbar />
      <TermsPageClient />
      <Footer />
    </>
  );
}


