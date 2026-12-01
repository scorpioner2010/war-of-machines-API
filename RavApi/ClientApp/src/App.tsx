import { Navigate, Route, Routes } from 'react-router-dom'
import SiteShell from './components/SiteShell'
import HomePage from './pages/HomePage'
import GamePage from './pages/GamePage'
import VehiclesPage from './pages/VehiclesPage'
import VehicleDetailPage from './pages/VehicleDetailPage'
import TechTreePage from './pages/TechTreePage'
import ProfilePage from './pages/ProfilePage'
import AuthPage from './pages/AuthPage'
import NotFoundPage from './pages/NotFoundPage'
import { ContactPage, LegalPage, MediaPage, RoadmapPage } from './pages/AdditionalPages'

export default function App() {
  return <Routes>
    <Route element={<SiteShell />}>
      <Route index element={<HomePage />} />
      <Route path="game" element={<GamePage />} />
      <Route path="vehicles" element={<VehiclesPage />} />
      <Route path="vehicles/:id" element={<VehicleDetailPage />} />
      <Route path="tech-tree" element={<TechTreePage />} />
      <Route path="profile" element={<ProfilePage />} />
      <Route path="roadmap" element={<RoadmapPage />} />
      <Route path="media" element={<MediaPage />} />
      <Route path="contact" element={<ContactPage />} />
      <Route path="login" element={<AuthPage />} />
      <Route path="register" element={<AuthPage />} />
      <Route path="privacy" element={<LegalPage kind="privacy" />} />
      <Route path="terms" element={<LegalPage kind="terms" />} />
      <Route path="machines" element={<Navigate to="/vehicles" replace />} />
      <Route path="about" element={<Navigate to="/game" replace />} />
      <Route path="support" element={<Navigate to="/contact" replace />} />
      <Route path="account" element={<Navigate to="/login" replace />} />
      <Route path="account/profile" element={<Navigate to="/profile" replace />} />
      <Route path="*" element={<NotFoundPage />} />
    </Route>
  </Routes>
}
