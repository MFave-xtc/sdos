// supabase/functions/pricing-engine/index.ts
// AIBS SDOS — Pricing Engine (Layer 2: Decision Engine)
// Calculates quote based on service rules, inputs, and complexity factors

import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

interface PricingRequest {
  service_id: string
  inputs: Record<string, string>
  request_id?: string
}

interface PricingResult {
  base_price: number
  urgency_uplift: number
  complexity_uplift: number
  discount: number
  total_price: number
  currency: string
  timeline_label: string
  valid_until: string
  breakdown: string[]
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    )

    const { service_id, inputs, request_id }: PricingRequest = await req.json()

    // Load service definition
    const { data: service, error: svcErr } = await supabase
      .from('services')
      .select('*')
      .eq('id', service_id)
      .single()

    if (svcErr || !service) {
      throw new Error(`Service not found: ${service_id}`)
    }

    const breakdown: string[] = []
    let base_price = service.price_min
    let urgency_uplift = 0
    let complexity_uplift = 0
    let discount = 0

    breakdown.push(`Base price: K${base_price.toLocaleString()} (${service.service_code})`)

    // ── URGENCY MULTIPLIER ─────────────────────────────────────────────────
    const urgency = inputs['urgency'] || ''
    if (urgency.toLowerCase().includes('priority')) {
      const mult = service.urgency_multiplier || 1.0
      urgency_uplift = Math.round(base_price * (mult - 1))
      breakdown.push(`Priority urgency uplift (×${mult}): +K${urgency_uplift.toLocaleString()}`)
    }

    // ── COMPLEXITY FACTORS ─────────────────────────────────────────────────
    // Staff count uplift (ISO suite, HR systems)
    const staffCount = parseInt(inputs['staffCount'] || '0')
    if (staffCount > 200) {
      complexity_uplift += Math.round(base_price * 0.4)
      breakdown.push(`Large organisation (${staffCount} staff): +40%`)
    } else if (staffCount > 100) {
      complexity_uplift += Math.round(base_price * 0.25)
      breakdown.push(`Medium-large organisation (${staffCount} staff): +25%`)
    } else if (staffCount > 50) {
      complexity_uplift += Math.round(base_price * 0.15)
      breakdown.push(`Medium organisation (${staffCount} staff): +15%`)
    }

    // User count uplift (dashboards)
    const userCount = parseInt(inputs['userCount'] || '0')
    if (userCount > 100) {
      complexity_uplift += Math.round(base_price * 0.3)
      breakdown.push(`Large user base (${userCount} users): +30%`)
    } else if (userCount > 50) {
      complexity_uplift += Math.round(base_price * 0.2)
      breakdown.push(`Sizeable user base (${userCount} users): +20%`)
    }

    // Multi-standard ISO uplift
    const standards = inputs['standards'] || ''
    if (standards.includes('All three')) {
      complexity_uplift += Math.round(base_price * 0.5)
      breakdown.push('All three ISO standards: +50%')
    } else if (standards.includes('+')) {
      complexity_uplift += Math.round(base_price * 0.25)
      breakdown.push('Multiple ISO standards: +25%')
    }

    // KPI count uplift (dashboards)
    const kpiCount = parseInt(inputs['kpiCount'] || '0')
    if (kpiCount > 30) {
      complexity_uplift += Math.round(base_price * 0.25)
      breakdown.push(`High KPI count (${kpiCount}): +25%`)
    } else if (kpiCount > 15) {
      complexity_uplift += Math.round(base_price * 0.15)
      breakdown.push(`Medium KPI count (${kpiCount}): +15%`)
    }

    // Real-time data uplift
    const realtime = inputs['realtime'] || ''
    if (realtime.toLowerCase().includes('real-time')) {
      complexity_uplift += Math.round(base_price * 0.2)
      breakdown.push('Real-time data connections: +20%')
    }

    // DICT CoC requirement (M365)
    const dict = inputs['dictRequirement'] || ''
    if (dict.includes('DICT Certificate')) {
      complexity_uplift += Math.round(base_price * 0.1)
      breakdown.push('DICT CoC compliance documentation: +10%')
    }

    // ── COMPUTE TOTAL ──────────────────────────────────────────────────────
    let total_price = base_price + urgency_uplift + complexity_uplift - discount

    // Cap at service price_max
    if (total_price > service.price_max) {
      total_price = service.price_max
      breakdown.push(`Capped at service maximum: K${service.price_max.toLocaleString()}`)
    }

    breakdown.push(`─────────────────────────`)
    breakdown.push(`Total: K${total_price.toLocaleString()} PGK`)

    // ── TIMELINE ───────────────────────────────────────────────────────────
    let timeline_label = service.turnaround_label
    if (urgency.toLowerCase().includes('priority')) {
      const days = service.turnaround_days
      const priorityDays = Math.max(1, Math.ceil(days * 0.6))
      timeline_label = `${priorityDays} business days (priority)`
    }

    const valid_until = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString()

    const result: PricingResult = {
      base_price,
      urgency_uplift,
      complexity_uplift,
      discount,
      total_price,
      currency: 'PGK',
      timeline_label,
      valid_until,
      breakdown,
    }

    // ── UPDATE REQUEST IF PROVIDED ─────────────────────────────────────────
    if (request_id) {
      await supabase.from('requests').update({
        quoted_price: total_price,
        quoted_timeline: timeline_label,
        status: 'quoted',
      }).eq('id', request_id)

      // Create quote record
      await supabase.from('quotes').insert({
        request_id,
        base_price,
        urgency_uplift,
        complexity_uplift,
        discount,
        total_price,
        currency: 'PGK',
        timeline_label,
        valid_until,
        payment_terms: 'Invoice on approval. Payment within 14 days.',
      })

      // Log workflow state
      await supabase.from('workflow_states').insert({
        request_id,
        layer: 'decision',
        status: 'done',
        action: `Price calculated: K${total_price.toLocaleString()} PGK`,
        payload: result,
        completed_at: new Date().toISOString(),
      })

      // Audit log
      await supabase.from('audit_logs').insert({
        request_id,
        actor_type: 'system',
        actor_id: 'pricing-engine',
        event_type: 'price_calculated',
        new_value: { total_price, breakdown },
      })
    }

    return new Response(JSON.stringify({ success: true, data: result }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })

  } catch (error) {
    return new Response(JSON.stringify({ success: false, error: error.message }), {
      status: 400,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  }
})
