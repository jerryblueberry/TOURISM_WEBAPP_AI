"use client";
import { Headset, Compass } from 'lucide-react';
import { useTranslation } from '@/hooks/useTranslation';
import PlanTripCTA from '@/app/components/PlanTripCTA';

export default function HomeCTASection() {
  const { t } = useTranslation();

  return (
    <PlanTripCTA
      heading={t('home.cta.heading')}
      description={t('home.cta.description')}
      primaryLabel={t('home.cta.planAdventure')}
      whatsappLabel={t('home.cta.whatsappUs')}
      facts={[
        { icon: Headset, label: t('home.cta.trustIndicators.support247') },
        { icon: Compass, label: t('home.cta.trustIndicators.expertGuides') },
      ]}
    />
  );
}
