/**
 * Enhanced Meta Tags Component
 * Optimizes meta titles and descriptions for better CTR
 */

export function generateEnhancedMetaTitle(baseTitle, includeBrand = true, maxLength = 60) {
  const brand = 'Yatra Himalaya';
  
  // Clean up title
  let title = baseTitle.trim().replace(/\s+/g, ' ');
  
  if (!includeBrand || title.includes(brand)) {
    if (title.length > maxLength) {
      // Truncate at word boundary
      const truncated = title.substring(0, maxLength);
      const lastSpace = truncated.lastIndexOf(' ');
      if (lastSpace > maxLength - 15) {
        return title.substring(0, lastSpace) + '...';
      }
      return truncated + '...';
    }
    return title;
  }
  
  const fullTitle = `${title} | ${brand}`;
  if (fullTitle.length > maxLength) {
    // Calculate available space for title part
    const availableSpace = maxLength - brand.length - 3; // 3 for " | "
    const truncated = title.substring(0, availableSpace);
    const lastSpace = truncated.lastIndexOf(' ');
    if (lastSpace > availableSpace - 15) {
      return `${title.substring(0, lastSpace)}... | ${brand}`;
    }
    return `${truncated}... | ${brand}`;
  }
  
  return fullTitle;
}

export function generateEnhancedMetaDescription(baseDescription, keywords = [], maxLength = 160) {
  if (!baseDescription) {
    return 'Experience the best trekking in Nepal with Yatra Himalaya. Expert guides, premium trekking packages, and unforgettable Himalayan adventures. Book your Nepal trekking adventure today!';
  }
  
  // Ensure description is optimal length (120-160 chars for best CTR)
  let description = baseDescription.trim();
  
  // Remove extra whitespace and normalize
  description = description.replace(/\s+/g, ' ').trim();
  
  // If too long, truncate at word boundary (not mid-word)
  if (description.length > maxLength) {
    // Find the last space before maxLength
    const truncated = description.substring(0, maxLength);
    const lastSpace = truncated.lastIndexOf(' ');
    if (lastSpace > maxLength - 20) { // Only if we're not too close to the end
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
    } else {
      // If CTA would make it too long, just ensure we're at least 120 chars
      const needed = 120 - description.length;
      if (needed > 0 && keywords.length > 0) {
        const keywordSuffix = ` ${keywords.slice(0, 1).join('')} trekking.`;
        if (description.length + keywordSuffix.length <= maxLength) {
          description = description + keywordSuffix;
        }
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
 * Generate compelling meta description with power words for better CTR
 */
export function generateCTROptimizedDescription(baseDescription, type = 'trek') {
  const powerWords = {
    trek: ['Discover', 'Experience', 'Explore', 'Journey', 'Adventure'],
    region: ['Explore', 'Discover', 'Uncover', 'Experience'],
    country: ['Discover', 'Explore', 'Experience', 'Journey'],
    tour: ['Experience', 'Discover', 'Enjoy', 'Explore'],
  };
  
  const words = powerWords[type] || powerWords.trek;
  const powerWord = words[Math.floor(Math.random() * words.length)];
  
  if (baseDescription && !baseDescription.startsWith(powerWord)) {
    return `${powerWord} ${baseDescription.charAt(0).toLowerCase() + baseDescription.slice(1)}`;
  }
  
  return baseDescription || generateEnhancedMetaDescription();
}

