import { useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, ArrowRight, Database, LoaderCircle, LockKeyhole, ShoppingCart, Sparkles } from 'lucide-react'
import { LoadingPanel, LoadingState, PageHeading, Panel, StatusBadge } from '../components/Ui'
import { useLanguage } from '../app/Language'
import { useSiteData } from '../app/SiteData'
import { useAuth } from '../app/Auth'
import { apiRequest, type ApiTree } from '../app/api'
import { getVehicleImage } from '../data/vehicleImages'
import NotFoundPage from './NotFoundPage'

function formatNumber(value: number | null | undefined) {
  if (value === null || value === undefined) {
    return null
  }
  return new Intl.NumberFormat(undefined, { maximumFractionDigits: 2 }).format(value)
}

function formatDuration(seconds: number | null | undefined, t: ReturnType<typeof useLanguage>['t']) {
  if (seconds === null || seconds === undefined) {
    return null
  }
  return seconds < 60
    ? `${formatNumber(seconds)} ${t('s')}`
    : `${formatNumber(seconds / 60)} ${t('min')}`
}

export default function VehicleDetailPage() {
  const { id } = useParams()
  const { t } = useLanguage()
  const { vehicles, loading: catalogLoading, error: catalogError, reload: reloadCatalog, getTree, descriptionForFaction } = useSiteData()
  const { player, loading: authLoading, reload: reloadPlayer } = useAuth()
  const vehicle = vehicles.find((item) => item.routeId === id || String(item.id) === id || item.routeId === (id === 'n-16-whitecap' ? 'nv_l1_starter' : id))
  const [tree, setTree] = useState<ApiTree | null>(null)
  const [treeLoading, setTreeLoading] = useState(true)
  const [treeError, setTreeError] = useState('')
  const [treeReloadToken, setTreeReloadToken] = useState(0)
  const [actionBusy, setActionBusy] = useState(false)
  const [actionError, setActionError] = useState('')
  const [actionMessage, setActionMessage] = useState('')

  useEffect(() => {
    if (!vehicle) {
      return
    }
    let cancelled = false
    setTree(null)
    setTreeLoading(true)
    setTreeError('')
    void getTree(vehicle.factionCode).then((value) => {
      if (!cancelled) {
        setTree(value)
      }
    }).catch((reason: unknown) => {
      if (!cancelled) {
        setTree(null)
        setTreeError(reason instanceof Error ? reason.message : t('Research tree could not be loaded.'))
      }
    }).finally(() => {
      if (!cancelled) {
        setTreeLoading(false)
      }
    })
    return () => { cancelled = true }
  }, [vehicle, getTree, treeReloadToken, t])

  const owned = player?.ownedVehicles.find((item) => item.vehicleId === vehicle?.id)
  const researched = player?.researchedVehicles.some((item) => item.vehicleId === vehicle?.id) ?? false
  const predecessorOptions = useMemo(() => {
    if (!vehicle || !player) {
      return []
    }
    return vehicle.researchFrom.map((requirement) => {
      const predecessor = player.ownedVehicles.find((item) => item.vehicleId === requirement.predecessorVehicleId)
      const node = tree?.nodes.find((item) => item.id === requirement.predecessorVehicleId)
      return { requirement, predecessor, name: node?.name ?? predecessor?.name ?? t('Required predecessor') }
    })
  }, [vehicle, player, tree, t])
  const researchChoice = predecessorOptions.find((item) => item.predecessor && item.predecessor.xp >= item.requirement.requiredXp)
  const directNeighbors = useMemo(() => {
    if (!vehicle || !tree) {
      return { previous: [], next: [] }
    }
    const previousIds = tree.edges.filter((edge) => edge.toId === vehicle.id).map((edge) => edge.fromId)
    const nextIds = tree.edges.filter((edge) => edge.fromId === vehicle.id).map((edge) => edge.toId)
    return {
      previous: tree.nodes.filter((node) => previousIds.includes(node.id) && node.isVisible),
      next: tree.nodes.filter((node) => nextIds.includes(node.id) && node.isVisible),
    }
  }, [vehicle, tree])

  if (catalogLoading) {
    return <div className="page-stack"><LoadingPanel label={t('Loading live catalog…')} /></div>
  }
  if (!vehicle) {
    return catalogError ? <div className="page-stack"><div className="empty-panel"><strong>{t('Catalog could not be loaded.')}</strong><p>{catalogError}</p><button type="button" className="button-link button-secondary" onClick={() => void reloadCatalog()}>{t('RETRY')}</button></div></div> : <NotFoundPage />
  }

  const factionCode = vehicle.factionCode.split('_').map((part) => part[0]).join('').slice(0, 3).toUpperCase()
  const specs: [string, string | null][] = [
    ['Hit points', formatNumber(vehicle.hp)],
    ['Damage', vehicle.damageMin == null || vehicle.damageMax == null ? null : `${formatNumber(vehicle.damageMin)}–${formatNumber(vehicle.damageMax)}`],
    ['Penetration', formatNumber(vehicle.penetration)],
    ['Top speed', formatNumber(vehicle.speed)],
    ['Acceleration', formatNumber(vehicle.acceleration)],
    ['Engine power', formatNumber(vehicle.enginePower)],
    ['Accuracy', formatNumber(vehicle.accuracy)],
    ['Aim time', formatDuration(vehicle.aimTime, t)],
    ['Reload time', formatDuration(vehicle.reloadTime, t)],
    ['Ammunition', formatNumber(vehicle.shellsCount)],
    ['Hull armor', vehicle.hullArmor],
    ['Turret armor', vehicle.turretArmor],
    ['View range', formatNumber(vehicle.viewRange)],
    ['Traverse speed', formatNumber(vehicle.traverseSpeed)],
    ['Turret traverse speed', formatNumber(vehicle.turretTraverseSpeed)],
    ['Research cost', vehicle.researchFrom.length ? `${Math.min(...vehicle.researchFrom.map((item) => item.requiredXp)).toLocaleString()} XP` : t('No XP required')],
    ['Purchase cost', `${vehicle.purchaseCost.toLocaleString()} ${t('Bolts')}`],
  ]

  async function runAction(action: 'research' | 'buy' | 'active') {
    if (!vehicle || !player) {
      return
    }
    setActionBusy(true)
    setActionError('')
    setActionMessage('')
    try {
      if (action === 'research') {
        const body = researchChoice ? { predecessorVehicleId: researchChoice.requirement.predecessorVehicleId } : {}
        await apiRequest(`/user-vehicles/research/${vehicle.id}`, { method: 'POST', body: JSON.stringify(body) })
        setActionMessage(t('Research completed.'))
      } else if (action === 'buy') {
        await apiRequest(`/user-vehicles/me/buy/${encodeURIComponent(vehicle.code ?? '')}`, { method: 'POST', body: '{}' })
        setActionMessage(t('Vehicle purchased.'))
      } else {
        await apiRequest(`/players/me/active/${vehicle.id}`, { method: 'PUT' })
        setActionMessage(t('Active vehicle updated.'))
      }
      await reloadPlayer()
    } catch (reason) {
      setActionError(reason instanceof Error ? reason.message : t('Action could not be completed.'))
    } finally {
      setActionBusy(false)
    }
  }

  return <div className="page-stack">
    <Link to="/vehicles" className="back-link"><ArrowLeft size={14} /> {t('BACK TO VEHICLE CATALOG')}</Link>
    <PageHeading kicker={`${vehicle.faction.toUpperCase()} / ${t('LEVEL {level}', { level: vehicle.level })}`} title={vehicle.name ?? ''} description={t(vehicle.description || 'A {class} {branch} platform in the {faction} line.', { class: vehicle.class ?? 'Combat', branch: vehicle.branchStyle === 'tracked' ? t('Tracked') : t('Bipedal'), faction: vehicle.faction })} actions={<StatusBadge tone={vehicle.branchStyle === 'tracked' ? 'gold' : 'cyan'}>{t(vehicle.branchStyle === 'tracked' ? 'TRACKED PLATFORM' : 'BIPEDAL PLATFORM')}</StatusBadge>} />
    <div className="vehicle-detail-layout">
      <div className="vehicle-detail-main">
        <Panel title={t('TECHNICAL SPECIFICATIONS')} tag={t('LIVE API DATA')} className="detail-feature-panel">
          <div className="detail-feature-layout">
            <div className="detail-visual-column">
              <div className="detail-visual-caption"><span>{t('MACHINE VISUAL')}</span><small>{vehicle.code ?? ''}</small></div>
              <div className={`detail-robot-stage ${vehicle.branchStyle}`}><img className="detail-robot-render" src={vehicle.image} alt={t('Robot render of {name}', { name: vehicle.name ?? '' })} /></div>
            </div>
            <div className="detail-specs-column">
              <div className="spec-table">
                {specs.map(([label, value]) => <div className="spec-row" key={label}><span>{t(label)}</span><strong>{value ?? t('Unavailable')}</strong></div>)}
              </div>
              <div className="spec-foot"><Database size={14} /> {t('Specifications are loaded from the RAV API catalog.')}</div>
            </div>
          </div>
        </Panel>
      </div>
      <aside className="vehicle-detail-rail">
        <Panel title={t('IDENTIFICATION')} tag={t('LIVE API DATA')}>
          <div className="id-card-name"><span className="faction-sigil">{factionCode}</span><div><strong>{vehicle.name}</strong><small>{vehicle.faction}</small></div></div>
          <div className="rail-fact"><span>{t('API CODE')}</span><strong>{vehicle.code}</strong></div>
          <div className="rail-fact"><span>{t('LEVEL')}</span><strong>{vehicle.level}</strong></div>
          <div className="rail-fact"><span>{t('CLASS')}</span><strong>{t(vehicle.class ?? 'Combat')}</strong></div>
          <div className="rail-fact"><span>{t('PLATFORM')}</span><strong>{t(vehicle.branchStyle === 'tracked' ? 'Tracked' : 'Bipedal')}</strong></div>
        </Panel>
        {authLoading ? <Panel title={t('PILOT ACTIONS')} tag={t('Checking session…')}><LoadingState label={t('Checking session…')} /></Panel> : player ? <Panel title={t('PILOT ACTIONS')} tag={t('ACCOUNT')}>
          {!owned && !researched && <button type="button" className="button-link button-primary vehicle-action" disabled={actionBusy || (vehicle.researchFrom.length > 0 && !researchChoice)} aria-busy={actionBusy} onClick={() => void runAction('research')}>{actionBusy ? <LoaderCircle size={15} className="loading-spinner" /> : <Sparkles size={15} />} {actionBusy ? t('Working…') : t('Research vehicle')}</button>}
          {!owned && researched && <button type="button" className="button-link button-primary vehicle-action" disabled={actionBusy || player.bolts < vehicle.purchaseCost} aria-busy={actionBusy} onClick={() => void runAction('buy')}>{actionBusy ? <LoaderCircle size={15} className="loading-spinner" /> : <ShoppingCart size={15} />} {actionBusy ? t('Working…') : t('Buy for {cost} Bolts', { cost: vehicle.purchaseCost.toLocaleString() })}</button>}
          {owned && !owned.isActive && <button type="button" className="button-link button-secondary vehicle-action" disabled={actionBusy} aria-busy={actionBusy} onClick={() => void runAction('active')}>{actionBusy && <LoaderCircle size={15} className="loading-spinner" />}{t(actionBusy ? 'Working…' : 'Set as active vehicle')}</button>}
          {owned?.isActive && <StatusBadge tone="lime">{t('ACTIVE VEHICLE')}</StatusBadge>}
          {vehicle.researchFrom.length > 0 && !owned && !researched && (researchChoice ? <p className="action-requirement"><img src={getVehicleImage(researchChoice.predecessor?.code)} alt="" loading="lazy" /><span>{t('Research from {name}: {xp} XP available', { name: researchChoice.name, xp: researchChoice.predecessor?.xp ?? 0 })}</span></p> : <p className="action-requirement">{predecessorOptions.length ? t('Research requires an owned predecessor with enough XP.') : t('Research requires an owned predecessor.')}</p>)}
          {researched && !owned && player.bolts < vehicle.purchaseCost && <p className="action-requirement">{t('Not enough Bolts for this vehicle.')}</p>}
          {actionError && <p className="form-message error-message">{actionError}</p>}{actionMessage && <p className="form-message success-message">{actionMessage}</p>}
        </Panel> : <Panel title={t('PILOT ACTIONS')} tag={t('LOGIN REQUIRED')}><div className="guest-actions"><Link to="/login" className="button-link button-primary"><LockKeyhole size={14} /> {t('Login')}</Link><Link to="/register" className="button-link button-secondary">{t('Register')}</Link></div></Panel>}
        <Panel title={t('RESEARCH BRANCH')} tag={factionCode}>
          <div className="detail-branch">{treeLoading ? <LoadingState label={t('Loading research branch…')} /> : treeError ? <div className="branch-load-error"><p>{t('Research tree could not be loaded.')}</p><button type="button" className="text-button" onClick={() => setTreeReloadToken((value) => value + 1)}>{t('RETRY')}</button></div> : <>{[...directNeighbors.previous.map((item) => ({ item, direction: 'PREVIOUS MACHINE' })), ...directNeighbors.next.map((item) => ({ item, direction: 'NEXT MACHINE' }))].map(({ item, direction }) => <Link key={`${direction}-${item.id}`} to={`/vehicles/${encodeURIComponent(item.code ?? String(item.id))}`}><img src={getVehicleImage(item.code)} alt="" loading="lazy" /><span>T{item.level}</span>{item.name}<i>{t(direction)}</i></Link>)}{!directNeighbors.previous.length && !directNeighbors.next.length && <p className="body-copy">{t(descriptionForFaction(vehicle.factionCode))}</p>}</>}</div>
        </Panel>
      </aside>
    </div>
    {!treeLoading && !treeError && <div className="vehicle-neighbors"><div>{directNeighbors.previous.map((item) => <Link key={item.id} to={`/vehicles/${encodeURIComponent(item.code ?? String(item.id))}`}><img src={getVehicleImage(item.code)} alt="" loading="lazy" /><span><small><ArrowLeft size={13} /> {t('PREVIOUS MACHINE')}</small><strong>{item.name}</strong></span></Link>)}</div><div>{directNeighbors.next.map((item) => <Link key={item.id} to={`/vehicles/${encodeURIComponent(item.code ?? String(item.id))}`}><img src={getVehicleImage(item.code)} alt="" loading="lazy" /><span><small>{t('NEXT MACHINE')} <ArrowRight size={13} /></small><strong>{item.name}</strong></span></Link>)}</div></div>}
  </div>
}
