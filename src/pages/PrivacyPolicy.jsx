import { useTranslation } from 'react-i18next'
import { usePageMeta } from '../components/common/PageMeta'
import PageHeading from '../components/common/PageHeading'

export default function PrivacyPolicy() {
  const { t } = useTranslation()
  usePageMeta(t('legal.privacyTitle'), t('legal.privacyIntro'), '/privacy-policy')
  const sections = [
    ['legal.privacyLocalTitle', 'legal.privacyLocal'],
    ['legal.privacyNetworkTitle', 'legal.privacyNetwork'],
    ['', 'legal.privacyProviders'],
    ['legal.privacyRetentionTitle', 'legal.privacyRetention'],
    ['legal.privacyRightsTitle', 'legal.privacyRights'],
  ]
  return (
    <div className="page legal-page">
      <PageHeading title={t('legal.privacyTitle')} description={t('legal.privacyIntro')} />
      <article className="legal-content">
        {sections.map(([heading, body], index) => <section key={body}>{heading && <h2>{t(heading)}</h2>}<p>{t(body)}</p>{index === 2 && <p className="legal-inline-note">Frankfurter · ExchangeRate-API</p>}</section>)}
        <p className="publication-date">{t('legal.published')} · {t('legal.revision')}</p>
      </article>
    </div>
  )
}

