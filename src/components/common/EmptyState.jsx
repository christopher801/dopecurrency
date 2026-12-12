import { Inbox } from 'lucide-react'

export default function EmptyState({ children }) {
  return (
    <div className="empty-state">
      <span className="empty-icon"><Inbox size={20} aria-hidden="true" /></span>
      <p>{children}</p>
    </div>
  )
}

