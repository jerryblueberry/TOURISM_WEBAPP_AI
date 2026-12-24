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
    description: "Get in touch with Yatra Himalaya Adventure. Contact us for trekking, tours, and adventure travel in Nepal and Bhutan.",
    type: "website",
  },
};

export default function ContactPage() {
  return (
    <>
      <CompactAppealingNavbar />
      <ContactPageClient />
      <Footer />
    </>
  );
}
