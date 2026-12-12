import { useTranslation } from 'react-i18next'
import { usePageMeta } from '../components/common/PageMeta'
import PageHeading from '../components/common/PageHeading'

export default function Terms() {
  const { t } = useTranslation()
  usePageMeta(t('legal.termsTitle'), t('legal.termsIntro'), '/terms')
  const sections = [
    ['legal.termsUseTitle', 'legal.termsUse'],
    ['legal.termsAvailabilityTitle', 'legal.termsAvailability'],
    ['legal.termsPropertyTitle', 'legal.termsProperty'],
    ['legal.termsChangesTitle', 'legal.termsChanges'],
    ['', 'legal.termsContact'],
  ]
  return (
    <div className="page legal-page">
      <PageHeading title={t('legal.termsTitle')} description={t('legal.termsIntro')} />
      <article className="legal-content">
        {sections.map(([heading, body]) => <section key={body}>{heading && <h2>{t(heading)}</h2>}<p>{t(body)}</p></section>)}
        <p className="publication-date">{t('legal.published')} · {t('legal.revision')}</p>
      </article>
    </div>
  )
}

