import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, CalendarDays, Check, ChevronLeft, ChevronRight, Copy, Flag, Image as ImageIcon, Mail, ShieldAlert, X } from 'lucide-react'
import { PageHeading, Panel, SectionHeading, StatusBadge, Notice } from '../components/Ui'
import { roadmapItems } from '../data/siteContent'
import mediaItems from '../data/media.json'
import { useLanguage } from '../app/Language'

type MediaItem = { asset: string; title: string; category: 'Gameplay' | 'Screenshot' | 'Faction render' | 'Artwork' | 'Brand'; caption: string }
const items = mediaItems as MediaItem[]
const filters = ['All', 'Gameplay', 'Screenshot', 'Faction render', 'Artwork'] as const

export function RoadmapPage() {
  const { t } = useLanguage()
  return <div className="page-stack">
    <PageHeading kicker={t('DEVELOPMENT LOG / STATUS')} title={t('Roadmap')} description={t('A transparent view of what the supplied project materials confirm and what remains only a suggestion.')} actions={<StatusBadge tone="gold">{t('NO RELEASE DATES')}</StatusBadge>} />
    <Notice title={t('No public schedule supplied')}>{t('Potential roadmap directions stay labeled as suggestions until their status is confirmed. No dates or delivery promises are shown.')}</Notice>
    <div className="roadmap-columns">
      <section><SectionHeading eyebrow={t('FROM REVIEWED SOURCE')} title={t('Documented systems')} /><div className="roadmap-list">{roadmapItems.filter((item) => item.status === 'source').map((item, index) => <article className="roadmap-item confirmed" key={item.title}><div className="roadmap-icon"><Check size={16} /></div><div><div className="roadmap-meta">{t('SOURCE NOTE / {number}', { number: String(index + 1).padStart(2, '0') })}</div><h2>{t(item.title)}</h2><p>{t(item.note)}</p></div><StatusBadge tone="lime">{t('DOCUMENTED')}</StatusBadge></article>)}</div></section>
      <section><SectionHeading eyebrow={t('NOT COMMITTED')} title={t('Suggestions for later')} /><div className="roadmap-list">{roadmapItems.filter((item) => item.status === 'idea').map((item, index) => <article className="roadmap-item proposed" key={item.title}><div className="roadmap-icon"><Flag size={16} /></div><div><div className="roadmap-meta">{t('SUGGESTION / {number}', { number: String(index + 1).padStart(2, '0') })}</div><h2>{t(item.title)}</h2><p>{t(item.note)}</p></div><StatusBadge tone="neutral">{t('UNCONFIRMED')}</StatusBadge></article>)}</div></section>
    </div>
    <div className="roadmap-foot"><CalendarDays size={16} /><span>{t('Project directions and priorities can change. This page intentionally contains no dates or status claims beyond the reviewed source notes.')}</span></div>
  </div>
}

export function MediaPage() {
  const [filter, setFilter] = useState<(typeof filters)[number]>('All')
  const [active, setActive] = useState<MediaItem | null>(null)
  const { t } = useLanguage()
  const filtered = useMemo(() => items.filter((item) => item.category !== 'Brand' && (filter === 'All' || item.category === filter)), [filter])
  const currentIndex = active ? filtered.findIndex((item) => item.asset === active.asset) : -1

  useEffect(() => {
    if (!active) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setActive(null)
      if (event.key === 'ArrowRight') setActive(filtered[(currentIndex + 1) % filtered.length])
      if (event.key === 'ArrowLeft') setActive(filtered[(currentIndex - 1 + filtered.length) % filtered.length])
    }
    window.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => { window.removeEventListener('keydown', onKey); document.body.style.overflow = '' }
  }, [active, currentIndex, filtered])

  function navigateImage(delta: number) { if (filtered.length) setActive(filtered[(currentIndex + delta + filtered.length) % filtered.length]) }

  return <div className="page-stack">
    <PageHeading kicker={t('IMAGE ARCHIVE / RAV MATERIALS')} title={t('Media')} description={t('Game captures, faction-level renders, and illustrative artwork from the supplied asset package.')} actions={<StatusBadge tone="cyan">{items.filter((item) => item.category !== 'Brand').length} {t('ASSETS')}</StatusBadge>} />
    <div className="media-toolbar"><div className="media-filter-tabs" role="tablist">{filters.map((item) => <button type="button" key={item} onClick={() => setFilter(item)} className={filter === item ? 'selected' : ''} role="tab" aria-selected={filter === item}>{t(item).toUpperCase()}</button>)}</div><span>{filtered.length} {t('FILES / LOCAL ASSETS')}</span></div>
    <div className="media-grid">{filtered.map((item, index) => <button type="button" className="media-card" key={item.asset} onClick={() => setActive(item)}>
      <span className="media-image"><img src={item.asset} alt={t(item.title)} loading={index > 5 ? 'lazy' : 'eager'} /><i><ImageIcon size={17} /> {t('EXPAND')}</i></span>
      <span className="media-card-info"><span className="eyebrow small">{t(item.category).toUpperCase()}</span><strong>{t(item.title)}</strong><small>{t(item.caption)}</small></span>
    </button>)}</div>
    <div className="media-video-note"><div className="empty-cross">+</div><div><strong>{t('NO TRAILER FILE PROVIDED')}</strong><p>{t('Video playback will appear here when an approved trailer is supplied.')}</p></div></div>
    {active && <div className="lightbox" role="dialog" aria-modal="true" aria-label={t('Media preview')} onMouseDown={(event) => { if (event.target === event.currentTarget) setActive(null) }}>
      <button type="button" className="lightbox-close" onClick={() => setActive(null)} aria-label={t('Close preview')}><X size={19} /></button>
      <button type="button" className="lightbox-arrow previous" onClick={() => navigateImage(-1)} aria-label={t('Previous image')}><ChevronLeft size={25} /></button>
      <figure><img src={active.asset} alt={t(active.title)} /><figcaption><div className="eyebrow small">{t('{category} / {current} OF {total}', { category: t(active.category).toUpperCase(), current: currentIndex + 1, total: filtered.length })}</div><strong>{t(active.title)}</strong><p>{t(active.caption)}</p></figcaption></figure>
      <button type="button" className="lightbox-arrow next" onClick={() => navigateImage(1)} aria-label={t('Next image')}><ChevronRight size={25} /></button>
    </div>}
  </div>
}

