import { useEffect, useMemo, useState } from 'react'
import { ArrowUpDown, Heart, Search } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import PageHeading from '../components/common/PageHeading'
import CurrencySelect from '../components/converter/CurrencySelect'
import EmptyState from '../components/common/EmptyState'
import StatusPill from '../components/common/StatusPill'
import { usePageMeta } from '../components/common/PageMeta'
import { useCurrencies } from '../hooks/useCurrencies'
import { useLanguage } from '../context/useLanguage'
import { getRatesForBase } from '../services/currencyService'
import { getCurrencyCountry } from '../data/currencyCountries'
import { formatDate, formatRate } from '../services/conversionService'
import { getFavoriteCodes, setFavoriteCodes } from '../services/storageService'
import { getLocalizedCurrencyName } from '../utils/currencyLocale'
import CurrencyMark from '../components/currencies/CurrencyMark'

export default function ExchangeRates() {
  const { t } = useTranslation()
  const { locale, language } = useLanguage()
  const { currencies, loading: currenciesLoading, stale: catalogStale, savedAt } = useCurrencies()
  const [baseSelection, setBaseSelection] = useState('USD')
  const [search, setSearch] = useState('')
  const [sort, setSort] = useState('asc')
  const [onlyFavorites, setOnlyFavorites] = useState(false)
  const [favorites, setFavorites] = useState([])
  const [ratesState, setRatesState] = useState({ key: '', rates: [] })
  const [syncKey, setSyncKey] = useState(0)
  usePageMeta(t('rates.title'), t('rates.subtitle'), '/exchange-rates')
  const base = currencies.length && !currencies.some((item) => item.code === baseSelection)
    ? currencies.find((item) => item.code === 'USD')?.code || currencies[0].code
    : baseSelection
  const ratesLoading = currencies.length > 0 && ratesState.key !== base
  const rates = useMemo(() => ratesState.key === base ? ratesState.rates : [], [ratesState, base])

  useEffect(() => { getFavoriteCodes().then(setFavorites) }, [])
  useEffect(() => {
    const sync = () => { if (navigator.onLine) setSyncKey((value) => value + 1) }
    window.addEventListener('online', sync)
    return () => window.removeEventListener('online', sync)
  }, [])
  useEffect(() => {
    if (!base || !currencies.length) return
    let active = true
    const quotes = currencies.map((item) => item.code).filter((code) => code !== base)
    getRatesForBase(base, quotes).then((items) => {
      if (active) setRatesState({ key: base, rates: items.filter(Boolean) })
    }).catch(() => { if (active) setRatesState({ key: base, rates: [] }) })
    return () => { active = false }
  }, [base, currencies, syncKey])

  async function toggle(code) {
    const next = favorites.includes(code) ? favorites.filter((item) => item !== code) : [...favorites, code]
    setFavorites(next)
    await setFavoriteCodes(next)
  }

  const rateMap = useMemo(() => new Map(rates.map((item) => [item.quote, item])), [rates])
  const filteredCurrencies = useMemo(() => {
    const query = search.trim().toLocaleLowerCase()
    return currencies
      .filter((item) => item.code !== base)
      .filter((item) => !onlyFavorites || favorites.includes(item.code))
      .filter((item) => {
        if (!query) return true
        return [
          item.name,
          getLocalizedCurrencyName(item.code, language, item.name),
          item.code,
          item.symbol,
          getCurrencyCountry(item.code, language),
        ]
          .some((text) => String(text || '').toLocaleLowerCase().includes(query))
      })
      .sort((a, b) => {
        const comparison = a.name.localeCompare(b.name, locale, { sensitivity: 'base' })
        return sort === 'asc' ? comparison : -comparison
      })
  }, [base, currencies, favorites, language, locale, onlyFavorites, search, sort])
  const firstMeta = rates[0]

  return (
    <div className="page">
      <PageHeading title={t('rates.title')} description={t('rates.subtitle')} />
      {catalogStale && <div className="notice notice-soft" role="status">{t('common.cached')} · {t('common.observationDate')}: {formatDate(savedAt, locale)}</div>}
      <div className="rates-toolbar panel">
        <CurrencySelect id="rates-base" label={t('rates.base')} value={base} currencies={currencies} onChange={setBaseSelection} disabled={currenciesLoading || !currencies.length} />
        <label className="field rates-search-field" htmlFor="rates-search">
          <span>{t('common.search')}</span>
          <span className="search-input-wrap"><Search size={17} /><input id="rates-search" type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder={t('rates.searchPlaceholder')} /></span>
        </label>
        <label className="field rates-sort-field" htmlFor="rates-sort">
          <span>{t('common.sortBy')}</span>
          <span className="select-input-wrap">
            <ArrowUpDown size={16} />
            <select id="rates-sort" value={sort} onChange={(event) => setSort(event.target.value)} aria-label={t('common.sort')}>
              <option value="asc">{t('common.ascending')}</option>
              <option value="desc">{t('common.descending')}</option>
            </select>
          </span>
        </label>
        <label className="toggle-field">
          <input type="checkbox" checked={onlyFavorites} onChange={(event) => setOnlyFavorites(event.target.checked)} />
          <span>{t('rates.onlyFavorites')}</span>
        </label>
      </div>

      <div className="rates-summary">
        <div><span className="eyebrow">{t('rates.count', { count: filteredCurrencies.length })}</span><h2>{t('rates.rateFor', { base })}</h2></div>
        {firstMeta && <div className="rate-summary-meta"><StatusPill meta={firstMeta} /><span>{t('common.observationDate')}: {formatDate(firstMeta.observationDate, locale)}</span><span>{t('common.source')}: {firstMeta.provider}</span></div>}
      </div>

      {currenciesLoading && !currencies.length ? <div className="panel loading-panel">{t('common.loading')}</div> : filteredCurrencies.length ? (
        <div className="rates-table-wrap panel">
          <table className="rates-table">
            <thead><tr><th scope="col">{t('rates.currency')}</th><th scope="col">{t('rates.country')}</th><th scope="col">{t('rates.code')}</th><th scope="col">{t('rates.rate')}</th><th scope="col"><span className="sr-only">{t('rates.favorite')}</span></th></tr></thead>
            <tbody>
              {filteredCurrencies.map((currency) => {
                const item = rateMap.get(currency.code)
                return (
                  <tr key={currency.code}>
                    <td><CurrencyMark code={currency.code} /><span className="currency-name-cell"><strong>{getLocalizedCurrencyName(currency.code, language, currency.name)}</strong><small>{currency.symbol} · {currency.code}</small></span></td>
                    <td>{getCurrencyCountry(currency.code, language) || '—'}</td>
                    <td><span className="code-chip">{currency.code}</span></td>
                    <td className="rate-cell">{item ? <><strong>{formatRate(item.rate, locale)}</strong><small><StatusPill meta={item} /></small></> : ratesLoading ? <span className="rate-skeleton" /> : <span className="unavailable-label">{t('common.unavailable')}</span>}</td>
                    <td><button type="button" className={'table-favorite ' + (favorites.includes(currency.code) ? 'active' : '')} onClick={() => toggle(currency.code)} aria-label={favorites.includes(currency.code) ? t('rates.unfavorite') : t('rates.favorite')} aria-pressed={favorites.includes(currency.code)}><Heart size={18} fill={favorites.includes(currency.code) ? 'currentColor' : 'none'} /></button></td>
                  </tr>
                )
              })}
            </tbody>
          </table>
          {!ratesLoading && !rates.length && <div className="notice notice-soft">{t('common.unavailable')} · <button type="button" className="text-button" onClick={() => setSyncKey((value) => value + 1)}>{t('common.retry')}</button></div>}
        </div>
      ) : <EmptyState>{t('rates.noResults')}</EmptyState>}
      <p className="source-note">{t('rates.sourceNote')}</p>
    </div>
  )
}

