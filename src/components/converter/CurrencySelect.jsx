import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { getCurrencyCountry } from '../../data/currencyCountries'
import { useLanguage } from '../../context/useLanguage'
import { getLocalizedCurrencyName } from '../../utils/currencyLocale'

export default function CurrencySelect({ id, label, value, currencies, onChange, disabled = false }) {
  const { t } = useTranslation()
  const { language } = useLanguage()
  const [query, setQuery] = useState('')
  const items = useMemo(() => {
    const search = query.trim().toLocaleLowerCase()
    return currencies.filter((currency) => {
      if (currency.code === value) return true
      if (!search) return true
      return [
        currency.code,
        currency.name,
        getLocalizedCurrencyName(currency.code, language, currency.name),
        currency.symbol,
        getCurrencyCountry(currency.code, language),
      ]
        .some((part) => String(part || '').toLocaleLowerCase().includes(search))
    })
  }, [currencies, language, query, value])

  return (
    <div className="field currency-field">
      <label htmlFor={id}>{label}</label>
      <input
        className="currency-search"
        type="search"
        aria-label={t('converter.searchCurrency')}
        placeholder={t('converter.searchCurrency')}
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        disabled={disabled}
      />
      <select id={id} value={value} onChange={(event) => onChange(event.target.value)} disabled={disabled}>
        <option value="" disabled>{t('converter.chooseCurrency')}</option>
        {items.map((currency) => {
          const country = getCurrencyCountry(currency.code, language)
          return (
            <option key={currency.code} value={currency.code}>
              {currency.code} · {getLocalizedCurrencyName(currency.code, language, currency.name)}{country ? ' — ' + country : ''}
            </option>
          )
        })}
      </select>
    </div>
  )
}

