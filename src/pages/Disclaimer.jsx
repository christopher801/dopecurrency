import { useTranslation } from 'react-i18next'
import { usePageMeta } from '../components/common/PageMeta'
import PageHeading from '../components/common/PageHeading'

export default function Disclaimer() {
  const { t } = useTranslation()
  usePageMeta(t('legal.disclaimerTitle'), t('legal.disclaimerIntro'), '/disclaimer')
  const sections = [
    ['legal.disclaimerRatesTitle', 'legal.disclaimerRates'],
    ['legal.disclaimerEstimateTitle', 'legal.disclaimerEstimate'],
    ['legal.disclaimerAdviceTitle', 'legal.disclaimerAdvice'],
    ['legal.disclaimerAccuracyTitle', 'legal.disclaimerAccuracy'],
  ]
  return (
    <div className="page legal-page">
      <PageHeading title={t('legal.disclaimerTitle')} description={t('legal.disclaimerIntro')} />
      <article className="legal-content">
        {sections.map(([heading, body]) => <section key={body}><h2>{t(heading)}</h2><p>{t(body)}</p></section>)}
        <p className="publication-date">{t('legal.published')} · {t('legal.revision')}</p>
      </article>
    </div>
  )
}

