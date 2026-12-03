import vehicleImageManifest from './vehicleImages.json'

export const vehicleImageByCode: Record<string, string> = vehicleImageManifest

export function getVehicleImage(code: string | null | undefined) {
  return code ? vehicleImageByCode[code] ?? '/assets/icon.png' : '/assets/icon.png'
}
