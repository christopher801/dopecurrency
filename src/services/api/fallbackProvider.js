const API = 'https://open.er-api.com/v6/latest/'

export async function fetchSnapshot(base, signal) {
  const response = await fetch(API + encodeURIComponent(base), {
    signal,
    headers: { Accept: 'application/json' },
  })
  if (!response.ok) {
    const error = new Error('ExchangeRate-API returned HTTP ' + response.status)
    error.status = response.status
    error.code = response.status === 429 ? 'RATE_LIMIT' : response.status === 404 ? 'UNSUPPORTED' : 'PROVIDER_ERROR'
    throw error
  }
  const data = await response.json()
  if (data.result !== 'success' || data.base_code !== base || !data.rates || typeof data.rates !== 'object') {
    throw new Error('Invalid secondary provider response')
  }
  const rates = Object.fromEntries(Object.entries(data.rates)
    .filter(([code, rate]) => /^[A-Z]{3}$/.test(code) && Number.isFinite(rate) && rate > 0))
  if (Object.keys(rates).length === 0) throw new Error('Secondary provider returned no rates')
  const updatedAt = data.time_last_update_utc ? Date.parse(data.time_last_update_utc) : NaN
  if (!Number.isFinite(updatedAt)) throw new Error('Secondary provider omitted its observation timestamp')
  const observationDate = Number.isFinite(updatedAt)
    ? new Date(updatedAt).toISOString().slice(0, 10)
    : new Date().toISOString().slice(0, 10)
  return {
    base,
    rates,
    observationDate,
    retrievedAt: response.headers.get('X-Dope-Cached-At') || new Date().toISOString(),
    provider: 'ExchangeRate-API',
    sourceType: response.headers.get('X-Dope-Cached-At') ? 'cache' : 'latest',
    stale: Boolean(response.headers.get('X-Dope-Cached-At')) || Date.now() - updatedAt > 36 * 60 * 60 * 1000,
  }
}

export const fallbackProviderName = 'ExchangeRate-API'
export const fallbackProviderUrl = 'https://www.exchangerate-api.com/'

