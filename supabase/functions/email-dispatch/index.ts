// supabase/functions/email-dispatch/index.ts
// AIBS SDOS — Email Notification Engine (Layers 5, 6, 8)
// Sends transactional emails via Resend API

import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

type NotificationType = 'quote_sent' | 'missing_info' | 'approval_confirmed' | 'ready_for_production' | 'reminder' | 'escalation' | 'completion'

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  const supabase = createClient(
    Deno.env.get('SUPABASE_URL') ?? '',
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
  )

  try {
    const { request_id, notification_type, recipient_email, recipient_type, extra_data = {} } = await req.json()

    const { data: request } = await supabase
      .from('requests')
      .select('*, services(*), clients(*, organisations(*)), quotes(*)')
      .eq('id', request_id)
      .single()

    if (!request) throw new Error('Request not found')

    const { subject, html } = buildEmailContent(notification_type as NotificationType, request, extra_data)

    // Insert notification record
    const { data: notification } = await supabase.from('notifications').insert({
      request_id,
      recipient_email,
      recipient_type,
      notification_type,
      subject,
      body_html: html,
      status: 'pending',
    }).select().single()

    // Send via Resend
    const resendKey = Deno.env.get('RESEND_API_KEY')
    if (resendKey) {
      const resendRes = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${resendKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: 'AIBS SDOS <noreply@aibspng.com>',
          to: [recipient_email],
          subject,
          html,
        }),
      })

      const resendData = await resendRes.json()

      if (resendRes.ok) {
        await supabase.from('notifications').update({
          status: 'sent',
          sent_at: new Date().toISOString(),
        }).eq('id', notification?.id)
      } else {
        await supabase.from('notifications').update({
          status: 'failed',
          error_msg: JSON.stringify(resendData),
        }).eq('id', notification?.id)
      }
    } else {
      // No Resend key — mark as pending (dev mode)
      console.log(`[EMAIL DEV MODE] To: ${recipient_email} | Subject: ${subject}`)
      await supabase.from('notifications').update({ status: 'sent', sent_at: new Date().toISOString() }).eq('id', notification?.id)
    }

    // Audit
    await supabase.from('audit_logs').insert({
      request_id,
      actor_type: 'system',
      actor_id: 'email-dispatch',
      event_type: `email_${notification_type}`,
      new_value: { recipient_email, recipient_type, notification_type },
    })

    return new Response(JSON.stringify({ success: true, notification_id: notification?.id }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })

  } catch (error) {
    return new Response(JSON.stringify({ success: false, error: error.message }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  }
})

