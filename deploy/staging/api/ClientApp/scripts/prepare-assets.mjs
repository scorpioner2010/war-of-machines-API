import fs from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const sourceRoot = path.resolve(process.argv[2] ?? process.env.RAV_ASSET_SOURCE ?? 'C:/Users/TorasPC/Desktop/RAV/RAV Images')
const publicAssets = path.join(root, 'public', 'assets')
const mediaJson = path.join(root, 'src', 'data', 'media.json')

const gameNotes = {
  '090045': ['Account screen UI reference', 'Screenshot', 'Game authentication interface shown as a UI reference.'],
  '090109': ['TZ-18 garage selection', 'Screenshot', 'The selected machine is visibly labeled TZ-18.'],
  '090123': ['Iron Alliance tech tree — YUG Titan', 'Screenshot', 'The selected machine is visibly labeled YUG Titan.'],
  '090133': ['Tech tree interface', 'Screenshot', 'Game tech-tree capture; exact selected machine is not assigned.'],
  '090146': ['Player profile interface', 'Screenshot', 'In-game player profile and statistics UI.'],
  '090156': ['Garage interface dialog', 'Screenshot', 'In-game interface capture; exact dialog purpose is uncertain.'],
  '090207': ['Main menu and settings', 'Screenshot', 'In-game main-menu/settings interface.'],
  '090218': ['Battle interface dialog', 'Screenshot', 'In-game interface capture; exact dialog purpose is uncertain.'],
  '090324': ['Gameplay — industrial yard', 'Gameplay', 'Actual third-person gameplay capture with game HUD.'],
  '090354': ['Gameplay — aiming and targeting', 'Gameplay', 'Actual gameplay capture showing aiming and targeting UI.'],
  '090415': ['Gameplay — combat', 'Gameplay', 'Actual gameplay capture during combat.'],
  '090434': ['Gameplay — bipedal machine', 'Gameplay', 'Actual gameplay capture with a bipedal machine and HUD.'],
  '090457': ['Gameplay — team battle', 'Gameplay', 'Actual team-combat gameplay capture.'],
  '090511': ['Gameplay — team battle', 'Gameplay', 'Actual team-combat gameplay capture.'],
  '090539': ['Post-match results', 'Screenshot', 'In-game post-match result dialog.'],
}

function slug(value) {
  return value.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
}

function titleCase(value) {
  return value.replace(/[_-]+/g, ' ').replace(/\b\w/g, (letter) => letter.toUpperCase())
}

await fs.access(sourceRoot).catch(() => { throw new Error(`RAV image folder not found: ${sourceRoot}`) })
await fs.mkdir(publicAssets, { recursive: true })
const allFiles = []
async function walk(dir) {
  for (const entry of await fs.readdir(dir, { withFileTypes: true })) {
    const target = path.join(dir, entry.name)
    if (entry.isDirectory()) await walk(target)
    else if (/\.png$/i.test(entry.name)) allFiles.push(target)
  }
}
await walk(sourceRoot)

const media = []
for (const source of allFiles) {
  const relative = path.relative(sourceRoot, source).split(path.sep)
  const folder = relative.length > 1 ? relative.at(-2) : ''
  const base = path.basename(source, path.extname(source))
  let filename
  let item
  if (base.toLowerCase() === 'icon') {
    filename = 'icon.png'
    await fs.copyFile(source, path.join(publicAssets, filename))
    item = { asset: `/assets/${filename}`, title: 'RAV app icon', category: 'Brand', caption: 'Square RAV brand icon.' }
  } else if (base.toLowerCase() === 'logo') {
    filename = 'logo.webp'
    await sharp(source).resize({ width: 1200, withoutEnlargement: true }).webp({ quality: 90, effort: 5 }).toFile(path.join(publicAssets, filename))
    item = { asset: `/assets/${filename}`, title: 'RAV wordmark', category: 'Brand', caption: 'Studio-supplied RAV wordmark.' }
  } else {
    if (folder.toLowerCase() === 'game') {
      const stamp = base.match(/(\d{6})$/)?.[1] ?? 'unknown'
      filename = `game-${stamp}.webp`
      const [title, category, caption] = gameNotes[stamp] ?? ['RAV game interface capture', 'Screenshot', 'Supplied in-game capture.']
      item = { asset: `/assets/${filename}`, title, category, caption }
    } else if (folder.toLowerCase() === 'ia' || folder.toLowerCase() === 'nv') {
      filename = `${slug(folder)}-${slug(base)}.webp`
      const faction = folder.toLowerCase() === 'ia' ? 'Iron Alliance' : 'Nova Syndicate'
      item = { asset: `/assets/${filename}`, title: `${faction} — ${titleCase(base.replace(/^(IA|NV)_/i, ''))}`, category: 'Faction render', caption: 'Generic faction-level render; not mapped to a named visible machine.' }
    } else {
      filename = `${slug(base)}.webp`
      const readable = base.replace(/^\d+_/, '')
      item = { asset: `/assets/${filename}`, title: titleCase(readable), category: 'Artwork', caption: 'Illustrative artwork, not a gameplay capture; not mapped to a named visible machine.' }
    }
    const width = item.category === 'Faction render' ? 1100 : 1700
    const quality = item.category === 'Faction render' ? 88 : 82
    await sharp(source).resize({ width, withoutEnlargement: true }).webp({ quality, effort: 5 }).toFile(path.join(publicAssets, filename))
  }
  media.push(item)
}

media.sort((a, b) => {
  const order = { Gameplay: 0, Screenshot: 1, 'Faction render': 2, Artwork: 3, Brand: 4 }
  return (order[a.category] ?? 9) - (order[b.category] ?? 9) || a.title.localeCompare(b.title)
})
await fs.writeFile(mediaJson, `${JSON.stringify(media, null, 2)}\n`, 'utf8')
console.log(`Prepared ${media.length} image assets in ${publicAssets}`)
