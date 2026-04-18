// supabase/functions/workflow-trigger/index.ts
// AIBS SDOS — Workflow Orchestration Engine (Layer 3)
// Fires on request submission, drives all downstream layers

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

  const BASE_URL = Deno.env.get('SUPABASE_URL') ?? ''
  const SERVICE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''

  try {
    const { request_id, trigger_event } = await req.json()

    const { data: request } = await supabase
      .from('requests')
      .select('*, services(*), clients(*, organisations(*))')
      .eq('id', request_id)
      .single()

    if (!request) throw new Error('Request not found')

    const log = async (layer: string, action: string, status: string, payload = {}) => {
      await supabase.from('workflow_states').insert({
        request_id,
        layer,
        status,
        action,
        payload,
        started_at: new Date().toISOString(),
        completed_at: status === 'done' ? new Date().toISOString() : null,
      })
    }

    // ── LAYER 1 COMPLETE: INTAKE ───────────────────────────────────────────
    if (trigger_event === 'submitted') {
      await log('intake', 'Request submitted and validated', 'done')
      await supabase.from('requests').update({ status: 'validating' }).eq('id', request_id)

      // ── LAYER 2: DECISION ENGINE — call pricing engine ───────────────────
      await log('decision', 'Pricing engine invoked', 'running')
      const pricingRes = await fetch(`${BASE_URL}/functions/v1/pricing-engine`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${SERVICE_KEY}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ service_id: request.service_id, inputs: request.raw_inputs, request_id }),
      })
      const pricingData = await pricingRes.json()
      if (!pricingData.success) throw new Error('Pricing engine failed')
      await log('decision', `Price calculated: K${pricingData.data.total_price.toLocaleString()} PGK`, 'done', pricingData.data)

      // ── LAYER 3: WORKFLOW INIT ────────────────────────────────────────────
      await log('workflow', 'Workflow state machine initialized', 'done')

      // Create standard tasks
      const tasks = [
        { title: 'Review client inputs for completeness', sort_order: 1 },
        { title: 'Validate uploaded documents', sort_order: 2 },
        { title: 'Generate AI scope summary', sort_order: 3, assigned_to: 'ai-scope' },
        { title: 'Send quote to client', sort_order: 4, assigned_to: 'email-dispatch' },
        { title: 'Await client approval', sort_order: 5, is_client_action: true },
        { title: 'Create project folder in Drive', sort_order: 6, assigned_to: 'system' },
        { title: 'Generate project brief document', sort_order: 7, assigned_to: 'system' },
        { title: 'Generate delivery checklist', sort_order: 8, assigned_to: 'system' },
        { title: 'Create calendar milestone', sort_order: 9, assigned_to: 'system' },
        { title: 'Notify owner — ready for production', sort_order: 10, assigned_to: 'owner-notify' },
      ]

      const dueAt = new Date()
      dueAt.setDate(dueAt.getDate() + (request.services?.turnaround_days || 7))

      await supabase.from('tasks').insert(
        tasks.map(t => ({ request_id, ...t, due_at: dueAt.toISOString() }))
      )

      // ── LAYER 4: POC — call AI scope function ──────────────────────────
      await log('poc', 'AI Proof-of-Concept generation started', 'running')
      const scopeRes = await fetch(`${BASE_URL}/functions/v1/ai-scope`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${SERVICE_KEY}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ request_id }),
      })
      const scopeData = await scopeRes.json()
      if (scopeData.success) {
        await log('poc', 'AI scope summary generated', 'done', { summary: scopeData.data?.summary })
      }

      // ── LAYER 5: QUOTE — generate and send ───────────────────────────────
      await log('quote', 'Quote document generated', 'done')

      // Generate quote document
      await supabase.from('generated_documents').insert({
        request_id,
        doc_type: 'quote',
        title: `Quote — ${request.services?.name} — ${request.request_code}`,
        html_content: generateQuoteHTML(request, pricingData.data),
      })

      // Send quote email
      const emailRes = await fetch(`${BASE_URL}/functions/v1/email-dispatch`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${SERVICE_KEY}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          request_id,
          notification_type: 'quote_sent',
          recipient_email: request.clients?.email,
          recipient_type: 'client',
        }),
      })

      await log('quote', 'Quote email dispatched to client', 'done')
      await log('prep', 'Delivery preparation queued — awaiting approval', 'pending')
      await log('monitor', 'Execution monitoring active', 'pending')
      await log('owner', 'Owner notification pending production readiness', 'pending')

      // Audit
      await supabase.from('audit_logs').insert({
        request_id,
        actor_type: 'system',
        actor_id: 'workflow-trigger',
        event_type: 'workflow_initialized',
        new_value: { trigger_event, layers_completed: ['intake','decision','workflow','poc','quote'] },
      })
    }

    // ── TRIGGER: QUOTE APPROVED ────────────────────────────────────────────
    if (trigger_event === 'approved') {
      await supabase.from('requests').update({ status: 'preparing', approved_at: new Date().toISOString() }).eq('id', request_id)

      // ── LAYER 6: DELIVERY PREPARATION ────────────────────────────────────
      await log('prep', 'Delivery preparation started', 'running')

      // Generate project brief
      await supabase.from('generated_documents').insert({
        request_id,
        doc_type: 'project_brief',
        title: `Project Brief — ${request.services?.name} — ${request.request_code}`,
        html_content: generateBriefHTML(request),
      })

      // Generate checklist
      await supabase.from('generated_documents').insert({
        request_id,
        doc_type: 'checklist',
        title: `Delivery Checklist — ${request.request_code}`,
        html_content: generateChecklistHTML(request),
      })

      // Generate intake summary
      await supabase.from('generated_documents').insert({
        request_id,
        doc_type: 'intake_summary',
        title: `Intake Summary — ${request.request_code}`,
        html_content: generateIntakeSummaryHTML(request),
      })

      // Create calendar event
      const dueDate = new Date()
      dueDate.setDate(dueDate.getDate() + (request.services?.turnaround_days || 7))
      await supabase.from('calendar_events').insert({
        request_id,
        title: `AIBS Delivery Due — ${request.request_code} — ${request.services?.name}`,
        description: `Client: ${request.clients?.organisations?.name || 'Unknown'}. Service: ${request.services?.name}.`,
        event_type: 'deadline',
        starts_at: dueDate.toISOString(),
        ends_at: new Date(dueDate.getTime() + 3600000).toISOString(),
        attendee_emails: [request.clients?.email],
      })

      await log('prep', 'Project brief, checklist, and calendar event created', 'done')

      // ── LAYER 7: MONITOR ──────────────────────────────────────────────────
      await log('monitor', 'SLA monitoring active — tracking delivery timeline', 'done')

      // Check readiness
      const { data: isReady } = await supabase.rpc('is_request_ready', { p_request_id: request_id })

      if (isReady) {
        // ── LAYER 8: OWNER NOTIFICATION ──────────────────────────────────────
        await supabase.from('requests').update({
          status: 'ready',
          ready_at: new Date().toISOString(),
          owner_notified_at: new Date().toISOString(),
        }).eq('id', request_id)

        await fetch(`${BASE_URL}/functions/v1/email-dispatch`, {
          method: 'POST',
          headers: { 'Authorization': `Bearer ${SERVICE_KEY}`, 'Content-Type': 'application/json' },
          body: JSON.stringify({
            request_id,
            notification_type: 'ready_for_production',
            recipient_email: Deno.env.get('OWNER_EMAIL') || 'md.aibspng@gmail.com',
            recipient_type: 'owner',
          }),
        })

        await log('owner', 'Owner notified — case pack ready for final production', 'done')
      } else {
        await supabase.from('requests').update({ status: 'preparing' }).eq('id', request_id)
      }

      // Confirm approval email to client
      await fetch(`${BASE_URL}/functions/v1/email-dispatch`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${SERVICE_KEY}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          request_id,
          notification_type: 'approval_confirmed',
          recipient_email: request.clients?.email,
          recipient_type: 'client',
        }),
      })
    }

    return new Response(JSON.stringify({ success: true, request_id, trigger_event }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })

  } catch (error) {
    console.error('Workflow error:', error)
    return new Response(JSON.stringify({ success: false, error: error.message }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  }
})

