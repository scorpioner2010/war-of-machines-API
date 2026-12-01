import { useEffect, type ReactNode } from 'react'
import { AlertTriangle, ArrowLeft, ArrowRight, ChevronRight, ExternalLink, LoaderCircle } from 'lucide-react'

export function PageHeading({ kicker, title, description, actions }: { kicker: string; title: string; description?: string; actions?: ReactNode }) {
  useEffect(() => { document.title = `${title} | RAV — Robotic Assault Vehicles` }, [title])
  return <header className="page-heading">
    <div><div className="eyebrow"><span className="eyebrow-mark" />{kicker}</div><h1>{title}</h1>{description && <p>{description}</p>}</div>
    {actions && <div className="heading-actions">{actions}</div>}
  </header>
}

export function Panel({ children, className = '', title, tag }: { children: ReactNode; className?: string; title?: string; tag?: string }) {
  return <section className={`panel ${className}`}>
    {(title || tag) && <div className="panel-heading">{title && <h2>{title}</h2>}{tag && <span className="panel-tag">{tag}</span>}</div>}
    {children}
  </section>
}

export function SectionHeading({ eyebrow, title, action }: { eyebrow?: string; title: string; action?: ReactNode }) {
  return <div className="section-heading"><div>{eyebrow && <div className="eyebrow small"><span className="eyebrow-mark" />{eyebrow}</div>}<h2>{title}</h2></div>{action}</div>
}

export function StatusBadge({ children, tone = 'neutral' }: { children: ReactNode; tone?: 'neutral' | 'gold' | 'lime' | 'cyan' }) {
  return <span className={`status-badge tone-${tone}`}><i />{children}</span>
}

export function Notice({ title, children, tone = 'info' }: { title: string; children: ReactNode; tone?: 'info' | 'warning' }) {
  return <div className={`notice notice-${tone}`}><AlertTriangle size={17} /><div><strong>{title}</strong><p>{children}</p></div></div>
}

export function ButtonLink({ to, children, variant = 'primary', icon }: { to: string; children: ReactNode; variant?: 'primary' | 'secondary' | 'text'; icon?: 'back' | 'next' | 'external' }) {
  const Icon = icon === 'back' ? ArrowLeft : icon === 'external' ? ExternalLink : icon === 'next' ? ArrowRight : ChevronRight
  return <a className={`button-link button-${variant}`} href={to}>{children}{icon && <Icon size={15} />}</a>
}

export function EmptyPanel({ title, detail }: { title: string; detail: string }) {
  return <div className="empty-panel"><span className="empty-cross">+</span><strong>{title}</strong><p>{detail}</p></div>
}

export function LoadingState({ label, className = '' }: { label: string; className?: string }) {
  return <div className={`loading-state ${className}`} role="status" aria-live="polite" aria-busy="true">
    <LoaderCircle className="loading-spinner" size={16} aria-hidden="true" />
    <span>{label}</span>
  </div>
}

export function LoadingPanel({ label, className = '' }: { label: string; className?: string }) {
  return <div className={`empty-panel loading-panel ${className}`}>
    <LoadingState label={label} />
  </div>
}
