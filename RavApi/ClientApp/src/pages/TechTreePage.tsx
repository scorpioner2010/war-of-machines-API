import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, LockKeyhole, RotateCcw, ZoomIn, ZoomOut } from 'lucide-react'
import { LoadingPanel, PageHeading, Panel, StatusBadge } from '../components/Ui'
import { getFactionCode } from '../data/vehicles'
import { useLanguage } from '../app/Language'
import { useSiteData, type SiteVehicle } from '../app/SiteData'
import { type ApiTree } from '../app/api'

const columnWidth = 224
const columnGap = 30
const rowHeight = 64
const rowGap = 32

type ResearchNode = {
  id: number
  key: string
  faction: string
  level: number
  lane: number
  vehicle?: SiteVehicle
}

export default function TechTreePage() {
  const { t } = useLanguage()
  const { factions, loading: catalogLoading, error: catalogError, reload, getTree, findVehicleByApiId, descriptionForFaction } = useSiteData()
  const [selectedFactionCode, setSelectedFactionCode] = useState('')
  const [tree, setTree] = useState<ApiTree | null>(null)
  const [treeLoading, setTreeLoading] = useState(true)
  const [treeError, setTreeError] = useState('')
  const [treeReloadToken, setTreeReloadToken] = useState(0)
  const [zoom, setZoom] = useState(100)

  useEffect(() => {
    if (!selectedFactionCode && factions.length) {
      setSelectedFactionCode(factions[0].code)
    }
  }, [factions, selectedFactionCode])

  useEffect(() => {
    if (!selectedFactionCode) {
      return
    }
    let cancelled = false
    setTreeLoading(true)
    setTreeError('')
    setTree(null)
    void getTree(selectedFactionCode).then((result) => {
      if (!cancelled) {
        setTree(result)
      }
    }).catch((reason: unknown) => {
      if (!cancelled) {
        setTree(null)
        setTreeError(reason instanceof Error ? reason.message : 'Research tree unavailable.')
      }
    }).finally(() => {
      if (!cancelled) {
        setTreeLoading(false)
      }
    })
    return () => { cancelled = true }
  }, [selectedFactionCode, getTree, treeReloadToken])

  const selectedFaction = factions.find((faction) => faction.code === selectedFactionCode)
  const researchNodes = useMemo(() => {
    if (!tree) {
      return [] as ResearchNode[]
    }
    const positions = new Map<number, number>()
    const levels = [...new Set(tree.nodes.map((node) => node.level))].sort((a, b) => a - b)
    for (const level of levels) {
      const current = tree.nodes.filter((node) => node.level === level)
      const ordered = current.map((node) => {
        const predecessorLanes = tree.edges
          .filter((edge) => edge.toId === node.id)
          .map((edge) => positions.get(edge.fromId))
          .filter((lane): lane is number => lane !== undefined)
        const target = predecessorLanes.length ? predecessorLanes.reduce((sum, lane) => sum + lane, 0) / predecessorLanes.length : node.id
        return { node, target }
      }).sort((a, b) => a.target - b.target || a.node.id - b.node.id)
      ordered.forEach(({ node }, index) => positions.set(node.id, index))
    }
    return tree.nodes.map((node) => ({
      id: node.id,
      key: node.code ?? `locked-${node.id}`,
      faction: node.factionName,
      level: node.level,
      lane: positions.get(node.id) ?? 0,
      vehicle: node.isVisible ? findVehicleByApiId(node.id) : undefined,
    }))
  }, [tree, findVehicleByApiId])

  const factionEdges = useMemo(() => tree?.edges ?? [], [tree])
  const byId = useMemo(() => new Map(researchNodes.map((node) => [node.id, node])), [researchNodes])
  const columns = Math.max(1, ...researchNodes.map((node) => node.lane + 1))
  const rows = Math.max(1, ...researchNodes.map((node) => node.level))
  const width = columns * columnWidth + (columns - 1) * columnGap
  const height = rows * rowHeight + (rows - 1) * rowGap
  const scale = zoom / 100
  const boardStyle = { width: `${width * scale}px`, height: `${height * scale}px` }
  const canvasStyle = {
    width: `${width}px`,
    height: `${height}px`,
    transform: `scale(${scale})`,
    gridTemplateColumns: `repeat(${columns}, ${columnWidth}px)`,
    gridTemplateRows: `repeat(${rows}, ${rowHeight}px)`,
  }
  const arrowId = `research-arrow-${getFactionCode(selectedFaction?.name ?? selectedFactionCode).toLowerCase()}`

  function edgePath(fromId: number, toId: number) {
    const from = byId.get(fromId)
    const to = byId.get(toId)
    if (!from || !to) {
      return ''
    }
    const x1 = from.lane * (columnWidth + columnGap) + columnWidth / 2
    const y1 = (rows - from.level) * (rowHeight + rowGap)
    const x2 = to.lane * (columnWidth + columnGap) + columnWidth / 2
    const y2 = (rows - to.level) * (rowHeight + rowGap) + rowHeight
    const railY = Math.round((y1 + y2) / 2)
    return `M ${x1} ${y1} V ${railY} H ${x2} V ${y2}`
  }

  if (catalogLoading) {
    return <div className="page-stack"><LoadingPanel label={t('Loading live catalog…')} /></div>
  }
  if (catalogError) {
    return <div className="page-stack"><div className="empty-panel"><strong>{t('Catalog could not be loaded.')}</strong><p>{catalogError}</p><button type="button" className="button-link button-secondary" onClick={() => void reload()}>{t('RETRY')}</button></div></div>
  }

  return <div className="page-stack">
    <PageHeading kicker={t('RESEARCH ARCHIVE / CURRENT LINKS')} title={t('Tech Tree')} description={t('Follow verified research links from available machines toward locked future research.')} actions={<StatusBadge tone="cyan">{t('LIVE API RESEARCH TREE')}</StatusBadge>} />
    <Panel className="tree-panel">
      <div className="tree-toolbar">
        <div className="tree-faction-tabs" role="tablist" aria-label={t('Faction branch')}>
          {factions.map((faction) => <button type="button" role="tab" aria-selected={selectedFactionCode === faction.code} className={selectedFactionCode === faction.code ? 'selected' : ''} onClick={() => { setZoom(100); if (selectedFactionCode !== faction.code) { setTree(null); setTreeLoading(true); setTreeError(''); setSelectedFactionCode(faction.code) } }} key={faction.code}>
            <span>{getFactionCode(faction.name)}</span>{faction.name}
          </button>)}
        </div>
        <div className="tree-zoom" aria-label={t('Tree zoom controls')}>
          <button type="button" aria-label={t('Zoom out')} onClick={() => setZoom((value) => Math.max(55, value - 10))}><ZoomOut size={14} /></button>
          <span>{zoom}%</span>
          <button type="button" aria-label={t('Zoom in')} onClick={() => setZoom((value) => Math.min(125, value + 10))}><ZoomIn size={14} /></button>
          <button type="button" aria-label={t('Reset zoom')} onClick={() => setZoom(100)}><RotateCcw size={13} /></button>
        </div>
      </div>

      {selectedFaction && <section className={`tree-board ${tree?.nodes.some((node) => node.branch?.toLowerCase().startsWith('biped')) ? 'tree-nova' : ''}`}>
        <header className="tree-board-head">
          <div><span className="eyebrow small">{t('VERIFIED RESEARCH GRAPH')}</span><h2>{selectedFaction.name}</h2><p>{t(descriptionForFaction(selectedFaction.code))}</p></div>
          <span className="tree-count"><i>{treeLoading ? '…' : researchNodes.length}</i> {t('RESEARCH NODES')}</span>
        </header>
        {treeLoading && <LoadingPanel label={t('Loading research tree…')} />}
        {!treeLoading && treeError && <div className="empty-panel"><strong>{t('Research tree could not be loaded.')}</strong><p>{treeError}</p><button type="button" className="button-link button-secondary" onClick={() => { setTreeLoading(true); setTreeReloadToken((value) => value + 1) }}>{t('RETRY')}</button></div>}
        {!treeLoading && !treeError && !!researchNodes.length && <div className="tree-viewport" key={`${selectedFactionCode}-${zoom}`}>
          <div className="tree-scale-stage" style={boardStyle}>
            <div className="tree-canvas" style={canvasStyle}>
              <svg className="tree-links" viewBox={`0 0 ${width} ${height}`} aria-hidden="true">
                <defs><marker id={arrowId} markerWidth="12" markerHeight="12" refX="10" refY="6" orient="auto" markerUnits="userSpaceOnUse"><path d="M 0 0 L 11 6 L 0 12 Z" /></marker></defs>
                {factionEdges.map((edge) => <path key={`${edge.fromId}-${edge.toId}`} d={edgePath(edge.fromId, edge.toId)} markerEnd={`url(#${arrowId})`} />)}
              </svg>
              {researchNodes.map((node) => <ResearchNodeCard key={node.key} node={node} rows={rows} t={t} />)}
            </div>
          </div>
        </div>}
        {!treeLoading && !treeError && !researchNodes.length && <div className="empty-panel"><strong>{t('No research nodes are available.')}</strong></div>}
        <footer className="tree-board-foot"><span><i className="tree-legend-open" /> {t('Available machine')}</span><span><i className="tree-legend-locked" /> {t('Locked future research')}</span><span>{t('Current tree is loaded directly from the RAV API.')}</span></footer>
      </section>}
      <div className="tree-note"><strong>{t('BRANCH SCOPE')}</strong><p>{t('Open machines use their supplied images. Locked research uses one generic robot silhouette until its identity is confirmed.')}</p></div>
    </Panel>
  </div>
}

