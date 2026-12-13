import { fetchCurrencies, fetchHistory, fetchRates, primaryProviderName } from './primaryProvider'
import { fetchSnapshot, fallbackProviderName } from './fallbackProvider'
import {
  getCurrencyCatalogCache,
  getHistoricalCache,
  getRateCache,
  getSnapshotCache,
  saveCurrencyCatalogCache,
  saveHistoricalCache,
  saveRateCache,
  saveSnapshotCache,
} from '../cacheService'

const TIMEOUT_MS = 8000
const CACHE_FRESH_MS = 60 * 60 * 1000
let currenciesInMemory = null

function withTimeout(callback) {
  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), TIMEOUT_MS)
  return callback(controller.signal).catch((error) => {
    if (controller.signal.aborted) {
      const timeoutError = new Error('Rate request timed out')
      timeoutError.code = 'TIMEOUT'
      throw timeoutError
    }
    throw error
  }).finally(() => clearTimeout(timeout))
}

function rateRecord(base, quote, rate, date, provider, sourceType, retrievedAt, stale = false) {
  return {
    id: base + ':' + quote,
    base,
    quote,
    rate,
    observationDate: date,
    retrievedAt,
    provider,
    sourceType,
    stale,
  }
}

function bestRate(rows, base, quote, provider = primaryProviderName, sourceType = 'latest') {
  const row = rows.filter((item) => item.quote === quote).sort((a, b) => b.date.localeCompare(a.date))[0]
  if (!row) return null
  const stale = Boolean(rows.cacheTimestamp)
  return rateRecord(base, quote, row.rate, row.date, provider,
    stale ? 'cache' : sourceType, rows.cacheTimestamp || new Date().toISOString(), stale)
}

export async function getCurrencies(force = false) {
  if (!force && currenciesInMemory && Date.now() - Date.parse(currenciesInMemory.savedAt) < 60 * 60 * 1000) {
    return {
      ...currenciesInMemory,
      stale: currenciesInMemory.stale || globalThis.navigator?.onLine === false,
    }
  }
  const cached = await getCurrencyCatalogCache()
  try {
    const currencies = await withTimeout(fetchCurrencies)
    const savedAt = currencies.cacheTimestamp || new Date().toISOString()
    const stale = Boolean(currencies.cacheTimestamp)
    await saveCurrencyCatalogCache(currencies, savedAt)
    currenciesInMemory = { currencies, savedAt, stale }
    return { currencies, stale, savedAt }
  } catch (error) {
    if (cached?.currencies?.length) {
      currenciesInMemory = { currencies: cached.currencies, savedAt: cached.savedAt, stale: true }
      return { currencies: cached.currencies, stale: true, savedAt: cached.savedAt, error }
    }
    throw error
  }
}

async function getPrimaryRate(base, quote) {
  const directRows = await withTimeout((signal) => fetchRates(base, [quote], signal))
  const direct = bestRate(directRows, base, quote)
  if (direct) return direct
  if (base === 'EUR' || quote === 'EUR') {
    const error = new Error('Rate not available from primary provider')
    error.code = 'UNSUPPORTED'
    throw error
  }
  const crossRows = await withTimeout((signal) => fetchRates('EUR', [base, quote], signal))
  const baseRow = bestRate(crossRows, 'EUR', base)
  const quoteRow = bestRate(crossRows, 'EUR', quote)
  if (!baseRow || !quoteRow || baseRow.observationDate !== quoteRow.observationDate) {
    const error = new Error('Compatible cross rates are not available')
    error.code = 'UNSUPPORTED'
    throw error
  }
  return rateRecord(
    base, quote, quoteRow.rate / baseRow.rate, baseRow.observationDate,
    primaryProviderName, crossRows.cacheTimestamp ? 'cache' : 'latest',
    crossRows.cacheTimestamp || new Date().toISOString(), Boolean(crossRows.cacheTimestamp),
  )
}

