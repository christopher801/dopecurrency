import { useTranslation } from 'react-i18next'

export default function StatusPill({ meta, className = '' }) {
  const { t } = useTranslation()
  if (!meta) return null
  const label = meta.stale
    ? t('common.cached')
    : meta.sourceType === 'identity'
      ? t('common.identityRate')
      : meta.sourceType === 'historical'
        ? t('common.historicalRate')
        : t('common.latest')
  return (
    <span className={'status-pill ' + (meta.stale ? 'status-stale ' : '') + className}>
      <span className="status-dot" aria-hidden="true" />
      {label}
    </span>
  )
}

