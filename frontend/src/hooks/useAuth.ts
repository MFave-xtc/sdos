// src/hooks/useAuth.ts
import { useState, useEffect } from 'react'
import { supabase, getCurrentClient } from '../lib/supabase'
import type { Client } from '../types/database'

export function useAuth() {
  const [client, setClient] = useState<Client | null>(null)
  const [loading, setLoading] = useState(true)
  const [isOwner, setIsOwner] = useState(false)

  useEffect(() => {
    let mounted = true

    // Explicitly get session first — required for implicit flow to hydrate on load
    supabase.auth.getSession().then(async ({ data: { session } }) => {
      if (!mounted) return
      if (session) {
        const c = await getCurrentClient()
        if (mounted) {
          setClient(c)
          setIsOwner(c?.role === 'owner' || c?.role === 'admin')
        }
      }
      if (mounted) setLoading(false)
    })

    // Also listen for future auth changes (login/logout)
    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
      if (!mounted || event === 'INITIAL_SESSION') return
      if (session) {
        const c = await getCurrentClient()
        if (mounted) {
          setClient(c)
          setIsOwner(c?.role === 'owner' || c?.role === 'admin')
        }
      } else {
        if (mounted) { setClient(null); setIsOwner(false) }
      }
    })

    return () => { mounted = false; subscription.unsubscribe() }
  }, [])

  const signOut = async () => {
    await supabase.auth.signOut()
    localStorage.removeItem('aibs-sdos-auth')
    window.location.href = '/auth'
  }

  return { client, loading, isOwner, signOut }
}
