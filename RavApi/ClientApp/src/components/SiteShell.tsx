import { useState, type FormEvent, type ReactNode } from 'react'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { ChevronDown, LoaderCircle, LogOut, Menu, Search, X } from 'lucide-react'
import { navigation } from '../data/siteContent'
import { useLanguage } from '../app/Language'
import { useAuth } from '../app/Auth'

function SiteHeader({ onOpenMenu }: { onOpenMenu: () => void }) {
  const { language, setLanguage, t } = useLanguage()
  const { player, logout, loading: authLoading } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [query, setQuery] = useState(() => new URLSearchParams(location.search).get('q') ?? '')
  const [logoutBusy, setLogoutBusy] = useState(false)
  const [logoutError, setLogoutError] = useState('')

  function submitSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    navigate(`/vehicles${query.trim() ? `?q=${encodeURIComponent(query.trim())}` : ''}`)
  }

  async function handleLogout() {
    setLogoutBusy(true)
    setLogoutError('')
    try {
      await logout()
    } catch (reason) {
      setLogoutError(reason instanceof Error ? reason.message : t('Logout failed.'))
    } finally {
      setLogoutBusy(false)
    }
  }

  return (
    <header className="topbar">
      <button type="button" className="icon-button mobile-menu-button" aria-label={t('Open navigation')} onClick={onOpenMenu}><Menu size={19} /></button>
      <NavLink to="/" className="brand" aria-label={t('RAV home')}>
        <img src="/assets/icon.png" alt="" />
      </NavLink>
      <form className="top-search" onSubmit={submitSearch} role="search">
        <Search size={15} aria-hidden="true" />
        <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder={t('Search machines')} aria-label={t('Search machines')} />
        <button type="submit" aria-label={t('Search machines')}>⌕</button>
      </form>
      <div className="topbar-actions">
        <label className="language-control"><span className="sr-only">{t('Language')}</span>
          <select value={language} onChange={(event) => setLanguage(event.target.value as 'en' | 'uk' | 'ru')} aria-label={t('Language')}>
            <option value="en">EN</option><option value="uk">UA</option><option value="ru">RU</option>
          </select><ChevronDown size={12} aria-hidden="true" />
        </label>
        {player ? <><NavLink className="top-link" to="/profile">{player.username}</NavLink><button type="button" className="text-button top-logout" onClick={() => void handleLogout()} disabled={logoutBusy} aria-busy={logoutBusy} aria-label={t(logoutBusy ? 'Logging out…' : 'Logout')} title={t(logoutBusy ? 'Logging out…' : 'Logout')}>{logoutBusy ? <LoaderCircle size={15} className="loading-spinner" /> : <LogOut size={15} />}</button>{logoutError && <span className="header-action-error" role="alert">{logoutError}</span>}</> : <><NavLink className={`top-link ${location.pathname === '/login' ? 'is-current' : ''}`} to="/login">{t(authLoading ? 'Checking session…' : 'Login')}</NavLink><NavLink className="top-register" to="/register">{t('Register')}</NavLink></>}
      </div>
    </header>
  )
}

function SiteSidebar({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { t } = useLanguage()
  return <>
    <button type="button" className={`drawer-scrim ${open ? 'is-open' : ''}`} aria-label={t('Close navigation')} onClick={onClose} tabIndex={open ? 0 : -1} aria-hidden={!open} />
    <aside className={`sidebar ${open ? 'is-open' : ''}`}>
      <div className="sidebar-topline"><span>{t('RAV // NAVIGATION')}</span><button type="button" className="icon-button drawer-close" onClick={onClose} aria-label={t('Close navigation')}><X size={17} /></button></div>
      <div className="sidebar-label">{t('COMMAND DECK')}</div>
      <nav className="side-nav" aria-label={t('Main navigation')}>
        {navigation.map(({ to, label, icon: Icon }) => <NavLink key={to} to={to} end={to === '/'} onClick={onClose} className={({ isActive }) => `side-nav-link ${isActive ? 'active' : ''}`}>
          <Icon size={16} strokeWidth={1.8} /><span>{t(label)}</span><span className="nav-mark" />
        </NavLink>)}
      </nav>
      <div className="sidebar-bottom">
        <div className="status-light">{t('RAV PROJECT')}</div>
        <p>{t('Independent developer')}<br /><small>RAV — Robotic Assault Vehicles</small></p>
      </div>
    </aside>
  </>
}

export default function SiteShell() {
  const [menuOpen, setMenuOpen] = useState(false)
  const { t } = useLanguage()
  const location = useLocation()
  return <div className="site-frame">
    <SiteHeader key={`${location.pathname}${location.search}`} onOpenMenu={() => setMenuOpen(true)} />
    <div className="site-body">
      <SiteSidebar open={menuOpen} onClose={() => setMenuOpen(false)} />
      <main id="main-content" className="main-content"><Outlet /></main>
    </div>
    <footer className="mobile-footer">RAV // {t('INDEPENDENT GAME PROJECT')} <span>{t('Current game catalog')}</span></footer>
  </div>
}

export function ExternalShell({ children }: { children: ReactNode }) { return <>{children}</> }
