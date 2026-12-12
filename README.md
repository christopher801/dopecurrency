# DopeCurrency

DopeCurrency v1.0.0 is a responsive currency converter and installable Progressive Web Application from DOPE Technologies. It converts using published reference rates, browses supported currencies, charts historical observations, and saves favorites and calculations locally.

## Requirements

- Node.js 20.19+ or 22.12+ (Vite 8 requirement)
- npm 10+
- A current browser with JavaScript, Fetch, and IndexedDB support

## Install and run

    npm install
    npm run dev

Create a production build and serve it locally with:

    npm run build
    npm run preview

Lint the JavaScript and JSX source with:

    npm run lint

## Application structure

- src/pages contains the public routes and local-data views.
- src/services/api contains the Frankfurter primary adapter and ExchangeRate-API fallback adapter.
- src/services/api/apiManager.js handles timeouts, provider selection, compatible cross rates, and cache fallback.
- src/services/storageService.js uses versioned IndexedDB stores for metadata, rates, favorites, history, and historical datasets. Language, theme, and display settings use namespaced LocalStorage keys.
- src/locales contains the English, Spanish, and French interface and legal translations.
- src/styles/index.css contains the responsive light and dark design system; Tailwind CSS v4 is available through its official Vite plugin.
- public/manifest.webmanifest, the generated icon set, and the Workbox service worker provide PWA installation and offline support.

## Exchange-rate sources

The primary provider is the public Frankfurter API v2 at https://api.frankfurter.dev/v2. It requires no API key and supplies the dynamic currency catalogue, daily reference rates, provider metadata, and historical observations. DopeCurrency does not describe these observations as live trading quotes.

If Frankfurter cannot supply a latest pair, the converter may request that base currency from ExchangeRate-API's open access endpoint. Its terms allow caching and personal or commercial currency conversion but require visible attribution and prohibit redistributing its raw data. The app keeps this adapter limited to individual converter requests; the rates browser and historical charts use Frankfurter and locally cached observations. The footer includes the required ExchangeRate-API attribution link.

The provider coverage directory lists USD, EUR, GBP, CAD, JPY, CHF, DOP, and HTG as active currencies. The runtime catalogue is still authoritative: the application only offers currencies returned by the live Frankfurter catalogue and shows unavailable rates when a provider does not return a requested pair. Historical coverage varies by pair and observation date.

Provider documentation and terms:

- Frankfurter documentation: https://frankfurter.dev/
- Frankfurter data license and provider terms: https://frankfurter.dev/license/
- ExchangeRate-API open access documentation and attribution terms: https://www.exchangerate-api.com/docs/free
- ExchangeRate-API supported currencies: https://www.exchangerate-api.com/docs/supported-currencies

No API secrets are required or included in the frontend.

## Environment variables

Set these in a local .env file or in Vercel Project Settings:

- VITE_SITE_URL — canonical production origin. It updates canonical and social URLs, robots.txt, and sitemap.xml during the production build. If omitted, the build uses https://dopecurrency.com.
- VITE_CONTACT_EMAIL — optional public contact email. The contact page does not show a made-up address when this is unset.

Do not add private credentials to VITE_* variables. They are embedded in public client code.

## API and offline behavior

Rate requests use an 8-second application timeout. Frankfurter is tried first; the independent daily ExchangeRate-API adapter is only used for a latest pair after a primary failure. If both sources fail, DopeCurrency uses a matching IndexedDB record and marks it as cached/stale. Without a valid response or matching cache, the UI reports that data is unavailable and does not calculate a result.

Workbox precaches the application shell and versioned assets. Runtime API caching is network-first with a 5-second timeout and caches only successful HTTP responses. IndexedDB provides the rate cache used by the application, including the observation and retrieval dates. When the browser reconnects, the app refreshes the currency catalogue and active conversion.

Favorites, preferences, saved calculations, and cached data stay in browser storage. Clearing app data is available on the About page. No user account or server-side history is used.

## PWA checks

After npm run build, run npm run preview and open the local preview in a browser. Confirm that:

- /manifest.webmanifest, /robots.txt, /sitemap.xml, /favicon.ico, /favicon.svg, /apple-touch-icon.png, /og-image.png, and /icons/* load.
- The browser can install the application over localhost or HTTPS.
- The generated service worker is active and the app shell opens after disabling the network.
- Cached reference rates show their original observation date and stale status.
- An update prompt appears after a newer service worker is available.

The development server does not register the production service worker. Use the preview build for installation and offline checks.

## Vercel deployment

1. Push the repository to GitHub and import it in Vercel.
2. Set VITE_SITE_URL to the production HTTPS origin and optionally set VITE_CONTACT_EMAIL.
3. Deploy with npm install as the install command, npm run build as the build command, and dist as the output directory. These values are also configured in vercel.json.
4. After deployment, request /robots.txt and /sitemap.xml and verify that both return HTTP 200 and use the configured origin.

The Vercel SPA rewrite serves application routes from index.html and excludes public SEO files, the manifest, icons, and built assets.

## Troubleshooting

- If currency selectors are empty, check connectivity to api.frankfurter.dev; a previously cached catalogue remains available when present.
- If a pair has no result, inspect the returned provider coverage. The app does not synthesize rates from incompatible provider datasets.
- If offline behavior appears unavailable, use a production preview over localhost or HTTPS after the service worker has completed its first install.
- If contact details are not configured, the contact page explains that no public address has been published.
- If the deployment domain changes, update VITE_SITE_URL and build again so canonical metadata and sitemap entries match.

## License

DopeCurrency application code is maintained by DOPE Technologies. Exchange-rate data remains subject to the original publishers' terms. See the provider documentation above for details.
