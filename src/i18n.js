import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'
import en from './locales/en.json'
import es from './locales/es.json'
import fr from './locales/fr.json'
import { readPreference } from './services/storageService'

i18n.use(initReactI18next).init({
  resources: { en: { translation: en }, es: { translation: es }, fr: { translation: fr } },
  lng: readPreference('language', 'en'),
  fallbackLng: 'en',
  supportedLngs: ['en', 'es', 'fr'],
  interpolation: { escapeValue: false },
  returnNull: false,
})

export default i18n

