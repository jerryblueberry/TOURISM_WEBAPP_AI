import { DEFAULT_IMAGE } from '@/lib/seo';
import CompactAppealingNavbar from "@/app/components/CompactAppealingNavbar";
import Footer from "@/app/components/Footer";
import ContactPageClient from "./ContactPageClient";

export const metadata = {
  title: "Contact Us",
  description: "Get in touch with Yatra Himalaya Adventure. Contact us for trekking, tours, and adventure travel in Nepal and Bhutan.",
  keywords: "contact, Yatra Himalaya, Nepal travel, trekking, adventure tours",
  alternates: { canonical: "/contact" },
  openGraph: {
    title: "Contact Us | Yatra Himalaya Adventure",
    url: "/contact",
    images: [
      {
        url: DEFAULT_IMAGE,
        width: 1200,
        height: 630,
        alt: "Yatra Himalaya - Trekking Nepal and Himalayas",
      },
    ],
    description: "Get in touch with Yatra Himalaya Adventure. Contact us for trekking, tours, and adventure travel in Nepal and Bhutan.",
    type: "website",
  },
};

export default async function ContactPage() {
  return (
    <>
      <CompactAppealingNavbar />
      <ContactPageClient />
      <Footer />
    </>
  );
}

