import { useEffect, useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { writePreference } from '../services/storageService'
import { LanguageContext } from './languageStateContext'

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
