import { useTranslation } from 'react-i18next'
import { Mail, ShieldCheck } from 'lucide-react'
import PageHeading from '../components/common/PageHeading'
import { usePageMeta } from '../components/common/PageMeta'

const contactEmail = import.meta.env.VITE_CONTACT_EMAIL

export default function Contact() {
  const { t } = useTranslation()
  usePageMeta(t('contact.title'), t('contact.subtitle'), '/contact')
  return (
    <div className="page legal-page">
      <PageHeading title={t('contact.title')} description={t('contact.subtitle')} />
      <section className="contact-card panel">
        <span className="contact-icon"><Mail size={20} /></span>
        <p>{t('contact.body')}</p>
        {contactEmail ? (
          <div className="contact-email">
            <span>{t('contact.emailLabel')}</span>
            <a className="button button-primary" href={'mailto:' + contactEmail}><Mail size={16} />{t('contact.emailAction')}</a>
          </div>
        ) : <p className="contact-not-configured">{t('contact.notConfigured')}</p>}
        <p className="contact-privacy"><ShieldCheck size={15} />{t('contact.privacy')}</p>
      </section>
    </div>
  )
}

