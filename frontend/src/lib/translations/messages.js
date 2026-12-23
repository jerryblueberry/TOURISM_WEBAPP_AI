import en from './en.json';

/**
 * Interface text by language. English is always available because it is also the fallback.
 * French is sent by the server to French visitors, or downloaded when someone switches language.
 */
export const messages = { en };

export async function loadMessages(language) {
  if (language === 'fr' && !messages.fr) messages.fr = (await import('./fr.json')).default;
}
