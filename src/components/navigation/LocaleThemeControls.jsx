import { Download, Moon, Sun } from 'lucide-react'
import { useTranslation } from 'react-i18next'

export default function LocaleThemeControls({
  language, setLanguage, theme, setTheme, isDark, installPrompt, onInstall,
}) {
  const { t } = useTranslation()
  return (
    <div className="header-actions">
      {installPrompt && (
        <button className="icon-action install-action" type="button" onClick={onInstall} title={t('settings.install')}>
          <Download size={17} /><span>{t('settings.install')}</span>
        </button>
      )}
      <label className="sr-only" htmlFor="language-choice">{t('nav.language')}</label>
      <select className="header-select language-choice" id="language-choice" value={language} onChange={(event) => setLanguage(event.target.value)} aria-label={t('nav.language')}>
        <option value="en">EN</option>
        <option value="es">ES</option>
        <option value="fr">FR</option>
      </select>
      <label className="sr-only" htmlFor="theme-choice">{t('nav.theme')}</label>
      <select className="header-select theme-choice" id="theme-choice" value={theme} onChange={(event) => setTheme(event.target.value)} aria-label={t('nav.theme')}>
        <option value="system">{t('nav.system')}</option>
        <option value="light">{t('nav.light')}</option>
        <option value="dark">{t('nav.dark')}</option>
      </select>
      <span className="theme-symbol" aria-hidden="true">{isDark ? <Moon size={16} /> : <Sun size={16} />}</span>
    </div>
  )
}
