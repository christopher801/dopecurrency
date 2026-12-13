import { useEffect, useMemo, useState } from 'react'
import { readPreference, writePreference } from '../services/storageService'
import { ThemeContext } from './themeStateContext'

export function ThemeProvider({ children }) {
  const [theme, setThemeState] = useState(() => readPreference('theme', 'system'))
  const [systemDark, setSystemDark] = useState(() =>
    typeof matchMedia !== 'undefined' && matchMedia('(prefers-color-scheme: dark)').matches,
  )
  const isDark = theme === 'dark' || (theme === 'system' && systemDark)

  useEffect(() => {
    const media = matchMedia('(prefers-color-scheme: dark)')
    const update = () => setSystemDark(media.matches)
    media.addEventListener?.('change', update)
    return () => media.removeEventListener?.('change', update)
  }, [])

  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark)
    document.documentElement.style.colorScheme = isDark ? 'dark' : 'light'
  }, [isDark])

  const value = useMemo(() => ({
    theme,
    isDark,
    setTheme: (next) => {
      setThemeState(next)
      writePreference('theme', next)
    },
  }), [theme, isDark])

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
}
