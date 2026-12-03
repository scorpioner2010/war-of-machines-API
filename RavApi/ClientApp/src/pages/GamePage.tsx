import { useEffect, useState } from 'react'
import { Cpu, Crosshair, Eye, Gauge, MapPin, Shield, Swords, Target, Users } from 'lucide-react'
import { combatPillars } from '../data/siteContent'
import { LoadingPanel, LoadingState, PageHeading, Panel, SectionHeading, StatusBadge } from '../components/Ui'
import { useLanguage } from '../app/Language'
import { useSiteData } from '../app/SiteData'
import { apiRequest } from '../app/api'

type GameMap = { id: number; code: string; name: string; description: string }

const mechanics = [
  { icon: Swords, title: 'Team battle', text: 'Teams field machines in third-person combat. The documented match limit is 10 minutes; the match may finish earlier if one team loses all active machines.' },
  { icon: Shield, title: 'Armor & penetration', text: 'The game source describes server-side armor-zone and penetration evaluation. Angle, exposure, and shot timing shape an engagement.' },
  { icon: Target, title: 'Weapons & timing', text: 'Aim, fire, manage ammunition, and work around reload windows. Vehicle-level numerical values are not included on this page.' },
  { icon: Eye, title: 'Team visibility', text: 'View range and line of sight drive detection. Team spotting can help track an opponent after direct contact is lost.' },
  { icon: Gauge, title: 'Machine handling', text: 'Movement, turret or hull aim, acceleration, and traverse affect positioning. Open the machine catalog for current API characteristics.' },
  { icon: Cpu, title: 'Bots & server setup', text: 'Bot behavior and open-slot filling are present in reviewed source configuration. Their use depends on how a server is configured.' },
  { icon: Users, title: 'Persistent profile', text: 'Account profiles, resources, and match statistics are loaded from the RAV API on the player profile page.' },
  { icon: Crosshair, title: 'Research branches', text: 'Follow your faction branch from available machines toward locked future research.' },
]

function fetchMaps() {
  return apiRequest<GameMap[]>('/maps')
}

function mapsErrorMessage(reason: unknown) {
  return reason instanceof Error ? reason.message : 'Map catalog could not be loaded.'
}

export default function GamePage() {
  const { t } = useLanguage()
  const { factions, loading: catalogLoading } = useSiteData()
  const [maps, setMaps] = useState<GameMap[]>([])
  const [mapsLoading, setMapsLoading] = useState(true)
  const [mapsError, setMapsError] = useState('')

  useEffect(() => {
    let cancelled = false
    void fetchMaps().then((result) => {
      if (!cancelled) {
        setMaps(result)
        setMapsError('')
      }
    }).catch((reason: unknown) => {
      if (!cancelled) {
        setMapsError(mapsErrorMessage(reason))
      }
    }).finally(() => {
      if (!cancelled) {
        setMapsLoading(false)
      }
    })
    return () => { cancelled = true }
  }, [])

  function retryMaps() {
    setMapsLoading(true)
    setMapsError('')
    void fetchMaps().then((result) => {
      setMaps(result)
    }).catch((reason: unknown) => {
      setMapsError(mapsErrorMessage(reason))
    }).finally(() => {
      setMapsLoading(false)
    })
  }
  return <div className="page-stack">
    <PageHeading kicker={t('FIELD MANUAL / 01')} title={t('About the Game')} description={t('A tactical multiplayer team-combat game where armor, sightlines, and the moment of a shot matter. RAV is independently developed by Taras Samaryn and has reached the playable demo stage.')} actions={<StatusBadge tone="gold">{t('SOURCE-DOCUMENTED')}</StatusBadge>} />
    <div className="game-lede panel">
      <div className="game-lede-art"><img src="/assets/06-ia-nv-coastal-patrol.webp" alt={t('Illustrative RAV artwork showing machines on a coastal patrol')} /><span>{t('ILLUSTRATIVE ARTWORK')}</span></div>
      <div className="game-lede-copy"><div className="eyebrow small">RAV // ROBOTIC ASSAULT VEHICLES</div><h2>{t('Read the field.')}<br /><em>{t('Make the opening.')}</em></h2><p>{t('Choose a machine from your faction. Coordinate with your team, use cover and visibility, and manage armor, ammunition, and reload timing in each fight.')}</p><div className="inline-stats"><span aria-busy={catalogLoading}>{catalogLoading ? <LoadingState className="loading-state-inline" label={t('Loading faction data…')} /> : <><b>{factions.length}</b> {t('factions')}</>}</span><span><b>{t('10 minutes')}</b> {t('match limit')}</span><span>{t('Third-person view')}</span></div></div>
    </div>
    <SectionHeading eyebrow={t('HOW IT PLAYS')} title={t('Systems that shape each engagement')} />
    <div className="mechanic-grid">{mechanics.map(({ icon: Icon, title, text }, i) => <Panel key={title} className="mechanic-panel"><div className="mechanic-icon"><Icon size={19} /></div><div className="eyebrow small">{t('SYSTEM / {number}', { number: String(i + 1).padStart(2, '0') })}</div><h3>{t(title)}</h3><p>{t(text)}</p></Panel>)}</div>
    <div className="game-bottom-grid">
      <Panel title={t('BATTLE PRINCIPLES')} tag={t('TACTICAL')}>
        <div className="principle-list">{combatPillars.map((item) => <div key={item.code}><span>{item.code}</span><div><strong>{t(item.title)}</strong><small>{t(item.text)}</small></div></div>)}</div>
      </Panel>
      <Panel title={t('IMPLEMENTATION NOTE')} tag={t('SCOPE')}>
        <p className="body-copy">{t('This page describes systems present in the supplied Unity/API source review. It does not verify a live public server, a deployment configuration, or runtime behavior.')}</p>
        <div className="source-status"><StatusBadge tone="cyan">{t('STATIC SOURCE REVIEW')}</StatusBadge><small>{t('Reviewed source materials dated 29 November 2026.')}</small></div>
      </Panel>
    </div>
    <section className="section-block">
      <SectionHeading eyebrow={t('LIVE API DATA')} title={t('Battle maps')} />
      {mapsLoading && <LoadingPanel label={t('Loading map catalog…')} />}
      {!mapsLoading && mapsError && <div className="empty-panel"><strong>{t('Map catalog could not be loaded.')}</strong><p>{mapsError}</p><button type="button" className="button-link button-secondary" onClick={retryMaps}>{t('RETRY')}</button></div>}
      {!mapsLoading && !mapsError && !maps.length && <div className="empty-panel"><strong>{t('No maps are listed in the current API catalog.')}</strong></div>}
      {!mapsLoading && !mapsError && !!maps.length && <div className="map-catalog-grid">{maps.map((map) => <article className="map-catalog-card panel" key={map.id}><div className="map-catalog-mark"><MapPin size={18} /></div><div><small>{t('API MAP CODE')} · {map.code}</small><h3>{map.name}</h3><p>{t(map.description)}</p></div></article>)}</div>}
    </section>
  </div>
}
