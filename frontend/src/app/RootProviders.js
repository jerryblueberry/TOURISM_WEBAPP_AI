import { cookies } from 'next/headers';
import { NavigationProvider } from './contexts/NavigationContext';
import { LanguageProvider } from './contexts/LanguageContext';
import { getLanguageFromCookies } from '@/lib/translationHelpers';
import RealtimeUpdateListener from '@/components/RealtimeUpdateListener';
import ThemePreviewBanner from '@/components/ThemePreviewBanner';
import { THEME_PREVIEW_COOKIE } from '@/lib/themePreview';
import { buildThemeCss, resolveTheme } from '@tourism/shared';
import { getCompanySettings } from '@/lib/company';
import { getFooterData } from '@/lib/footerData';
import { FooterProvider } from './contexts/FooterContext';
import { Toaster } from 'react-hot-toast';
import ChatWidget from '@/components/chat/ChatWidget';
import PublicChrome from './components/PublicChrome';

/** Cookie, theme, and footer work lives here so the root layout can stream the navbar and loader first. */
export default async function RootProviders({ children }) {
  const [company, footerData, cookieStore] = await Promise.all([
    getCompanySettings(),
    getFooterData(),
    cookies(),
  ]);

  const initialLanguage = getLanguageFromCookies(cookieStore);
  const frMessages = initialLanguage === 'fr' ? (await import('@/lib/translations/fr.json')).default : null;

  const [previewPalette, previewFonts] = (cookieStore.get(THEME_PREVIEW_COOKIE)?.value || '').split('.');
  const preview = previewPalette ? { paletteId: previewPalette, fontPairId: previewFonts } : null;
  const previewing = preview ? resolveTheme(preview) : null;
  const activeTheme = preview || company?.branding?.theme;
  const themeCss = buildThemeCss(activeTheme);

  return (
    <>
      {themeCss ? <style id="brand-theme" dangerouslySetInnerHTML={{ __html: themeCss }} /> : null}
      <LanguageProvider initialLanguage={initialLanguage} frMessages={frMessages}>
        <NavigationProvider>
          <RealtimeUpdateListener />
          {previewing && <ThemePreviewBanner paletteName={previewing.palette.name} fontName={previewing.fonts.name} />}
          <Toaster position="top-right" />
          <FooterProvider data={footerData}>
            <PublicChrome>{children}</PublicChrome>
          </FooterProvider>
          <ChatWidget />
        </NavigationProvider>
      </LanguageProvider>
    </>
  );
}
