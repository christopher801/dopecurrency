import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './i18n'
import App from './App.jsx'
import { registerSW } from 'virtual:pwa-register'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

let updateServiceWorker = () => Promise.resolve()
updateServiceWorker = registerSW({
  immediate: true,
  onNeedRefresh() {
    window.dispatchEvent(new CustomEvent('dope-pwa-update', {
      detail: { update: updateServiceWorker },
    }))
  },
  onOfflineReady() {
    window.dispatchEvent(new CustomEvent('dope-offline-ready'))
  },
})
