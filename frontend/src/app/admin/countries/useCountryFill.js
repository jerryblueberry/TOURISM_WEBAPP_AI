'use client';

import { useEffect, useRef, useState } from 'react';
import toast from 'react-hot-toast';
import { csrfHeadersAsync } from '@/lib/csrf';
import { FillTabActions, TranslateActions } from '@/components/admin/ui';
import { applyFilledFields } from '@/components/admin/schemaForm/fillTab';
import { getAt, isBlank } from '@/components/admin/schemaForm/paths';

/** Tabs the editor can draft from the country name. Photos, links, and status stay manual. */
export const COUNTRY_FILL_TABS = [
  'basic',
  'geographic',
  'travel',
  'climate',
  'culture',
  'safety',
  'trekking',
  'content',
  'seo',
];

const TAB_PATHS = {
  basic: ['code', 'flag', 'shortDescription', 'description'],
  geographic: [
    'capital',
    'continent',
    'area',
    'population',
    'coordinates.lat',
    'coordinates.lng',
    'topography.highestPeak',
    'topography.highestElevation',
    'topography.lowestPoint',
    'topography.lowestElevation',
    'borders',
  ],
  travel: [
    'currency',
    'currencySymbol',
    'timezone',
    'callingCode',
    'internetTLD',
    'drivingSide',
    'language',
    'officialLanguages',
    'visaTypes',
    'vaccinations',
  ],
  climate: ['climate', 'bestMonths', 'seasons'],
  culture: [
    'religion',
    'ethnicGroups',
    'culture.food.cuisine',
    'culture.food.popularDishes',
    'culture.traditions',
    'culture.festivals',
    'culture.etiquette',
    'culture.dressCode',
  ],
  safety: ['safety.level', 'safety.medicalFacilities', 'safety.concerns', 'safety.healthRisks', 'safety.emergencyNumbers'],
  trekking: [
    'trekking.difficulty',
    'trekking.guides.certification',
    'trekking.permits',
    'trekking.equipment.essential',
    'trekking.equipment.recommended',
    'trekking.equipment.available',
  ],
  content: [
    'content.overview',
    'content.history',
    'content.geography',
    'content.wildlife',
    'content.adventure',
    'content.travelTips',
    'content.highlights',
    'content.attractions',
    'content.faqs',
  ],
  seo: ['meta.seoTitle', 'meta.seoDescription', 'meta.keywords', 'tags'],
};

function describeApiError(result, fallback) {
  if (!result) return fallback;
  const fields = result.details?.fields;
  if (fields && typeof fields === 'object') {
    const msgs = [...new Set(Object.values(fields))];
    if (msgs.length) return msgs.join('. ');
  }
  return result.error || fallback;
}

function textEmpty(value) {
  if (typeof value === 'boolean') return true;
  if (Array.isArray(value)) return value.every(textEmpty);
  if (value && typeof value === 'object') return Object.values(value).every(textEmpty);
  return isBlank(value);
}

/**
 * Per-tab AI draft for the country form. French keeps the translate buttons.
 * Fill writes empty fields. Replace overwrites the current tab after the editor confirms.
 */
export default function useCountryFill({
  formData,
  setFormData,
  countryId,
  isEdit = false,
  ready = true,
  lang,
  translation,
  missingCount,
}) {
  const baseline = useRef(null);
  const [fillBusy, setFillBusy] = useState(null);

  useEffect(() => {
    if (ready && formData && !baseline.current) baseline.current = formData;
  }, [ready, formData]);

  const fillTab = async (id, { overwrite = false } = {}) => {
    const name = String(formData?.name || '').trim();
    if (name.length < 2) {
      toast.error('Enter the country name first.');
      return;
    }
    setFillBusy(id);
    try {
      const res = await fetch('/api/countries/admin/fill-tab', {
        method: 'POST',
        credentials: 'include',
        headers: await csrfHeadersAsync({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({ name, tab: id, countryId: countryId || undefined }),
      });
      const result = await res.json().catch(() => ({}));
      if (!res.ok || !result.success) throw new Error(describeApiError(result, 'Could not draft this tab'));
      const paths = TAB_PATHS[id] || [];
      const textBlank = paths.every((path) => textEmpty(getAt(formData, path)));
      const applied = applyFilledFields(formData, result.fields, {
        overwrite,
        baseline: baseline.current,
        replaceDefaults: !isEdit,
        fillFlags: !overwrite && textBlank,
      });
      if (!applied.filled) {
        toast('Those fields already have text. Use Replace filled fields to draft them again.');
        return;
      }
      setFormData(applied.data);
      toast.success(`${applied.filled} field${applied.filled === 1 ? '' : 's'} drafted. Review them, then save.`);
    } catch (err) {
      toast.error(err.message || 'Could not draft this tab');
    } finally {
      setFillBusy(null);
    }
  };

  const tabActions = (id) => {
    if (lang === 'fr') {
      return (
        <TranslateActions
          busy={translation.busyTab === id || translation.busyTab === 'all'}
          missing={missingCount ? missingCount(id) : 0}
          onTranslate={() => translation.translateTab(id)}
          onOverwrite={() => translation.translateTab(id, { overwrite: true })}
        />
      );
    }
    if (lang === 'en' && COUNTRY_FILL_TABS.includes(id)) {
      return (
        <FillTabActions
          busy={fillBusy === id}
          source="country name"
          onFill={() => fillTab(id)}
          onReplace={() => fillTab(id, { overwrite: true })}
        />
      );
    }
    return null;
  };

  return { tabActions, fillBusy };
}
