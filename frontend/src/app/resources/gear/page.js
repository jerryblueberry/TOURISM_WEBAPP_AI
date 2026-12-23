import CompactAppealingNavbar from '@/app/components/CompactAppealingNavbar';
import Footer from '@/app/components/Footer';
import GearRentalClient from './GearRentalClient';

export const metadata = {
  title: 'Gear Rental | Yatra Himalaya',
  description: 'Rent sleeping bags, down jackets, poles, boots and more from our Kathmandu office.',
};

const API = (process.env.API_URL || process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api').replace(/\/$/, '');

async function loadGear() {
  try {
    const res = await fetch(`${API}/rentals/gear`, { next: { revalidate: 60 } });
    if (!res.ok) return null;
    const data = await res.json();
    return data.items || [];
  } catch {
    return null; // client will retry
  }
}

export default async function GearRentalPage() {
  const initialItems = await loadGear();

  return (
    <>
      <CompactAppealingNavbar />
      <GearRentalClient initialItems={initialItems} />
      <Footer />
    </>
  );
}
