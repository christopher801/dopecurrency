export function getLocalizedCurrencyName(code, language, fallback = code) {
  try {
    const name = new Intl.DisplayNames([language], { type: 'currency', style: 'long' }).of(code)
    if (name && name.toUpperCase() !== code) return name
  } catch {
    // Fall back to the provider name when localized currency names are unavailable.
  }
  return fallback || code
}
