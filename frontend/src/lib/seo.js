/**
 * Comprehensive SEO Utilities for Yatra Himalaya
 * Optimized for ranking #1 for trekking company in Nepal
 */

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://www.yatrahimalaya.com';
const SITE_NAME = 'Yatra Himalaya';
const DEFAULT_IMAGE = 'https://res.cloudinary.com/dgsphdhns/image/upload/w_1200,h_630,c_fill,q_auto,f_auto/v1762009430/u6k2kpz73rub2jknqgwn.jpg';

/**
 * Core SEO Keywords for Yatra Himalaya
 */
export const SEO_KEYWORDS = {
  primary: [
    'trekking nepal',
    'nepal trekking',
    'himalaya trekking',
    'trekking company nepal',
    'best trekking nepal',
    'nepal trekking tours',
    'himalayan trekking',
    'trekking guide nepal',
    'nepal adventure travel',
    'himalaya travel',
    'trek nepal',
    'nepal trek',
    'himalayan adventure',
    'trekking in nepal',
    'nepal hiking',
    'himalayan expeditions',
    'trekking packages nepal',
    'nepal travel',
    'himalaya travel agency',
    'trekking agency nepal',
  ],
  regions: [
    'everest base camp trek',
    'annapurna circuit trek',
    'langtang valley trek',
    'manaslu circuit trek',
    'upper mustang trek',
    'dolpa trek',
    'kanchenjunga trek',
    'makalu trek',
  ],
  activities: [
    'trekking',
    'hiking',
    'expedition',
    'peak climbing',
    'mountain climbing',
    'adventure travel',
    'custom tours',
    'cultural tours',
  ],
  locations: [
    'nepal',
    'bhutan',
    'tibet',
    'himalayas',
    'mount everest',
    'annapurna',
    'langtang',
  ],
};

/**
 * Generate comprehensive metadata for pages
 */
export function generateMetadata({
  title,
  description,
  keywords = [],
  image = DEFAULT_IMAGE,
  url = '',
  type = 'website',
  publishedTime,
  modifiedTime,
  author = 'Yatra Himalaya',
  section,
  tags = [],
  noindex = false,
  canonical,
}) {
  // Ensure title is optimized (50-60 chars)
  const optimizedTitle = generateSEOTitle(title, true, 60);
  
  // Ensure description is optimized (120-160 chars)
  const optimizedDescription = generateSEODescription(description, keywords, 160);
  
  const fullUrl = url ? `${SITE_URL}${url}` : SITE_URL;
  const canonicalUrl = canonical ? `${SITE_URL}${canonical}` : fullUrl;
  
  // Combine keywords
  const allKeywords = [
    ...SEO_KEYWORDS.primary,
    ...keywords,
  ].filter((v, i, a) => a.indexOf(v) === i); // Remove duplicates

  const metadata = {
    // `absolute` skips the root layout's "%s | Yatra Himalaya" template: generateSEOTitle already
    // adds the brand, so without this the brand appeared twice in <title>.
    title: { absolute: optimizedTitle },
    description: optimizedDescription,
    keywords: allKeywords,
    authors: [{ name: author }],
    creator: author,
    publisher: SITE_NAME,
    metadataBase: new URL(SITE_URL),
    alternates: {
      canonical: canonicalUrl,
      languages: {
        'en': fullUrl,
        'fr': `${fullUrl}?lang=fr`,
      },
    },
    openGraph: {
      type,
      locale: 'en_US',
      url: fullUrl,
      siteName: SITE_NAME,
      title: optimizedTitle,
      description: optimizedDescription,
      images: [
        {
          url: image,
          width: 1200,
          height: 630,
          alt: title || `${SITE_NAME} - Trekking Nepal`,
        },
      ],
      ...(publishedTime && { publishedTime }),
      ...(modifiedTime && { modifiedTime }),
      ...(section && { section }),
      ...(tags.length > 0 && { tags }),
    },
    twitter: {
      card: 'summary_large_image',
      title: optimizedTitle,
      description: optimizedDescription,
      images: [image],
      creator: '@yatrahimalaya',
    },
    robots: {
      index: !noindex,
      follow: !noindex,
      googleBot: {
        index: !noindex,
        follow: !noindex,
        'max-video-preview': -1,
        'max-image-preview': 'large',
        'max-snippet': -1,
      },
    },
    category: 'Travel & Tourism',
  };

  return metadata;
}

/**
 * Generate Organization Structured Data (JSON-LD)
 */
