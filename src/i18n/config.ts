// Languages the site can show. A language goes live only when its text has been
// written AND verified: add its code to ENABLED_LOCALES to switch it on.
export const ALL_LOCALES = ['en', 'zh', 'ja', 'ko'] as const;
export type Locale = (typeof ALL_LOCALES)[number];

export const DEFAULT_LOCALE: Locale = 'en';
export const ENABLED_LOCALES: Locale[] = ['en'];

// Name of each language, written in that language.
export const LOCALE_LABELS: Record<Locale, string> = {
  en: 'English',
  zh: '简体中文',
  ja: '日本語',
  ko: '한국어',
};

// Value for the HTML lang attribute and for date formatting.
export const HTML_LANG: Record<Locale, string> = {
  en: 'en',
  zh: 'zh-Hans',
  ja: 'ja',
  ko: 'ko',
};

// Path of a language's page, including the site's base path (/ or /staging/).
export const localePath = (locale: Locale): string => {
  const base = import.meta.env.BASE_URL;
  return locale === DEFAULT_LOCALE ? base : `${base}${locale}/`;
};
