"use client";
import { Headset, Compass } from 'lucide-react';
import { useTranslation } from '@/hooks/useTranslation';
import PlanTripCTA from '@/app/components/PlanTripCTA';

export default function TreksFooterCTA() {
  const { t } = useTranslation();

  return (
    <PlanTripCTA
      heading={t('trek.cta.heading')}
      description={t('trek.cta.description')}
      primaryLabel={t('trek.cta.planAdventure')}
      whatsappLabel={t('trek.cta.whatsappUs')}
      facts={[
        { icon: Headset, label: t('trek.cta.trustIndicators.support247') },
        { icon: Compass, label: t('trek.cta.trustIndicators.expertGuides') },
      ]}
    />
  );
}
