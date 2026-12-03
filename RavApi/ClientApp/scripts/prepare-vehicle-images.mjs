import fs from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const manifestPath = path.join(root, 'src', 'data', 'vehicleImages.json')
const assetsPath = path.join(root, 'public', 'assets')
const manifest = JSON.parse(await fs.readFile(manifestPath, 'utf8'))

for (const [code, asset] of Object.entries(manifest)) {
  if (!/^[a-z0-9_]+$/.test(code) || !/^\/assets\/[a-z0-9-]+\.(?:png|webp|svg)$/.test(asset)) {
    throw new Error(`Invalid vehicle image entry: ${code}`)
  }
  await fs.access(path.join(root, 'public', asset.slice(1)))
}

await fs.mkdir(assetsPath, { recursive: true })
const imageMap = JSON.stringify(manifest)
const browserHelper = `(() => { const images = Object.freeze(${imageMap}); window.RAVVehicleImages = Object.freeze({ byCode: images, get: (code) => images[code] || '/assets/icon.png' }); })();\n`
await fs.writeFile(path.join(assetsPath, 'vehicle-image-map.js'), browserHelper, 'utf8')
console.log(`Prepared ${Object.keys(manifest).length} shared vehicle image mappings for the site and admin.`)
