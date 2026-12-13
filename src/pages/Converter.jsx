import { useEffect, useMemo, useState } from 'react'
import { ArrowDownUp, Check, Copy, Heart, LoaderCircle, Save, Sparkles } from 'lucide-react'
import { useLocation } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useLanguage } from '../context/useLanguage'
import { useCurrencies } from '../hooks/useCurrencies'
import PageHeading from '../components/common/PageHeading'
import CurrencySelect from '../components/converter/CurrencySelect'
import StatusPill from '../components/common/StatusPill'
import { usePageMeta } from '../components/common/PageMeta'
import { calculateConversion, formatCurrency, formatDate, formatRate, parseAmount } from '../services/conversionService'
import { getRate } from '../services/currencyService'
import { getFavoritePairs, readPreference, saveHistoryEntry, setFavoritePairs, writePreference } from '../services/storageService'

const quickAmounts = [1, 10, 50, 100, 500, 1000, 5000, 10000]

export default function Converter() {
  const { t } = useTranslation()
  const { locale } = useLanguage()
  const location = useLocation()
  const { currencies, loading: currenciesLoading, error: catalogError, refresh } = useCurrencies()
  const [baseSelection, setBaseSelection] = useState(location.state?.base || 'USD')
  const [quoteSelection, setQuoteSelection] = useState(location.state?.quote || 'EUR')
  const [amount, setAmount] = useState(location.state?.amount || '100')
  const [precision, setPrecisionState] = useState(() => readPreference('precision', ''))
  const [rateState, setRateState] = useState({ key: '', rate: null, error: '' })
  const [favorite, setFavorite] = useState(false)
  const [toast, setToast] = useState('')
  const [saveState, setSaveState] = useState('')
  usePageMeta(t('converter.title'), t('converter.subtitle'), '/converter')
  const base = currencies.length && !currencies.some((item) => item.code === baseSelection)
    ? currencies.find((item) => item.code === 'USD')?.code || currencies[0].code
    : baseSelection
  const quote = currencies.length && !currencies.some((item) => item.code === quoteSelection)
    ? currencies.find((item) => item.code === 'EUR')?.code || currencies[0].code
    : quoteSelection
  const rateKey = base + ':' + quote
  const activeRateState = rateState.key === rateKey ? rateState : null
  const rate = activeRateState?.rate || null
  const rateError = activeRateState?.error || ''
  const rateLoading = !activeRateState

  useEffect(() => {
    let active = true
    getFavoritePairs().then((items) => {
      if (active) setFavorite(items.some((item) => item.base === base && item.quote === quote))
    })
    return () => { active = false }
  }, [base, quote])

  useEffect(() => {
    if (!base || !quote) return
    let active = true
    getRate(base, quote).then((value) => {
      if (active) setRateState({ key: rateKey, rate: value, error: '' })
    }).catch((error) => {
      if (active) setRateState({ key: rateKey, rate: null, error: error.code || 'UNAVAILABLE' })
    })
    const refreshWhenOnline = () => {
      if (!navigator.onLine) return
      getRate(base, quote).then((value) => {
        if (active) setRateState({ key: rateKey, rate: value, error: '' })
      }).catch((error) => {
        if (active) setRateState({ key: rateKey, rate: null, error: error.code || 'UNAVAILABLE' })
      })
    }
    window.addEventListener('online', refreshWhenOnline)
    return () => {
      active = false
      window.removeEventListener('online', refreshWhenOnline)
    }
  }, [base, quote, rateKey])

  const amountError = useMemo(() => {
    try { parseAmount(amount, locale); return '' } catch { return t('converter.invalidAmount') }
  }, [amount, locale, t])
  const conversion = useMemo(() => {
    if (!rate || amountError) return null
    try { return calculateConversion(amount, rate.rate, locale) } catch { return null }
  }, [rate, amount, amountError, locale])
  const resultText = conversion ? formatCurrency(conversion, quote, locale, precision === '' ? null : Number(precision)) : ''
  const formattedInput = useMemo(() => {
    try { return formatCurrency(parseAmount(amount, locale), base, locale, null) } catch { return '' }
  }, [amount, base, locale])

  function swap() {
    setBaseSelection(quote)
    setQuoteSelection(base)
  }

  function setPrecision(value) {
    setPrecisionState(value)
    writePreference('precision', value)
  }

  async function toggleFavorite() {
    const items = await getFavoritePairs()
    const exists = items.some((item) => item.base === base && item.quote === quote)
    const next = exists
      ? items.filter((item) => !(item.base === base && item.quote === quote))
      : [...items, { base, quote, addedAt: new Date().toISOString() }]
    await setFavoritePairs(next)
    setFavorite(!exists)
    setToast(exists ? t('converter.removeFavorite') : t('converter.pairSaved'))
  }

  async function saveConversion() {
    if (!rate || !conversion || amountError) return
    setSaveState('saving')
    const saved = await saveHistoryEntry({
      amount: parseAmount(amount, locale).toString(),
      base,
      quote,
      convertedAmount: conversion.toString(),
      rate: rate.rate,
      observationDate: rate.observationDate,
      provider: rate.provider,
    })
    setSaveState(saved ? 'saved' : 'error')
    setToast(saved ? t('converter.savedHistory') : t('common.error'))
  }

  async function copyResult() {
    if (!resultText) return
    try {
      await navigator.clipboard.writeText(resultText)
      setToast(t('common.copied'))
    } catch {
      setToast(t('common.error'))
    }
  }

  const displayedMeta = rate && rate.base === base && rate.quote === quote ? rate : null

  return (
    <div className="page">
      <PageHeading eyebrow="DOPECURRENCY · V1.0" title={t('converter.title')} description={t('converter.subtitle')} />
      {catalogError && currencies.length === 0 && (
        <div className="notice notice-error" role="alert">
          <p>{t('converter.catalogError')}</p>
          <button type="button" className="button button-secondary button-small" onClick={refresh}>{t('common.retry')}</button>
        </div>
      )}
      <section className="converter-layout" aria-label={t('converter.title')}>
        <div className="converter-card panel">
          <div className="converter-card-top">
            <span className="eyebrow"><Sparkles size={14} />{t('converter.title')}</span>
            {displayedMeta && <StatusPill meta={displayedMeta} />}
          </div>
          <div className="amount-block">
            <label htmlFor="amount-input">{t('converter.amount')}</label>
            <div className="amount-input-wrap">
              <input
                id="amount-input"
                className="amount-input"
                type="text"
                inputMode="decimal"
                autoComplete="off"
                placeholder="0"
                value={amount}
                onChange={(event) => setAmount(event.target.value)}
                aria-invalid={Boolean(amountError)}
                aria-describedby={amountError ? 'amount-error' : 'amount-preview'}
              />
              <span className="amount-currency">{base}</span>
            </div>
            {amountError ? <p className="field-error" id="amount-error">{amountError}</p> : <p className="field-hint" id="amount-preview">{formattedInput}</p>}
          </div>
          <div className="currency-pair-fields">
            <CurrencySelect id="base-currency" label={t('converter.from')} value={base} currencies={currencies} onChange={setBaseSelection} disabled={currenciesLoading || !currencies.length} />
            <button className="swap-button" type="button" onClick={swap} disabled={!base || !quote} aria-label={t('converter.swap')} title={t('converter.swap')}><ArrowDownUp size={18} /></button>
            <CurrencySelect id="quote-currency" label={t('converter.to')} value={quote} currencies={currencies} onChange={setQuoteSelection} disabled={currenciesLoading || !currencies.length} />
          </div>
          <div className="quick-amounts">
            <span>{t('converter.quickAmounts')}</span>
            <div className="quick-amount-list">
              {quickAmounts.map((value) => <button key={value} type="button" className={amount === String(value) ? 'quick-selected' : ''} onClick={() => setAmount(String(value))}>{new Intl.NumberFormat(locale).format(value)}</button>)}
            </div>
          </div>
          <div className="converter-card-bottom">
            <label className="precision-control">
              <span>{t('common.precision')}</span>
              <select value={precision} onChange={(event) => setPrecision(event.target.value)} aria-label={t('converter.precisionHint')}>
                <option value="">{t('converter.autoPrecision')}</option>
                {[0, 2, 4, 6].map((value) => <option value={value} key={value}>{t('common.decimals', { count: value })}</option>)}
              </select>
            </label>
            <button type="button" className={'button button-quiet ' + (favorite ? 'is-favorite' : '')} onClick={toggleFavorite} disabled={!base || !quote} aria-pressed={favorite}>
              <Heart size={17} fill={favorite ? 'currentColor' : 'none'} />{favorite ? t('converter.pairSaved') : t('converter.addFavorite')}
            </button>
          </div>
        </div>

        <aside className="result-card">
          <div className="result-card-head"><span>{t('converter.result')}</span><span className="result-mark"><ArrowDownUp size={16} /></span></div>
          {rateLoading ? (
            <div className="result-loading" role="status"><LoaderCircle size={20} className="spin" />{t('common.loading')}</div>
          ) : conversion && displayedMeta ? (
            <>
              <p className="result-value">{resultText}</p>
              <p className="result-origin">{formattedInput} <span>{base}</span></p>
              <div className="result-rule" />
              <div className="rate-line">
                <span>{t('converter.rate')}</span>
                <strong>{t('converter.rateLine', { base, rate: formatRate(displayedMeta.rate, locale), quote })}</strong>
              </div>
              <div className="rate-meta">
                <div><span>{t('common.observationDate')}</span><b>{displayedMeta.observationDate ? formatDate(displayedMeta.observationDate, locale) : '—'}</b></div>
                <div><span>{t('common.source')}</span><b>{displayedMeta.provider}</b></div>
                {displayedMeta.retrievedAt && <div><span>{t('common.lastUpdated')}</span><b>{formatDate(displayedMeta.retrievedAt, locale, { dateStyle: 'medium', timeStyle: 'short' })}</b></div>}
              </div>
              {displayedMeta.stale && <p className="inline-note">{t('converter.cachedHint')}</p>}
              <div className="result-actions">
                <button className="button button-primary" type="button" onClick={saveConversion} disabled={saveState === 'saving'}><Save size={16} />{saveState === 'saved' ? t('converter.savedHistory') : t('converter.saveHistory')}</button>
                <button className="button button-secondary copy-button" type="button" onClick={copyResult} aria-label={t('common.copy')}><Copy size={16} /><span>{t('common.copy')}</span></button>
              </div>
            </>
          ) : rateError ? (
            <div className="result-empty" role="status"><span className="empty-result-mark">!</span><strong>{t('common.unavailable')}</strong><p>{t('converter.' + ({
              RATE_LIMIT: 'limitError',
              TIMEOUT: 'timeoutError',
              OFFLINE: 'offlineError',
              UNSUPPORTED: 'unsupported',
            }[rateError] || 'unavailableError'))}</p></div>
          ) : (
            <div className="result-empty"><span className="result-empty-symbol">{quote || '—'}</span><strong>{t('converter.result')}</strong><p>{t('converter.subtitle')}</p></div>
          )}
        </aside>
      </section>
      {toast && <div className="inline-toast" role="status" onAnimationEnd={() => setToast('')}><Check size={15} />{toast}<button type="button" onClick={() => setToast('')} aria-label={t('common.close')}>×</button></div>}
    </div>
  )
}

