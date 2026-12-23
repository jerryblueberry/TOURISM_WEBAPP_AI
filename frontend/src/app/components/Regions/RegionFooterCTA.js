"use client";
import { ShieldCheck, Headset } from 'lucide-react';
import { useTranslation } from '@/hooks/useTranslation';
import PlanTripCTA from '@/app/components/PlanTripCTA';

export default function RegionFooterCTA() {
  const { t } = useTranslation();

  return (
    <PlanTripCTA
      heading={t('region.cta.heading')}
      description={t('region.cta.description')}
      primaryLabel={t('region.cta.planAdventure')}
      whatsappLabel={t('region.cta.whatsappUs')}
      facts={[
        { icon: ShieldCheck, label: t('region.cta.secureBooking') },
        { icon: Headset, label: t('region.cta.support247') },
      ]}
    />
  );
}
