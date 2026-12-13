import { useEffect, useState } from 'react'
import { ArrowDown, ArrowRight, ArrowUp, Heart, Plus, X } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import PageHeading from '../components/common/PageHeading'
import CurrencySelect from '../components/converter/CurrencySelect'
import EmptyState from '../components/common/EmptyState'
import { usePageMeta } from '../components/common/PageMeta'
import { useCurrencies } from '../hooks/useCurrencies'
import { useLanguage } from '../context/useLanguage'
import { getFavoriteCodes, getFavoritePairs, setFavoriteCodes, setFavoritePairs } from '../services/storageService'
import { getLocalizedCurrencyName } from '../utils/currencyLocale'
import CurrencyMark from '../components/currencies/CurrencyMark'

export default function Favorites() {
  const { t } = useTranslation()
  const { language } = useLanguage()
  const { currencies, loading } = useCurrencies()
  const [tab, setTab] = useState('currencies')
  const [currencyItems, setCurrencyItems] = useState([])
  const [pairItems, setPairItems] = useState([])
  const [newCurrency, setNewCurrency] = useState('')
  usePageMeta(t('favorites.title'), t('favorites.subtitle'), '/favorites')

  useEffect(() => {
    let active = true
    Promise.all([getFavoriteCodes(), getFavoritePairs()]).then(([codes, pairs]) => {
      if (!active) return
      setCurrencyItems(codes)
      setPairItems(pairs)
    })
    return () => { active = false }
  }, [])

  const newCurrencyOption = newCurrency && currencies.some((item) => item.code === newCurrency) && !currencyItems.includes(newCurrency)
    ? newCurrency
    : currencies.find((item) => !currencyItems.includes(item.code))?.code || ''

  async function addCurrency() {
    if (!newCurrencyOption || currencyItems.includes(newCurrencyOption)) return
    const next = [...currencyItems, newCurrencyOption]
    setCurrencyItems(next)
    await setFavoriteCodes(next)
    setNewCurrency('')
  }

  async function removeCurrency(code) {
    const next = currencyItems.filter((item) => item !== code)
    setCurrencyItems(next)
    await setFavoriteCodes(next)
  }

  async function moveCurrency(index, offset) {
    const next = [...currencyItems]
    const target = index + offset
    if (target < 0 || target >= next.length) return
    ;[next[index], next[target]] = [next[target], next[index]]
    setCurrencyItems(next)
    await setFavoriteCodes(next)
  }

  async function removePair(index) {
    const next = pairItems.filter((_, itemIndex) => itemIndex !== index)
    setPairItems(next)
    await setFavoritePairs(next)
  }

  async function movePair(index, offset) {
    const next = [...pairItems]
    const target = index + offset
    if (target < 0 || target >= next.length) return
    ;[next[index], next[target]] = [next[target], next[index]]
    setPairItems(next)
    await setFavoritePairs(next)
  }

  return (
    <div className="page">
      <PageHeading title={t('favorites.title')} description={t('favorites.subtitle')} />
      <div className="tabs" role="tablist" aria-label={t('favorites.title')}>
        <button type="button" role="tab" aria-selected={tab === 'currencies'} className={tab === 'currencies' ? 'active' : ''} onClick={() => setTab('currencies')}><Heart size={16} />{t('favorites.currencies')}<span>{currencyItems.length}</span></button>
        <button type="button" role="tab" aria-selected={tab === 'pairs'} className={tab === 'pairs' ? 'active' : ''} onClick={() => setTab('pairs')}><ArrowRight size={16} />{t('favorites.pairs')}<span>{pairItems.length}</span></button>
      </div>

      {tab === 'currencies' ? (
        <>
          <section className="favorite-add panel">
            <CurrencySelect id="favorite-currency" label={t('favorites.addCurrency')} value={newCurrencyOption} currencies={currencies} onChange={setNewCurrency} disabled={loading || !currencies.length} />
            <button type="button" className="button button-primary" onClick={addCurrency} disabled={!newCurrencyOption || currencyItems.includes(newCurrencyOption)}><Plus size={16} />{t('favorites.add')}</button>
          </section>
          {currencyItems.length ? (
            <div className="favorite-list" role="tabpanel">
              {currencyItems.map((code, index) => {
                const currency = currencies.find((item) => item.code === code)
                if (!currency) return null
                return (
                  <div className="favorite-row panel" key={code}>
                    <CurrencyMark code={code} />
                    <div className="favorite-row-name"><strong>{getLocalizedCurrencyName(currency.code, language, currency.name)}</strong><span>{currency.symbol} · {currency.code}</span></div>
                    <Link className="button button-secondary button-small" to="/converter" state={{ base: code, quote: 'USD' }}>{t('favorites.convert')}<ArrowRight size={15} /></Link>
                    <div className="reorder-controls">
                      <button type="button" onClick={() => moveCurrency(index, -1)} disabled={index === 0} aria-label={t('favorites.moveUp')}><ArrowUp size={16} /></button>
                      <button type="button" onClick={() => moveCurrency(index, 1)} disabled={index === currencyItems.length - 1} aria-label={t('favorites.moveDown')}><ArrowDown size={16} /></button>
                    </div>
                    <button type="button" className="remove-button" onClick={() => removeCurrency(code)} aria-label={t('favorites.remove')}><X size={17} /></button>
                  </div>
                )
              })}
            </div>
          ) : <EmptyState>{t('favorites.noCurrencies')}</EmptyState>}
        </>
      ) : (
        pairItems.length ? (
          <div className="favorite-list" role="tabpanel">
            {pairItems.map((pair, index) => (
              <div className="favorite-row panel" key={pair.base + pair.quote}>
                <span className="pair-avatar"><span>{pair.base.slice(0, 1)}</span><span>{pair.quote.slice(0, 1)}</span></span>
                <div className="favorite-row-name"><strong>{pair.base} <span className="pair-separator">↔</span> {pair.quote}</strong><span>{pair.base} / {pair.quote}</span></div>
                <Link className="button button-secondary button-small" to="/converter" state={{ base: pair.base, quote: pair.quote }}>{t('favorites.convert')}<ArrowRight size={15} /></Link>
                <div className="reorder-controls">
                  <button type="button" onClick={() => movePair(index, -1)} disabled={index === 0} aria-label={t('favorites.moveUp')}><ArrowUp size={16} /></button>
                  <button type="button" onClick={() => movePair(index, 1)} disabled={index === pairItems.length - 1} aria-label={t('favorites.moveDown')}><ArrowDown size={16} /></button>
                </div>
                <button type="button" className="remove-button" onClick={() => removePair(index)} aria-label={t('favorites.remove')}><X size={17} /></button>
              </div>
            ))}
          </div>
        ) : <EmptyState>{t('favorites.noPairs')}</EmptyState>
      )}
    </div>
  )
}

