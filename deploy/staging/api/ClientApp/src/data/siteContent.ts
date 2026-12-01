import { BookOpen, Boxes, ChartNoAxesCombined, Film, Flag, Home, LifeBuoy, UserRound, type LucideIcon } from 'lucide-react'

export const navigation: { to: string; label: string; key: 'home' | 'game' | 'vehicles' | 'techTree' | 'profile' | 'roadmap' | 'media' | 'contact'; icon: LucideIcon }[] = [
  { to: '/', label: 'Home', key: 'home', icon: Home },
  { to: '/game', label: 'About the Game', key: 'game', icon: BookOpen },
  { to: '/vehicles', label: 'Vehicles', key: 'vehicles', icon: Boxes },
  { to: '/tech-tree', label: 'Tech Tree', key: 'techTree', icon: ChartNoAxesCombined },
  { to: '/profile', label: 'My Profile', key: 'profile', icon: UserRound },
  { to: '/roadmap', label: 'Roadmap', key: 'roadmap', icon: Flag },
  { to: '/media', label: 'Media', key: 'media', icon: Film },
  { to: '/contact', label: 'Contact & Support', key: 'contact', icon: LifeBuoy },
]

export const combatPillars = [
  { code: '01', title: 'Armor & penetration', text: 'Read the angle, choose your exposure, and make each shot count.' },
  { code: '02', title: 'Sightlines & spotting', text: 'Use view range, cover, and team visibility to read the fight.' },
  { code: '03', title: 'Reload & ammunition', text: 'Manage firing windows and ammunition through each engagement.' },
  { code: '04', title: 'Research branches', text: 'Advance from a starting machine through the visible faction line.' },
]

export const roadmapItems = [
  { group: 'Documented systems', title: 'Team battle framework', note: 'Present in the reviewed source materials; deployment status is not verified here.', status: 'source' },
  { group: 'Documented systems', title: 'Visible machine branches', note: 'Available machines and verified research links are shown from the current catalog snapshot.', status: 'source' },
  { group: 'Unconfirmed suggestions', title: 'Additional machines and research branches', note: 'A possible direction from the supplied brief; no committed status or date.', status: 'idea' },
  { group: 'Unconfirmed suggestions', title: 'Maps, bots, balance, and effects improvements', note: 'Suggestions only. No release timing has been provided.', status: 'idea' },
]
