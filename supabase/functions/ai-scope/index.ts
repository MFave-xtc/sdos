// supabase/functions/ai-scope/index.ts
// AIBS SDOS — AI Scope Summarizer (Layer 4: Proof-of-Concept)
// Calls Anthropic API to generate the PoC scope summary

import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  const supabase = createClient(
    Deno.env.get('SUPABASE_URL') ?? '',
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
  )

  try {
    const { request_id } = await req.json()

    const { data: request } = await supabase
      .from('requests')
      .select('*, services(*, service_rules(*)), clients(*, organisations(*))')
      .eq('id', request_id)
      .single()

    if (!request) throw new Error('Request not found')

    const service = request.services
    const rules = service?.service_rules || []
    const outputs = rules.filter((r: any) => r.rule_type === 'output').map((r: any) => r.label)
    const exclusions = rules.filter((r: any) => r.rule_type === 'exclusion').map((r: any) => r.label)
    const assumptions = rules.filter((r: any) => r.rule_type === 'assumption').map((r: any) => r.label)

    const prompt = `You are the AIBS Decision Engine generating a Proof-of-Concept scope summary for a client request.

SERVICE: ${service?.name} (${service?.service_code})
CLIENT ORGANISATION: ${request.clients?.organisations?.name || request.clients?.full_name || 'Client'}
CLASS: ${service?.class} (${service?.class === 'A' ? 'Fully Automatable' : service?.class === 'B' ? 'Semi-Autonomous' : 'Expert-Controlled'})
PRICE QUOTED: K${request.quoted_price?.toLocaleString() || 'TBD'} PGK
TIMELINE: ${request.quoted_timeline || service?.turnaround_label}
GoPNG CONTEXT: This service may be relevant to DICT compliance, GovPNG digital transformation, or Sovereign AI DC deployment.

CLIENT INPUTS:
${Object.entries(request.raw_inputs || {}).map(([k, v]) => `- ${k}: ${v}`).join('\n')}

DELIVERABLES INCLUDED:
${outputs.map((o: string) => `✓ ${o}`).join('\n')}

EXCLUSIONS:
${exclusions.map((e: string) => `✗ ${e}`).join('\n')}

ASSUMPTIONS:
${assumptions.map((a: string) => `· ${a}`).join('\n')}

Write a 3–4 sentence Proof-of-Concept scope summary. Be specific, reference the actual client inputs. Cover: what was understood, what will be delivered, key boundaries. End with one sentence about next step (client approval triggers delivery preparation). Be professional and direct. No filler. No generic statements.`

    // Call Anthropic API
    const anthropicRes = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': Deno.env.get('ANTHROPIC_API_KEY') || '',
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: 'claude-sonnet-4-20250514',
        max_tokens: 400,
        messages: [{ role: 'user', content: prompt }],
      }),
    })

    const anthropicData = await anthropicRes.json()
    const summary = anthropicData.content?.[0]?.text || 'Scope summary generation failed. Please review inputs manually.'

    // Update request with scope summary
    await supabase.from('requests').update({
      scope_summary: summary,
    }).eq('id', request_id)

    // Audit
    await supabase.from('audit_logs').insert({
      request_id,
      actor_type: 'ai',
      actor_id: 'ai-scope',
      event_type: 'scope_summary_generated',
      new_value: { summary_length: summary.length },
    })

    return new Response(JSON.stringify({
      success: true,
      data: { summary, request_id }
    }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })

  } catch (error) {
    console.error('AI scope error:', error)
    return new Response(JSON.stringify({ success: false, error: error.message }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  }
})
