import { ArrowRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'

export default function FeatureCard({ icon: Icon, title, description, to }) {
  const { t } = useTranslation()
  return (
    <Link className="feature-card" to={to}>
      <span className="feature-icon"><Icon size={19} /></span>
      <h3>{t(title)}</h3>
      <p>{t(description)}</p>
      <ArrowRight className="feature-arrow" size={16} />
    </Link>
  )
}