function ResearchNodeCard({ node, rows, t }: { node: ResearchNode; rows: number; t: ReturnType<typeof useLanguage>['t'] }) {
  const vehicle = node.vehicle
  const contents = <>
    <div className="tree-node-icon">
      {vehicle ? <img src={vehicle.image} alt="" loading="lazy" /> : <RobotSilhouette />}
      {vehicle ? <i className="tree-node-signal" /> : <span className="tree-lock-mark"><LockKeyhole size={12} /></span>}
    </div>
    <div className="tree-node-info">
      <small>{t(vehicle ? (vehicle.level === 1 ? 'STARTER MACHINE' : 'AVAILABLE MACHINE') : 'LOCKED RESEARCH')}</small>
      <strong>{vehicle?.name ?? t('UNREVEALED MACHINE')}</strong>
      <div className="tree-node-meta">
        <span>{t('LEVEL {level}', { level: node.level })}</span>
        {vehicle && <span className="tree-node-link">{t('DETAILS')} <ArrowRight size={12} /></span>}
      </div>
    </div>
  </>

  return <article className={`tree-node ${vehicle ? 'tree-node-open' : 'tree-node-locked'}`} style={{ gridColumn: node.lane + 1, gridRow: rows - node.level + 1 }}>
    {vehicle ? <Link to={`/vehicles/${encodeURIComponent(vehicle.routeId)}`} aria-label={`${t('View details')}: ${vehicle.name}`}>{contents}</Link> : <div aria-label={t('Locked future research')}>{contents}</div>}
  </article>
}

function RobotSilhouette() {
  return <svg className="robot-silhouette" viewBox="0 0 96 96" role="img" aria-label="">
    <path d="M35 14h26l5 10v10H30V24l5-10Zm-3 25h32l8 11-4 17H55l-2 15H43l-2-15H28l-4-17 8-11Zm-4 4-12 8-3 19h11l5-13m41-14 12 8 3 19H74l-5-13M40 27h5m6 0h5M43 49h10" />
    <path d="M37 67 27 84h12l6-7m14-10 10 17H57l-6-7" />
  </svg>
}
