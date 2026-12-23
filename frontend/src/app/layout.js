import { Figtree, Libre_Baskerville, Inter, Poppins, Cormorant_Garamond } from "next/font/google";
import "./globals.css";
import "../styles/tenant-tokens.css";
import "../styles/public-tokens.css";
import { Suspense } from "react";
import { cookies } from "next/headers";
import { NavigationProvider } from "./contexts/NavigationContext";
import { LanguageProvider } from "./contexts/LanguageContext";
import { generateOrganizationSchema, generateWebsiteSchema } from "@/lib/seo";
import { getLanguageFromCookies } from "@/lib/translationHelpers";
import GoogleAnalytics from "./components/GoogleAnalytics";
import { Analytics } from "@vercel/analytics/next"
import { SpeedInsights } from "@vercel/speed-insights/next"
import RealtimeUpdateListener from "@/components/RealtimeUpdateListener";
import ThemePreviewBanner from "@/components/ThemePreviewBanner";
import { THEME_PREVIEW_COOKIE } from "@/lib/themePreview";
import { buildThemeCss, resolveTheme } from "@tourism/shared";
import { getCompanySettings } from "@/lib/company";
import { getFooterData } from "@/lib/footerData";
import { FooterProvider } from "./contexts/FooterContext";
import { Toaster } from "react-hot-toast";
import ChatWidget from "@/components/chat/ChatWidget";
import RouteProgress from "@/components/RouteProgress";
import ScrollToTop from "@/components/ScrollToTop";

const figtree = Figtree({
  variable: "--font-figtree",
  subsets: ["latin"],
  display: "swap",
  // Not preloaded: which pair is used depends on Admin > Theme
  preload: false,
  weight: ["400", "500", "600", "700"],
  adjustFontFallback: true,
  fallback: ["system-ui", "arial"],
});

const libreBaskerville = Libre_Baskerville({
  variable: "--font-libre-baskerville",
  subsets: ["latin"],
  display: "swap",
  // Not preloaded: which pair is used depends on Admin > Theme
  preload: false,
  weight: ["400", "700"],
  adjustFontFallback: true,
  fallback: ["Georgia", "serif"],
});

/* Legacy font vars kept for admin / older surfaces */
const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
  preload: false,
  weight: ["400", "600", "700"],
  adjustFontFallback: true,
  fallback: ['system-ui', 'arial'],
});

const poppins = Poppins({
  variable: "--font-poppins",
  subsets: ["latin"],
  display: "swap",
  preload: false,
  weight: ["400", "600", "700"],
  adjustFontFallback: true,
  fallback: ['system-ui', 'arial'],
});

const cormorantGaramond = Cormorant_Garamond({
  variable: "--font-cormorant",
  subsets: ["latin", "cyrillic"],
  display: "swap",
  preload: false,
  weight: ["400", "600", "700"],
  adjustFontFallback: true,
  fallback: ['Garamond', 'Georgia', 'serif'],
});

// Every page reads the language and theme cookies, so render on request. Without this, a build that
// cannot reach the API (Docker) marks some pages static and they return a 500 when opened.
export const dynamic = 'force-dynamic';

