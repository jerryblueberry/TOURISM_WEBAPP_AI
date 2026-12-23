import {
  Info,
  FileText,
  Shield,
  Heart,
  Cloud,
  Package,
  DollarSign,
  Phone,
  Plane,
  Home,
  Utensils,
  Users,
  AlertCircle,
  HandHeart,
  BriefcaseMedical,
  Backpack,
  Compass,
  Siren,
} from 'lucide-react';

/**
 * Single list of travel-info categories shared by the admin and the public pages.
 * `value` must match TRAVEL_CATEGORIES in backend/src/modules/travelInfo/travelInfo.mapper.js.
 * `label` is the English name; the public site looks up `travelInfo.categories.<value>` for French.
 */
export const TRAVEL_INFO_CATEGORIES = [
  { value: 'visa', label: 'Visa', icon: FileText, tone: 'bg-blue-100 text-blue-800' },
  { value: 'permits', label: 'Permits', icon: Shield, tone: 'bg-purple-100 text-purple-800' },
  { value: 'health', label: 'Health', icon: Heart, tone: 'bg-red-100 text-red-800' },
  { value: 'safety', label: 'Safety', icon: Siren, tone: 'bg-orange-100 text-orange-800' },
  { value: 'weather', label: 'Weather', icon: Cloud, tone: 'bg-cyan-100 text-cyan-800' },
  { value: 'packing', label: 'Packing', icon: Backpack, tone: 'bg-green-100 text-green-800' },
  { value: 'currency', label: 'Currency & money', icon: DollarSign, tone: 'bg-yellow-100 text-yellow-800' },
  { value: 'communication', label: 'Communication', icon: Phone, tone: 'bg-indigo-100 text-indigo-800' },
  { value: 'transportation', label: 'Transportation', icon: Plane, tone: 'bg-pink-100 text-pink-800' },
  { value: 'accommodation', label: 'Accommodation', icon: Home, tone: 'bg-teal-100 text-teal-800' },
  { value: 'food', label: 'Food & drink', icon: Utensils, tone: 'bg-rose-100 text-rose-800' },
  { value: 'culture', label: 'Culture', icon: Users, tone: 'bg-amber-100 text-amber-800' },
  { value: 'etiquette', label: 'Etiquette', icon: HandHeart, tone: 'bg-violet-100 text-violet-800' },
  { value: 'emergency', label: 'Emergency', icon: AlertCircle, tone: 'bg-red-100 text-red-800' },
  { value: 'insurance', label: 'Insurance', icon: BriefcaseMedical, tone: 'bg-emerald-100 text-emerald-800' },
  { value: 'equipment', label: 'Equipment', icon: Package, tone: 'bg-slate-100 text-slate-800' },
  { value: 'guides', label: 'Guides & porters', icon: Compass, tone: 'bg-sky-100 text-sky-800' },
  { value: 'general', label: 'General', icon: Info, tone: 'bg-gray-100 text-gray-800' },
];

export const TRAVEL_INFO_CATEGORY_BY_VALUE = Object.fromEntries(TRAVEL_INFO_CATEGORIES.map((c) => [c.value, c]));

export const categoryInfo = (value) => TRAVEL_INFO_CATEGORY_BY_VALUE[value] || TRAVEL_INFO_CATEGORY_BY_VALUE.general;
