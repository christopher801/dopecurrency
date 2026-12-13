const DATABASE = 'dopecurrency-local'
const VERSION = 1
const STORES = ['currencies', 'rates', 'history', 'favorites', 'historical']
let databasePromise

function openDatabase() {
  if (!('indexedDB' in globalThis)) return Promise.reject(new Error('IndexedDB unavailable'))
  if (!databasePromise) {
    databasePromise = new Promise((resolve, reject) => {
      const request = indexedDB.open(DATABASE, VERSION)
      request.onupgradeneeded = () => {
        const db = request.result
        for (const name of STORES) {
          if (!db.objectStoreNames.contains(name)) db.createObjectStore(name, { keyPath: 'id' })
        }
      }
      request.onsuccess = () => resolve(request.result)
      request.onerror = () => reject(request.error || new Error('Could not open local storage'))
      request.onblocked = () => reject(new Error('Local storage upgrade is blocked'))
    }).catch((error) => {
      databasePromise = undefined
      throw error
    })
  }
  return databasePromise
}

async function request(storeName, operation, value) {
  const db = await openDatabase()
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, operation === 'get' || operation === 'getAll' ? 'readonly' : 'readwrite')
    const store = tx.objectStore(storeName)
    let req
    if (operation === 'get') req = store.get(value)
    else if (operation === 'getAll') req = store.getAll()
    else if (operation === 'delete') req = store.delete(value)
    else if (operation === 'clear') req = store.clear()
    else req = store.put(value)
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error || new Error('Local storage request failed'))
    tx.onabort = () => reject(tx.error || new Error('Local storage transaction failed'))
  })
}

export async function readRecord(store, id) {
  try { return await request(store, 'get', id) || null } catch { return null }
}

export async function readRecords(store) {
  try { return await request(store, 'getAll') || [] } catch { return [] }
}

export async function writeRecord(store, record) {
  try { await request(store, 'put', record); return true } catch { return false }
}

export async function removeRecord(store, id) {
  try { await request(store, 'delete', id); return true } catch { return false }
}

export async function clearStore(store) {
  try { await request(store, 'clear'); return true } catch { return false }
}

export async function clearLocalData() {
  const results = await Promise.all(STORES.map(clearStore))
  let preferencesCleared = true
  try {
    for (const key of Object.keys(localStorage)) {
      if (key.startsWith('dopecurrency-')) localStorage.removeItem(key)
    }
  } catch {
    preferencesCleared = false
  }
  return results.every(Boolean) && preferencesCleared
}

export async function getFavoriteCodes() {
  const record = await readRecord('favorites', 'currencies')
  return Array.isArray(record?.items) ? record.items.filter((value) => /^[A-Z]{3}$/.test(value)) : []
}

export async function setFavoriteCodes(items) {
  return writeRecord('favorites', { id: 'currencies', items: [...new Set(items)] })
}

export async function getFavoritePairs() {
  const record = await readRecord('favorites', 'pairs')
  return Array.isArray(record?.items) ? record.items.filter((item) => item?.base && item?.quote) : []
}

export async function setFavoritePairs(items) {
  return writeRecord('favorites', { id: 'pairs', items })
}

export async function getHistoryEntries() {
  return (await readRecords('history')).sort((a, b) => (b.convertedAt || '').localeCompare(a.convertedAt || ''))
}

export async function saveHistoryEntry(entry) {
  const id = globalThis.crypto?.randomUUID?.() || String(Date.now()) + '-' + Math.random().toString(36).slice(2)
  return writeRecord('history', { ...entry, id, convertedAt: new Date().toISOString() })
}

export function readPreference(key, fallback) {
  try {
    const value = localStorage.getItem('dopecurrency-' + key)
    return value === null ? fallback : JSON.parse(value)
  } catch {
    return fallback
  }
}

export function writePreference(key, value) {
  try { localStorage.setItem('dopecurrency-' + key, JSON.stringify(value)); return true } catch { return false }
}

