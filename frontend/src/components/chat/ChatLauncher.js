'use client';

import Image from 'next/image';
import { X } from 'lucide-react';
import LOGO from '@/app/assets/brand/logo.webp';

function ChatMark({ className = '' }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true" fill="none">
      <path
        d="M5.2 6.4A3.4 3.4 0 0 1 8.6 3h6.8A3.4 3.4 0 0 1 18.8 6.4v5.1a3.4 3.4 0 0 1-3.4 3.4h-3.7L8.3 18c-.55.46-1.4.07-1.4-.64v-2.46A3.4 3.4 0 0 1 5.2 11.5V6.4Z"
        fill="currentColor"
      />
      <path
        d="M8.1 11.1 10.2 8.2l1.35 1.55 1.25-1.9 2.35 3.25"
        stroke="#0B1220"
        strokeWidth="1.35"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

const shell =
  'ml-auto flex shrink-0 items-center rounded-full text-white shadow-[0_10px_22px_-14px_rgba(11,18,32,0.55)] ring-1 ring-white/20 transition-[width,background-color,box-shadow,opacity] duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--yh-copper,#B85C38)] focus-visible:ring-offset-2 motion-reduce:transition-none';

/** Shared floating control for the public assistant, before and after the panel mounts. */
export default function ChatLauncher({ open = false, unread = false, className = '', ...props }) {
  if (open) {
    return (
      <button
        type="button"
        className={`${shell} h-12 w-12 justify-center bg-[color-mix(in_srgb,var(--yh-slate,#0B1220)_82%,transparent)] backdrop-blur-md hover:bg-[color:var(--yh-slate,#0B1220)] ${className}`}
        aria-label="Close chat"
        aria-expanded="true"
        {...props}
      >
        <X className="h-5 w-5" strokeWidth={2.2} />
      </button>
    );
  }

  const button = (
    <button
      type="button"
      className={`${shell} group relative h-12 w-12 justify-center overflow-hidden bg-[color-mix(in_srgb,var(--yh-slate,#0B1220)_72%,transparent)] backdrop-blur-md hover:bg-[color:var(--yh-slate,#0B1220)] hover:shadow-[0_14px_28px_-14px_rgba(11,18,32,0.7)] aria-busy:animate-pulse sm:hover:w-[9.75rem] sm:hover:justify-start sm:hover:gap-2 sm:hover:pl-1 sm:hover:pr-3 sm:focus-visible:w-[9.75rem] sm:focus-visible:justify-start sm:focus-visible:gap-2 sm:focus-visible:pl-1 sm:focus-visible:pr-3 ${className}`}
      aria-label={unread ? 'Open chat: our team replied' : 'Open trek assistant'}
      aria-expanded="false"
      {...props}
    >
      <span className="relative h-10 w-10 shrink-0 overflow-hidden rounded-full bg-white/95">
        <Image src={LOGO} alt="" width={40} height={40} className="h-full w-full object-contain p-0.5" />
      </span>
      <span aria-hidden="true" className="relative hidden w-0 min-w-0 overflow-hidden whitespace-nowrap text-left opacity-0 transition-opacity duration-200 group-hover:w-auto group-hover:opacity-100 group-focus-visible:w-auto group-focus-visible:opacity-100 motion-reduce:transition-none sm:block">
        <span className="block text-[12.5px] font-semibold leading-none tracking-tight">Ask a guide</span>
        <span className="mt-1 flex items-center gap-1 text-[10.5px] leading-none text-white/70">
          <ChatMark className="h-3 w-3 text-[color:var(--yh-copper,#B85C38)]" />
          Trek help
        </span>
      </span>
      <span className="absolute bottom-0.5 right-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-[color:var(--yh-copper,#B85C38)] text-white shadow-sm transition-opacity sm:group-hover:opacity-0 sm:group-focus-visible:opacity-0">
        <ChatMark className="h-2.5 w-2.5" />
      </span>
    </button>
  );
  if (!unread) return button;
  return (
    <span className="relative ml-auto block">
      {button}
      <span aria-hidden="true" className="pointer-events-none absolute -right-0.5 -top-0.5 h-3.5 w-3.5 rounded-full bg-red-600 ring-2 ring-white" />
    </span>
  );
}