function buildEmailContent(type: NotificationType, request: any, extra: any): { subject: string; html: string } {
  const serviceName = request.services?.name || 'Service'
  const code = request.request_code
  const clientName = request.clients?.full_name || 'Client'
  const orgName = request.clients?.organisations?.name || ''
  const quote = request.quotes?.[0]
  const price = `K${quote?.total_price?.toLocaleString() || request.quoted_price?.toLocaleString() || '—'} PGK`
  const timeline = request.quoted_timeline || request.services?.turnaround_label

  const baseStyle = `
    <style>
      body { font-family: Arial, sans-serif; color: #1a1a1a; max-width: 600px; margin: 0 auto; padding: 20px; }
      .header { background: #0a0b0e; color: #C9A84C; padding: 20px 24px; border-radius: 8px 8px 0 0; }
      .logo { font-size: 18px; font-weight: 900; margin: 0; }
      .sub { font-size: 11px; color: #7a7870; margin-top: 4px; }
      .body { background: #fff; border: 1px solid #e0e0e0; padding: 28px 24px; }
      .price { font-size: 32px; font-weight: 900; color: #C9A84C; margin: 16px 0; }
      .cta { display: inline-block; padding: 12px 24px; background: #C9A84C; color: #0a0b0e; text-decoration: none; border-radius: 6px; font-weight: 700; font-size: 14px; margin: 16px 0; }
      .footer { background: #f5f0e8; padding: 14px 24px; font-size: 11px; color: #666; border-radius: 0 0 8px 8px; }
      .badge { display: inline-block; padding: 3px 10px; background: #f5f0e8; border: 1px solid #C9A84C; color: #8a6a1a; border-radius: 3px; font-size: 11px; margin-bottom: 12px; }
      table { width: 100%; border-collapse: collapse; margin: 16px 0; }
      td { padding: 8px 0; border-bottom: 1px solid #f0f0f0; font-size: 13px; }
      td:first-child { color: #666; width: 140px; }
      .section-title { font-size: 13px; font-weight: 700; color: #333; margin: 20px 0 8px; text-transform: uppercase; letter-spacing: 0.5px; }
    </style>`

  const footer = `
    <div class="footer">
      <strong>AI Digital Bridge Solutions PNG</strong><br>
      IPA Registration #6-148258082 · NCD 1121<br>
      md.aibspng@gmail.com · +675 7197 8592 · mfave-xtc.github.io/aibspng26<br>
      Governed by Genesis Blueprint v4.9 · Sovereign Mandate Edition
    </div>`

  const header = (title: string) => `
    <div class="header">
      <p class="logo">AI Digital Bridge Solutions PNG</p>
      <p class="sub">Autonomous Service Delivery OS · Genesis v4.9</p>
    </div>
    <div class="body">
      <span class="badge">${code}</span>
      <h2 style="margin:0 0 8px">${title}</h2>`

  switch (type) {
    case 'quote_sent':
      return {
        subject: `Quote Ready — ${serviceName} — ${code} — AIBS`,
        html: `<!DOCTYPE html><html><head>${baseStyle}</head><body>
          ${header(`Your Quote is Ready — ${serviceName}`)}
          <p>Hello ${clientName}${orgName ? ` from ${orgName}` : ''},</p>
          <p>Your request has been processed by the AIBS Autonomous Service Delivery OS. Here is your quote:</p>
          <div class="price">${price}</div>
          <table>
            <tr><td>Service</td><td>${serviceName}</td></tr>
            <tr><td>Timeline</td><td>${timeline}</td></tr>
            <tr><td>Valid Until</td><td>${new Date(Date.now() + 14*86400000).toLocaleDateString('en-PG')}</td></tr>
            <tr><td>Reference</td><td>${code}</td></tr>
          </table>
          <p class="section-title">Scope Confirmed</p>
          <p style="font-size:13px;color:#444;line-height:1.6">${request.scope_summary || 'Your scope has been confirmed as per your intake submission.'}</p>
          <p>To proceed, please log in to your client portal and approve this quote:</p>
          <a href="${Deno.env.get('APP_URL') || 'https://aibspng.com'}/portal/${request_id}" class="cta">Approve Quote →</a>
          <p style="font-size:12px;color:#666">If you have questions about this quote, reply to this email or contact us on +675 7197 8592.</p>
          </div>${footer}</body></html>`,
      }

    case 'approval_confirmed':
      return {
        subject: `Approval Confirmed — ${serviceName} — ${code} — Work Begins`,
        html: `<!DOCTYPE html><html><head>${baseStyle}</head><body>
          ${header(`Work Begins — ${serviceName}`)}
          <p>Hello ${clientName},</p>
          <p>Your approval has been received. The AIBS team will now begin work on your deliverable.</p>
          <table>
            <tr><td>Service</td><td>${serviceName}</td></tr>
            <tr><td>Approved Price</td><td>${price}</td></tr>
            <tr><td>Delivery Timeline</td><td>${timeline} from today</td></tr>
            <tr><td>Reference</td><td>${code}</td></tr>
          </table>
          <p>The system has automatically created your project folder, delivery checklist, and calendar milestone. You can track progress in your client portal.</p>
          <a href="${Deno.env.get('APP_URL') || 'https://aibspng.com'}/portal" class="cta">View Portal →</a>
          </div>${footer}</body></html>`,
      }

    case 'ready_for_production':
      return {
        subject: `⚡ READY FOR PRODUCTION — ${code} — ${serviceName}`,
        html: `<!DOCTYPE html><html><head>${baseStyle}</head><body>
          ${header(`Case Ready for Final Production`)}
          <p>Mariosu,</p>
          <p>The Autonomous Service Delivery OS has completed all preparation layers for the following request. <strong>This case is now ready for your final expert production.</strong></p>
          <table>
            <tr><td>Reference</td><td><strong>${code}</strong></td></tr>
            <tr><td>Service</td><td>${serviceName}</td></tr>
            <tr><td>Client</td><td>${clientName}${orgName ? ` · ${orgName}` : ''}</td></tr>
            <tr><td>Quoted Price</td><td>${price}</td></tr>
            <tr><td>Timeline</td><td>${timeline}</td></tr>
            <tr><td>Scope</td><td style="font-size:12px">${request.scope_summary?.slice(0, 200) || '—'}…</td></tr>
          </table>
          <p class="section-title">Automated Preparation Complete</p>
          <p style="font-size:13px;color:#444">✓ Client inputs validated · ✓ Quote approved · ✓ Project brief generated · ✓ Checklist created · ✓ Calendar event scheduled · ✓ Case pack ready</p>
          <a href="${Deno.env.get('APP_URL') || 'https://aibspng.com'}/owner/${request.id}" class="cta">Open Case Pack → Begin Production</a>
          </div>${footer}</body></html>`,
      }

    case 'missing_info':
      return {
        subject: `Action Required — Missing Information — ${code}`,
        html: `<!DOCTYPE html><html><head>${baseStyle}</head><body>
          ${header(`Action Required — Missing Information`)}
          <p>Hello ${clientName},</p>
          <p>Your request (${code}) requires additional information before we can proceed. Please log in to your portal to provide the missing items:</p>
          <ul style="font-size:13px;color:#444">
            ${(request.missing_items || []).map((item: string) => `<li>${item}</li>`).join('')}
          </ul>
          <a href="${Deno.env.get('APP_URL') || 'https://aibspng.com'}/portal" class="cta">Upload Missing Items →</a>
          </div>${footer}</body></html>`,
      }

    default:
      return {
        subject: `Update on your AIBS Request — ${code}`,
        html: `<!DOCTYPE html><html><head>${baseStyle}</head><body>
          ${header(`Request Update — ${serviceName}`)}
          <p>Hello ${clientName},</p>
          <p>There has been an update to your request ${code}. Please log in to your portal for details.</p>
          <a href="${Deno.env.get('APP_URL') || 'https://aibspng.com'}/portal" class="cta">View Portal →</a>
          </div>${footer}</body></html>`,
      }
  }
}
