import i18next, { type i18n, type Resource } from 'i18next';
import { initReactI18next } from 'react-i18next';

export const supportedLanguages = ['pt-BR'] as const;

export type SupportedLanguage = (typeof supportedLanguages)[number];

export async function createI18n(language: SupportedLanguage, resources: Resource): Promise<i18n> {
  const instance = i18next.createInstance();
  await instance.use(initReactI18next).init({
    lng: language,
    fallbackLng: 'pt-BR',
    supportedLngs: supportedLanguages,
    defaultNS: 'common',
    ns: Object.keys(resources['pt-BR'] ?? {}),
    resources,
    interpolation: { escapeValue: false },
  });
  return instance;
}