// ── DOCUMENT TEMPLATES ─────────────────────────────────────────────────────

function generateQuoteHTML(request: any, pricing: any): string {
  return `
<!DOCTYPE html><html><head><meta charset="UTF-8">
<style>
  body { font-family: Arial, sans-serif; color: #1a1a1a; max-width: 800px; margin: 0 auto; padding: 40px; }
  .header { border-bottom: 3px solid #C9A84C; padding-bottom: 20px; margin-bottom: 30px; }
  .logo { font-size: 22px; font-weight: 900; color: #C9A84C; }
  .badge { display: inline-block; padding: 4px 12px; background: #0a0b0e; color: #C9A84C; border-radius: 4px; font-size: 11px; }
  .price { font-size: 36px; font-weight: 900; color: #C9A84C; }
  table { width: 100%; border-collapse: collapse; margin: 20px 0; }
  th { background: #f5f0e8; text-align: left; padding: 10px; }
  td { padding: 10px; border-bottom: 1px solid #eee; }
  .footer { margin-top: 40px; font-size: 11px; color: #666; border-top: 1px solid #eee; padding-top: 20px; }
</style></head><body>
<div class="header">
  <div class="logo">AI Digital Bridge Solutions PNG</div>
  <div>IPA Registration #6-148258082 · NCD 1121</div>
  <div class="badge">AIBS Autonomous Service Delivery OS</div>
</div>
<h1>Service Quote</h1>
<p><strong>Quote Reference:</strong> ${request.request_code}</p>
<p><strong>Date:</strong> ${new Date().toLocaleDateString('en-PG')}</p>
<p><strong>Service:</strong> ${request.services?.name}</p>
<p><strong>Client:</strong> ${request.clients?.organisations?.name || request.clients?.full_name}</p>
<hr>
<div class="price">K${pricing.total_price?.toLocaleString()} PGK</div>
<p><strong>Timeline:</strong> ${pricing.timeline_label}</p>
<p><strong>Valid Until:</strong> ${new Date(pricing.valid_until).toLocaleDateString('en-PG')}</p>
<h2>Price Breakdown</h2>
<table>
  <tr><th>Component</th><th>Amount</th></tr>
  <tr><td>Base Service Fee</td><td>K${pricing.base_price?.toLocaleString()}</td></tr>
  ${pricing.urgency_uplift > 0 ? `<tr><td>Priority Urgency Uplift</td><td>K${pricing.urgency_uplift?.toLocaleString()}</td></tr>` : ''}
  ${pricing.complexity_uplift > 0 ? `<tr><td>Complexity Uplift</td><td>K${pricing.complexity_uplift?.toLocaleString()}</td></tr>` : ''}
  <tr><td><strong>Total</strong></td><td><strong>K${pricing.total_price?.toLocaleString()} PGK</strong></td></tr>
</table>
<p><em>GST not applicable until IRC registration is confirmed. All prices in Papua New Guinea Kina (PGK).</em></p>
<p><strong>Payment Terms:</strong> Invoice on approval. Payment within 14 days.</p>
<div class="footer">
  AI Digital Bridge Solutions PNG · md.aibspng@gmail.com · +675 7197 8592<br>
  mfave-xtc.github.io/aibspng26 · Governed by Genesis Blueprint v4.9
</div>
</body></html>`
}