export const metadata = {
  metadataBase: new URL('https://www.yatrahimalaya.com'),
  title: {
    default: "Trekking Nepal | Yatra Himalaya - Best Trekking Company",
    template: "%s | Yatra Himalaya"
  },
  description: "Yatra Himalaya - Your trusted partner for trekking in Nepal and the Himalayas. Expert guides, premium trekking experiences in Everest, Annapurna, Langtang. Book your Himalayan adventure today!",
  keywords: [
    "trekking nepal",
    "himalaya trekking",
    "yatra himalaya",
    "nepal trekking",
    "everest trek",
    "annapurna trek",
    "himalayan trekking",
    "trekking company nepal",
    "nepal adventure travel",
    "himalaya travel",
    "trek nepal",
    "nepal trek",
    "himalayan adventure",
    "trekking guide nepal",
    "best trekking nepal",
    "nepal trekking tours",
    "himalaya trek",
    "trekking in nepal",
    "nepal hiking",
    "himalayan expeditions",
    "langtang trek",
    "manaslu trek",
    "mustang trek",
    "dolpa trek",
    "trekking packages nepal",
    "nepal travel",
    "himalaya travel agency",
    "trekking agency nepal"
  ],
  authors: [{ name: "Yatra Himalaya" }],
  creator: "Yatra Himalaya",
  publisher: "Yatra Himalaya",
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
  openGraph: {
    type: 'website',
    locale: 'en_US',
    url: 'https://www.yatrahimalaya.com',
    siteName: 'Yatra Himalaya',
    title: 'Trekking Nepal | Yatra Himalaya - Leader of Himalayas',
    description: 'Yatra Himalaya - Your trusted partner for trekking in Nepal and the Himalayas. Expert guides, premium trekking experiences, and unforgettable adventures in Everest, Annapurna, Langtang, and more.',
    images: [
      {
        url: 'https://res.cloudinary.com/dgsphdhns/image/upload/w_1200,h_630,c_fill,q_auto,f_auto/v1762009430/u6k2kpz73rub2jknqgwn.jpg',
        width: 1200,
        height: 630,
        alt: 'Yatra Himalaya - Trekking Nepal and Himalayas',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Trekking Nepal | Yatra Himalaya - Leader of Himalayas',
    description: 'Yatra Himalaya - Your trusted partner for trekking in Nepal and the Himalayas. Expert guides, premium trekking experiences.',
    images: ['https://res.cloudinary.com/dgsphdhns/image/upload/w_1200,h_630,c_fill,q_auto,f_auto/v1762009430/u6k2kpz73rub2jknqgwn.jpg'],
    creator: '@yatrahimalaya',
  },
  alternates: {
    canonical: 'https://www.yatrahimalaya.com',
    languages: {
      'en': 'https://www.yatrahimalaya.com',
      'fr': 'https://www.yatrahimalaya.com/fr',
    },
  },
  icons: {
    icon: [
      { url: '/favicon.ico', sizes: 'any' }, // Primary favicon for Google Search
      { url: '/icon-192x192.png', sizes: '192x192', type: 'image/png' }, // Google prefers 48x48+ for search results
      { url: '/icon-32x32.png', sizes: '32x32', type: 'image/png' },
      { url: '/icon-16x16.png', sizes: '16x16', type: 'image/png' },
      { url: '/icon-512x512.png', sizes: '512x512', type: 'image/png' },
    ],
    shortcut: '/favicon.ico',
    apple: [
      { url: '/apple-touch-icon.png', sizes: '180x180', type: 'image/png' },
    ],
  },
  manifest: '/manifest.json',
  verification: {
    google: 'Sy1mdtNG1bWH0631-b5s3nfCAsVFmd6snPtTxENfD0I',
    // yandex: 'your-yandex-verification-code',
    // bing: 'your-bing-verification-code',
  },
  category: 'Travel & Tourism',
};

export default async function RootLayout({ children }) {
  const organizationSchema = generateOrganizationSchema();
  const websiteSchema = generateWebsiteSchema();
  const [company, footerData] = await Promise.all([getCompanySettings(), getFooterData()]);
  
  // Get language from cookies to prevent hydration mismatch
  const cookieStore = await cookies();
  const initialLanguage = getLanguageFromCookies(cookieStore);
  const frMessages = initialLanguage === 'fr' ? (await import('@/lib/translations/fr.json')).default : null;

  // Website theme (Admin > Theme). An admin can try a palette on the real site first via a cookie in their own browser.
  const [previewPalette, previewFonts] = (cookieStore.get(THEME_PREVIEW_COOKIE)?.value || '').split('.');
  const preview = previewPalette ? { paletteId: previewPalette, fontPairId: previewFonts } : null;
  const previewing = preview ? resolveTheme(preview) : null;
  const activeTheme = preview || company?.branding?.theme;
  const themeCss = buildThemeCss(activeTheme);
  const themeColor = themeCss ? resolveTheme(activeTheme).palette.colors.slate : '#0B1220';

  return (
    <html lang={initialLanguage}>
      <head>
        {/* Preconnect to external domains for faster loading */}
        <link rel="preconnect" href="https://res.cloudinary.com" crossOrigin="anonymous" />
        <link rel="dns-prefetch" href="https://res.cloudinary.com" />
        <link rel="preconnect" href="https://www.googletagmanager.com" crossOrigin="anonymous" />
        
        {/* Favicon and App Icons - Comprehensive setup for all devices and search engines */}
        {/* Primary favicon - Google requires this at root for search results */}
        {/* Google Search Results: favicon.ico must be accessible at root domain */}
        <link rel="icon" href="/favicon.ico" sizes="any" />
        <link rel="icon" href="/favicon.ico" type="image/x-icon" />
        {/* PNG icons for modern browsers and Google Search (48x48+ recommended) */}
        <link rel="icon" href="/icon-192x192.png" sizes="192x192" type="image/png" />
        <link rel="icon" href="/icon-32x32.png" sizes="32x32" type="image/png" />
        <link rel="icon" href="/icon-16x16.png" sizes="16x16" type="image/png" />
        {/* Apple devices */}
        <link rel="apple-touch-icon" href="/apple-touch-icon.png" sizes="180x180" />
        {/* PWA Manifest */}
        <link rel="manifest" href="/manifest.json" />
        {/* Theme colors */}
        <meta name="theme-color" content={themeColor} />
        <meta name="msapplication-TileColor" content={themeColor} />
        {themeCss && <style id="brand-theme" dangerouslySetInnerHTML={{ __html: themeCss }} />}
        <meta name="msapplication-TileImage" content="/icon-192x192.png" />
        
        {/* Google Search Console Verification */}
        <meta name="google-site-verification" content="Sy1mdtNG1bWH0631-b5s3nfCAsVFmd6snPtTxENfD0I" />
        
        {/* Global Structured Data - Organization & Website Schema - Non-blocking */}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(organizationSchema, null, 0),
          }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(websiteSchema, null, 0),
          }}
        />
      </head>
      <body
        className={`${figtree.variable} ${libreBaskerville.variable} ${inter.variable} ${poppins.variable} ${cormorantGaramond.variable} yh-public antialiased`}
      >
        {/*
          THESIS: First viewport is Yatra Himalaya as brand + one trek CTA over a full-bleed Himalayan photograph — not a card grid or dashboard.
          OWN-WORLD: Alpine slate night (#0B1220) → glacier mist (#DCE6EF); accent copper (#B85C38); Libre Baskerville brand + Figtree UI.
          STORY: Trust a Nepal specialist; start exploring Destinations or a featured trek.
          FIRST VIEWPORT: Edge-to-edge hero; brand largest; one headline; one sentence; Explore Destinations + View Treks.
          FORM: Full-bleed photographic hero; single-purpose sections; cards only as trek/destination click targets.
          FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
        */}
        {/* Defer analytics to improve FCP - Load after page is interactive */}
        <Suspense fallback={null}>
          <GoogleAnalytics />
        </Suspense>
        
        {/* Vercel Analytics - Load after FCP */}
        <Suspense fallback={null}>
          <Analytics />
        </Suspense>
        
        {/* Vercel Speed Insights - Load after FCP */}
        <Suspense fallback={null}>
          <SpeedInsights />
        </Suspense>
        
        {/* Route-change progress bar (public + admin) */}
        <Suspense fallback={null}>
          <RouteProgress />
        </Suspense>

        {/* Every public page opens at the top */}
        <Suspense fallback={null}>
          <ScrollToTop />
        </Suspense>

        <LanguageProvider initialLanguage={initialLanguage} frMessages={frMessages}>
          <NavigationProvider>
            {/* Real-time Update Listener - Automatically refreshes content when data changes */}
            <RealtimeUpdateListener />
            {previewing && <ThemePreviewBanner paletteName={previewing.palette.name} fontName={previewing.fonts.name} />}
            {/* Toast Notifications */}
            <Toaster position="top-right" />
            <FooterProvider data={footerData}>{children}</FooterProvider>
            <ChatWidget />
          </NavigationProvider>
        </LanguageProvider>
      </body>
    </html>
  );
}
