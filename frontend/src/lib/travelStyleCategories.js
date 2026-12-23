import {
  Mountain,
  Compass,
  Leaf,
  Users,
  Heart,
  Star,
  Sparkles,
  Camera,
  Globe,
  Shield,
  Award,
  Zap,
  TrendingUp,
  MapPin,
  BookOpen,
} from 'lucide-react';

/**
 * Travel style categories and icons, shared by the admin and the public site.
 * Keep `STYLE_CATEGORIES` and `STYLE_ICONS` in step with backend/src/modules/travelStyles/travelStyle.mapper.js.
 * Icon names must also exist in the public navbar's `iconMap`.
 */
export const STYLE_CATEGORIES = [
  { value: 'Adventure', label: 'Adventure', hint: 'Treks, peaks and expeditions' },
  { value: 'Cultural', label: 'Cultural', hint: 'Heritage, pilgrimage and local life' },
  { value: 'Comfort', label: 'Comfort', hint: 'Lodges, helicopters and easy travel' },
  { value: 'Nature', label: 'Nature', hint: 'Wildlife, parks and scenery' },
  { value: 'Family Adventure', label: 'Family adventure', hint: 'Trips that suit all ages' },
  { value: 'Specialty', label: 'Specialty', hint: 'Photography, wellness and niche trips' },
  { value: 'Premium', label: 'Premium', hint: 'Private and high-end journeys' },
  { value: 'Group', label: 'Group', hint: 'Fixed departures and group travel' },
  { value: 'Other', label: 'Other', hint: 'Anything that does not fit above' },
];

export const STYLE_CATEGORY_BY_VALUE = Object.fromEntries(STYLE_CATEGORIES.map((c) => [c.value, c]));
export const styleCategoryLabel = (value) => STYLE_CATEGORY_BY_VALUE[value]?.label || value || 'Other';

export const STYLE_ICON_COMPONENTS = {
  Mountain,
  Compass,
  Leaf,
  Users,
  Heart,
  Star,
  Sparkles,
  Camera,
  Globe,
  Shield,
  Award,
  Zap,
  TrendingUp,
  MapPin,
  BookOpen,
};
export const STYLE_ICONS = Object.keys(STYLE_ICON_COMPONENTS);
export const styleIcon = (name) => STYLE_ICON_COMPONENTS[name] || Star;

/**
 * Ready-made styles shown as "Suggested styles" on the list page. One click opens the add form with
 * the name, URL, category and a first description filled in. Slugs match the styles already seeded.
 */
export const STYLE_SUGGESTIONS = [
  { name: 'Trekking & Hiking', slug: 'trekking-hiking', category: 'Adventure', icon: 'Mountain', description: 'Multi-day mountain adventures on classic Himalayan trails.' },
  { name: 'Peak Climbing', slug: 'peak-climbing', category: 'Adventure', icon: 'TrendingUp', description: 'Technical mountain ascents with licensed guides.' },
  { name: 'Expedition', slug: 'expedition', category: 'Adventure', icon: 'Compass', description: 'Extended wilderness journeys into remote ranges.' },
  { name: 'Cultural Tours', slug: 'cultural-tours', category: 'Cultural', icon: 'Users', description: 'Immersive local experiences, temples and living culture.' },
  { name: 'Pilgrimage', slug: 'pilgrimage', category: 'Cultural', icon: 'BookOpen', description: 'Spiritual journeys to sacred sites of the Himalaya.' },
  { name: 'Photography Tours', slug: 'photography-tours', category: 'Specialty', icon: 'Camera', description: 'Capture the mountains, villages and light of Nepal.' },
  { name: 'Luxury & Comfort', slug: 'luxury-comfort', category: 'Comfort', icon: 'Heart', description: 'Premium lodges and well-paced itineraries.' },
  { name: 'Helicopter Tours', slug: 'helicopter-tours', category: 'Comfort', icon: 'Sparkles', description: 'Aerial views of the highest mountains on Earth.' },
  { name: 'Wildlife & Nature', slug: 'wildlife-nature', category: 'Nature', icon: 'Leaf', description: 'National parks, jungle safaris and birdlife.' },
  { name: 'Family Adventures', slug: 'family-adventures', category: 'Family Adventure', icon: 'Heart', description: 'Adventures planned for travellers of every age.' },
  { name: 'Family Treks', slug: 'family-treks', category: 'Family Adventure', icon: 'Users', description: 'Kid-friendly mountain walks at a gentle pace.' },
  { name: 'Custom Tours', slug: 'custom-tours', category: 'Other', icon: 'Star', description: 'Tailor-made trips built around your plans.' },
  { name: 'Special Packages', slug: 'special-packages', category: 'Other', icon: 'Award', description: 'Unique packages for special occasions.' },
];
