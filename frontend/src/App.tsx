// src/App.tsx
import { Routes, Route, Navigate } from 'react-router-dom'
import { useState, useEffect } from 'react'
import Layout from './components/Layout'
import OnboardingGate from './components/OnboardingGate'
import { useAuth } from './hooks/useAuth'
import { getOwnerRequests, supabase } from './lib/supabase'
import {
  OverviewPage, CatalogPage, NewRequestPage,
  PortalPage, OwnerPage, AuthPage,
} from './pages/index'

export default function App() {
  const { client, isOwner, loading } = useAuth()
  const [readyCount, setReadyCount] = useState(0)
  const [needsOnboarding, setNeedsOnboarding] = useState(false)
  const [onboardingChecked, setOnboardingChecked] = useState(false)

  useEffect(() => {
    if (!isOwner) return
    getOwnerRequests().then(({ data }) => {
      if (data) setReadyCount(data.filter(r => r.status === 'ready').length)
    })
  }, [isOwner])

  // Check if client needs onboarding (has not accepted IP + NDA)
  useEffect(() => {
    if (!client || isOwner || loading) { setOnboardingChecked(true); return }
    const check = async () => {
      const { data } = await supabase.from('audit_logs')
        .select('id').eq('client_id', client.id).eq('event_type', 'onboarding_complete').limit(1)
      setNeedsOnboarding(!data || data.length === 0)
      setOnboardingChecked(true)
    }
    check()
  }, [client, isOwner, loading])

  return (
    <>
      {/* Onboarding Gate — shows for new clients before they can use the platform */}
      {client && !isOwner && onboardingChecked && needsOnboarding && (
        <OnboardingGate clientId={client.id} onComplete={() => setNeedsOnboarding(false)} />
      )}

      <Routes>
        <Route path="/auth" element={<AuthPage />} />
        <Route path="/*" element={
          <Layout readyCount={readyCount}>
            <Routes>
              <Route path="/"            element={<OverviewPage />} />
              <Route path="/catalog"     element={<CatalogPage />} />
              <Route path="/request/new" element={<NewRequestPage />} />
              <Route path="/portal"      element={<PortalPage />} />
              <Route path="/owner"       element={isOwner ? <OwnerPage /> : <Navigate to="/portal" replace />} />
              <Route path="*"            element={<Navigate to="/" replace />} />
            </Routes>
          </Layout>
        } />
      </Routes>
    </>
  )
}
