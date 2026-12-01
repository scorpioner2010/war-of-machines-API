import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { getResearchTree, getSiteCatalog, type ApiFaction, type ApiTree, type ApiVehicle } from './api'
import { getVehicleImage } from '../data/vehicleImages'

export type SiteVehicle = ApiVehicle & {
  routeId: string
  faction: string
  branchStyle: 'tracked' | 'bipedal'
  image: string
  treeLane: number
}

type SiteDataValue = {
  factions: ApiFaction[]
  vehicles: SiteVehicle[]
  loading: boolean
  error: string
  reload: () => Promise<void>
  getTree: (factionCode: string) => Promise<ApiTree>
  findVehicle: (routeId: string | undefined) => SiteVehicle | undefined
  findVehicleByApiId: (id: number) => SiteVehicle | undefined
  descriptionForFaction: (factionCode: string) => string
}

const SiteDataContext = createContext<SiteDataValue | null>(null)

function mapVehicle(vehicle: ApiVehicle, factions: ApiFaction[]): SiteVehicle {
  const faction = factions.find((item) => item.code === vehicle.factionCode)
  return {
    ...vehicle,
    routeId: vehicle.code ?? `vehicle-${vehicle.id}`,
    faction: vehicle.factionName || faction?.name || vehicle.factionCode,
    branchStyle: vehicle.branch?.toLowerCase() === 'biped' || vehicle.branch?.toLowerCase() === 'bipedal' ? 'bipedal' : 'tracked',
    image: getVehicleImage(vehicle.code),
    treeLane: 0,
  }
}

export function SiteDataProvider({ children }: { children: ReactNode }) {
  const [factions, setFactions] = useState<ApiFaction[]>([])
  const [vehicles, setVehicles] = useState<SiteVehicle[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const reload = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const catalog = await getSiteCatalog()
      setFactions(catalog.factions)
      setVehicles(catalog.vehicles.map((vehicle) => mapVehicle(vehicle, catalog.factions)))
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Catalog unavailable.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void reload()
  }, [reload])

  const value = useMemo<SiteDataValue>(() => ({
    factions,
    vehicles,
    loading,
    error,
    reload,
    getTree: getResearchTree,
    findVehicle: (routeId) => vehicles.find((vehicle) => vehicle.routeId === routeId || String(vehicle.id) === routeId),
    findVehicleByApiId: (id) => vehicles.find((vehicle) => vehicle.id === id),
    descriptionForFaction: (factionCode) => factions.find((faction) => faction.code === factionCode)?.description ?? '',
  }), [factions, vehicles, loading, error, reload])

  return <SiteDataContext.Provider value={value}>{children}</SiteDataContext.Provider>
}

export function useSiteData() {
  const context = useContext(SiteDataContext)
  if (!context) {
    throw new Error('useSiteData must be used inside SiteDataProvider')
  }
  return context
}
