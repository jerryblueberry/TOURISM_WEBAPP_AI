'use client';

export default function StickyCtaBar({ whatsappNumber, onInquiryClick }) {
  if (!whatsappNumber && !onInquiryClick) return null;
  return (
    <div className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white/95 backdrop-blur md:hidden">
      <div className="mx-auto flex max-w-lg gap-2 p-3">
        {onInquiryClick && (
          <button
            type="button"
            onClick={onInquiryClick}
            className="flex-1 rounded-lg bg-slate-900 py-3 text-sm font-semibold text-white"
          >
            Check availability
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