export function ContactPage() {
  const [copied, setCopied] = useState(false)
  const [copyError, setCopyError] = useState('')
  const { t } = useLanguage()
  async function copyDeveloperName() {
    setCopyError('')
    setCopied(false)
    try {
      if (!navigator.clipboard?.writeText) {
        throw new Error('Clipboard is unavailable.')
      }
      await navigator.clipboard.writeText('Taras Samaryn')
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1500)
    } catch {
      setCopyError(t('Unable to copy the developer name.'))
    }
  }
  return <div className="page-stack">
    <PageHeading kicker={t('DEVELOPER / CONTACT CHANNELS')} title={t('Contact & Support')} description={t('Public contact details will appear here if provided by the developer.')} actions={<StatusBadge tone="gold">{t('CHANNELS NOT SUPPLIED')}</StatusBadge>} />
    <div className="contact-layout">
      <Panel title={t('DEVELOPER')} tag={t('IDENTITY')}><div className="developer-mark">R<span>AV</span></div><h2 className="developer-name">Taras Samaryn</h2><p className="body-copy">{t('Independent developer of RAV. No public email or social channels have been supplied.')}</p><button type="button" className="copy-developer-label" onClick={() => void copyDeveloperName()}><Copy size={14} /> {t(copied ? 'COPIED' : 'COPY DEVELOPER NAME')}</button>{copyError && <p className="form-message error-message" role="alert">{copyError}</p>}</Panel>
      <Panel title={t('SUPPORT CHANNELS')} tag={t('PENDING')}><div className="contact-channel"><Mail size={17} /><span><strong>{t('Email')}</strong><small>{t('Not provided')}</small></span><StatusBadge>{t('UNAVAILABLE')}</StatusBadge></div><div className="contact-channel"><Flag size={17} /><span><strong>Steam / Discord / YouTube</strong><small>{t('Links not provided')}</small></span><StatusBadge>{t('UNAVAILABLE')}</StatusBadge></div><div className="contact-channel"><ShieldAlert size={17} /><span><strong>{t('Player support')}</strong><small>{t('No support address supplied')}</small></span><StatusBadge>{t('UNAVAILABLE')}</StatusBadge></div></Panel>
    </div>
    <Notice title={t('Support and voluntary contributions')}>{t('RAV is an independently developed multiplayer game by Taras Samaryn. The project has reached the playable demo stage. Support helps fund continued development and, if the budget allows, bring in specialists for specific tasks to help move the next milestones forward.')} {' '}{t('No payment account, wallet address, or public contact has been supplied. No donation buttons, cryptocurrency addresses, QR codes, or payment links are active on this page.')}</Notice>
    <div className="contact-back"><Link to="/">{t('← Return to RAV home')}</Link></div>
  </div>
}

export function LegalPage({ kind }: { kind: 'privacy' | 'terms' }) {
  const { t } = useLanguage()
  const title = t(kind === 'privacy' ? 'Privacy Notice' : 'Terms of Use')
  return <div className="page-stack">
    <PageHeading kicker={t('LEGAL / DRAFT STATUS')} title={title} description={t('Account and game-data policy information for the RAV website.')} actions={<StatusBadge tone="gold">{t('POLICY COPY PENDING')}</StatusBadge>} />
    <div className="legal-placeholder panel"><div className="legal-stamp">{t('DRAFT')}<br />{t('PENDING')}</div><div><div className="eyebrow">{t('CONTENT NOT APPROVED')}</div><h2>{t(kind === 'privacy' ? 'Privacy text has not been supplied.' : 'Terms text have not been supplied.')}</h2><p>{t('The website sends account credentials to the RAV API for login or registration and reads the signed-in player profile, resources, research progress, and match statistics. The API stores the account and game data required to provide these features. This draft is not the developer-approved privacy notice or terms of use.')}</p><Link className="inline-action" to="/contact">{t('Open contact details')} <ArrowRight size={14} /></Link></div></div>
    <Notice title={t('Policy approval required')}>{t('Account creation is connected to the RAV API. The developer must supply and approve the final privacy notice and terms before public launch.')}</Notice>
  </div>
}
