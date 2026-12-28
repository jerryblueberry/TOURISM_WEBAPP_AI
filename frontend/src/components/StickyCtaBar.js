'use client';

import { ArrowRight } from 'lucide-react';
import { useTranslation } from '@/hooks/useTranslation';
import { WhatsAppIcon } from '@/app/components/BrandIcons';

const focus =
  'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--yh-copper)]';

export default function StickyCtaBar({ whatsappNumber, onInquiryClick, inquiryLabel }) {
  const { t } = useTranslation();
  if (!whatsappNumber && !onInquiryClick) return null;
  return (
    <div className="yh-sticky-cta pointer-events-none fixed inset-x-0 bottom-0 z-40 px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-2 md:hidden">
      <div className="pointer-events-auto mx-auto flex max-w-lg items-stretch gap-1.5 rounded-2xl border border-[var(--yh-line)] bg-white/95 p-1.5 shadow-[0_8px_30px_rgb(11_18_32_/_0.14),0_1px_3px_rgb(11_18_32_/_0.06)] backdrop-blur-md">
        {onInquiryClick && (
          <button
            type="button"
            onClick={onInquiryClick}
            className={`group flex min-h-12 min-w-0 flex-1 items-center justify-center gap-2 rounded-xl bg-[var(--yh-copper-deep)] px-3 py-2 text-center text-sm font-semibold leading-tight text-white transition-colors duration-200 hover:bg-[var(--yh-slate)] active:bg-[var(--yh-slate)] motion-reduce:transition-none ${focus}`}
          >
            <span>{inquiryLabel || t('trek.ui.ctaInquiry')}</span>
            <ArrowRight className="h-4 w-4 shrink-0 max-[359px]:hidden" strokeWidth={1.75} aria-hidden="true" />
          </button>
        )}
        {whatsappNumber && (
          <a
            href={`https://wa.me/${whatsappNumber.replace(/[^\d]/g, '')}`}
            className={`flex min-h-12 min-w-0 ${onInquiryClick ? 'shrink-0' : 'flex-1'} items-center justify-center gap-2 rounded-xl px-4 max-[359px]:px-2.5 py-2 text-center text-sm font-semibold leading-tight text-[var(--yh-ink)] transition-colors duration-200 hover:bg-[var(--yh-snow)] active:bg-[var(--yh-mist)] motion-reduce:transition-none ${focus}`}
          >
            <WhatsAppIcon className="h-[18px] w-[18px] shrink-0 text-[#168a4a]" />
            <span>WhatsApp</span>
          </a>
        )}
      </div>
    </div>
  );
}
