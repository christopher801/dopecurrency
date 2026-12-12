const API = 'https://api.frankfurter.dev/v2'

async function fetchJson(url, signal) {
  const response = await fetch(url, { signal, headers: { Accept: 'application/json' } })
  if (!response.ok) {
    const error = new Error('Frankfurter returned HTTP ' + response.status)
    error.status = response.status
    error.code = response.status === 429 ? 'RATE_LIMIT' : [404, 422].includes(response.status) ? 'UNSUPPORTED' : 'PROVIDER_ERROR'
    throw error
  }
  return { data: await response.json(), cacheTimestamp: response.headers.get('X-Dope-Cached-At') }
}

export async function fetchCurrencies(signal) {
  const { data: result, cacheTimestamp } = await fetchJson(API + '/currencies', signal)
  if (!Array.isArray(result)) throw new Error('Invalid currency catalogue')
  const currencies = result
    .filter((item) => item && /^[A-Z]{3}$/.test(item.iso_code) && item.type !== 'metal' && item.type !== 'crypto')
    .map((item) => ({
      code: item.iso_code,
      name: item.name,
      symbol: item.symbol || item.iso_code,
      providers: Array.isArray(item.providers) ? item.providers : [],
    }))
  currencies.cacheTimestamp = cacheTimestamp
  return currencies
}

export async function fetchRates(base, quotes, signal) {
  const params = { base, expand: 'providers' }
  if (quotes.length) params.quotes = quotes.join(',')
  const query = new URLSearchParams(params)
  const { data: result, cacheTimestamp } = await fetchJson(API + '/rates?' + query.toString(), signal)
  if (!Array.isArray(result)) throw new Error('Invalid rate response')
  const rows = result.filter((row) =>
    row && row.base === base && (!quotes.length || quotes.includes(row.quote)) &&
    Number.isFinite(row.rate) && row.rate > 0 && /^\d{4}-\d{2}-\d{2}$/.test(row.date),
  )
  rows.cacheTimestamp = cacheTimestamp
  return rows
}

export async function fetchHistory(base, quote, from, to, signal) {
  const query = new URLSearchParams({ base, quotes: quote, from, to })
  const { data: result, cacheTimestamp } = await fetchJson(API + '/rates?' + query.toString(), signal)
  if (!Array.isArray(result)) throw new Error('Invalid historical response')
  const rows = result.filter((row) =>
    row && row.base === base && row.quote === quote &&
    Number.isFinite(row.rate) && row.rate > 0 && /^\d{4}-\d{2}-\d{2}$/.test(row.date),
  ).sort((a, b) => a.date.localeCompare(b.date))
  rows.cacheTimestamp = cacheTimestamp
  return rows
}

export async function fetchProviders(signal) {
  const { data: result } = await fetchJson(API + '/providers', signal)
  if (!Array.isArray(result)) throw new Error('Invalid provider response')
  return result
}

export const primaryProviderName = 'Frankfurter'
export const primaryProviderUrl = 'https://frankfurter.dev/'

