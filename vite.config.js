
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'
import { loadEnv, defineConfig } from 'vite'
import { mkdirSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const projectRoot = fileURLToPath(new URL('.', import.meta.url))

function seoFiles(siteUrl) {
  return {
    name: 'dopecurrency-seo-files',

    transformIndexHtml(html) {
      return html.replaceAll('https://dopecurrency.com', siteUrl)
    },

    closeBundle() {
      const distDir = resolve(projectRoot, 'dist')

      // Ensure dist directory exists before writing SEO files
      mkdirSync(distDir, { recursive: true })

      const routes = [
        '/',
        '/converter',
        '/exchange-rates',
        '/historical-rates',
        '/about',
        '/privacy-policy',
        '/terms',
        '/disclaimer',
        '/contact',
      ]

      const entries = routes.map((route) =>
        '  <url><loc>' +
        siteUrl +
        (route === '/' ? '/' : route) +
        '</loc></url>',
      ).join('\n')

      const sitemap =
        '<?xml version="1.0" encoding="UTF-8"?>\n' +
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
        entries +
        '\n</urlset>\n'

      writeFileSync(
        resolve(distDir, 'sitemap.xml'),
        sitemap,
        'utf8',
      )

      writeFileSync(
        resolve(distDir, 'robots.txt'),
        'User-agent: *\nAllow: /\n\nSitemap: ' +
          siteUrl +
          '/sitemap.xml\n',
        'utf8',
      )
    },
  }
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, projectRoot, '')

  const siteUrl = (
    env.VITE_SITE_URL || 'https://dopecurrency.com'
  ).replace(/\/+$/, '')

  return {
    plugins: [
      react(),

      tailwindcss(),

      VitePWA({
        registerType: 'prompt',

        includeAssets: [
          'favicon.svg',
          'favicon.ico',
          'apple-touch-icon.png',
          'offline.html',
        ],

        manifest: false,

        workbox: {
          cleanupOutdatedCaches: true,

          navigateFallback: '/index.html',

          navigateFallbackDenylist: [
            /^\/api\//,
            /^\/robots\.txt$/,
            /^\/sitemap\.xml$/,
          ],

          globPatterns: [
            '**/*.{js,css,html,ico,png,svg,webmanifest}',
          ],

          runtimeCaching: [
            {
              urlPattern: /^https:\/\/api\.frankfurter\.dev\/v2\/.*/i,

              handler: 'NetworkFirst',

              options: {
                cacheName: 'frankfurter-v2-rates-v1',

                networkTimeoutSeconds: 5,

                expiration: {
                  maxEntries: 80,
                  maxAgeSeconds: 60 * 60 * 24 * 7,
                },

                cacheableResponse: {
                  statuses: [200],
                },

                plugins: [
                  {
                    cacheWillUpdate: async ({ response, request }) => {
                      if (!response || response.status !== 200) {
                        return null
                      }

                      try {
                        const payload = await response.clone().json()

                        if (!Array.isArray(payload) || payload.length === 0) {
                          return null
                        }

                        const pathname = new URL(request.url).pathname

                        const validCurrencyCatalog =
                          pathname.endsWith('/currencies') &&
                          payload.every(
                            (item) =>
                              item &&
                              /^[A-Z]{3}$/.test(item.iso_code) &&
                              typeof item.name === 'string',
                          )

                        const validRateRows =
                          pathname.endsWith('/rates') &&
                          payload.every(
                            (item) =>
                              item &&
                              /^[A-Z]{3}$/.test(item.base) &&
                              /^[A-Z]{3}$/.test(item.quote) &&
                              /^\d{4}-\d{2}-\d{2}$/.test(item.date) &&
                              Number.isFinite(item.rate) &&
                              item.rate > 0,
                          )

                        if (!validCurrencyCatalog && !validRateRows) {
                          return null
                        }

                        const headers = new Headers(response.headers)

                        headers.set(
                          'X-Dope-Cached-At',
                          new Date().toISOString(),
                        )

                        return new Response(response.body, {
                          status: response.status,
                          statusText: response.statusText,
                          headers,
                        })
                      } catch {
                        return null
                      }
                    },
                  },
                ],
              },
            },

            {
              urlPattern: /^https:\/\/open\.er-api\.com\/v6\/latest\/.*/i,

              handler: 'NetworkFirst',

              options: {
                cacheName: 'exchange-rate-api-v1',

                networkTimeoutSeconds: 5,

                expiration: {
                  maxEntries: 20,
                  maxAgeSeconds: 60 * 60 * 24 * 2,
                },

                cacheableResponse: {
                  statuses: [200],
                },

                plugins: [
                  {
                    cacheWillUpdate: async ({ response }) => {
                      if (!response || response.status !== 200) {
                        return null
                      }

                      try {
                        const payload = await response.clone().json()

                        if (
                          payload?.result !== 'success' ||
                          !/^[A-Z]{3}$/.test(payload.base_code) ||
                          !payload.rates ||
                          Object.keys(payload.rates).length === 0 ||
                          !Object.entries(payload.rates).every(
                            ([code, rate]) =>
                              /^[A-Z]{3}$/.test(code) &&
                              Number.isFinite(rate) &&
                              rate > 0,
                          )
                        ) {
                          return null
                        }

                        const headers = new Headers(response.headers)

                        headers.set(
                          'X-Dope-Cached-At',
                          new Date().toISOString(),
                        )

                        return new Response(response.body, {
                          status: response.status,
                          statusText: response.statusText,
                          headers,
                        })
                      } catch {
                        return null
                      }
                    },
                  },
                ],
              },
            },
          ],
        },
      }),

      seoFiles(siteUrl),
    ],
  }
})
