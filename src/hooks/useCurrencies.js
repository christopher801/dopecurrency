import { useCallback, useEffect, useState } from 'react'
import { getCurrencies } from '../services/currencyService'

export function useCurrencies() {
  const [state, setState] = useState({ currencies: [], loading: true, error: null, stale: false, savedAt: null })
  const refresh = useCallback(async (force = false) => {
    setState((current) => ({ ...current, loading: true, error: null }))
    try {
      const data = await getCurrencies(force)
      setState({ ...data, loading: false, error: null })
    } catch (error) {
      setState((current) => ({ ...current, loading: false, error }))
    }
  }, [])

  useEffect(() => {
    refresh()
    const sync = () => { if (navigator.onLine) refresh(true) }
    window.addEventListener('online', sync)
    return () => window.removeEventListener('online', sync)
  }, [refresh])

  return { ...state, refresh }
}

