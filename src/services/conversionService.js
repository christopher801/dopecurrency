import Decimal from 'decimal.js'

Decimal.set({ precision: 48, rounding: Decimal.ROUND_HALF_UP, toExpNeg: -30, toExpPos: 40 })

export function parseAmount(value, locale = 'en-US') {
  const numberParts = new Intl.NumberFormat(locale).formatToParts(12345.6)
  const groupSeparator = numberParts.find((part) => part.type === 'group')?.value
  const decimalSeparator = numberParts.find((part) => part.type === 'decimal')?.value || '.'
  let normalized = String(value ?? '').trim()
  if (groupSeparator) normalized = normalized.split(groupSeparator).join('')
  normalized = normalized.replace(/\s/g, '')
  if (decimalSeparator !== '.') normalized = normalized.replace(decimalSeparator, '.')
  if (normalized.startsWith('.')) normalized = '0' + normalized
  if (!normalized || !/^\d+(\.\d*)?$/.test(normalized)) {
    throw new Error('Enter a valid non-negative amount')
  }
  const amount = new Decimal(normalized)
  if (!amount.isFinite() || amount.isNegative()) throw new Error('Enter a valid non-negative amount')
  return amount
}

export function calculateConversion(amountValue, rateValue, locale = 'en-US') {
  const amount = parseAmount(amountValue, locale)
  const rate = new Decimal(String(rateValue))
  if (!rate.isFinite() || !rate.isPositive()) throw new Error('Rate data is unavailable')
  const precision = Math.max(48, amount.sd() + rate.sd() + 2)
  const ExactDecimal = Decimal.clone({ precision, rounding: Decimal.ROUND_HALF_UP })
  const result = new ExactDecimal(amount.toString()).mul(rate.toString())
  if (!result.isFinite()) throw new Error('This amount is too large to convert')
  return result
}

export function formatCurrency(value, currency, locale = 'en', precision = null) {
  const decimal = new Decimal(String(value))
  const currencyFormatter = new Intl.NumberFormat(locale, {
    style: 'currency',
    currency,
    minimumFractionDigits: 0,
    maximumFractionDigits: precision === null || precision === undefined ? 0 : Math.max(0, Math.min(6, Number(precision))),
  })
  const currencyDigits = new Intl.NumberFormat(locale, { style: 'currency', currency }).resolvedOptions().maximumFractionDigits
  const digits = precision === null || precision === undefined ? currencyDigits : Math.max(0, Math.min(6, Number(precision)))
  const fixed = decimal.toFixed(digits, Decimal.ROUND_HALF_UP)
  const [integerPart, fractionPart = ''] = fixed.split('.')
  const integer = BigInt(integerPart)
  const parts = currencyFormatter.formatToParts(integer)
  if (!digits) return parts.map((part) => part.value).join('')
  const integerEnd = parts.reduce((end, part, index) =>
    part.type === 'integer' || part.type === 'group' ? index + 1 : end, 0)
  const decimalSymbol = new Intl.NumberFormat(locale).formatToParts(1.1).find((part) => part.type === 'decimal')?.value || '.'
  const digitMap = Array.from({ length: 10 }, (_, value) =>
    new Intl.NumberFormat(locale, { useGrouping: false }).format(value))
  const localizedFraction = fractionPart.padEnd(digits, '0').replace(/\d/g, (digit) => digitMap[Number(digit)])
  const output = [...parts]
  output.splice(integerEnd, 0, { type: 'decimal', value: decimalSymbol }, { type: 'fraction', value: localizedFraction })
  return output.map((part) => part.value).join('')
}

export function formatRate(rate, locale = 'en') {
  return new Intl.NumberFormat(locale, { maximumSignificantDigits: 8 }).format(rate)
}

export function formatDate(date, locale = 'en', options = { dateStyle: 'medium' }) {
  if (!date) return ''
  return new Intl.DateTimeFormat(locale, options).format(new Date(date + (date.length === 10 ? 'T12:00:00Z' : '')))
}

