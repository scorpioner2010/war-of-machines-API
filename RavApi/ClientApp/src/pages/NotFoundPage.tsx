import { Link } from 'react-router-dom'
import { ArrowLeft, RadioTower } from 'lucide-react'
import { useLanguage } from '../app/Language'

export default function NotFoundPage() {
  const { t } = useLanguage()
  return <div className="not-found panel"><div className="not-found-mark"><RadioTower size={32} /><span>404</span></div><div className="eyebrow">{t('SIGNAL LOST / ROUTE NOT FOUND')}</div><h1>{t('This page is off the map.')}</h1><p>{t('The requested RAV page does not exist in this frontend preview.')}</p><Link to="/" className="button-link button-primary"><ArrowLeft size={14} /> {t('RETURN TO HOME')}</Link></div>
}
