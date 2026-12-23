"use client";
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useLanguage } from '@/app/contexts/LanguageContext';

/** For pages sent in one language only: asks the server for the other one when the visitor switches. */
export default function RefreshOnLanguageChange({ language: pageLanguage }) {
  const router = useRouter();
  const { language } = useLanguage();

  useEffect(() => {
    if (language !== pageLanguage) router.refresh();
  }, [language, pageLanguage, router]);

  return null;
}
