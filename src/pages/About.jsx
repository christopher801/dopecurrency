import { useState } from 'react'
import { Database, Globe2, ShieldCheck, Trash2 } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import PageHeading from '../components/common/PageHeading'
import { usePageMeta } from '../components/common/PageMeta'
import { clearLocalData } from '../services/storageService'

export default function About() {
  const { t } = useTranslation()
  const [clearStatus, setClearStatus] = useState('')
  usePageMeta(t('about.title'), t('about.intro'), '/about')

  async function clearData() {
    if (!window.confirm(t('settings.clearDataConfirm'))) return
    const succeeded = await clearLocalData()
    setClearStatus(succeeded ? 'success' : 'failure')
    if (succeeded) window.setTimeout(() => window.location.reload(), 800)
  }

  return (
    <div className="page legal-page">
      <PageHeading title={t('about.title')} description={t('about.intro')} />
      <section className="about-company-panel panel">
        <div className="company-mark"><Globe2 size={23} /></div>
        <div><span className="eyebrow">DOPE TECHNOLOGIES</span><p>{t('about.company')}</p></div>
      </section>
      <div className="legal-content">
        {[
          ['about.purposeTitle', 'about.purpose'],
          ['about.toolsTitle', 'about.tools'],
          ['about.technologyTitle', 'about.technology'],
          ['about.privacyTitle', 'about.privacy'],
        ].map(([heading, content]) => <section key={heading}><h2>{t(heading)}</h2><p>{t(content)}</p></section>)}
        <p className="publication-date">{t('about.publication')} · {t('about.revision')}</p>
      </div>
      <section className="clear-data-panel panel">
        <span className="clear-data-icon"><Database size={18} /></span>
        <div><strong>{t('settings.clearData')}</strong><p>{t('history.savedNotice')}</p></div>
        <button className="button button-danger-quiet" type="button" onClick={clearData}><Trash2 size={15} />{t('settings.clearData')}</button>
      </section>
      {clearStatus === 'success' && <p className="success-note" role="status"><ShieldCheck size={16} />{t('settings.dataCleared')}</p>}
      {clearStatus === 'failure' && <p className="notice notice-error" role="alert">{t('settings.dataClearFailed')}</p>}
    </div>
  )
}

