// frontend/src/lib/supabase.ts
import { createClient } from '@supabase/supabase-js'
import type { Database } from '../types/database'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error('Missing Supabase environment variables. Create a .env file with VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.')
}

export const supabase = createClient<Database>(supabaseUrl, supabaseAnonKey, {
  auth: {
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: true,
    storageKey: 'aibs-sdos-auth',
    flowType: 'implicit',
  },
})

// ── HELPER FUNCTIONS ───────────────────────────────────────────────────────

export async function getCurrentClient() {
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return null
  const { data } = await supabase.from('clients').select('*, organisations(*)').eq('user_id', user.id).single()
  return data
}

export async function getServices(filters?: { class?: string; category_id?: string }) {
  let query = supabase.from('services').select('*, service_categories(*), service_rules(*)').eq('is_active', true).order('sort_order')
  if (filters?.class) query = query.eq('class', filters.class)
  if (filters?.category_id) query = query.eq('category_id', filters.category_id)
  const { data, error } = await query
  return { data, error }
}

export async function getServiceCategories() {
  const { data, error } = await supabase.from('service_categories').select('*').order('sort_order')
  return { data, error }
}

export async function getClientRequests(client_id: string) {
  const { data, error } = await supabase
    .from('requests')
    .select('*, services(*), quotes(*), workflow_states(*), tasks(*), generated_documents(*), uploads(*)')
    .eq('client_id', client_id)
    .order('created_at', { ascending: false })
  return { data, error }
}

export async function getOwnerRequests() {
  const { data, error } = await supabase
    .from('requests')
    .select('*, services(*), clients(*, organisations(*)), quotes(*), workflow_states(*), tasks(*), generated_documents(*)')
    .order('created_at', { ascending: false })
  return { data, error }
}

export async function submitRequest(payload: {
  client_id: string
  organisation_id?: string
  service_id: string
  raw_inputs: Record<string, string>
}) {
  // Generate request code
  const { data: code } = await supabase.rpc('generate_request_code')

  const { data: request, error } = await supabase
    .from('requests')
    .insert({
      request_code: code || `REQ-${Date.now().toString().slice(-6)}`,
      client_id: payload.client_id,
      organisation_id: payload.organisation_id,
      service_id: payload.service_id,
      raw_inputs: payload.raw_inputs,
      status: 'submitted',
      submitted_at: new Date().toISOString(),
    })
    .select()
    .single()

  if (error || !request) return { data: null, error }

  // Trigger workflow
  const { data: { session } } = await supabase.auth.getSession()
  await fetch(`${supabaseUrl}/functions/v1/workflow-trigger`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${session?.access_token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ request_id: request.id, trigger_event: 'submitted' }),
  })

  return { data: request, error: null }
}

export async function approveQuote(request_id: string) {
  const { data: { session } } = await supabase.auth.getSession()

  await supabase.from('requests').update({
    status: 'approved',
    approved_at: new Date().toISOString(),
  }).eq('id', request_id)

  await supabase.from('quotes').update({
    is_approved: true,
    approved_at: new Date().toISOString(),
  }).eq('request_id', request_id)

  // Trigger preparation layers
  await fetch(`${supabaseUrl}/functions/v1/workflow-trigger`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${session?.access_token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ request_id, trigger_event: 'approved' }),
  })
}

export async function uploadFile(request_id: string, client_id: string, file: File, rule_id?: string) {
  const path = `${client_id}/${request_id}/${Date.now()}-${file.name}`
  const { error: uploadError } = await supabase.storage.from('request-uploads').upload(path, file)
  if (uploadError) return { error: uploadError }

  const { data, error } = await supabase.from('uploads').insert({
    request_id, client_id, rule_id,
    file_name: file.name,
    file_size: file.size,
    mime_type: file.type,
    storage_path: path,
  }).select().single()

  return { data, error }
}

// Realtime subscription helper
export function subscribeToRequest(request_id: string, callback: (payload: any) => void) {
  return supabase
    .channel(`request-${request_id}`)
    .on('postgres_changes', {
      event: '*',
      schema: 'public',
      table: 'requests',
      filter: `id=eq.${request_id}`,
    }, callback)
    .on('postgres_changes', {
      event: 'INSERT',
      schema: 'public',
      table: 'workflow_states',
      filter: `request_id=eq.${request_id}`,
    }, callback)
    .subscribe()
}