export function generateOrganizationSchema() {
  return {
    '@context': 'https://schema.org',
    '@type': 'TravelAgency',
    '@id': `${SITE_URL}#organization`,
    name: SITE_NAME,
    alternateName: 'Yatra Himalaya Adventure',
    url: SITE_URL,
    logo: `${SITE_URL}/logo.png`,
    description: 'Leading trekking company in Nepal specializing in Himalayan adventures, expeditions, and custom tours.',
    address: {
      '@type': 'PostalAddress',
      streetAddress: 'Tarkeshwar-11 (Ananda Tole)',
      addressLocality: 'Kathmandu',
      addressRegion: 'Bagmati',
      postalCode: '44600',
      addressCountry: 'NP',
    },
    contactPoint: {
      '@type': 'ContactPoint',
      telephone: '+977-9851134724',
      contactType: 'Customer Service',
      areaServed: ['NP', 'BT', 'CN'],
      availableLanguage: ['en', 'fr', 'ne'],
    },
    sameAs: [
      // Add social media links when available
      // 'https://www.facebook.com/yatrahimalaya',
      // 'https://www.instagram.com/yatrahimalaya',
    ],
    // Removed aggregateRating from Organization schema to avoid conflicts
    // with Tour/Trek aggregateRating on the same page (Google allows only one per page)
    // Organization ratings can be added via separate Review schema if needed
    areaServed: {
      '@type': 'Country',
      name: ['Nepal', 'Bhutan', 'Tibet'],
    },
  };
}

/**
 * Generate Website Structured Data (JSON-LD)
 */
export function generateWebsiteSchema() {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    '@id': `${SITE_URL}#website`,
    url: SITE_URL,
    name: SITE_NAME,
    description: 'Best trekking company in Nepal - Expert guides, premium Himalayan adventures, and unforgettable trekking experiences.',
    publisher: {
      '@id': `${SITE_URL}#organization`,
    },
    inLanguage: ['en', 'fr'],
  };
}

/**
 * Generate Breadcrumb Structured Data (JSON-LD)
 */
export function generateBreadcrumbSchema(items) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.name,
      item: item.url ? `${SITE_URL}${item.url}` : undefined,
    })),
  };
}

/**
 * Generate Tour/Trek Structured Data (JSON-LD)
 */
export function generateTourSchema({
  name,
  description,
  image,
  url,
  duration,
  difficulty,
  location,
  price,
  rating,
  reviewCount,
  itinerary,
  includes,
  provider = SITE_NAME,
}) {
  return {
    '@context': 'https://schema.org',
    '@type': 'TouristTrip',
    name,
    description,
    image: image || DEFAULT_IMAGE,
    url: url ? `${SITE_URL}${url}` : SITE_URL,
    ...(duration && {
      duration: `P${duration}D`,
    }),
    ...(location && {
      location: {
        '@type': 'Place',
        name: location,
      },
    }),
    ...(price && {
      offers: {
        '@type': 'Offer',
        price: price,
        priceCurrency: 'USD',
        availability: 'https://schema.org/InStock',
        url: url ? `${SITE_URL}${url}` : SITE_URL,
      },
    }),
    ...(rating && {
      aggregateRating: {
        '@type': 'AggregateRating',
        ratingValue: rating,
        reviewCount: reviewCount || 0,
        bestRating: '5',
        worstRating: '1',
      },
    }),
    provider: {
      '@type': 'TravelAgency',
      name: provider,
      url: SITE_URL,
    },
    ...(itinerary && {
      itinerary: itinerary.map((item, index) => ({
        '@type': 'TouristDestination',
        name: item.name || item.title,
        description: item.description,
        position: index + 1,
      })),
    }),
    ...(includes && includes.length > 0 && {
      includesAttraction: includes.map(attraction => ({
        '@type': 'TouristAttraction',
        name: attraction,
      })),
    }),
  };
}

/**
 * Generate Place/Location Structured Data (JSON-LD)
 */
export function generatePlaceSchema({
  name,
  description,
  image,
  address,
  geo,
  url,
}) {
  return {
    '@context': 'https://schema.org',
    '@type': 'Place',
    name,
    description,
    ...(image && { image }),
    ...(address && {
      address: {
        '@type': 'PostalAddress',
        ...address,
      },
    }),
    ...(geo && {
      geo: {
        '@type': 'GeoCoordinates',
        latitude: geo.latitude,
        longitude: geo.longitude,
      },
    }),
    ...(url && { url: `${SITE_URL}${url}` }),
  };
}

/**
 * Generate FAQ Structured Data (JSON-LD)
 */
export function generateFAQSchema(faqs) {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqs.map(faq => ({
      '@type': 'Question',
      name: faq.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: faq.answer,
      },
    })),
  };
}

/**
 * Generate Article Structured Data (JSON-LD)
 */
export function generateArticleSchema({
  headline,
  description,
  image,
  datePublished,
  dateModified,
  author = SITE_NAME,
  url,
  section,
  tags = [],
}) {
  return {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline,
    description,
    image: image || DEFAULT_IMAGE,
    datePublished,
    dateModified: dateModified || datePublished,
    author: {
      '@type': 'Organization',
      name: author,
      url: SITE_URL,
    },
    publisher: {
      '@id': `${SITE_URL}#organization`,
    },
    ...(url && { url: `${SITE_URL}${url}` }),
    ...(section && { articleSection: section }),
    ...(tags.length > 0 && { keywords: tags.join(', ') }),
  };
}

