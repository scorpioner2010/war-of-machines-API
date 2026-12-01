import { useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { ArrowRight, List, Search, SlidersHorizontal } from 'lucide-react'
import { LoadingPanel, LoadingState, PageHeading, StatusBadge } from '../components/Ui'
import { useSiteData } from '../app/SiteData'
import { useLanguage } from '../app/Language'

function formatStat(value: number | null, locale: string) {
  return value === null ? null : new Intl.NumberFormat(locale, { maximumFractionDigits: 1 }).format(value)
}

export default function VehiclesPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const query = searchParams.get('q') ?? ''
  const faction = searchParams.get('faction') ?? 'all'
  const level = searchParams.get('level') ?? 'all'
  const [view, setView] = useState<'grid' | 'list'>('list')
  const { t, language } = useLanguage()
  const { factions, vehicles, loading, error, reload } = useSiteData()
  const filtered = useMemo(() => vehicles.filter((vehicle) => {
    const matchesText = `${vehicle.name} ${vehicle.faction} ${vehicle.code}`.toLowerCase().includes(query.toLowerCase().trim())
    const matchesFaction = faction === 'all' || vehicle.faction === faction || vehicle.factionCode === faction
    const matchesLevel = level === 'all' || String(vehicle.level) === level
    return matchesText && matchesFaction && matchesLevel
  }), [vehicles, query, faction, level])
  const levels = [...new Set(vehicles.map((vehicle) => vehicle.level))].sort((a, b) => a - b)

  function changeQuery(value: string) { updateParams(value, faction, level) }
  function changeFaction(value: string) { updateParams(query, value, level) }
  function changeLevel(value: string) { updateParams(query, faction, value) }
  function updateParams(q: string, f: string, l: string) {
    const next = new URLSearchParams()
    if (q) next.set('q', q)
    if (f !== 'all') next.set('faction', f)
    if (l !== 'all') next.set('level', l)
    setSearchParams(next, { replace: true })
  }
  function clearFilters() { setSearchParams({}, { replace: true }) }

  return <div className="page-stack">
      <PageHeading kicker={t('VEHICLE DATABASE')} title={t('The Machine Catalog')} description={t('Browse confirmed machines in the current catalog and filter by faction or level.')} actions={<StatusBadge tone="lime">{t('LIVE API CATALOG')}</StatusBadge>} />
    <section className="filter-console">
      <div className="filter-console-heading"><div><SlidersHorizontal size={16} /><strong>{t('FILTER ROSTER')}</strong></div><button type="button" className="text-button" onClick={clearFilters}>{t('Clear filters')}</button></div>
      <div className="filter-controls">
        <label className="filter-search"><span>{t('SEARCH')}</span><div><Search size={15} /><input value={query} onChange={(event) => changeQuery(event.target.value)} placeholder={t('Machine name or faction')} /></div></label>
        <label><span>{t('FACTION')}</span><select value={faction} onChange={(event) => changeFaction(event.target.value)}><option value="all">{t('All factions')}</option>{factions.map((item) => <option key={item.code} value={item.code}>{item.name}</option>)}</select></label>
        <label><span>{t('LEVEL')}</span><select value={level} onChange={(event) => changeLevel(event.target.value)}><option value="all">{t('All levels')}</option>{levels.map((number) => <option value={number} key={number}>{t('LEVEL {level}', { level: number })}</option>)}</select></label>
        <div className="view-toggle" aria-label={t('Catalog view')}><button type="button" className={view === 'grid' ? 'selected' : ''} onClick={() => setView('grid')} aria-label={t('Grid view')}>▦</button><button type="button" className={view === 'list' ? 'selected' : ''} onClick={() => setView('list')} aria-label={t('List view')}><List size={16} /></button></div>
      </div>
      <div className="filter-result" aria-busy={loading}>{loading ? <LoadingState className="loading-state-compact" label={t('Loading live catalog…')} /> : <>{filtered.length} {t('machines found')} <span>{t('CURRENT API DATA')}</span></>}</div>
    </section>
    {loading && <LoadingPanel label={t('Loading live catalog…')} />}
    {!loading && error && <div className="empty-panel"><strong>{t('Catalog could not be loaded.')}</strong><p>{error}</p><button type="button" className="button-link button-secondary" onClick={() => void reload()}>{t('RETRY')}</button></div>}
    {!loading && !error && filtered.length ? <div className={`vehicle-grid ${view === 'list' ? 'list-view' : ''}`}>{filtered.map((vehicle) => {
      const damage = vehicle.damageMin === null || vehicle.damageMax === null
        ? null
        : `${formatStat(vehicle.damageMin, language)}–${formatStat(vehicle.damageMax, language)}`
      const stats = [
        { label: t('Hit points'), value: formatStat(vehicle.hp, language) },
        { label: t('Damage'), value: damage },
        { label: t('Top speed'), value: formatStat(vehicle.speed, language) },
      ].filter((stat): stat is { label: string; value: string } => stat.value !== null)

      return <article className={`vehicle-card ${vehicle.branchStyle === 'bipedal' ? 'card-bipedal' : ''}`} key={vehicle.id}>
        <div className="vehicle-card-visual"><img src={vehicle.image} alt={t('Robot render of {name}', { name: vehicle.name ?? '' })} loading="lazy" /><span className="level-chip">{t('LEVEL {level}', { level: vehicle.level })}</span><span className="vehicle-card-code">{vehicle.code}</span></div>
        <div className="vehicle-card-body">
          <div className="vehicle-card-main">
            <div className="vehicle-card-kicker"><span>{vehicle.faction}</span><i />{t(vehicle.branchStyle === 'tracked' ? 'Tracked' : 'Bipedal')}<small>{t(vehicle.class ?? 'Combat')}</small></div>
            <h2>{vehicle.name}</h2>
            <p>{t(vehicle.description || 'A {class} {branch} platform in the {faction} line.', { class: vehicle.class ?? 'Combat', branch: vehicle.branchStyle === 'tracked' ? t('Tracked') : t('Bipedal'), faction: vehicle.faction })}</p>
          </div>
          <div className="vehicle-card-side">
            <div className="vehicle-list-stats">{stats.map((stat) => <div className="vehicle-list-stat" key={stat.label}><small>{stat.label}</small><strong>{stat.value}</strong></div>)}</div>
            <Link className="vehicle-card-action" to={`/vehicles/${encodeURIComponent(vehicle.routeId)}`}>{t('View details')} <ArrowRight size={14} /></Link>
          </div>
        </div>
      </article>
    })}</div> : !loading && !error && <div className="empty-panel"><span className="empty-cross">+</span><strong>{t('No machines match these filters.')}</strong><p>{t('Try another search term or clear the faction and level filters.')}</p></div>}
    <div className="catalog-note"><StatusBadge tone="gold">{t('DATA SCOPE')}</StatusBadge><span>{t('The catalog lists confirmed machines. Future research appears as locked silhouettes in the tech tree.')}</span></div>
  </div>
}
