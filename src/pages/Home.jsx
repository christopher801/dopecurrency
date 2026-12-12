import { useEffect, useState } from 'react'
import { ArrowDownLeft, ArrowLeftRight, ArrowRight, Clock3, Globe2, ShieldCheck, Sparkles } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import StatusPill from '../components/common/StatusPill'
import { useCurrencies } from '../hooks/useCurrencies'
import { getRate } from '../services/currencyService'
import { formatRate } from '../services/conversionService'
import { useLanguage } from '../context/LanguageContext'
import { usePageMeta } from '../components/common/PageMeta'
import { getLocalizedCurrencyName } from '../utils/currencyLocale'
import FeatureCard from '../components/cards/FeatureCard'

const pairs = [['USD', 'EUR'], ['USD', 'DOP'], ['GBP', 'USD']]

export default function Home() {
  const { t } = useTranslation()
  const { locale } = useLanguage()
  const { currencies, loading } = useCurrencies()
  const [rates, setRates] = useState([])
  usePageMeta(t('home.title').replace('\n', ' '), t('home.description'), '/')

  useEffect(() => {
    let active = true
    Promise.all(pairs.map(([base, quote]) => getRate(base, quote).catch(() => null)))
      .then((values) => { if (active) setRates(values) })
    return () => { active = false }
  }, [])

  const features = [
    [ArrowLeftRight, 'home.featureConvert', 'home.featureConvertText', '/converter'],
    [Globe2, 'home.featureExplore', 'home.featureExploreText', '/exchange-rates'],
    [Clock3, 'home.featureHistory', 'home.featureHistoryText', '/historical-rates'],
    [ShieldCheck, 'home.featurePrivate', 'home.featurePrivateText', '/about'],
  ]

  return (
    <div className="page home-page">
      <section className="hero-section">
        <div className="hero-copy">
          <span className="eyebrow"><span className="eyebrow-mark" />{t('home.eyebrow')}</span>
          <h1>{t('home.title').split('\n').map((line, index) => <span key={line}>{index > 0 && <br />}{line}</span>)}</h1>
          <p>{t('home.description')}</p>
          <div className="hero-actions">
            <Link className="button button-primary" to="/converter">{t('home.start')}<ArrowRight size={17} /></Link>
            <Link className="button button-secondary" to="/exchange-rates">{t('home.explore')}</Link>
          </div>
          <div className="hero-proof">
            <span><Sparkles size={15} />{t('home.daily')}</span>
            <span><ShieldCheck size={15} />{t('home.private')}</span>
          </div>
        </div>
        <div className="hero-art" aria-hidden="true">
          <div className="hero-orbit orbit-one" />
          <div className="hero-orbit orbit-two" />
          <div className="hero-floating-card card-usd"><span className="currency-glyph">$</span><div><b>USD</b><small>{getLocalizedCurrencyName('USD', locale, 'US Dollar')}</small></div><ArrowDownLeft size={16} /></div>
          <div className="hero-rate-card">
            <span className="mini-label">{t('home.referenceRate')}</span>
            <strong>1.00 <span>USD</span></strong>
            <div className="rate-divider"><ArrowLeftRight size={16} /></div>
            <strong>{rates[0] ? formatRate(rates[0].rate, locale) : '—'} <span>EUR</span></strong>
            <small>{t('home.dailyData')}</small>
          </div>
          <div className="hero-floating-card card-eur"><span className="currency-glyph euro">€</span><div><b>EUR</b><small>{getLocalizedCurrencyName('EUR', locale, 'Euro')}</small></div><span className="trend-mark">↗</span></div>
          <div className="hero-orbit-dot" />
        </div>
      </section>

      <section className="stats-strip" aria-label="DopeCurrency facts">
        <div><strong>{loading ? '—' : new Intl.NumberFormat(locale).format(currencies.length)}</strong><span>{t('home.supported')}</span></div>
        <div><strong>Daily</strong><span>{t('home.daily')}</span></div>
        <div><strong>Local</strong><span>{t('home.private')}</span></div>
      </section>

      <section className="content-section popular-section">
        <div className="section-heading">
          <div>
            <span className="eyebrow">{t('home.dailyLabel')}</span>
            <h2>{t('home.popular')}</h2>
          </div>
          <Link className="text-link" to="/exchange-rates">{t('home.viewAll')}<ArrowRight size={16} /></Link>
        </div>
        <div className="popular-grid">
          {pairs.map(([base, quote], index) => {
            const item = rates[index]
            return (
              <Link className="popular-card" to="/converter" state={{ base, quote }} key={base + quote}>
                <span className="popular-pair">{base}<ArrowLeftRight size={14} />{quote}</span>
                <strong>{item ? formatRate(item.rate, locale) : '—'}</strong>
                <span className="popular-caption">{t('converter.rateLine', { base, rate: item ? formatRate(item.rate, locale) : '—', quote })}</span>
                {item && <StatusPill meta={item} />}
              </Link>
            )
          })}
        </div>
      </section>

      <section className="content-section features-section">
        <div className="section-heading">
          <div>
            <span className="eyebrow">{t('home.eyebrow')}</span>
            <h2>{t('home.sectionTitle')}</h2>
            <p>{t('home.sectionDescription')}</p>
          </div>
        </div>
        <div className="feature-grid">
          {features.map(([Icon, title, description, href]) => (
            <FeatureCard key={title} icon={Icon} title={title} description={description} to={href} />
          ))}
        </div>
      </section>
      <div className="home-bottom-cta">
        <div><span className="eyebrow">DOPECURRENCY · V1.0</span><h2>{t('home.start')}</h2><p>{t('home.description')}</p></div>
        <Link className="button button-primary" to="/converter">{t('home.start')}<ArrowRight size={17} /></Link>
      </div>
    </div>
  )
}

