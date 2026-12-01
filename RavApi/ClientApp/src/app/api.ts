export class ApiError extends Error {
  public readonly status: number

  constructor(message: string, status: number) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

export interface ApiFaction {
  id: number
  code: string
  name: string
  description: string
}

export interface ApiResearchRequirement {
  predecessorVehicleId: number
  requiredXp: number
}

export interface ApiVehicle {
  id: number
  code: string | null
  name: string | null
  factionCode: string
  factionName: string
  branch: string | null
  class: string | null
  level: number
  purchaseCost: number
  isVisible: boolean
  description: string | null
  hp: number | null
  shellSpeed: number | null
  shellsCount: number | null
  damageMin: number | null
  damageMax: number | null
  penetration: number | null
  viewRange: number | null
  reloadTime: number | null
  accuracy: number | null
  aimTime: number | null
  speed: number | null
  acceleration: number | null
  enginePower: number | null
  traverseAcceleration: number | null
  traverseSpeed: number | null
  turretTraverseSpeed: number | null
  turretArmor: string | null
  hullArmor: string | null
  researchFrom: ApiResearchRequirement[]
}

export interface ApiTree {
  nodes: ApiVehicle[]
  edges: { fromId: number; toId: number; requiredXp: number }[]
}

export interface PlayerProfile {
  id: number
  username: string
  isAdmin: boolean
  mmr: number
  bolts: number
  adamant: number
  freeXp: number
  activeVehicleId: number
  activeVehicleCode: string
  activeVehicleName: string
  ownedVehicles: {
    vehicleId: number
    code: string
    name: string
    isActive: boolean
    xp: number
    isResearched: boolean
  }[]
  researchedVehicles: { vehicleId: number; code: string; name: string }[]
}

export interface PlayerStatistics {
  username: string
  mmr: number
  bolts: number
  adamant: number
  freeXp: number
  battles: number
  wins: number
  losses: number
  draws: number
  winRate: number
  kills: number
  damage: number
  averageDamage: number
  averageKills: number
  xpEarned: number
  boltsEarned: number
  freeXpEarned: number
  mmrDelta: number
  lastBattleAt: string | null
  vehicles: {
    vehicleId: number
    code: string
    name: string
    tier: number
    isOwned: boolean
    isActive: boolean
    currentXp: number
    battles: number
    wins: number
    losses: number
    draws: number
    winRate: number
    kills: number
    damage: number
    averageDamage: number
    averageKills: number
    bestKills: number
    bestDamage: number
    xpEarned: number
    lastPlayedAt: string | null
  }[]
}

export interface UserVehiclesResponse {
  freeXp: number
  vehicles: {
    id: number
    vehicleId: number
    vehicleCode: string
    vehicleName: string
    xp: number
    isActive: boolean
    isResearched: boolean
  }[]
}

let csrfToken: string | null = null
let csrfTokenRequest: Promise<string> | null = null
let refreshPromise: Promise<boolean> | null = null

async function responseMessage(response: Response): Promise<string> {
  const raw = await response.text()
  if (!raw) {
    return response.statusText || `Request failed (${response.status})`
  }

  try {
    const value: unknown = JSON.parse(raw)
    if (typeof value === 'string') {
      return value
    }
    if (value && typeof value === 'object') {
      const record = value as Record<string, unknown>
      const message = record.message ?? record.detail ?? record.title
      if (typeof message === 'string') {
        return message
      }
    }
  } catch {
    return raw
  }
  return raw
}

async function getCsrfToken(force = false): Promise<string> {
  if (csrfTokenRequest) {
    return csrfTokenRequest
  }
  if (csrfToken && !force) {
    return csrfToken
  }
  if (force) {
    csrfToken = null
  }

  const request = (async () => {
    const response = await fetch('/auth/web/csrf', { credentials: 'same-origin' })
    if (!response.ok) {
      throw new ApiError(await responseMessage(response), response.status)
    }
    const result = await response.json() as { requestToken: string }
    csrfToken = result.requestToken
    return csrfToken
  })()
  csrfTokenRequest = request
  try {
    return await request
  } finally {
    if (csrfTokenRequest === request) {
      csrfTokenRequest = null
    }
  }
}

function isUnsafeMethod(method: string): boolean {
  return !['GET', 'HEAD', 'OPTIONS', 'TRACE'].includes(method.toUpperCase())
}

async function sendWithCsrfRetry(send: (token: string) => Promise<Response>): Promise<Response> {
  const firstResponse = await send(await getCsrfToken())
  if (firstResponse.status !== 400) {
    return firstResponse
  }

  const message = await responseMessage(firstResponse.clone())
  if (!message.toLowerCase().includes('invalid anti-forgery token')) {
    return firstResponse
  }

  return send(await getCsrfToken(true))
}

async function sendWebsiteAuth(path: string, body?: unknown): Promise<Response> {
  const serializedBody = body === undefined ? undefined : JSON.stringify(body)
  return sendWithCsrfRetry((token) => fetch(path, {
    method: 'POST',
    credentials: 'same-origin',
    headers: {
      'Content-Type': 'application/json',
      'X-RAV-CSRF': token,
    },
    body: serializedBody,
  }))
}

async function refreshWebsiteSession(): Promise<boolean> {
  if (!refreshPromise) {
    refreshPromise = (async () => {
      try {
        const response = await sendWebsiteAuth('/auth/web/refresh')
        return response.ok
      } catch {
        return false
      } finally {
        refreshPromise = null
      }
    })()
  }
  return refreshPromise
}

export async function websiteLogin(username: string, password: string): Promise<void> {
  const response = await sendWebsiteAuth('/auth/web/login', { username, password })
  if (!response.ok) {
    throw new ApiError(await responseMessage(response), response.status)
  }
}

export async function websiteRegister(username: string, password: string): Promise<void> {
  const response = await sendWebsiteAuth('/auth/web/register', { username, password })
  if (!response.ok) {
    throw new ApiError(await responseMessage(response), response.status)
  }
}

export async function websiteLogout(): Promise<void> {
  const response = await sendWebsiteAuth('/auth/web/logout')
  if (!response.ok && response.status !== 401) {
    throw new ApiError(await responseMessage(response), response.status)
  }
}

export async function apiRequest<T>(path: string, init: RequestInit = {}, allowRefresh = true): Promise<T> {
  const method = (init.method ?? 'GET').toUpperCase()
  const headers = new Headers(init.headers)
  if (init.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json')
  }

  const request = () => fetch(path, { ...init, method, headers, credentials: 'same-origin' })
  let response = isUnsafeMethod(method)
    ? await sendWithCsrfRetry((token) => {
        headers.set('X-RAV-CSRF', token)
        return request()
      })
    : await request()
  if (response.status === 401 && allowRefresh && !path.startsWith('/auth/web/')) {
    if (await refreshWebsiteSession()) {
      response = await request()
    }
  }
  if (!response.ok) {
    throw new ApiError(await responseMessage(response), response.status)
  }
  if (response.status === 204) {
    return undefined as T
  }
  return await response.json() as T
}

export async function getSiteCatalog(): Promise<{ factions: ApiFaction[]; vehicles: ApiVehicle[] }> {
  return apiRequest('/site-data/catalog')
}

export async function getResearchTree(factionCode: string): Promise<ApiTree> {
  return apiRequest(`/site-data/tree?faction=${encodeURIComponent(factionCode)}`)
}

export async function getCurrentPlayer(): Promise<PlayerProfile> {
  return apiRequest('/players/me')
}
