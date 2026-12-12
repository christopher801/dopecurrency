import { RefreshCw } from 'lucide-react'
import { useTranslation } from 'react-i18next'

export default function UpdatePrompt({ onUpdate }) {
  const { t } = useTranslation()
  return (
    <div className="toast">
      <span>{t('settings.update')}</span>
      <button type="button" className="button button-small" onClick={onUpdate}>
        <RefreshCw size={15} />{t('settings.applyUpdate')}
      </button>
    </div>
  )
}
