'use client';

import { createContext, useContext } from 'react';

/**
 * Language mode for multilingual admin forms.
 *
 * Wrap a form in <FormLangProvider value="en|fr">. Shared inputs (SmartFormFields) then:
 *  - "en": hide translation fields (name starts with `translations.` or label ends with "(French)")
 *  - "fr": show only translation fields, with the "(French)" suffix removed from labels
 * Without a provider (value null) every field renders normally, so other forms are unaffected.
 */
const LangContext = createContext(null);

export const FormLangProvider = LangContext.Provider;

export function useFormLang() {
  return useContext(LangContext);
}

export function isTranslationField({ name, label } = {}) {
  return (
    String(name || '').startsWith('translations.') ||
    /\((French|FR)\)\s*$/i.test(String(label || ''))
  );
}

/** Decide visibility + display label for a field in the current language mode. */
export function resolveLang(lang, field) {
  const label = field?.label;
  if (!lang) return { hidden: false, label };
  const translation = isTranslationField(field);
  const hidden = lang === 'en' ? translation : !translation;
  const clean = typeof label === 'string' ? label.replace(/\s*\((French|FR)\)\s*$/i, '') : label;
  return { hidden, label: lang === 'en' ? label : clean };
}

/** Render children only in the given language mode (always when there is no provider). */
export function LangOnly({ only, children }) {
  const lang = useFormLang();
  if (lang && lang !== only) return null;
  return children;
}
