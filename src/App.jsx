import { Suspense, lazy } from 'react'
import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import AppLayout from './components/layout/AppLayout'
import { ThemeProvider } from './context/ThemeContext'
import { LanguageProvider } from './context/LanguageContext'
import './styles/index.css'

const Home = lazy(() => import('./pages/Home'))
const Converter = lazy(() => import('./pages/Converter'))
const ExchangeRates = lazy(() => import('./pages/ExchangeRates'))
const HistoricalRates = lazy(() => import('./pages/HistoricalRates'))
const Favorites = lazy(() => import('./pages/Favorites'))
const History = lazy(() => import('./pages/History'))
const About = lazy(() => import('./pages/About'))
const PrivacyPolicy = lazy(() => import('./pages/PrivacyPolicy'))
const Terms = lazy(() => import('./pages/Terms'))
const Disclaimer = lazy(() => import('./pages/Disclaimer'))
const Contact = lazy(() => import('./pages/Contact'))
const NotFound = lazy(() => import('./pages/NotFound'))

function RouteLoader() {
  const { t } = useTranslation()
  return <div className="route-loading" role="status">{t('common.loading')}</div>
}

function RoutedApp() {
  return (
    <BrowserRouter>
      <ThemeProvider>
        <LanguageProvider>
          <Suspense fallback={<RouteLoader />}>
            <Routes>
              <Route element={<AppLayout />}>
                <Route index element={<Home />} />
                <Route path="converter" element={<Converter />} />
                <Route path="exchange-rates" element={<ExchangeRates />} />
                <Route path="historical-rates" element={<HistoricalRates />} />
                <Route path="favorites" element={<Favorites />} />
                <Route path="history" element={<History />} />
                <Route path="about" element={<About />} />
                <Route path="privacy-policy" element={<PrivacyPolicy />} />
                <Route path="terms" element={<Terms />} />
                <Route path="disclaimer" element={<Disclaimer />} />
                <Route path="contact" element={<Contact />} />
                <Route path="*" element={<NotFound />} />
              </Route>
            </Routes>
          </Suspense>
        </LanguageProvider>
      </ThemeProvider>
    </BrowserRouter>
  )
}

export default RoutedApp

