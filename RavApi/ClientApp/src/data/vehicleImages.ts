export const vehicleImageByCode: Record<string, string> = {
  ia_l1_starter: '/assets/ia-ia-l1-starter.webp',
  ia_l2_scout: '/assets/ia-ia-l2-scout.webp',
  ia_l2_guardian: '/assets/ia-ia-l2-guardian.webp',
  ia_l2_colossus: '/assets/ia-ia-l2-colossus.webp',
  nv_l1_starter: '/assets/nv-nv-l1-starter.webp',
  nv_l2_scout: '/assets/nv-nv-l2-scout.webp',
  nv_l2_guardian: '/assets/nv-nv-l2-guardian.webp',
  nv_l2_colossus: '/assets/nv-nv-l2-colossus.webp',
}

export function getVehicleImage(code: string | null | undefined) {
  return code ? vehicleImageByCode[code] ?? '/assets/icon.png' : '/assets/icon.png'
}
