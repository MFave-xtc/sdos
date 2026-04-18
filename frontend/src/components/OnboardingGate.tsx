// src/components/OnboardingGate.tsx
// Genesis Phase Zero Gate — IP Notice + NDA acceptance before first request
// Required for all new clients before submitting any service request

import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase'

interface OnboardingGateProps {
  clientId: string
  onComplete: () => void
}

export default function OnboardingGate({ clientId, onComplete }: OnboardingGateProps) {
  const [step, setStep] = useState<'ip' | 'nda' | 'done'>('ip')
  const [ipAccepted, setIpAccepted] = useState(false)
  const [ndaAccepted, setNdaAccepted] = useState(false)
  const [saving, setSaving] = useState(false)
  const [scrolledIp, setScrolledIp] = useState(false)
  const [scrolledNda, setScrolledNda] = useState(false)

  const handleIpScroll = (e: React.UIEvent<HTMLDivElement>) => {
    const el = e.currentTarget
    if (el.scrollTop + el.clientHeight >= el.scrollHeight - 20) setScrolledIp(true)
  }

  const handleNdaScroll = (e: React.UIEvent<HTMLDivElement>) => {
    const el = e.currentTarget
    if (el.scrollTop + el.clientHeight >= el.scrollHeight - 20) setScrolledNda(true)
  }

  const acceptIP = () => { setIpAccepted(true); setStep('nda') }

  const acceptNDA = async () => {
    setSaving(true)
    // Record acceptance in Supabase
    await supabase.from('audit_logs').insert({
      client_id: clientId,
      actor_type: 'client',
      actor_id: clientId,
      event_type: 'onboarding_complete',
      new_value: {
        ip_notice_accepted: true,
        nda_accepted: true,
        accepted_at: new Date().toISOString(),
        document_versions: {
          ip_notice: 'IP-AIBS-2026-001',
          nda: 'NDA-AIBS-2026',
        }
      }
    })
    // Mark client as onboarded
    await supabase.from('clients').update({ 
      is_active: true,
    }).eq('id', clientId)
    
    setSaving(false)
    setStep('done')
    setTimeout(onComplete, 1000)
  }

  const OVERLAY: React.CSSProperties = {
    position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.88)',
    zIndex: 2000, display: 'flex', alignItems: 'center', justifyContent: 'center',
    backdropFilter: 'blur(8px)', padding: '16px',
  }

  const MODAL: React.CSSProperties = {
    background: '#111318', border: '1px solid rgba(201,168,76,0.25)',
    borderRadius: '14px', width: '100%', maxWidth: '680px',
    maxHeight: '90vh', display: 'flex', flexDirection: 'column',
    boxShadow: '0 0 60px rgba(201,168,76,0.1)',
  }

  if (step === 'done') return (
    <div style={OVERLAY}>
      <div style={{ textAlign: 'center', color: '#e8e6df' }}>
        <div style={{ fontSize: '48px', marginBottom: '16px' }}>✦</div>
        <div style={{ fontFamily: 'Syne, sans-serif', fontSize: '20px', fontWeight: 800, color: '#C9A84C', marginBottom: '8px' }}>
          Onboarding Complete
        </div>
        <div style={{ fontSize: '13px', color: '#7a7870' }}>
          Genesis Phase Zero gate cleared. You may now submit service requests.
        </div>
      </div>
    </div>
  )

  return (
    <div style={OVERLAY}>
      <div style={MODAL}>
        {/* Header */}
        <div style={{ padding: '16px 20px', borderBottom: '1px solid rgba(201,168,76,0.15)', background: 'rgba(201,168,76,0.05)', borderRadius: '14px 14px 0 0', flexShrink: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div style={{ width: '32px', height: '32px', background: 'linear-gradient(135deg,#C9A84C,#E8C96A)', borderRadius: '7px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'Space Mono, monospace', fontWeight: 700, fontSize: '10px', color: '#0a0b0e', flexShrink: 0 }}>AI</div>
            <div>
              <div style={{ fontFamily: 'Syne, sans-serif', fontSize: '13px', fontWeight: 800, color: '#C9A84C' }}>
                {step === 'ip' ? 'Intellectual Property Notice' : 'Non-Disclosure Agreement'}
              </div>
              <div style={{ fontSize: '9px', color: '#7a7870', marginTop: '1px', fontFamily: 'Space Mono, monospace' }}>
                AI Digital Bridge Solutions PNG · IPA #6-148258082 · Genesis Phase Zero Gate
              </div>
            </div>
            <div style={{ marginLeft: 'auto', display: 'flex', gap: '6px' }}>
              {['IP Notice', 'NDA'].map((s, i) => (
                <div key={s} style={{ padding: '3px 8px', borderRadius: '3px', fontSize: '9px', fontFamily: 'Space Mono, monospace', background: (step === 'ip' && i === 0) || (step === 'nda' && i === 1) ? 'rgba(201,168,76,0.2)' : (i === 0 && step === 'nda') ? 'rgba(52,211,153,0.15)' : 'rgba(255,255,255,0.04)', color: (step === 'ip' && i === 0) || (step === 'nda' && i === 1) ? '#C9A84C' : (i === 0 && step === 'nda') ? '#34d399' : '#7a7870', border: '1px solid rgba(255,255,255,0.06)' }}>
                  {i === 0 && step === 'nda' ? '✓ ' : ''}{s}
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Content */}
        {step === 'ip' && (
          <>
            <div onScroll={handleIpScroll} style={{ flex: 1, overflowY: 'auto', padding: '20px' }}>
              <div style={{ fontSize: '11px', color: '#7a7870', lineHeight: 1.8, fontFamily: 'Inter, sans-serif' }}>

                <div style={{ textAlign: 'center', marginBottom: '20px', padding: '14px', background: 'rgba(201,168,76,0.06)', borderRadius: '8px', border: '1px solid rgba(201,168,76,0.2)' }}>
                  <div style={{ fontFamily: 'Syne, sans-serif', fontWeight: 800, fontSize: '14px', color: '#C9A84C' }}>AI DIGITAL BRIDGE SOLUTIONS PNG</div>
                  <div style={{ fontSize: '10px', color: '#7a7870', marginTop: '4px' }}>INTELLECTUAL PROPERTY NOTICE & OWNERSHIP DECLARATION</div>
                  <div style={{ fontSize: '9px', color: '#7a7870', marginTop: '2px', fontFamily: 'Space Mono, monospace' }}>IP-AIBS-2026-001 · IPA Registration #6-148258082 · NCD 1121</div>
                </div>

                <div style={{ padding: '10px 14px', background: 'rgba(248,113,113,0.06)', border: '1px solid rgba(248,113,113,0.2)', borderRadius: '6px', marginBottom: '16px' }}>
                  <div style={{ fontSize: '10px', color: '#f87171', fontFamily: 'Space Mono, monospace', marginBottom: '4px' }}>⚠ NOTICE OF INTELLECTUAL PROPERTY RIGHTS</div>
                  <div style={{ fontSize: '11px', color: '#b0ada4' }}>All intellectual property contained in, derived from, or associated with AI Digital Bridge Solutions PNG (AIBS) — including the Genesis Blueprint Framework, AIBS Mobile Agent, all digital products, tools, systems, methodologies, frameworks, templates, and works — whether registered or unregistered — are the exclusive property of AI Digital Bridge Solutions PNG.</div>
                </div>

                <div style={{ marginBottom: '14px' }}>
                  <div style={{ fontSize: '11px', fontWeight: 700, color: '#e8e6df', marginBottom: '6px' }}>1. Ownership of Intellectual Property</div>
                  <p>AI Digital Bridge Solutions PNG (hereinafter "AIBS" or "the Owner") hereby declares sole and exclusive ownership of all intellectual property rights in and to the following works, systems, and assets:</p>
                  <br />
                  <div style={{ paddingLeft: '12px' }}>
                    <p style={{ marginBottom: '6px' }}><span style={{ color: '#C9A84C' }}>1.1 Proprietary Frameworks:</span> Genesis Blueprint v4.9 (Sovereign Mandate Edition) — including all phases (P0–P7), Phase Zero mandatory intake protocol, assumption register methodology, Nine Characteristics Scan, Fruits of the Spirit Standard, and Adversarial Durability Test.</p>
                    <p style={{ marginBottom: '6px' }}><span style={{ color: '#C9A84C' }}>1.2 Digital Products:</span> AIBS Autonomous Service Delivery OS (SDOS), AIBS Mobile Agent PWA, all custom-built web portals, dashboards, automation tools, smart forms, and AI-powered applications developed by AIBS.</p>
                    <p style={{ marginBottom: '6px' }}><span style={{ color: '#C9A84C' }}>1.3 Service Catalogue:</span> AIBS Master Digital Service Catalogue 2026 — all 140+ service descriptions, pricing structures, delivery models, and category frameworks.</p>
                    <p><span style={{ color: '#C9A84C' }}>1.4 Brand Identity:</span> The name "AI Digital Bridge Solutions PNG", "AIBS", all associated logos, and brand elements.</p>
                  </div>
                </div>

                <div style={{ marginBottom: '14px' }}>
                  <div style={{ fontSize: '11px', fontWeight: 700, color: '#e8e6df', marginBottom: '6px' }}>2. Prohibited Actions</div>
                  <p>Without written authorisation from AIBS, the following are strictly prohibited: reproduction or distribution of AIBS IP; reverse engineering of any AIBS system; commercial exploitation of AIBS methodologies; representing AIBS IP as your own; sub-licensing to third parties.</p>
                </div>

                <div style={{ marginBottom: '14px' }}>
                  <div style={{ fontSize: '11px', fontWeight: 700, color: '#e8e6df', marginBottom: '6px' }}>3. Governing Law</div>
                  <p>This IP Notice is governed by the laws of the Independent State of Papua New Guinea. Any dispute shall be subject to the exclusive jurisdiction of the courts of Papua New Guinea, with primary venue in Port Moresby, National Capital District.</p>
                </div>

                <div style={{ marginBottom: '14px' }}>
                  <div style={{ fontSize: '11px', fontWeight: 700, color: '#e8e6df', marginBottom: '6px' }}>4. Contact</div>
                  <p>Owner: Mariosu Stephen Fave · AI Digital Bridge Solutions PNG · IPA #6-148258082<br />Email: md.aibspng@gmail.com · Phone: +675 7197 8592<br />Address: Section 126, Lot 37, Kanage St, 6 Mile, Air Niugini Estate, Port Moresby, NCD 1121</p>
                </div>

                {!scrolledIp && <div style={{ textAlign: 'center', fontSize: '10px', color: '#7a7870', fontFamily: 'Space Mono, monospace', marginTop: '16px', padding: '8px', background: 'rgba(255,255,255,0.03)', borderRadius: '5px' }}>↓ Scroll to read the full notice before accepting</div>}
              </div>
            </div>
            <div style={{ padding: '14px 20px', borderTop: '1px solid rgba(255,255,255,0.06)', display: 'flex', gap: '10px', alignItems: 'center', flexShrink: 0, flexWrap: 'wrap' }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', flex: 1, minWidth: '200px' }}>
                <input type="checkbox" checked={ipAccepted} onChange={e => setIpAccepted(e.target.checked)} disabled={!scrolledIp} style={{ width: '16px', height: '16px', cursor: scrolledIp ? 'pointer' : 'not-allowed' }} />
                <span style={{ fontSize: '11px', color: scrolledIp ? '#e8e6df' : '#7a7870' }}>I acknowledge and accept the IP Notice</span>
              </label>
              <button onClick={acceptIP} disabled={!ipAccepted} style={{ padding: '9px 18px', borderRadius: '7px', cursor: ipAccepted ? 'pointer' : 'not-allowed', background: ipAccepted ? '#C9A84C' : 'rgba(255,255,255,0.06)', border: 'none', color: ipAccepted ? '#0a0b0e' : '#7a7870', fontFamily: 'Syne, sans-serif', fontWeight: 700, fontSize: '12px', flexShrink: 0 }}>
                Accept & Continue →
              </button>
            </div>
          </>
        )}

        {step === 'nda' && (
          <>
            <div onScroll={handleNdaScroll} style={{ flex: 1, overflowY: 'auto', padding: '20px' }}>
              <div style={{ fontSize: '11px', color: '#7a7870', lineHeight: 1.8 }}>
                <div style={{ textAlign: 'center', marginBottom: '20px', padding: '14px', background: 'rgba(201,168,76,0.06)', borderRadius: '8px', border: '1px solid rgba(201,168,76,0.2)' }}>
                  <div style={{ fontFamily: 'Syne, sans-serif', fontWeight: 800, fontSize: '14px', color: '#C9A84C' }}>NON-DISCLOSURE AGREEMENT</div>
                  <div style={{ fontSize: '10px', color: '#7a7870', marginTop: '4px' }}>CLIENT ONBOARDING — MUTUAL CONFIDENTIALITY</div>
                  <div style={{ fontSize: '9px', color: '#7a7870', marginTop: '2px', fontFamily: 'Space Mono, monospace' }}>NDA-AIBS-2026 · Genesis Phase Zero Gate Document</div>
                </div>

                <div style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.07)', borderRadius: '7px', padding: '12px 14px', marginBottom: '16px' }}>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', fontSize: '10px' }}>
                    <div><span style={{ color: '#C9A84C' }}>Party A (Disclosing):</span><br />AI Digital Bridge Solutions PNG<br />IPA #6-148258082 · NCD 1121<br />Mariosu Fave · md.aibspng@gmail.com</div>
                    <div><span style={{ color: '#38bdf8' }}>Party B (Receiving):</span><br />You — the registered client<br />As per your account registration<br />Effective on acceptance below</div>
                  </div>
                </div>

                {[
                  { n: '1', t: 'Definitions', b: '"Confidential Information" means any and all non-public information disclosed by either Party — including business strategies, client lists, proprietary methodologies (including Genesis Blueprint v4.9), software source code, AI configurations, pricing structures, and personal data. Exclusions apply to publicly available information or information independently developed.' },
                  { n: '2', t: 'Obligations of Confidentiality', b: 'Each Party agrees to: hold all Confidential Information in strict confidence; not disclose to third parties without prior written consent; use only for the purpose of evaluating or executing AIBS services; protect with the same degree of care used for own confidential information (minimum reasonable care).' },
                  { n: '3', t: 'Permitted Disclosures', b: 'Confidential Information may be disclosed only to employees or contractors who need to know and are bound by equivalent confidentiality obligations. Disclosure required by law is permitted only if the disclosing party is given prompt written notice.' },
                  { n: '4', t: 'Intellectual Property', b: 'Nothing in this Agreement transfers any IP rights. All AIBS IP remains the exclusive property of AI Digital Bridge Solutions PNG. Client retains all rights to their own pre-existing IP. Deliverables produced under a signed Service Agreement are governed by that agreement.' },
                  { n: '5', t: 'Term', b: 'This Agreement remains in effect for three (3) years from the date of acceptance, unless earlier terminated by mutual written agreement. Confidentiality obligations survive termination.' },
                  { n: '6', t: 'Governing Law', b: 'This Agreement is governed by the laws of the Independent State of Papua New Guinea. Disputes shall be resolved in Port Moresby, National Capital District, PNG.' },
                  { n: '7', t: 'Entire Agreement', b: 'This NDA constitutes the entire agreement between the Parties regarding confidentiality. It supplements but does not replace any subsequent Service Agreement or Statement of Work.' },
                ].map(s => (
                  <div key={s.n} style={{ marginBottom: '12px' }}>
                    <div style={{ fontSize: '11px', fontWeight: 700, color: '#e8e6df', marginBottom: '4px' }}>{s.n}. {s.t}</div>
                    <p>{s.b}</p>
                  </div>
                ))}

                {!scrolledNda && <div style={{ textAlign: 'center', fontSize: '10px', color: '#7a7870', fontFamily: 'Space Mono, monospace', marginTop: '16px', padding: '8px', background: 'rgba(255,255,255,0.03)', borderRadius: '5px' }}>↓ Scroll to read the full agreement before signing</div>}
              </div>
            </div>
            <div style={{ padding: '14px 20px', borderTop: '1px solid rgba(255,255,255,0.06)', display: 'flex', gap: '10px', alignItems: 'center', flexShrink: 0, flexWrap: 'wrap' }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', flex: 1, minWidth: '200px' }}>
                <input type="checkbox" checked={ndaAccepted} onChange={e => setNdaAccepted(e.target.checked)} disabled={!scrolledNda} style={{ width: '16px', height: '16px', cursor: scrolledNda ? 'pointer' : 'not-allowed' }} />
                <span style={{ fontSize: '11px', color: scrolledNda ? '#e8e6df' : '#7a7870' }}>I agree to the NDA — this constitutes a legally binding digital signature</span>
              </label>
              <button onClick={acceptNDA} disabled={!ndaAccepted || saving} style={{ padding: '9px 18px', borderRadius: '7px', cursor: ndaAccepted && !saving ? 'pointer' : 'not-allowed', background: ndaAccepted && !saving ? '#34d399' : 'rgba(255,255,255,0.06)', border: 'none', color: ndaAccepted && !saving ? '#0a0b0e' : '#7a7870', fontFamily: 'Syne, sans-serif', fontWeight: 700, fontSize: '12px', flexShrink: 0 }}>
                {saving ? 'Recording…' : '✓ Sign & Complete Onboarding'}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  )
}
