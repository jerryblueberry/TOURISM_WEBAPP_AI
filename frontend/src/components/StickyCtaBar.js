'use client';

import { useTranslation } from '@/hooks/useTranslation';

export default function StickyCtaBar({ whatsappNumber, onInquiryClick, inquiryLabel }) {
  const { t } = useTranslation();
  if (!whatsappNumber && !onInquiryClick) return null;
  return (
    <div className="yh-sticky-cta fixed inset-x-0 bottom-0 z-40 border-t border-[var(--yh-line)] bg-white/95 backdrop-blur md:hidden">
      <div className="mx-auto flex max-w-lg gap-2 p-3">
        {onInquiryClick && (
          <button
            type="button"
            onClick={onInquiryClick}
            className="flex-1 rounded-lg bg-[var(--yh-slate)] py-3 text-sm font-semibold text-white"
          >
            {inquiryLabel || t('trek.ui.ctaInquiry')}
          </button>
        )}
        {whatsappNumber && (
          <a
            href={`https://wa.me/${whatsappNumber.replace(/[^\d]/g, '')}`}
            className="flex-1 rounded-lg bg-emerald-600 py-3 text-center text-sm font-semibold text-white"
          >
            WhatsApp
          </a>
        )}
      </div>
    </div>
  );
}
