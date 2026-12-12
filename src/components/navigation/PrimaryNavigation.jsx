import { NavLink } from 'react-router-dom'
import { useTranslation } from 'react-i18next'

const routes = [
  ['/', 'nav.home'],
  ['/converter', 'nav.converter'],
  ['/exchange-rates', 'nav.rates'],
  ['/historical-rates', 'nav.historical'],
  ['/favorites', 'nav.favorites'],
  ['/history', 'nav.history'],
]

export default function PrimaryNavigation({ open, onNavigate }) {
  const { t } = useTranslation()
  return (
    <nav className={'primary-nav ' + (open ? 'nav-open' : '')} aria-label={t('nav.menu')}>
      {routes.map(([to, label]) => (
        <NavLink key={to} to={to} end={to === '/'} onClick={onNavigate}>
          {t(label)}
        </NavLink>
      ))}
    </nav>
  )
}
