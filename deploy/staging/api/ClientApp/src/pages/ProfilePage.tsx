import { useCallback, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Check, Flame, LoaderCircle, LockKeyhole, RotateCw, ShieldCheck, UserRound } from 'lucide-react'
import { LoadingPanel, PageHeading, Panel, StatusBadge } from '../components/Ui'
import { useLanguage } from '../app/Language'
import { useAuth } from '../app/Auth'
import { apiRequest, type PlayerStatistics } from '../app/api'
import { useSiteData } from '../app/SiteData'
import { getVehicleImage } from '../data/vehicleImages'

type ProfileTab = 'Overview' | 'Statistics' | 'My Vehicles' | 'Research Progress'
const tabs: ProfileTab[] = ['Overview', 'Statistics', 'My Vehicles', 'Research Progress']

function number(value: number) {
  return new Intl.NumberFormat(undefined, { maximumFractionDigits: 1 }).format(value)
}

export default function ProfilePage() {
  const { t } = useLanguage()
  const { player, loading: authLoading, reload } = useAuth()
  const playerId = player?.id
  const { vehicles } = useSiteData()
  const [tab, setTab] = useState<ProfileTab>('Overview')
  const [statsRecord, setStatsRecord] = useState<{ playerId: number; value: PlayerStatistics } | null>(null)
  const [statsLoadingFor, setStatsLoadingFor] = useState<number | null>(null)
  const [statsFailure, setStatsFailure] = useState<{ playerId: number; message: string } | null>(null)
  const statsRequestVersion = useRef(0)
  const [busyVehicleId, setBusyVehicleId] = useState<number | null>(null)
  const [profileRefreshing, setProfileRefreshing] = useState(false)
  const [amounts, setAmounts] = useState<Record<number, string>>({})
  const [actionError, setActionError] = useState('')

  const loadStats = useCallback(async () => {
    const requestVersion = ++statsRequestVersion.current
    if (!playerId) {
      setStatsRecord(null)
      setStatsLoadingFor(null)
      setStatsFailure(null)
      return
    }
    setStatsLoadingFor(playerId)
    setStatsFailure(null)
    try {
      const value = await apiRequest<PlayerStatistics>('/players/me/statistics')
      if (requestVersion === statsRequestVersion.current) {
        setStatsRecord({ playerId, value })
      }
    } catch (reason) {
      if (requestVersion === statsRequestVersion.current) {
        setStatsFailure({ playerId, message: reason instanceof Error ? reason.message : t('Statistics could not be loaded.') })
      }
    } finally {
      if (requestVersion === statsRequestVersion.current) {
        setStatsLoadingFor(null)
      }
    }
  }, [playerId, t])

  useEffect(() => {
    void loadStats()
    return () => {
      statsRequestVersion.current += 1
    }
  }, [loadStats])

  const stats = statsRecord && statsRecord.playerId === playerId ? statsRecord.value : null
  const statsError = statsFailure && statsFailure.playerId === playerId ? statsFailure.message : ''
  const statsLoading = playerId !== undefined && (statsLoadingFor === playerId || (statsRecord?.playerId !== playerId && statsFailure?.playerId !== playerId))

  async function changeActiveVehicle(vehicleId: number) {
    setBusyVehicleId(vehicleId)
    setActionError('')
    try {
      await apiRequest(`/players/me/active/${vehicleId}`, { method: 'PUT' })
      await reload()
      await loadStats()
    } catch (reason) {
      setActionError(reason instanceof Error ? reason.message : t('Action could not be completed.'))
    } finally {
      setBusyVehicleId(null)
    }
  }

  async function convertFreeXp(vehicleId: number) {
    const amount = Number(amounts[vehicleId] ?? '')
    if (!Number.isInteger(amount) || amount <= 0) {
      setActionError(t('Enter a positive amount of Free XP.'))
      return
    }
    setBusyVehicleId(vehicleId)
    setActionError('')
    try {
      await apiRequest(`/user-vehicles/${vehicleId}/convert-freexp`, { method: 'POST', body: JSON.stringify({ amount }) })
      await reload()
      await loadStats()
      setAmounts((current) => ({ ...current, [vehicleId]: '' }))
    } catch (reason) {
      setActionError(reason instanceof Error ? reason.message : t('Action could not be completed.'))
    } finally {
      setBusyVehicleId(null)
    }
  }

  async function refreshProfile() {
    setProfileRefreshing(true)
    setActionError('')
    try {
      const refreshedPlayer = await reload()
      if (refreshedPlayer) {
        await loadStats()
      }
    } finally {
      setProfileRefreshing(false)
    }
  }

  if (authLoading) {
    return <div className="page-stack"><PageHeading kicker={t('PILOT DOSSIER / PRIVATE')} title={t('My Profile')} description={t('Loading your RAV profile.')} /><LoadingPanel className="profile-loading" label={t('Loading profile…')} /></div>
  }

  if (!player) {
    return <div className="page-stack">
      <PageHeading kicker={t('PILOT DOSSIER / PRIVATE')} title={t('My Profile')} description={t('Your account profile, resources, vehicle collection, and combat history.')} actions={<StatusBadge tone="gold">{t('LOGIN REQUIRED')}</StatusBadge>} />
      <Panel className="guest-panel" title={t('PILOT ACCESS')} tag={t('GUEST')}>
        <div className="guest-icon"><LockKeyhole size={25} /></div><h2>{t('Your profile awaits.')}</h2><p>{t('Sign in with your RAV account to load your private profile and statistics.')}</p>
        <div className="guest-actions"><Link to="/login" className="button-link button-primary">{t('LOGIN')} <span>→</span></Link><Link to="/register" className="button-link button-secondary">{t('REGISTER')}</Link></div>
      </Panel>
    </div>
  }

  const activeVehicle = player.ownedVehicles.find((item) => item.isActive)
  const statsRows: [string, string][] = [
    ['Battles', number(stats?.battles ?? 0)], ['Wins', number(stats?.wins ?? 0)], ['Losses', number(stats?.losses ?? 0)], ['Draws', number(stats?.draws ?? 0)],
    ['Win rate', `${number(stats?.winRate ?? 0)}%`], ['Machines destroyed', number(stats?.kills ?? 0)], ['Total damage', number(stats?.damage ?? 0)], ['Average damage', number(stats?.averageDamage ?? 0)],
    ['Avg. destructions / battle', number(stats?.averageKills ?? 0)], ['MMR change', `${(stats?.mmrDelta ?? 0) > 0 ? '+' : ''}${number(stats?.mmrDelta ?? 0)}`],
    ['Last battle', stats?.lastBattleAt ? new Date(stats.lastBattleAt).toLocaleString() : '—'], ['XP earned', number(stats?.xpEarned ?? 0)],
  ]
  const openResearch = player.researchedVehicles.filter((item) => !player.ownedVehicles.some((owned) => owned.vehicleId === item.vehicleId))

  return <div className="page-stack">
    <PageHeading kicker={t('PILOT DOSSIER / PRIVATE')} title={t('My Profile')} description={t('Your live account profile, vehicle collection, research progress, and combat statistics.')} actions={<StatusBadge tone="lime">{t('CONNECTED ACCOUNT')}</StatusBadge>} />
    <div className="profile-header panel">
      <div className="profile-avatar">{player.username.slice(0, 2).toUpperCase()}<span /></div>
      <div className="profile-identity"><small>{t('RAV PILOT / ACCOUNT')}</small><h2>{player.username}</h2><span>{activeVehicle && <img className="profile-active-machine" src={getVehicleImage(activeVehicle.code)} alt="" />}<i /> {activeVehicle?.name ?? t('No active machine selected')}</span></div>
      <div className="profile-rating"><small>MMR</small><strong>{number(player.mmr)}</strong><span>{t('LIVE API DATA')}</span></div>
    </div>
    <div className="resource-row">{[['BOLTS', player.bolts, 'bolt'], ['FREE XP', player.freeXp, 'xp'], ['ADAMANT', player.adamant, 'adamant']].map(([label, value, kind]) => <div className={`resource-cell resource-${kind}`} key={label}><span>{t(String(label))}</span><strong>{number(Number(value))}</strong><small>{t('LIVE ACCOUNT BALANCE')}</small></div>)}</div>
    <div className="profile-tabs" role="tablist">{tabs.map((item) => <button type="button" role="tab" aria-selected={tab === item} onClick={() => setTab(item)} className={tab === item ? 'selected' : ''} key={item}>{t(item.toUpperCase())}</button>)}</div>
    {actionError && <p className="form-message error-message">{actionError}</p>}
    {tab === 'Overview' && (statsLoading ? <LoadingPanel label={t('Loading combat statistics…')} /> : statsError ? <div className="empty-panel"><strong>{t('Statistics could not be loaded.')}</strong><p>{statsError}</p><button type="button" className="button-link button-secondary" onClick={() => void loadStats()}>{t('RETRY')}</button></div> : <div className="profile-stat-grid">{statsRows.slice(0, 8).map(([label, value]) => <div className="profile-stat panel" key={label}><span>{t(label)}</span><strong>{value}</strong></div>)}</div>)}
    {tab === 'Statistics' && <Panel title={t('AGGREGATED RESULTS')} tag={t('LIVE API DATA')}>
      {statsLoading ? <LoadingPanel label={t('Loading combat statistics…')} /> : statsError ? <div className="empty-panel"><strong>{t('Statistics could not be loaded.')}</strong><p>{statsError}</p><button type="button" className="button-link button-secondary" onClick={() => void loadStats()}>{t('RETRY')}</button></div> : <>
        <div className="stats-table">{statsRows.map(([label, value]) => <div key={label}><span>{t(label)}</span><strong>{value}</strong></div>)}</div>
        {stats?.vehicles.length ? <><h3 className="panel-subtitle">{t('PER-VEHICLE RESULTS')}</h3><div className="stats-table">{stats.vehicles.map((item) => <div className="vehicle-result-row" key={item.vehicleId}><img src={getVehicleImage(item.code)} alt="" loading="lazy" /><span>{item.name} · {t('Battles')}</span><strong>{item.battles} / {number(item.winRate)}%</strong></div>)}</div></> : <div className="zero-state"><Check size={18} /><span>{t('No completed battles are recorded yet.')}</span></div>}
      </>}
    </Panel>}
    {tab === 'My Vehicles' && <Panel title={t('MACHINE RECORDS')} tag={t('LIVE API DATA')}>
      <div className="my-vehicles-list">{player.ownedVehicles.map((owned) => {
        const vehicle = vehicles.find((item) => item.id === owned.vehicleId)
        return <div className="account-vehicle-row" key={owned.vehicleId}>
          <img className="machine-icon" src={getVehicleImage(owned.code)} alt="" loading="lazy" />
          <span><strong>{owned.name}</strong><small>{vehicle?.faction ?? owned.code} · {number(owned.xp)} XP</small></span>
          {owned.isActive ? <StatusBadge tone="lime">{t('ACTIVE')}</StatusBadge> : <button type="button" className="text-button" disabled={busyVehicleId !== null || profileRefreshing} aria-busy={busyVehicleId === owned.vehicleId} onClick={() => void changeActiveVehicle(owned.vehicleId)}>{busyVehicleId === owned.vehicleId && <LoaderCircle size={13} className="loading-spinner" />}{t(busyVehicleId === owned.vehicleId ? 'Working…' : 'Set active')}</button>}
          <Link to={`/vehicles/${encodeURIComponent(owned.code)}`} aria-label={`${t('View details')}: ${owned.name}`}><ArrowRight size={15} /></Link>
        </div>
      })}</div>
      {!player.ownedVehicles.length && <div className="zero-state"><UserRound size={18} /><span>{t('Your owned vehicles will appear here.')}</span></div>}
    </Panel>}
    {tab === 'Research Progress' && <Panel title={t('RESEARCH PROGRESS')} tag={t('LIVE API DATA')}>
      <div className="research-progress-list">{player.ownedVehicles.map((owned) => <div className="research-progress-row" key={owned.vehicleId}><img className="machine-icon" src={getVehicleImage(owned.code)} alt="" loading="lazy" /><span><strong>{owned.name}</strong><small>{owned.isResearched ? t('RESEARCHED AND OWNED') : t('OWNED')}</small></span><b>{number(owned.xp)} XP</b>
        {player.freeXp > 0 && <div className="free-xp-convert"><input type="number" min="1" max={player.freeXp} value={amounts[owned.vehicleId] ?? ''} onChange={(event) => setAmounts((current) => ({ ...current, [owned.vehicleId]: event.target.value }))} aria-label={t('Free XP to convert')} placeholder={t('Free XP')} disabled={busyVehicleId !== null || profileRefreshing} /><button type="button" className="text-button" disabled={busyVehicleId !== null || profileRefreshing} aria-busy={busyVehicleId === owned.vehicleId} onClick={() => void convertFreeXp(owned.vehicleId)}>{busyVehicleId === owned.vehicleId && <LoaderCircle size={13} className="loading-spinner" />}{t(busyVehicleId === owned.vehicleId ? 'Working…' : 'Convert Free XP')}</button></div>}
      </div>)}</div>
      {openResearch.length > 0 && <><h3 className="panel-subtitle">{t('UNOWNED RESEARCH')}</h3><div className="my-vehicles-list">{openResearch.map((item) => <div key={item.vehicleId}><img className="machine-icon" src={getVehicleImage(item.code)} alt="" loading="lazy" /><span><strong>{item.name}</strong><small>{t('Researched and ready to purchase')}</small></span><Link to={`/vehicles/${encodeURIComponent(item.code)}`} className="inline-action">{t('View details')} <ArrowRight size={13} /></Link></div>)}</div></>}
      {!player.ownedVehicles.length && <div className="zero-state"><RotateCw size={18} /><span>{t('Research progress will appear after your first account is created.')}</span></div>}
      <p className="body-copy"><ShieldCheck size={14} /> {t('Research XP, vehicle ownership, and account resources are synchronized with the API.')}</p>
    </Panel>}
    <div className="profile-actions"><span><Flame size={14} /> {t('PROFILE SYNCHRONIZED WITH THE RAV API')}</span><button type="button" className="text-button" disabled={profileRefreshing || busyVehicleId !== null} aria-busy={profileRefreshing} onClick={() => void refreshProfile()}>{profileRefreshing && <LoaderCircle size={13} className="loading-spinner" />}{t(profileRefreshing ? 'Refreshing profile…' : 'REFRESH PROFILE')}</button></div>
  </div>
}
