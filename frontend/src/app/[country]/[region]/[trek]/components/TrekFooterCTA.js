"use client";
import { ShieldCheck, Headset } from 'lucide-react';
import { useTranslation } from '@/hooks/useTranslation';
import PlanTripCTA from '@/app/components/PlanTripCTA';

export default function TrekFooterCTA({ trek }) {
  const { t } = useTranslation();

  return (
    <PlanTripCTA
      heading={t('trek.footer.readyForAdventure')}
      description={t('trek.footer.joinThousands', { trekTitle: trek.title })}
      primaryLabel={t('trek.footer.bookThisTrekNow')}
      whatsappLabel={t('trek.footer.whatsappInquiry')}
      facts={[
        { icon: ShieldCheck, label: t('trek.footer.secureBooking') },
        { icon: Headset, label: t('trek.footer.support247') },
      ]}
    />
  );
}
