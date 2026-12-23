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
        url: "https://res.cloudinary.com/dgsphdhns/image/upload/w_1200,h_630,c_fill,q_auto,f_auto/v1762009430/u6k2kpz73rub2jknqgwn.jpg",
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

