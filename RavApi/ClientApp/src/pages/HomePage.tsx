import { Link } from 'react-router-dom'
import { ArrowRight, Crosshair, Eye, GitBranch, Shield, Timer } from 'lucide-react'
import { combatPillars } from '../data/siteContent'
import { getFactionCode } from '../data/vehicles'
import { LoadingState, Panel, SectionHeading, StatusBadge } from '../components/Ui'
import { useLanguage } from '../app/Language'
import { useSiteData } from '../app/SiteData'

const icons = [Shield, Eye, Crosshair, GitBranch]

export default function HomePage() {
  const { t } = useLanguage()
  const { factions, vehicles, loading, error, reload, descriptionForFaction } = useSiteData()
  const factionGroups = factions.map((faction, index) => {
    const branch = vehicles.filter((vehicle) => vehicle.factionCode === faction.code).sort((a, b) => a.level - b.level)
    return { faction, branch, starter: branch[0], tone: index % 2 === 0 ? 'gold' as const : 'cyan' as const }
  })
  return <div className="home-page">
    <div className="home-layout">
      <div className="home-primary">
        <section className="hero-panel">
          <img className="hero-art" src="/assets/01-mixed-ia-nv-river-bridge-assault.webp" alt={t('Illustrative artwork of tracked and bipedal machines meeting at a river bridge')} />
          <div className="hero-shade" />
          <div className="hero-content">
            <div className="hero-overline"><span className="signal-dot" /> {t('INDEPENDENT GAME PROJECT')} <span className="hero-overline-line" /></div>
            <p className="hero-title-small">RAV // ROBOTIC ASSAULT VEHICLES</p>
            <h1>{t('STEEL DOESN’T')}<br /><em>{t('DECIDE.')}</em> {t('YOU DO.')}</h1>
            <p className="hero-copy">{t('Read the field. Work with your team. Lead a machine from your faction into the fight.')}</p>
            <div className="hero-actions"><Link to="/vehicles" className="button-link button-primary">{t('EXPLORE VEHICLES')} <ArrowRight size={15} /></Link><Link to="/game" className="button-link button-secondary">{t('HOW RAV PLAYS')}</Link></div>
          </div>
          <div className="hero-meta" aria-busy={loading}><span><b>{loading ? '—' : String(factions.length).padStart(2, '0')}</b> {t('ACTIVE FACTIONS')}</span><span><b>{loading ? '—' : String(vehicles.length).padStart(2, '0')}</b> {t('CONFIRMED MACHINES')}</span><span>{t('10 MINUTE MATCH LIMIT')}</span></div>
          <span className="hero-corner hero-corner-a" /><span className="hero-corner hero-corner-b" />
        </section>

        <div className="faction-grid" aria-busy={loading}>
          {loading ? <LoadingState className="home-data-loading" label={t('Loading faction data…')} /> : error ? <div className="home-data-error"><span>{t('Catalog could not be loaded.')}</span><button type="button" className="text-button" onClick={() => void reload()}>{t('RETRY')}</button></div> : factionGroups.map(({ faction, starter, tone }) => <FactionCard key={faction.code} name={faction.name} sub={starter?.branchStyle === 'tracked' ? 'TRACKED PLATFORMS' : starter?.branchStyle === 'bipedal' ? 'BIPEDAL PLATFORMS' : 'MACHINE PLATFORMS'} image={starter?.image ?? '/assets/icon.png'} vehicle={starter?.name ?? ''} tone={tone} text={descriptionForFaction(faction.code)} code={faction.code} />)}
        </div>

        <section className="section-block">
          <SectionHeading eyebrow={t('COMBAT SYSTEMS')} title={t('A fight decided in the details')} action={<Link className="inline-action" to="/game">{t('Read how it plays')} <ArrowRight size={14} /></Link>} />
          <div className="pillar-grid">{combatPillars.map((pillar, index) => {
            const Icon = icons[index]
            return <article className="pillar panel" key={pillar.code}><div className="pillar-top"><span>{pillar.code} / {t('SYSTEM')}</span><Icon size={16} /></div><h3>{t(pillar.title)}</h3><p>{t(pillar.text)}</p></article>
          })}</div>
        </section>

        <section className="section-block">
          <SectionHeading eyebrow={t('FROM THE GAME')} title={t('Gameplay preview')} action={<Link className="inline-action" to="/media">{t('Open media gallery')} <ArrowRight size={14} /></Link>} />
          <figure className="gameplay-frame"><img src="/assets/game-090324.webp" alt={t('RAV third-person gameplay capture showing a machine in combat with the game HUD and team panels')} /><figcaption><span className="caption-marker" /> {t('ACTUAL IN-GAME CAPTURE')} <span className="caption-divider">/</span> {t('HUD VISIBLE')}</figcaption></figure>
        </section>

        <section className="section-block roster-preview">
          <SectionHeading eyebrow={t('FIELD ROSTER')} title={t('Current machine catalog')} action={<Link className="inline-action" to="/vehicles">{t('Browse the catalog')} <ArrowRight size={14} /></Link>} />
          <div className="roster-lines" aria-busy={loading}>
            {loading ? <LoadingState className="home-data-loading" label={t('Loading live catalog…')} /> : error ? <p className="home-data-error">{t('Catalog could not be loaded.')}</p> : factionGroups.map(({ faction, branch, starter }) => <div className={`roster-line ${starter?.branchStyle === 'bipedal' ? 'faction-nova' : ''}`} key={faction.code}>
              <div className="roster-faction"><span className="faction-sigil">{getFactionCode(faction.name)}</span><div><strong>{faction.name}</strong><small>{t(starter?.branchStyle === 'tracked' ? 'TRACKED MACHINES' : starter?.branchStyle === 'bipedal' ? 'BIPEDAL MACHINES' : 'MACHINE PLATFORMS')}</small></div></div>
              <div className="roster-names">{branch.map((vehicle) => <Link key={vehicle.id} to={`/vehicles/${encodeURIComponent(vehicle.routeId)}`}><img src={vehicle.image} alt="" loading="lazy" /><span>T{vehicle.level}</span>{vehicle.name}</Link>)}</div>
            </div>)}
          </div>
        </section>
      </div>

      <aside className="home-rail">
        <Panel title={t('MISSION BRIEF')} tag="RAV / 01">
          <div className="rail-fact"><span>{t('FORMAT')}</span><strong>{t('Team battle')}</strong></div>
          <div className="rail-fact"><span>{t('MATCH LIMIT')}</span><strong>{t('Up to 10 minutes')}</strong></div>
          <div className="rail-fact"><span>{t('ACTIVE FACTIONS')}</span><strong aria-busy={loading}>{loading ? t('Loading faction data…') : factions.map((faction) => faction.name).join(' · ')}</strong></div>
          <div className="rail-foot"><span className="status-light"><span /> {t('SOURCE-DOCUMENTED')}</span></div>
        </Panel>
        <Panel title={t('VISIBLE TREE')} tag={t('CURRENT BRANCHES')}>
          {loading ? <LoadingState label={t('Loading live catalog…')} /> : factionGroups.map(({ faction, branch }) => <div className="mini-branch" key={faction.code}><span className="branch-code">{getFactionCode(faction.name)}</span><p>{branch.map((vehicle) => vehicle.name).join('  ·  ')}</p></div>)}
          <Link className="rail-link" to="/tech-tree">{t('Open tech tree')} <ArrowRight size={14} /></Link>
        </Panel>
        <Panel title={t('DEVELOPMENT')} tag={t('STATUS')}>
          <div className="development-note"><Timer size={16} /><div><strong>{t('Playable demo stage')}</strong><p>{t('RAV is independently developed by Taras Samaryn. The roadmap separates documented systems from unconfirmed ideas.')}</p></div></div>
          <Link className="rail-link" to="/roadmap">{t('Read roadmap notes')} <ArrowRight size={14} /></Link>
        </Panel>
        <div className="rail-note"><StatusBadge tone={error ? 'gold' : 'lime'}>{t(error ? 'API UNAVAILABLE' : loading ? 'CONNECTING TO API' : 'LIVE API DATA')}</StatusBadge><p>{t(error ? 'The live catalog could not be reached.' : 'Catalog and research data are loaded from the RAV API.')}</p></div>
      </aside>
    </div>
  </div>
}

function FactionCard({ name, sub, image, vehicle, tone, text, code }: { name: string; sub: string; image: string; vehicle: string; tone: 'gold' | 'cyan'; text: string; code: string }) {
  const { t } = useLanguage()
  return <article className={`faction-card faction-${tone}`}>
    <div className="faction-image"><img src={image} alt={t('Faction vehicle render for {name}', { name: vehicle })} /><span className="image-note">{t('FACTION VISUAL / API-CODE MAPPED')}</span></div>
    <div className="faction-card-copy"><div className="eyebrow small">{t(sub)}</div><h2>{name}</h2><p>{t(text || 'Browse confirmed machines from this faction.')}</p><Link to={`/vehicles?faction=${encodeURIComponent(code)}`}>{t('VIEW FACTION')} <ArrowRight size={14} /></Link></div>
  </article>
}
