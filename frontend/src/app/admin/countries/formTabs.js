import { Globe, Camera, Map, Users, Zap, Landmark, Shield, Mountain, FileText, Star, Link as LinkIcon, Settings } from 'lucide-react';

/** Tabs shared by the Add and Edit country forms (order = display order). */
export const COUNTRY_TABS = [
  { id: 'basic', label: 'Basics', icon: Globe },
  { id: 'gallery', label: 'Gallery', icon: Camera },
  { id: 'geographic', label: 'Geography', icon: Map },
  { id: 'travel', label: 'Travel', icon: Users },
  { id: 'climate', label: 'Climate', icon: Zap },
  { id: 'culture', label: 'Culture', icon: Landmark },
  { id: 'safety', label: 'Safety', icon: Shield },
  { id: 'trekking', label: 'Trekking', icon: Mountain },
  { id: 'content', label: 'Content', icon: FileText },
  { id: 'seo', label: 'SEO', icon: Star },
  { id: 'external', label: 'Links', icon: LinkIcon },
  { id: 'admin', label: 'Status', icon: Settings },
];

export const COUNTRY_TAB_INFO = {
  basic: 'Name, URL, code, descriptions and the hero image. Name and code are required.',
  gallery: 'Photographs on the country page. The large photo at the top is set under Basics.',
  geographic: 'Capital, size, coordinates, topography and neighbours.',
  travel: 'Currency, time zone, languages, visas and vaccinations.',
  climate: 'General climate, best months and seasons.',
  culture: 'Religion, people, food, traditions and etiquette.',
  safety: 'Safety level, health risks, medical facilities and emergency numbers.',
  trekking: 'Difficulty, guides, insurance, permits and equipment.',
  content: 'Long-form copy, highlights, attractions and FAQs.',
  seo: 'Search title, description, keywords and tags.',
  external: 'Official and reference websites.',
  admin: 'Publishing status, priority, visibility and featured flag.',
};
