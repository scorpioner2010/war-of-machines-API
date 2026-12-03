import { useEffect, useState, type FormEvent } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { Eye, EyeOff, LoaderCircle, LockKeyhole, UserRound } from 'lucide-react'
import { PageHeading, Notice, StatusBadge } from '../components/Ui'
import { useLanguage } from '../app/Language'
import { useAuth } from '../app/Auth'

function getSafeReturnUrl(search: string): string | null {
  const returnUrl = new URLSearchParams(search).get('returnUrl')
  return returnUrl === '/admin/users' ? returnUrl : null
}

export default function AuthPage() {
  const location = useLocation()
  const isRegister = location.pathname === '/register'
  const [showPassword, setShowPassword] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const { t } = useLanguage()
  const { login, register, player, loading: authLoading } = useAuth()
  const navigate = useNavigate()

  useEffect(() => {
    const returnUrl = getSafeReturnUrl(location.search)
    if (isRegister || authLoading || !player || !returnUrl) return
    window.location.replace(returnUrl)
  }, [authLoading, isRegister, location.search, player])

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setMessage(''); setError('')
    const form = event.currentTarget
    const data = new FormData(form)
    const username = String(data.get('username') ?? '').trim()
    const password = String(data.get('password') ?? '')
    const confirm = String(data.get('confirmPassword') ?? '')
    if (username.length < 4 || username.length > 32) { setError(t('Username must be between 4 and 32 characters.')); return }
    if (password.length < 4 || password.length > 128) { setError(t('Password must be between 4 and 128 characters.')); return }
    if (isRegister && password !== confirm) { setError(t('The password confirmation does not match.')); return }
    if (isRegister && !data.get('terms')) { setError(t('Please accept the terms and privacy notice to continue.')); return }
    setBusy(true)
    try {
      if (isRegister) {
        await register(username, password)
        setMessage(t('Account created.'))
      } else {
        await login(username, password)
        setMessage(t('Login successful.'))
      }
      form.reset()
      const returnUrl = !isRegister ? getSafeReturnUrl(location.search) : null
      if (returnUrl) window.location.replace(returnUrl)
      else navigate('/profile', { replace: true })
    } catch (reason) {
      setError(t(reason instanceof Error ? reason.message : 'Account request failed.'))
    } finally {
      setBusy(false)
    }
  }

  return <div className="page-stack">
    <PageHeading kicker={t(isRegister ? 'PILOT ACCESS / NEW ACCOUNT' : 'PILOT ACCESS / RETURNING PILOT')} title={t(isRegister ? 'Create an Account' : 'Pilot Login')} description={t('Use your existing RAV username and password, or create a new account.')} actions={<StatusBadge tone={player ? 'lime' : 'cyan'}>{t(player ? 'SIGNED IN' : authLoading ? 'Checking session…' : 'SECURE API SESSION')}</StatusBadge>} />
    <div className="auth-layout">
      <section className="auth-panel panel"><div className="auth-panel-heading"><div className="auth-icon"><LockKeyhole size={20} /></div><div><small>{t('RAV // ACCOUNT ACCESS')}</small><h2>{t(isRegister ? 'Set up your pilot profile' : 'Return to your profile')}</h2></div></div>
        <form onSubmit={submit} className="auth-form">
          <label>{t('USERNAME')}<input name="username" minLength={4} maxLength={32} autoComplete="username" required placeholder={t('Pilot name')} /></label>
          <label>{t('PASSWORD')}<div className="password-input"><input name="password" type={showPassword ? 'text' : 'password'} minLength={4} maxLength={128} autoComplete={isRegister ? 'new-password' : 'current-password'} required placeholder={t('Enter password')} /><button type="button" onClick={() => setShowPassword((value) => !value)} aria-label={t(showPassword ? 'Hide password' : 'Show password')}>{showPassword ? <EyeOff size={16} /> : <Eye size={16} />}</button></div></label>
          {isRegister && <label>{t('CONFIRM PASSWORD')}<input name="confirmPassword" type={showPassword ? 'text' : 'password'} minLength={4} maxLength={128} autoComplete="new-password" required placeholder={t('Repeat password')} /></label>}
          {isRegister && <label className="policy-check"><input type="checkbox" name="terms" required /><span>{t('I have read the ')}<Link to="/terms">{t('Terms of Use')}</Link>{t(' and ')}<Link to="/privacy">{t('privacy notice')}</Link>{t('.')}</span></label>}
          {error && <p className="form-message error-message">{error}</p>}{message && <p className="form-message success-message">{message}</p>}
          <button className="button-link button-primary auth-submit" type="submit" disabled={busy} aria-busy={busy}>{busy && <LoaderCircle size={15} className="loading-spinner" />}{t(busy ? 'WORKING…' : isRegister ? 'CREATE ACCOUNT' : 'LOGIN')} {!busy && <span>→</span>}</button>
        </form>
        <div className="auth-switch">{t(isRegister ? 'Already have an account?' : 'New to RAV?')} <Link to={isRegister ? '/login' : '/register'}>{t(isRegister ? 'Login' : 'Create an account')}</Link></div>
      </section>
      <aside className="auth-side">
        <div className="auth-side-art"><img src="/assets/game-090045.webp" alt={t('RAV game authentication screen shown as a UI reference')} /><span>{t('GAME UI REFERENCE')}</span></div>
        <Notice title={t('Account security')}>{t('Your password is sent over the same-origin HTTPS connection. Session tokens are stored in HttpOnly cookies and are not exposed to page scripts.')}</Notice>
        <div className="auth-side-note"><UserRound size={16} /><span>{t('Use your existing username. Email is not required for RAV accounts.')}</span></div>
      </aside>
    </div>
  </div>
}
