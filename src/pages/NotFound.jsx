import { ArrowLeft, SearchX } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { usePageMeta } from '../components/common/PageMeta'

export default function NotFound() {
  const { t } = useTranslation()
  usePageMeta(t('notFound.title'), t('notFound.description'), '/not-found')
  return (
    <section className="not-found-page">
      <span className="not-found-icon"><SearchX size={28} /></span>
      <span className="eyebrow">404</span>
      <h1>{t('notFound.title')}</h1>
      <p>{t('notFound.description')}</p>
      <Link className="button button-primary" to="/"><ArrowLeft size={16} />{t('notFound.home')}</Link>
    </section>
  )
}