async function getFallbackRate(base, quote) {
  const cachedSnapshot = await getSnapshotCache(fallbackProviderName, base)
  if (cachedSnapshot?.rates?.[quote] && Date.now() - Date.parse(cachedSnapshot.retrievedAt) < CACHE_FRESH_MS) {
    return rateRecord(base, quote, cachedSnapshot.rates[quote], cachedSnapshot.observationDate,
      fallbackProviderName, 'cache', cachedSnapshot.retrievedAt, true)
  }
  const snapshot = await withTimeout((signal) => fetchSnapshot(base, signal))
  await saveSnapshotCache(fallbackProviderName, snapshot)
  const rate = snapshot.rates[quote]
  if (!Number.isFinite(rate) || rate <= 0) {
    const error = new Error('The secondary provider does not cover this pair')
    error.code = 'UNSUPPORTED'
    throw error
  }
  return rateRecord(base, quote, rate, snapshot.observationDate,
    fallbackProviderName, snapshot.stale ? 'cache' : 'latest', snapshot.retrievedAt, snapshot.stale)
}

export async function getRate(base, quote) {
  if (!/^[A-Z]{3}$/.test(base) || !/^[A-Z]{3}$/.test(quote)) throw new Error('Invalid currency code')
  if (base === quote) {
    return rateRecord(base, quote, 1, '', 'Same currency', 'identity', new Date().toISOString())
  }
  let primaryError
  let secondaryError
  try {
    const rate = await getPrimaryRate(base, quote)
    await saveRateCache(rate)
    return rate
  } catch (error) {
    primaryError = error
  }
  try {
    const rate = await getFallbackRate(base, quote)
    await saveRateCache(rate)
    return rate
  } catch (error) {
    secondaryError = error
    const cached = await getRateCache(base, quote)
    if (cached && Number.isFinite(cached.rate) && cached.rate > 0) {
      return { ...cached, stale: true, sourceType: 'cache' }
    }
    const unavailableError = new Error(primaryError?.message || 'Rate data is unavailable')
    unavailableError.cause = primaryError
    unavailableError.code = [primaryError, secondaryError].some((item) => item?.status === 429 || item?.code === 'RATE_LIMIT')
      ? 'RATE_LIMIT'
      : [primaryError, secondaryError].some((item) => item?.code === 'TIMEOUT' || item?.name === 'AbortError')
        ? 'TIMEOUT'
        : globalThis.navigator?.onLine === false
          ? 'OFFLINE'
          : primaryError?.code === 'UNSUPPORTED' && secondaryError?.code === 'UNSUPPORTED'
            ? 'UNSUPPORTED'
            : 'UNAVAILABLE'
    throw unavailableError
  }
}

export async function getRatesForBase(base, quotes) {
  const uniqueQuotes = [...new Set(quotes.filter((quote) => quote !== base))]
  const retrievedAt = new Date().toISOString()
  try {
    const rows = await withTimeout((signal) => fetchRates(base, uniqueQuotes, signal))
    const output = new Map()
    for (const row of rows) {
      const stale = Boolean(rows.cacheTimestamp)
      const rate = rateRecord(base, row.quote, row.rate, row.date, primaryProviderName,
        stale ? 'cache' : 'latest', rows.cacheTimestamp || retrievedAt, stale)
      output.set(row.quote, rate)
      await saveRateCache(rate)
    }
    const missing = uniqueQuotes.filter((quote) => !output.has(quote))
    for (const quote of missing) {
      const cached = await getRateCache(base, quote)
      if (cached?.rate > 0) output.set(quote, { ...cached, stale: true, sourceType: 'cache' })
    }
    return uniqueQuotes.map((quote) => output.get(quote) || null)
  } catch {
    return Promise.all(uniqueQuotes.map(async (quote) => {
      const cached = await getRateCache(base, quote)
      return cached?.rate > 0 ? { ...cached, stale: true, sourceType: 'cache' } : null
    }))
  }
}

export async function getHistoricalRates(base, quote, from, to) {
  const cacheId = base + ':' + quote + ':' + from + ':' + to
  try {
    const rows = await withTimeout((signal) => fetchHistory(base, quote, from, to, signal))
    const dataset = {
      id: cacheId,
      base,
      quote,
      from,
      to,
      provider: primaryProviderName,
      retrievedAt: rows.cacheTimestamp || new Date().toISOString(),
      rows,
    }
    await saveHistoricalCache(dataset)
    const stale = Boolean(rows.cacheTimestamp)
    return { ...dataset, stale, sourceType: stale ? 'cache' : 'historical' }
  } catch (error) {
    const cached = await getHistoricalCache(cacheId)
    if (cached?.rows?.length) return { ...cached, stale: true, sourceType: 'cache', error }
    throw error
  }
}

