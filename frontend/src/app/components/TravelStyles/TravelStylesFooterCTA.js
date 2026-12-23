"use client";
import { Headset, Compass } from 'lucide-react';
import { useTranslation } from '@/hooks/useTranslation';
import PlanTripCTA from '@/app/components/PlanTripCTA';

export default function TravelStylesFooterCTA() {
  const { t } = useTranslation();

  return (
    <PlanTripCTA
      heading={t('travelStyle.cta.heading')}
      description={t('travelStyle.cta.description')}
      primaryLabel={t('travelStyle.cta.planAdventure')}
      whatsappLabel={t('travelStyle.cta.whatsappUs')}
      facts={[
        { icon: Headset, label: t('travelStyle.cta.trustIndicators.support247') },
        { icon: Compass, label: t('travelStyle.cta.trustIndicators.expertGuides') },
      ]}
    />
  );
}
