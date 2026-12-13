import { useEffect, useState } from 'react'
import { ArrowLeftRight, Clock3, RotateCcw, Trash2 } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import PageHeading from '../components/common/PageHeading'
import EmptyState from '../components/common/EmptyState'
import { usePageMeta } from '../components/common/PageMeta'
import { useLanguage } from '../context/useLanguage'
import { formatCurrency, formatDate, formatRate } from '../services/conversionService'
import { clearStore, getHistoryEntries, removeRecord } from '../services/storageService'

export default function History() {
  const { t } = useTranslation()
  const { locale } = useLanguage()
  const [entries, setEntries] = useState([])
  usePageMeta(t('history.title'), t('history.subtitle'), '/history')

  useEffect(() => {
    let active = true
    getHistoryEntries().then((items) => { if (active) setEntries(items) })
      .catch(() => { if (active) setEntries([]) })
    return () => { active = false }
  }, [])

  async function remove(id) {
    await removeRecord('history', id)
    setEntries(await getHistoryEntries())
  }

  async function clear() {
    if (!entries.length || !window.confirm(t('history.confirmClear'))) return
    await clearStore('history')
    setEntries([])
  }

  return (
    <div className="page">
      <PageHeading
        title={t('history.title')}
        description={t('history.subtitle')}
        actions={entries.length > 0 && <button type="button" className="button button-danger-quiet" onClick={clear}><Trash2 size={16} />{t('history.clearAll')}</button>}
      />
      <p className="history-local-note"><Clock3 size={15} />{t('history.savedNotice')}</p>
      {entries.length ? (
        <div className="history-list">
          {entries.map((entry) => (
            <article className="history-row panel" key={entry.id}>
              <div className="history-row-top">
                <div className="history-pair"><span>{entry.base}</span><ArrowLeftRight size={15} /><span>{entry.quote}</span></div>
                <time dateTime={entry.convertedAt}>{formatDate(entry.convertedAt, locale, { dateStyle: 'medium', timeStyle: 'short' })}</time>
              </div>
              <div className="history-values">
                <div><span>{t('history.amount')}</span><strong>{formatCurrency(entry.amount, entry.base, locale)}</strong></div>
                <div><span>{t('history.result')}</span><strong>{formatCurrency(entry.convertedAmount, entry.quote, locale)}</strong></div>
                <div><span>{t('history.rate')}</span><strong>{formatRate(entry.rate, locale)}</strong></div>
              </div>
              <div className="history-row-bottom">
                <small>{entry.provider || 'Frankfurter'}{entry.observationDate ? ' · ' + t('common.observationDate') + ': ' + formatDate(entry.observationDate, locale) : ''}</small>
                <div>
                  <Link className="button button-secondary button-small" to="/converter" state={{ base: entry.base, quote: entry.quote, amount: entry.amount }}><RotateCcw size={15} />{t('history.repeat')}</Link>
                  <button className="button button-quiet button-small" type="button" onClick={() => remove(entry.id)} aria-label={t('history.delete')}><Trash2 size={15} />{t('common.remove')}</button>
                </div>
              </div>
            </article>
          ))}
        </div>
      ) : <EmptyState>{t('history.noEntries')}</EmptyState>}
    </div>
  )
}

