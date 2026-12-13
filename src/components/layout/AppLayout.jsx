import { useEffect, useState } from 'react'
import { Link, Outlet } from 'react-router-dom'
import { Menu, X, WifiOff } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useTheme } from '../../context/useTheme'
import { useLanguage } from '../../context/useLanguage'
import Brand from '../common/Brand'
import PrimaryNavigation from '../navigation/PrimaryNavigation'
import LocaleThemeControls from '../navigation/LocaleThemeControls'
import UpdatePrompt from '../modals/UpdatePrompt'
import { primaryProviderUrl } from '../../services/api/primaryProvider'
import { fallbackProviderUrl } from '../../services/api/fallbackProvider'

export default function AppLayout() {
  const { t } = useTranslation()
  const { theme, setTheme, isDark } = useTheme()
  const { language, setLanguage } = useLanguage()
  const [menuOpen, setMenuOpen] = useState(false)
  const [offline, setOffline] = useState(!navigator.onLine)
  const [installPrompt, setInstallPrompt] = useState(null)
  const [updateWorker, setUpdateWorker] = useState(null)
  const [notice, setNotice] = useState('')

  useEffect(() => {
    const online = () => { setOffline(false); setNotice(t('common.online')) }
    const offlineEvent = () => { setOffline(true); setNotice(t('common.offline')) }
    const install = (event) => { event.preventDefault(); setInstallPrompt(event) }
    const update = (event) => setUpdateWorker(() => event.detail?.update || null)
    window.addEventListener('online', online)
    window.addEventListener('offline', offlineEvent)
    window.addEventListener('beforeinstallprompt', install)
    window.addEventListener('dope-pwa-update', update)
    return () => {
      window.removeEventListener('online', online)
      window.removeEventListener('offline', offlineEvent)
      window.removeEventListener('beforeinstallprompt', install)
      window.removeEventListener('dope-pwa-update', update)
    }
  }, [t])

  useEffect(() => {
    if (!notice) return
    const timeout = setTimeout(() => setNotice(''), 3500)
    return () => clearTimeout(timeout)
  }, [notice])

  async function installApp() {
    if (!installPrompt) return
    await installPrompt.prompt()
    await installPrompt.userChoice
    setInstallPrompt(null)
  }

  async function applyUpdate() {
    if (updateWorker) await updateWorker(true)
    setUpdateWorker(null)
  }

  return (
    <div className="app-shell">
      {offline && <div className="offline-banner" role="status"><WifiOff size={15} />{t('common.offline')}</div>}
      <header className="site-header">
        <div className="header-inner">
          <Brand />
          <PrimaryNavigation open={menuOpen} onNavigate={() => setMenuOpen(false)} />
          <div className="header-actions-wrap">
            <LocaleThemeControls
              language={language}
              setLanguage={setLanguage}
              theme={theme}
              setTheme={setTheme}
              isDark={isDark}
              installPrompt={installPrompt}
              onInstall={installApp}
            />
            <button className="menu-toggle" type="button" onClick={() => setMenuOpen((value) => !value)} aria-label={t('nav.menu')} aria-expanded={menuOpen}>
              {menuOpen ? <X size={21} /> : <Menu size={21} />}
            </button>
          </div>
        </div>
      </header>
      <main id="main-content" className="main-content">
        <Outlet />
      </main>
      <footer className="site-footer">
        <div className="footer-inner">
          <div className="footer-brand">
            <Brand compact />
            <span>{t('footer.tagline')}</span>
          </div>
          <nav className="footer-links" aria-label={t('footer.linksLabel')}>
            <Link to="/about">{t('footer.about')}</Link>
            <Link to="/privacy-policy">{t('footer.privacy')}</Link>
            <Link to="/terms">{t('footer.terms')}</Link>
            <Link to="/disclaimer">{t('footer.disclaimer')}</Link>
            <Link to="/contact">{t('footer.contact')}</Link>
          </nav>
          <div className="footer-meta">
            <p>{t('footer.reference')}</p>
            <p>
              <a href={primaryProviderUrl} target="_blank" rel="noreferrer">Frankfurter</a>
              <span aria-hidden="true"> · </span>
              <a href={fallbackProviderUrl} target="_blank" rel="noreferrer">{t('footer.rateCredit')}</a>
            </p>
            <small>{t('footer.copyright', { year: new Date().getFullYear() })}</small>
          </div>
        </div>
      </footer>
      {(notice || updateWorker) && (
        <div className="toast-region" role="status" aria-live="polite">
          {updateWorker ? (
            <UpdatePrompt onUpdate={applyUpdate} />
          ) : <div className="toast">{notice}</div>}
        </div>
      )}
    </div>
  )
}

