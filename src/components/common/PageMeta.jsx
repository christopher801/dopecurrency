import { useEffect } from 'react'

const SITE_URL = (import.meta.env.VITE_SITE_URL || 'https://dopecurrency.com').replace(/\/+$/, '')

export function usePageMeta(title, description, path) {
  useEffect(() => {
    document.title = title + ' | DopeCurrency'
    const setMeta = (name, content, property = false) => {
      const selector = property ? 'meta[property="' + name + '"]' : 'meta[name="' + name + '"]'
      let element = document.head.querySelector(selector)
      if (!element) {
        element = document.createElement('meta')
        if (property) element.setAttribute('property', name)
        else element.setAttribute('name', name)
        document.head.appendChild(element)
      }
      element.setAttribute('content', content)
    }
    const canonicalUrl = SITE_URL + (path === '/' ? '/' : path)
    let canonical = document.head.querySelector('link[rel="canonical"]')
    if (!canonical) {
      canonical = document.createElement('link')
      canonical.rel = 'canonical'
      document.head.appendChild(canonical)
    }
    canonical.href = canonicalUrl
    setMeta('description', description)
    setMeta('og:title', title + ' | DopeCurrency', true)
    setMeta('og:description', description, true)
    setMeta('og:url', canonicalUrl, true)
    setMeta('twitter:title', title + ' | DopeCurrency')
    setMeta('twitter:description', description)
  }, [title, description, path])
}

