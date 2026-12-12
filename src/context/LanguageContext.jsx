import { createContext, useContext, useEffect, useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { writePreference } from '../services/storageService'

const LanguageContext = createContext(null)

export function LanguageProvider({ children }) {
  const { i18n } = useTranslation()
  const language = i18n.resolvedLanguage || 'en'
  useEffect(() => { document.documentElement.lang = language }, [language])
  const value = useMemo(() => ({
    language,
    locale: language === 'en' ? 'en-US' : language === 'es' ? 'es-DO' : 'fr-FR',
    setLanguage: (next) => {
      if (!['en', 'es', 'fr'].includes(next)) return
      i18n.changeLanguage(next)
      writePreference('language', next)
    },
  }), [i18n, language])
  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>
}

export function useLanguage() {
  const value = useContext(LanguageContext)
  if (!value) throw new Error('useLanguage must be used inside LanguageProvider')
  return value
}

