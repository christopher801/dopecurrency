import { readRecord, writeRecord } from './storageService'

export const getCurrencyCatalogCache = () => readRecord('currencies', 'catalog')
export const saveCurrencyCatalogCache = (currencies, savedAt) =>
  writeRecord('currencies', { id: 'catalog', currencies, savedAt })

export const getRateCache = (base, quote) => readRecord('rates', base + ':' + quote)
export const saveRateCache = (rate) => writeRecord('rates', rate)

export const getSnapshotCache = (provider, base) =>
  readRecord('rates', 'snapshot:' + provider + ':' + base)
export const saveSnapshotCache = (provider, snapshot) =>
  writeRecord('rates', { ...snapshot, id: 'snapshot:' + provider + ':' + snapshot.base })

export const getHistoricalCache = (id) => readRecord('historical', id)
export const saveHistoricalCache = (dataset) => writeRecord('historical', dataset)
