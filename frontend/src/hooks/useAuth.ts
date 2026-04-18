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

    const load = async () => {
      const { data: { session } } = await supabase.auth.getSession()
      if (session && mounted) {
        const c = await getCurrentClient()
        if (mounted) {
          setClient(c)
          setIsOwner(c?.role === 'owner' || c?.role === 'admin')
        }
      }
      if (mounted) setLoading(false)
    }

    load()

    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (_event, session) => {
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

  const signOut = () => supabase.auth.signOut()

  return { client, loading, isOwner, signOut }
}
