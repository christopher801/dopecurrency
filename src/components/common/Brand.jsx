import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'

export default function Brand({ compact = false }) {
  const { t } = useTranslation()
  return (
    <Link className="brand" to="/" aria-label={'DopeCurrency · ' + t('nav.home')}>
      <img src="/logo.svg" alt="" width="34" height="34" />
      {!compact && <span className="brand-word">Dope<span>Currency</span></span>}
    </Link>
  )
}

