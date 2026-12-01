export type Faction = string

export function getFactionCode(faction: Faction) {
  return faction.split(/\s+/).map((word) => word[0]).join('').slice(0, 3).toUpperCase()
}
