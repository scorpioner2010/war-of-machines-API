# RAV Combat Portal — Local Frontend

Responsive React + TypeScript frontend for the RAV (Robotic Assault Vehicles) project. The site is built from the supplied game documentation and asset package and runs independently of Lovable.

## Run locally

Requirements: Node.js 20.19+ or 22.12+ and npm.

```powershell
cd "C:\Users\TorasPC\Documents\Codex\2026-11-29\new-chat-4\outputs\RAV Website\site"
npm install
npm run dev
```

Vite prints the local preview address, usually `http://localhost:5173/`.

## Pages

- Home, About the Game, Vehicles, vehicle details, Tech Tree, Profile
- Login and Register (front-end demonstration only)
- Roadmap, Media gallery, Contact & Support, Privacy, Terms, and not-found page
- Compatibility aliases: `/machines`, `/about`, `/support`, `/account`, `/account/profile`

## Assets

The 55 optimized WebP copies and the icon are in `public/assets/`. Original PNGs remain in `C:\Users\TorasPC\Desktop\RAV` and are not modified. To regenerate the copies from the provided source folder, run:

```powershell
npm run prepare:assets
```

The script reads the source package and writes optimized copies to this site's public assets folder. It does not edit the originals.

## Scope and factual notes

- This is a static frontend prototype. Login/register validation, profile states, gallery controls, navigation, and filters are client-side demonstrations.
- No API, backend, database, real authentication, payment flow, Lovable Cloud, Supabase, or production deployment is connected.
- The local catalog currently contains eight verified visible machines from the seed snapshot. Catalog views and filters derive totals from the source data; future factions and machines are not capped by this snapshot. Unrevealed research appears as generic locked silhouettes in the tech tree, and unverified machine statistics remain unavailable.
- The supplied IA/NV renders are paired to visible machines using stable API codes and matching faction/level-role labels; current API codes are shown on the detail pages. The TZ-18 and YUG Titan gameplay screenshots remain secondary evidence.
- Site interface and text content are localized in English, Ukrainian, and Russian. The selected language persists across reloads. Match duration is written in minutes; seconds are reserved for periods shorter than one minute.

## Project notes

See the parent folder for `PROJECT_CONTEXT.md`, `WEBSITE_REQUIREMENTS.md`, `DESIGN_SYSTEM.md`, `DEVELOPMENT_PLAN.md`, `DEVELOPMENT_PROGRESS.md`, `API_INTEGRATION_PLAN.md`, `ASSET_MANIFEST.md`, and `CHANGELOG.md`.