/**
 * Generate CollectionPage Structured Data (JSON-LD)
 */
export function generateCollectionPageSchema({
  name,
  description,
  url,
  items = [],
}) {
  return {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name,
    description,
    url: url ? `${SITE_URL}${url}` : SITE_URL,
    ...(items.length > 0 && {
      mainEntity: {
        '@type': 'ItemList',
        numberOfItems: items.length,
        itemListElement: items.map((item, index) => ({
          '@type': 'ListItem',
          position: index + 1,
          item: {
            '@type': item.type || 'TouristTrip',
            name: item.name,
            url: item.url ? `${SITE_URL}${item.url}` : undefined,
          },
        })),
      },
    }),
  };
}

/**
 * Generate ImageObject Structured Data
 */
export function generateImageSchema({ url, caption, alt }) {
  return {
    '@context': 'https://schema.org',
    '@type': 'ImageObject',
    contentUrl: url,
    ...(caption && { caption }),
    ...(alt && { alternateName: alt }),
  };
}

/**
 * Combine multiple schemas into a single script tag
 */
export function combineSchemas(...schemas) {
  return schemas.filter(Boolean);
}

/**
 * Generate SEO-friendly title
 */
export function generateSEOTitle(baseTitle, includeBrand = true, maxLength = 60) {
  let title = baseTitle.trim().replace(/\s+/g, ' ');
  
  if (includeBrand && !title.includes('Yatra Himalaya')) {
    const brandSuffix = ` | ${SITE_NAME}`;
    const fullTitle = title + brandSuffix;
    
    if (fullTitle.length > maxLength) {
      // Calculate available space for title part
      const availableSpace = maxLength - brandSuffix.length - 3; // 3 for "..."
      if (availableSpace > 0) {
        const truncated = title.substring(0, availableSpace);
        const lastSpace = truncated.lastIndexOf(' ');
        if (lastSpace > availableSpace - 15) {
          return `${title.substring(0, lastSpace)}...${brandSuffix}`;
        }
        return `${truncated}...${brandSuffix}`;
      }
      return fullTitle.substring(0, maxLength - 3) + '...';
    }
    return fullTitle;
  }
  
  // If brand already included or not needed, just ensure length
  if (title.length > maxLength) {
    const truncated = title.substring(0, maxLength);
    const lastSpace = truncated.lastIndexOf(' ');
    if (lastSpace > maxLength - 15) {
      return title.substring(0, lastSpace) + '...';
    }
    return truncated + '...';
  }
  
  return title;
}

/**
 * Generate SEO-friendly description (120-160 characters optimal)
 */
export function generateSEODescription(baseDescription, keywords = [], maxLength = 160) {
  if (!baseDescription) {
    return `Experience the best trekking in Nepal with ${SITE_NAME}. Expert guides, premium trekking packages, and unforgettable Himalayan adventures. Book your Nepal trekking adventure today!`;
  }
  
  // Clean up description
  let description = baseDescription.trim().replace(/\s+/g, ' ');
  
  // If too long, truncate at word boundary
  if (description.length > maxLength) {
    const truncated = description.substring(0, maxLength);
    const lastSpace = truncated.lastIndexOf(' ');
    // Only use word boundary if we're not too close to the end
    if (lastSpace > maxLength - 20) {
      description = description.substring(0, lastSpace) + '...';
    } else {
      description = truncated + '...';
    }
  }
  
  // Ensure minimum length for SEO (120-160 is optimal)
  if (description.length < 120) {
    const cta = ' Book your Himalayan trekking adventure with Yatra Himalaya.';
    const newLength = description.length + cta.length;
    if (newLength <= maxLength) {
      description = description + cta;
    } else if (keywords.length > 0) {
      // Try adding just keywords if CTA is too long
      const keywordSuffix = ` ${keywords.slice(0, 1).join('')} trekking.`;
      if (description.length + keywordSuffix.length <= maxLength) {
        description = description + keywordSuffix;
      }
    }
  }
  
  // Final check - ensure it's within limits
  if (description.length > maxLength) {
    description = description.substring(0, maxLength - 3) + '...';
  }
  
  return description;
}

/**
 * Get keywords for specific content type
 */
export function getKeywordsForContent(type, additionalKeywords = []) {
  const baseKeywords = [...SEO_KEYWORDS.primary];
  
  switch (type) {
    case 'trek':
      return [...baseKeywords, ...SEO_KEYWORDS.regions, ...additionalKeywords];
    case 'region':
      return [...baseKeywords, ...SEO_KEYWORDS.regions, ...additionalKeywords];
    case 'country':
      return [...baseKeywords, ...SEO_KEYWORDS.locations, ...additionalKeywords];
    case 'tour':
      return [...baseKeywords, ...SEO_KEYWORDS.activities, ...additionalKeywords];
    default:
      return [...baseKeywords, ...additionalKeywords];
  }
}