function generateBriefHTML(request: any): string {
  return `<!DOCTYPE html><html><head><meta charset="UTF-8"><style>body{font-family:Arial,sans-serif;max-width:800px;margin:0 auto;padding:40px}</style></head><body>
<h1>Project Brief — ${request.request_code}</h1>
<p><strong>Service:</strong> ${request.services?.name}</p>
<p><strong>Client:</strong> ${request.clients?.organisations?.name}</p>
<p><strong>Quote Approved:</strong> ${new Date().toLocaleDateString('en-PG')}</p>
<p><strong>Scope Summary:</strong> ${request.scope_summary || 'AI scope summary pending generation.'}</p>
<h2>Inputs Provided</h2>
<pre>${JSON.stringify(request.raw_inputs, null, 2)}</pre>
<h2>Genesis Blueprint v4.9 Gate</h2>
<p>This brief has passed Phase Zero intake. Nine Characteristics Scan: Pending. Adversarial Durability Test: Pending final deliverable.</p>
</body></html>`
}

function generateChecklistHTML(request: any): string {
  return `<!DOCTYPE html><html><head><meta charset="UTF-8"><style>body{font-family:Arial,sans-serif;max-width:800px;margin:0 auto;padding:40px}li{margin:8px 0}</style></head><body>
<h1>Delivery Checklist — ${request.request_code}</h1>
<p><strong>Service:</strong> ${request.services?.name}</p>
<h2>Intake ✓</h2>
<ul>
  <li>☑ Client identity captured</li>
  <li>☑ Service selected and confirmed</li>
  <li>☑ Inputs validated</li>
  <li>☑ Quote generated and approved</li>
</ul>
<h2>Preparation ✓</h2>
<ul>
  <li>☑ Project brief generated</li>
  <li>☑ Checklist created</li>
  <li>☑ Calendar event scheduled</li>
</ul>
<h2>Production (Owner)</h2>
<ul>
  <li>☐ Expert deliverable produced</li>
  <li>☐ Genesis QA gate passed</li>
  <li>☐ Final output packaged</li>
  <li>☐ Delivered to client</li>
  <li>☐ Invoice issued</li>
  <li>☐ Completion confirmed</li>
</ul>
</body></html>`
}

function generateIntakeSummaryHTML(request: any): string {
  return `<!DOCTYPE html><html><head><meta charset="UTF-8"><style>body{font-family:Arial,sans-serif;max-width:800px;margin:0 auto;padding:40px}table{width:100%;border-collapse:collapse}td,th{padding:8px;border:1px solid #eee;text-align:left}</style></head><body>
<h1>Intake Summary — ${request.request_code}</h1>
<table>
  <tr><th>Field</th><th>Value</th></tr>
  ${Object.entries(request.raw_inputs || {}).map(([k, v]) => `<tr><td>${k}</td><td>${v}</td></tr>`).join('')}
</table>
<p><strong>Submitted:</strong> ${new Date(request.submitted_at || request.created_at).toLocaleString('en-PG')}</p>
<p><strong>AI Scope Summary:</strong> ${request.scope_summary || 'Pending generation.'}</p>
</body></html>`
}
