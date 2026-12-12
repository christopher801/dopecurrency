import { lazy, Suspense, useEffect, useMemo, useState } from 'react'
import { ArrowDown, ArrowUp, ChartNoAxesCombined, LoaderCircle } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import PageHeading from '../components/common/PageHeading'
import CurrencySelect from '../components/converter/CurrencySelect'
import StatusPill from '../components/common/StatusPill'
import { usePageMeta } from '../components/common/PageMeta'
import { useCurrencies } from '../hooks/useCurrencies'
import { useLanguage } from '../context/LanguageContext'
import { getHistoricalRates } from '../services/currencyService'
import { formatDate, formatRate } from '../services/conversionService'

const Chart = lazy(() => import('../components/charts/RateChart'))
const periods = [
  ['7', 'historical.days7'],
  ['30', 'historical.days30'],
  ['90', 'historical.days90'],
  ['365', 'historical.year1'],
  ['custom', 'historical.custom'],
]

function shiftDate(date, days) {
  const result = new Date(date + 'T12:00:00Z')
  result.setUTCDate(result.getUTCDate() + days)
  return result.toISOString().slice(0, 10)
}

function todayUtc() {
  return new Date().toISOString().slice(0, 10)
}

export default function HistoricalRates() {
  const { t } = useTranslation()
  const { locale } = useLanguage()
  const { currencies, loading: currenciesLoading } = useCurrencies()
  const [base, setBase] = useState('USD')
  const [quote, setQuote] = useState('EUR')
  const [period, setPeriod] = useState('30')
  const [from, setFrom] = useState(shiftDate(todayUtc(), -29))
  const [to, setTo] = useState(todayUtc())
  const [compare, setCompare] = useState(false)
  const [dataset, setDataset] = useState(null)
  const [previous, setPrevious] = useState(null)
  const [loading, setLoading] = useState(false)
  const [failed, setFailed] = useState(false)
  const [syncKey, setSyncKey] = useState(0)
  usePageMeta(t('historical.title'), t('historical.subtitle'), '/historical-rates')

  useEffect(() => {
    if (!currencies.length) return
    if (!currencies.some((item) => item.code === base)) setBase(currencies.some((item) => item.code === 'USD') ? 'USD' : currencies[0].code)
    if (!currencies.some((item) => item.code === quote)) setQuote(currencies.some((item) => item.code === 'EUR') ? 'EUR' : currencies[0].code)
  }, [currencies, base, quote])

  useEffect(() => {
    if (period === 'custom') return
    const end = todayUtc()
    const start = shiftDate(end, -Number(period) + 1)
    setTo(end)
    setFrom(start)
  }, [period])

  useEffect(() => {
    const sync = () => { if (navigator.onLine) setSyncKey((value) => value + 1) }
    window.addEventListener('online', sync)
    return () => window.removeEventListener('online', sync)
  }, [])

  useEffect(() => {
    if (!base || !quote || !from || !to || from > to) {
      setDataset(null)
      return
    }
    let active = true
    setLoading(true)
    setFailed(false)
    const days = Math.max(1, Math.round((Date.parse(to + 'T12:00:00Z') - Date.parse(from + 'T12:00:00Z')) / 86400000) + 1)
    const previousFrom = shiftDate(from, -days)
    const previousTo = shiftDate(from, -1)
    Promise.all([
      getHistoricalRates(base, quote, from, to),
      compare ? getHistoricalRates(base, quote, previousFrom, previousTo).catch(() => null) : Promise.resolve(null),
    ]).then(([currentData, previousData]) => {
      if (active) { setDataset(currentData); setPrevious(previousData); setFailed(false) }
    }).catch(() => {
      if (active) { setDataset(null); setPrevious(null); setFailed(true) }
    }).finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [base, quote, from, to, compare, syncKey])

  const chartData = useMemo(() => (dataset?.rows || []).map((row) => ({ date: row.date, rate: row.rate })), [dataset])
  const previousData = useMemo(() => (previous?.rows || []).map((row) => ({ date: row.date, rate: row.rate })), [previous])
  const change = useMemo(() => {
    if (!chartData.length) return null
    const first = chartData[0].rate
    const last = chartData[chartData.length - 1].rate
    return first ? ((last - first) / first) * 100 : null
  }, [chartData])

  function choosePeriod(value) {
    setPeriod(value)
    if (value === 'custom') return
  }

  return (
    <div className="page">
      <PageHeading title={t('historical.title')} description={t('historical.subtitle')} />
      <section className="historical-controls panel">
        <div className="period-control">
          <span className="field-label">{t('historical.period')}</span>
          <div className="period-options" role="group" aria-label={t('historical.period')}>
            {periods.map(([value, label]) => <button type="button" key={value} onClick={() => choosePeriod(value)} className={period === value ? 'selected' : ''} aria-pressed={period === value}>{t(label)}</button>)}
          </div>
        </div>
        <div className="historical-currency-grid">
          <CurrencySelect id="historical-base" label={t('historical.base')} value={base} currencies={currencies} onChange={setBase} disabled={currenciesLoading || !currencies.length} />
          <CurrencySelect id="historical-quote" label={t('historical.quote')} value={quote} currencies={currencies} onChange={setQuote} disabled={currenciesLoading || !currencies.length} />
        </div>
        <div className="historical-dates">
          <label className="field" htmlFor="historical-from"><span>{t('historical.from')}</span><input id="historical-from" type="date" value={from} max={to || todayUtc()} onChange={(event) => { setPeriod('custom'); setFrom(event.target.value) }} /></label>
          <label className="field" htmlFor="historical-to"><span>{t('historical.to')}</span><input id="historical-to" type="date" value={to} min={from} max={todayUtc()} onChange={(event) => { setPeriod('custom'); setTo(event.target.value) }} /></label>
        </div>
        <label className="toggle-field compare-toggle">
          <input type="checkbox" checked={compare} onChange={(event) => setCompare(event.target.checked)} />
          <span>{t('historical.compare')}</span>
        </label>
      </section>

      <section className="historical-chart-card panel">
        <div className="chart-card-heading">
          <div><span className="chart-icon"><ChartNoAxesCombined size={18} /></span><div><h2>{t('historical.chartLabel', { base, quote })}</h2><p>{formatDate(from, locale)} – {formatDate(to, locale)}</p></div></div>
          {change !== null && <div className={'change-indicator ' + (change >= 0 ? 'positive' : 'negative')}>{change >= 0 ? <ArrowUp size={15} /> : <ArrowDown size={15} />}{new Intl.NumberFormat(locale, { maximumFractionDigits: 2, signDisplay: 'never' }).format(Math.abs(change))}%<small>{t('historical.change')}</small></div>}
        </div>
        {loading ? <div className="chart-loading" role="status"><LoaderCircle className="spin" />{t('common.loading')}</div>
          : failed ? <div className="chart-empty" role="status">{t('historical.error')}</div>
            : chartData.length ? (
              <>
                <Suspense fallback={<div className="chart-loading">{t('common.loading')}</div>}>
                  <Chart data={chartData} previous={previousData} locale={locale} formatDate={formatDate} formatRate={formatRate} compare={compare} chartLabel={t('historical.chartA11y')} currentLabel={t('historical.currentPeriod')} previousLabel={t('historical.previousPeriod')} />
                </Suspense>
                <div className="chart-footer">
                  {dataset && <StatusPill meta={{ ...dataset, sourceType: 'historical' }} />}
                  <span>{t('historical.observations', { count: chartData.length })}</span>
                  <span>{t('common.source')}: Frankfurter</span>
                </div>
              </>
            ) : <div className="chart-empty" role="status">{t('historical.empty')}</div>}
      </section>
      <p className="source-note">{t('historical.notTrading')} · {t('historical.sourceNote')}</p>
    </div>
  )
}

