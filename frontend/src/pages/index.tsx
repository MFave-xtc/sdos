// src/pages/index.tsx — All AIBS SDOS pages — fully responsive
import { useState, useEffect, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  supabase, getServices, getServiceCategories,
  getClientRequests, getOwnerRequests, submitRequest, approveQuote,
} from '../lib/supabase'
import { useAuth } from '../hooks/useAuth'
import type { Service, ServiceRule, Request } from '../types/database'
import {
  ClassBadge, StatusBadge, LayerProgress, StatCard,
  EmptyState, Button, Input, Select, ChatBox, SectionHeader,
  LAYERS, CLASS_INFO,
} from '../components/ui'

// ── Responsive hook ──────────────────────────────────────────────────────────
function useIsMobile() {
  const [m, setM] = useState(false)
  useEffect(() => {
    const c = () => setM(window.innerWidth < 768)
    c(); window.addEventListener('resize', c); return () => window.removeEventListener('resize', c)
  }, [])
  return m
}

// ── OVERVIEW ─────────────────────────────────────────────────────────────────
export function OverviewPage() {
  const navigate = useNavigate()
  const { client, isOwner } = useAuth()
  const isMobile = useIsMobile()
  const [stats, setStats] = useState({ total: 0, ready: 0, inProgress: 0 })

  useEffect(() => {
    if (!client) return
    const load = async () => {
      const { data } = isOwner ? await getOwnerRequests() : await getClientRequests(client.id)
      if (data) setStats({ total: data.length, ready: data.filter(r => r.status === 'ready').length, inProgress: data.filter(r => !['ready','complete','cancelled'].includes(r.status)).length })
    }
    load()
  }, [client, isOwner])

  return (
    <div>
      {/* Genesis Banner */}
      <div style={{ background: 'linear-gradient(135deg,rgba(201,168,76,0.07),rgba(201,168,76,0.02))', border: '1px solid rgba(201,168,76,0.2)', borderRadius: '11px', padding: isMobile ? '14px' : '18px 22px', marginBottom: '18px' }}>
        <div style={{ fontFamily: 'Syne, sans-serif', fontSize: isMobile ? '15px' : '17px', fontWeight: 800, color: '#C9A84C', marginBottom: '5px' }}>Autonomous Service Delivery OS</div>
        <div style={{ fontSize: isMobile ? '11px' : '12px', color: '#7a7870', lineHeight: 1.7, marginBottom: '13px' }}>
          8-layer autonomous platform. Intakes requests, validates, prices, orchestrates delivery preparation, and notifies you ONLY when production-ready. Open source: Supabase + MinIO + Redis + Anthropic.
        </div>
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          <Button onClick={() => navigate('/catalog')}>Browse Services →</Button>
          <Button variant="secondary" onClick={() => navigate('/request/new')}>New Request</Button>
        </div>
      </div>

      {/* Stats */}
      <div style={{ display: 'grid', gridTemplateColumns: isMobile ? 'repeat(2,1fr)' : 'repeat(4,1fr)', gap: '9px', marginBottom: '18px' }}>
        <StatCard label="Services" value="10" sub="MVP (140 full)" />
        <StatCard label="Requests" value={stats.total} sub="All statuses" color="#38bdf8" />
        <StatCard label="In Progress" value={stats.inProgress} sub="Active" color="#fbbf24" />
        <StatCard label="Ready" value={stats.ready} sub="For production" color="#34d399" />
      </div>

      {/* 8 Layers */}
      <SectionHeader title="The 8 Autonomous" accent="Layers" />
      <div style={{ display: 'grid', gridTemplateColumns: isMobile ? 'repeat(2,1fr)' : 'repeat(4,1fr)', gap: '9px', marginBottom: '18px' }}>
        {LAYERS.map(l => (
          <div key={l.id} style={{ background: '#111318', border: `1px solid rgba(255,255,255,0.05)`, borderRadius: '9px', padding: '12px', borderTop: `3px solid ${l.color}` }}>
            <div style={{ fontSize: '18px', marginBottom: '5px' }}>{l.icon}</div>
            <div style={{ fontSize: '8px', fontFamily: 'Space Mono, monospace', color: l.color, marginBottom: '3px' }}>LAYER {l.n}</div>
            <div style={{ fontFamily: 'Syne, sans-serif', fontSize: '11px', fontWeight: 700, marginBottom: '3px' }}>{l.name}</div>
            <div style={{ fontSize: '9px', color: '#7a7870', lineHeight: 1.5 }}>{l.desc}</div>
          </div>
        ))}
      </div>

      {/* Class breakdown */}
      <SectionHeader title="Service Autonomy" accent="Classes" />
      <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : 'repeat(3,1fr)', gap: '9px', marginBottom: '18px' }}>
        {(['A','B','C'] as const).map(cls => {
          const c = CLASS_INFO[cls]
          return (
            <div key={cls} style={{ background: '#111318', border: `1px solid ${c.border}`, borderRadius: '9px', padding: '13px', borderLeft: `3px solid ${c.color}` }}>
              <div style={{ marginBottom: '7px' }}><ClassBadge cls={cls} /></div>
              <div style={{ fontSize: '11px', color: '#7a7870', lineHeight: 1.6 }}>
                {cls === 'A' && 'Fixed inputs, formula pricing, template outputs — runs end-to-end without intervention.'}
                {cls === 'B' && 'Structured intake + AI draft generation, but human review required before final release.'}
                {cls === 'C' && 'High-risk expert judgment mandatory. System assists intake and documentation only.'}
              </div>
            </div>
          )
        })}
      </div>

      {/* CTA */}
      <div style={{ background: '#111318', border: '1px solid rgba(201,168,76,0.18)', borderRadius: '9px', padding: '16px', display: 'flex', alignItems: isMobile ? 'flex-start' : 'center', justifyContent: 'space-between', gap: '12px', flexDirection: isMobile ? 'column' : 'row' }}>
        <div>
          <div style={{ fontFamily: 'Syne, sans-serif', fontSize: '13px', fontWeight: 700, color: '#C9A84C', marginBottom: '3px' }}>Ready to execute a service for a client?</div>
          <div style={{ fontSize: '11px', color: '#7a7870' }}>Select a service, complete intake, and the 8-layer engine takes over.</div>
        </div>
        <Button onClick={() => navigate('/catalog')} style={{ flexShrink: 0 }}>Browse Services →</Button>
      </div>
    </div>
  )
}

// ── CATALOG ───────────────────────────────────────────────────────────────────
export function CatalogPage() {
  const navigate = useNavigate()
  const isMobile = useIsMobile()
  const [services, setServices] = useState<Service[]>([])
  const [loading, setLoading] = useState(true)
  const [filterClass, setFilterClass] = useState<string>('all')

  useEffect(() => { getServices().then(({ data }) => { if (data) setServices(data); setLoading(false) }) }, [])

  const filtered = services.filter(s => filterClass === 'all' || s.class === filterClass)

  if (loading) return <div style={{ textAlign: 'center', padding: '60px', color: '#7a7870' }}>Loading catalogue…</div>

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '14px', flexWrap: 'wrap', gap: '8px' }}>
        <SectionHeader title="Service" accent="Catalogue" />
        <div style={{ display: 'flex', gap: '5px', flexWrap: 'wrap' }}>
          {(['all','A','B','C'] as const).map(c => (
            <button key={c} onClick={() => setFilterClass(c)} style={{ padding: '4px 9px', borderRadius: '4px', cursor: 'pointer', fontSize: '9px', background: filterClass === c ? (c === 'all' ? '#C9A84C' : CLASS_INFO[c].color) : 'rgba(255,255,255,0.04)', border: `1px solid ${filterClass === c ? (c === 'all' ? '#C9A84C' : CLASS_INFO[c].color) : 'rgba(255,255,255,0.07)'}`, color: filterClass === c ? '#0a0b0e' : '#7a7870', fontFamily: 'Space Mono, monospace' }}>
              {c === 'all' ? 'All' : c}
            </button>
          ))}
        </div>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : 'repeat(auto-fill,minmax(280px,1fr))', gap: '10px' }}>
        {filtered.map(s => (
          <div key={s.id} style={{ background: '#111318', border: '1px solid rgba(255,255,255,0.05)', borderRadius: '10px', padding: '14px', display: 'flex', flexDirection: 'column', gap: '7px', transition: 'border-color 0.15s', cursor: 'pointer' }}
            onMouseEnter={e => (e.currentTarget as HTMLElement).style.borderColor = 'rgba(201,168,76,0.2)'}
            onMouseLeave={e => (e.currentTarget as HTMLElement).style.borderColor = 'rgba(255,255,255,0.05)'}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '4px' }}>
              <span style={{ fontFamily: 'Space Mono, monospace', fontSize: '8px', color: '#7a7870' }}>{s.service_code}</span>
              <ClassBadge cls={s.class} />
            </div>
            <div style={{ fontFamily: 'Syne, sans-serif', fontSize: '12px', fontWeight: 700, lineHeight: 1.3 }}>{s.name}</div>
            <div style={{ fontSize: '10px', color: '#7a7870', lineHeight: 1.5, flex: 1 }}>{s.description}</div>
            <div style={{ display: 'flex', gap: '5px', flexWrap: 'wrap' }}>
              <span style={{ fontSize: '8px', padding: '2px 6px', borderRadius: '3px', background: 'rgba(201,168,76,0.1)', color: '#C9A84C', border: '1px solid rgba(201,168,76,0.2)', fontFamily: 'Space Mono, monospace' }}>K{s.price_min.toLocaleString()}–K{s.price_max.toLocaleString()}</span>
              <span style={{ fontSize: '8px', padding: '2px 6px', borderRadius: '3px', background: 'rgba(56,189,248,0.07)', color: '#38bdf8', border: '1px solid rgba(56,189,248,0.17)', fontFamily: 'Space Mono, monospace' }}>⏱ {s.turnaround_label}</span>
            </div>
            <div style={{ fontSize: '9px', color: '#7a7870', fontStyle: 'italic', borderTop: '1px solid rgba(255,255,255,0.04)', paddingTop: '6px' }}>{s.client_promise}</div>
            <Button onClick={() => navigate(`/request/new?service=${s.id}`)} style={{ width: '100%', justifyContent: 'center' }}>Start Request →</Button>
          </div>
        ))}
      </div>
      {filtered.length === 0 && <EmptyState icon="📦" title="No services match" body="Try changing your filters." />}
      <div style={{ marginTop: '12px', padding: '9px 13px', background: '#111318', border: '1px solid rgba(255,255,255,0.05)', borderRadius: '7px', textAlign: 'center' }}>
        <span style={{ fontSize: '11px', color: '#7a7870' }}>Showing {filtered.length} of {services.length} MVP services. Full catalogue: 140 services across 14 categories.</span>
      </div>
    </div>
  )
}

// ── NEW REQUEST ───────────────────────────────────────────────────────────────
export function NewRequestPage() {
  const navigate = useNavigate()
  const { client } = useAuth()
  const isMobile = useIsMobile()
  const [services, setServices] = useState<Service[]>([])
  const [selectedId, setSelectedId] = useState<string>('')
  const [service, setService] = useState<Service | null>(null)
  const [vals, setVals] = useState<Record<string,string>>({})
  const [errors, setErrors] = useState<string[]>([])
  const [submitting, setSubmitting] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const [requestCode, setRequestCode] = useState('')

  useEffect(() => {
    getServices().then(({ data }) => { if (data) setServices(data) })
    const params = new URLSearchParams(window.location.search)
    const sid = params.get('service'); if (sid) setSelectedId(sid)
  }, [])

  useEffect(() => {
    if (!selectedId) { setService(null); return }
    const s = services.find(x => x.id === selectedId)
    setService(s || null); setVals({}); setErrors([])
  }, [selectedId, services])

  if (!client) return <EmptyState icon="🔐" title="Sign in required" body="You need to be signed in to submit a service request." action={<Button onClick={() => navigate('/auth')}>Sign In →</Button>} />

  const inputRules = service?.service_rules?.filter(r => r.rule_type === 'required_input' || r.rule_type === 'optional_input') || []
  const uploadRules = service?.service_rules?.filter(r => r.rule_type === 'required_upload' || r.rule_type === 'optional_upload') || []
  const outputRules = service?.service_rules?.filter(r => r.rule_type === 'output') || []
  const exclusionRules = service?.service_rules?.filter(r => r.rule_type === 'exclusion') || []

  const validate = () => {
    const missing = inputRules.filter(r => r.is_required && !vals[r.rule_key || '']).map(r => r.label)
    setErrors(missing); return missing.length === 0
  }

  const handleSubmit = async () => {
    if (!validate() || !service) return
    setSubmitting(true)
    const { data, error } = await submitRequest({ client_id: client.id, organisation_id: client.organisation_id || undefined, service_id: service.id, raw_inputs: vals })
    setSubmitting(false)
    if (data) { setSubmitted(true); setRequestCode(data.request_code) }
    else console.error('Submit error:', error)
  }

  if (submitted) return (
    <div style={{ maxWidth: '540px', margin: '0 auto', textAlign: 'center', padding: '40px 16px' }}>
      <div style={{ fontSize: '40px', marginBottom: '16px' }}>⚡</div>
      <div style={{ fontFamily: 'Syne, sans-serif', fontSize: '18px', fontWeight: 800, color: '#34d399', marginBottom: '8px' }}>Request Submitted!</div>
      <div style={{ fontFamily: 'Space Mono, monospace', fontSize: '14px', color: '#C9A84C', marginBottom: '12px' }}>{requestCode}</div>
      <div style={{ fontSize: '12px', color: '#7a7870', lineHeight: 1.7, marginBottom: '20px' }}>
        The 8-layer autonomous engine is now running. Layers 1–5 complete automatically. You will receive a quote email. Track progress in your portal.
      </div>
      <div style={{ display: 'flex', gap: '8px', justifyContent: 'center', flexWrap: 'wrap' }}>
        <Button onClick={() => navigate('/portal')}>View Portal →</Button>
        <Button variant="secondary" onClick={() => { setSubmitted(false); setService(null); setSelectedId('') }}>New Request</Button>
      </div>
    </div>
  )

  return (
    <div>
      <SectionHeader title="Layer 1 —" accent="Client Intake" />
      {!service ? (
        <div>
          <div style={{ fontSize: '11px', color: '#7a7870', marginBottom: '13px' }}>Select a service to begin the intake process:</div>
          <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : 'repeat(auto-fill,minmax(220px,1fr))', gap: '9px' }}>
            {services.map(s => (
              <div key={s.id} onClick={() => setSelectedId(s.id)} style={{ background: '#111318', border: '1px solid rgba(255,255,255,0.05)', borderRadius: '8px', padding: '12px', cursor: 'pointer', transition: 'all 0.15s' }}
                onMouseEnter={e => (e.currentTarget as HTMLElement).style.borderColor = 'rgba(201,168,76,0.2)'}
                onMouseLeave={e => (e.currentTarget as HTMLElement).style.borderColor = 'rgba(255,255,255,0.05)'}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '5px', flexWrap: 'wrap', gap: '4px' }}><span style={{ fontFamily: 'Space Mono, monospace', fontSize: '8px', color: '#7a7870' }}>{s.service_code}</span><ClassBadge cls={s.class} /></div>
                <div style={{ fontFamily: 'Syne, sans-serif', fontSize: '11px', fontWeight: 700, marginBottom: '3px' }}>{s.name}</div>
                <div style={{ fontSize: '9px', color: '#C9A84C', fontFamily: 'Space Mono, monospace' }}>K{s.price_min.toLocaleString()}–K{s.price_max.toLocaleString()}</div>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : '1fr 280px', gap: '16px' }}>
          <div>
            <div style={{ background: 'rgba(201,168,76,0.05)', border: '1px solid rgba(201,168,76,0.2)', borderRadius: '10px', padding: '13px 15px', marginBottom: '14px' }}>
              <div style={{ fontFamily: 'Syne, sans-serif', fontWeight: 800, fontSize: '14px', color: '#C9A84C', marginBottom: '4px' }}>{service.name}</div>
              <div style={{ fontSize: '11px', color: '#7a7870', marginBottom: '7px' }}>{service.client_promise}</div>
              <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                <ClassBadge cls={service.class} />
                <span style={{ fontSize: '8px', padding: '2px 6px', borderRadius: '3px', background: 'rgba(201,168,76,0.1)', color: '#C9A84C', border: '1px solid rgba(201,168,76,0.2)', fontFamily: 'Space Mono, monospace' }}>K{service.price_min.toLocaleString()}–K{service.price_max.toLocaleString()}</span>
                <span style={{ fontSize: '8px', padding: '2px 6px', borderRadius: '3px', background: 'rgba(56,189,248,0.08)', color: '#38bdf8', border: '1px solid rgba(56,189,248,0.18)', fontFamily: 'Space Mono, monospace' }}>⏱ {service.turnaround_label}</span>
              </div>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {inputRules.map(rule => {
                const key = rule.rule_key || rule.id; const hasError = errors.includes(rule.label)
                if (rule.field_type === 'select' && rule.field_options) return <Select key={rule.id} label={rule.label} value={vals[key] || ''} onChange={v => setVals(p => ({ ...p, [key]: v }))} options={rule.field_options} required={rule.is_required} error={hasError} />
                return <Input key={rule.id} label={rule.label} value={vals[key] || ''} onChange={v => setVals(p => ({ ...p, [key]: v }))} type={rule.field_type || 'text'} rows={rule.field_type === 'textarea' ? 3 : undefined} required={rule.is_required} error={hasError} />
              })}
              {uploadRules.length > 0 && (
                <div>
                  <div style={{ fontSize: '9px', color: '#7a7870', marginBottom: '6px', fontFamily: 'Space Mono, monospace' }}>DOCUMENT UPLOADS</div>
                  {uploadRules.map(r => (
                    <div key={r.id} style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '7px 10px', background: 'rgba(255,255,255,0.02)', borderRadius: '5px', border: '1px solid rgba(255,255,255,0.05)', marginBottom: '5px' }}>
                      <span style={{ fontSize: '12px' }}>📎</span>
                      <span style={{ fontSize: '11px', color: '#b0ada4', flex: 1 }}>{r.label}</span>
                      {r.is_required && <span style={{ fontSize: '8px', color: '#f87171', fontFamily: 'Space Mono, monospace' }}>required</span>}
                      <button style={{ padding: '2px 7px', borderRadius: '3px', background: 'rgba(56,189,248,0.08)', border: '1px solid rgba(56,189,248,0.18)', color: '#38bdf8', fontSize: '9px', cursor: 'pointer', fontFamily: 'Space Mono, monospace' }}>Upload</button>
                    </div>
                  ))}
                </div>
              )}
              {errors.length > 0 && (
                <div style={{ padding: '9px 12px', background: 'rgba(248,113,113,0.07)', border: '1px solid rgba(248,113,113,0.22)', borderRadius: '6px' }}>
                  <div style={{ fontSize: '9px', color: '#f87171', fontFamily: 'Space Mono, monospace', marginBottom: '4px' }}>REQUIRED FIELDS MISSING</div>
                  {errors.map(e => <div key={e} style={{ fontSize: '10px', color: '#f87171' }}>· {e}</div>)}
                </div>
              )}
              <Button onClick={handleSubmit} loading={submitting} style={{ width: '100%', justifyContent: 'center', padding: '12px' }}>Submit → Decision Engine ›</Button>
              <button onClick={() => setService(null)} style={{ fontSize: '10px', color: '#7a7870', background: 'none', border: 'none', cursor: 'pointer', textAlign: 'center', width: '100%' }}>← Change Service</button>
            </div>
          </div>
          {/* AI Panel — show below form on mobile */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', order: isMobile ? -1 : 0 }}>
            {!isMobile && (
              <>
                <ChatBox title={`${service.name} · Intake AI`} placeholder="Ask about scope, pricing, requirements…"
                  initMessage={`I'm your intake assistant for **${service.name}**.\n\n${service.client_promise}\n\n**Price:** K${service.price_min.toLocaleString()}–K${service.price_max.toLocaleString()} PGK\n**Class:** ${CLASS_INFO[service.class].desc}\n\nWhat do you need to know?`}
                  height="260px" />
                {outputRules.length > 0 && (
                  <div style={{ background: '#111318', border: '1px solid rgba(255,255,255,0.05)', borderRadius: '8px', padding: '12px' }}>
                    <div style={{ fontSize: '8px', color: '#34d399', fontFamily: 'Space Mono, monospace', marginBottom: '6px' }}>DELIVERABLES INCLUDED</div>
                    {outputRules.map(r => <div key={r.id} style={{ fontSize: '10px', color: '#7a7870', lineHeight: 1.75 }}>✓ {r.label}</div>)}
                    {exclusionRules.length > 0 && <>
                      <div style={{ fontSize: '8px', color: '#f87171', fontFamily: 'Space Mono, monospace', margin: '8px 0 5px' }}>EXCLUSIONS</div>
                      {exclusionRules.map(r => <div key={r.id} style={{ fontSize: '10px', color: '#7a7870', lineHeight: 1.75 }}>✗ {r.label}</div>)}
                    </>}
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      )}
    </div>
  )
}

// ── CLIENT PORTAL ─────────────────────────────────────────────────────────────
export function PortalPage() {
  const navigate = useNavigate()
  const { client } = useAuth()
  const isMobile = useIsMobile()
  const [requests, setRequests] = useState<Request[]>([])
  const [loading, setLoading] = useState(true)
  const [approving, setApproving] = useState<string | null>(null)

  const load = useCallback(async () => {
    if (!client) return
    const { data } = await getClientRequests(client.id)
    if (data) setRequests(data); setLoading(false)
  }, [client])

  useEffect(() => { load() }, [load])

  useEffect(() => {
    if (!client) return
    const channel = supabase.channel('portal')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'requests' }, load)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'workflow_states' }, load)
      .subscribe()
    return () => { supabase.removeChannel(channel) }
  }, [client, load])

  if (!client) return <EmptyState icon="🔐" title="Sign in required" body="Sign in to view your requests." action={<Button onClick={() => navigate('/auth')}>Sign In →</Button>} />
  if (loading) return <div style={{ textAlign: 'center', padding: '60px', color: '#7a7870' }}>Loading your requests…</div>

  const handleApprove = async (id: string) => { setApproving(id); await approveQuote(id); setApproving(null); load() }

  return (
    <div>
      <SectionHeader title="Client" accent="Portal" right={<Button onClick={() => navigate('/catalog')}>+ New Request</Button>} />
      {requests.length === 0 ? (
        <EmptyState icon="🖥" title="No active requests" body="Submit a request to track it here in real-time with layer-by-layer progress." action={<Button onClick={() => navigate('/catalog')}>Browse Services →</Button>} />
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          {requests.map(r => {
            const svc = r.services; const quote = r.quotes?.[0]; const canApprove = r.status === 'quoted' && !r.approved_at
            return (
              <div key={r.id} style={{ background: '#111318', border: `1px solid ${r.status === 'ready' ? 'rgba(201,168,76,0.3)' : 'rgba(255,255,255,0.05)'}`, borderRadius: '10px', overflow: 'hidden' }}>
                <div style={{ padding: '11px 14px', borderBottom: '1px solid rgba(255,255,255,0.04)', display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                  <div style={{ flex: 1, minWidth: '120px' }}>
                    <div style={{ fontFamily: 'Syne, sans-serif', fontSize: '12px', fontWeight: 700 }}>{svc?.name}{r.status === 'ready' && ' ✦'}</div>
                    <div style={{ fontSize: '9px', color: '#7a7870', marginTop: '1px', fontFamily: 'Space Mono, monospace' }}>{r.request_code}</div>
                  </div>
                  <StatusBadge status={r.status} />
                  {quote && <span style={{ fontFamily: 'Space Mono, monospace', fontSize: '11px', color: '#C9A84C', fontWeight: 700 }}>K{quote.total_price.toLocaleString()}</span>}
                </div>
                <div style={{ padding: '10px 14px' }}>
                  <div style={{ marginBottom: '9px' }}><LayerProgress states={r.workflow_states} /></div>
                  <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr 1fr' : 'repeat(3,1fr)', gap: '6px', fontSize: '10px', marginBottom: '9px' }}>
                    <div><span style={{ color: '#7a7870' }}>Timeline: </span><span style={{ color: '#38bdf8' }}>{r.quoted_timeline || svc?.turnaround_label}</span></div>
                    <div><span style={{ color: '#7a7870' }}>Submitted: </span><span>{new Date(r.submitted_at || r.created_at).toLocaleDateString('en-PG')}</span></div>
                    {!isMobile && <div><span style={{ color: '#7a7870' }}>Approved: </span><span style={{ color: r.approved_at ? '#34d399' : '#f87171' }}>{r.approved_at ? 'Yes' : 'Pending'}</span></div>}
                  </div>
                  {r.scope_summary && <div style={{ padding: '8px 10px', background: 'rgba(255,255,255,0.02)', borderRadius: '5px', fontSize: '10px', color: '#7a7870', lineHeight: 1.6, marginBottom: '9px', borderLeft: '2px solid rgba(201,168,76,0.3)' }}>{r.scope_summary}</div>}
                  {r.missing_items && r.missing_items.length > 0 && (
                    <div style={{ padding: '7px 10px', background: 'rgba(248,113,113,0.05)', border: '1px solid rgba(248,113,113,0.17)', borderRadius: '5px', marginBottom: '9px' }}>
                      <div style={{ fontSize: '8px', color: '#f87171', fontFamily: 'Space Mono, monospace', marginBottom: '3px' }}>ACTION REQUIRED</div>
                      {r.missing_items.map((m: string) => <div key={m} style={{ fontSize: '9px', color: '#f87171' }}>⚠ {m}</div>)}
                    </div>
                  )}
                  {canApprove && quote && (
                    <div style={{ background: 'rgba(251,191,36,0.06)', border: '1px solid rgba(251,191,36,0.2)', borderRadius: '7px', padding: '11px 13px' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '9px', flexWrap: 'wrap', gap: '6px' }}>
                        <div>
                          <div style={{ fontFamily: 'Syne, sans-serif', fontSize: '12px', fontWeight: 700, color: '#fbbf24', marginBottom: '2px' }}>Quote Ready</div>
                          <div style={{ fontSize: '10px', color: '#7a7870' }}>{quote.timeline_label} · Valid 14 days</div>
                        </div>
                        <div style={{ fontFamily: 'Syne, sans-serif', fontSize: '22px', fontWeight: 800, color: '#C9A84C' }}>K{quote.total_price.toLocaleString()}</div>
                      </div>
                      <Button onClick={() => handleApprove(r.id)} loading={approving === r.id} style={{ width: '100%', justifyContent: 'center', background: '#34d399', color: '#0a0b0e' }}>
                        ✓ Approve Scope & Quote → Trigger Layers 6–8
                      </Button>
                    </div>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}

// ── OWNER WORKBENCH ───────────────────────────────────────────────────────────
export function OwnerPage() {
  const navigate = useNavigate()
  const { isOwner } = useAuth()
  const isMobile = useIsMobile()
  const [requests, setRequests] = useState<Request[]>([])
  const [loading, setLoading] = useState(true)

  const load = useCallback(async () => { const { data } = await getOwnerRequests(); if (data) setRequests(data); setLoading(false) }, [])
  useEffect(() => { load() }, [load])
  useEffect(() => {
    const ch = supabase.channel('owner').on('postgres_changes', { event: '*', schema: 'public', table: 'requests' }, load).subscribe()
    return () => { supabase.removeChannel(ch) }
  }, [load])

  if (!isOwner) return <EmptyState icon="🔐" title="Owner access required" body="This area is restricted to the AIBS owner account." action={<Button onClick={() => navigate('/')}>Back to Overview</Button>} />
  if (loading) return <div style={{ textAlign: 'center', padding: '60px', color: '#7a7870' }}>Loading…</div>

  const ready = requests.filter(r => r.status === 'ready')
  const active = requests.filter(r => !['ready','complete','cancelled'].includes(r.status))

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '16px', flexWrap: 'wrap' }}>
        <div style={{ fontFamily: 'Syne, sans-serif', fontSize: '13px', fontWeight: 700 }}>Layer 8 — <span style={{ color: '#C9A84C' }}>Owner Workbench</span></div>
        {ready.length > 0 && <div style={{ padding: '2px 9px', borderRadius: '3px', background: 'rgba(201,168,76,0.14)', border: '1px solid #C9A84C', color: '#C9A84C', fontSize: '9px', fontFamily: 'Space Mono, monospace' }}>{ready.length} Ready for Final Production</div>}
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: isMobile ? 'repeat(2,1fr)' : 'repeat(4,1fr)', gap: '9px', marginBottom: '16px' }}>
        <StatCard label="Ready" value={ready.length} color="#C9A84C" />
        <StatCard label="In Progress" value={active.length} color="#38bdf8" />
        <StatCard label="Total" value={requests.length} color="#a78bfa" />
        <StatCard label="Complete" value={requests.filter(r => r.status === 'complete').length} color="#34d399" />
      </div>
      {requests.length === 0 ? (
        <EmptyState icon="🔔" title="Workbench is clear" body="You will only be notified here when a case is fully validated, quoted, approved, and preparation-complete." />
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginBottom: '16px' }}>
          {[...ready, ...active].map(r => {
            const svc = r.services; const isReady = r.status === 'ready'; const quote = r.quotes?.[0]; const docs = r.generated_documents || []
            return (
              <div key={r.id} style={{ background: '#111318', border: `1px solid ${isReady ? 'rgba(201,168,76,0.3)' : 'rgba(255,255,255,0.05)'}`, borderRadius: '10px', overflow: 'hidden', boxShadow: isReady ? '0 0 18px rgba(201,168,76,0.07)' : 'none' }}>
                <div style={{ padding: '11px 14px', borderBottom: '1px solid rgba(255,255,255,0.04)', display: 'flex', alignItems: 'center', gap: '8px', background: isReady ? 'rgba(201,168,76,0.04)' : 'transparent', flexWrap: 'wrap' }}>
                  <div style={{ flex: 1, minWidth: '120px' }}>
                    <div style={{ fontFamily: 'Syne, sans-serif', fontSize: '12px', fontWeight: 700 }}>{svc?.name}{isReady && ' ✦'}</div>
                    <div style={{ fontSize: '9px', color: '#7a7870', marginTop: '1px', fontFamily: 'Space Mono, monospace' }}>{r.request_code} · {r.clients?.full_name}</div>
                  </div>
                  <StatusBadge status={r.status} />
                  {quote && <span style={{ fontFamily: 'Space Mono, monospace', fontSize: '11px', color: '#C9A84C', fontWeight: 700 }}>K{quote.total_price.toLocaleString()}</span>}
                </div>
                <div style={{ padding: '10px 14px' }}>
                  <div style={{ marginBottom: '9px' }}><LayerProgress states={r.workflow_states} /></div>
                  {isReady && (
                    <>
                      <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : '1fr 1fr', gap: '10px', marginBottom: '11px' }}>
                        <div>
                          <div style={{ fontSize: '8px', color: '#34d399', fontFamily: 'Space Mono, monospace', marginBottom: '4px' }}>SCOPE CONFIRMED</div>
                          <div style={{ fontSize: '10px', color: '#7a7870', lineHeight: 1.6 }}>{r.scope_summary?.slice(0, 200)}…</div>
                        </div>
                        <div>
                          <div style={{ fontSize: '8px', color: '#38bdf8', fontFamily: 'Space Mono, monospace', marginBottom: '4px' }}>AUTOMATED PREP COMPLETE</div>
                          {['Client inputs validated','Quote approved','Project brief generated','Checklist created','Calendar event scheduled'].map(i => <div key={i} style={{ fontSize: '9px', color: '#7a7870', lineHeight: 1.8 }}>✓ {i}</div>)}
                        </div>
                      </div>
                      {docs.length > 0 && <div style={{ display: 'flex', gap: '5px', flexWrap: 'wrap', marginBottom: '10px' }}>
                        {docs.map(d => <span key={d.id} style={{ fontSize: '9px', padding: '2px 7px', borderRadius: '3px', background: 'rgba(167,139,250,0.1)', color: '#a78bfa', border: '1px solid rgba(167,139,250,0.2)', fontFamily: 'Space Mono, monospace', cursor: 'pointer' }}>📄 {d.doc_type}</span>)}
                      </div>}
                      <div style={{ display: 'flex', gap: '7px', flexWrap: 'wrap' }}>
                        <Button style={{ flex: 1, justifyContent: 'center', background: '#C9A84C', color: '#0a0b0e', minWidth: '160px' }}>Open Case Pack → Begin Final Production</Button>
                        <Button variant="danger">Flag Exception</Button>
                      </div>
                    </>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      )}
      <div>
        <div style={{ fontFamily: 'Syne, sans-serif', fontSize: '11px', fontWeight: 700, marginBottom: '8px', color: '#C9A84C' }}>✦ Genesis Orchestrator — Owner Mode</div>
        <ChatBox title="Genesis Orchestrator · Owner Mode" placeholder="Ask about requests, exceptions, or production decisions…" height="220px"
          systemPrompt={`You are the Genesis Orchestrator in Owner Mode for Mariosu Fave, founder of AI Digital Bridge Solutions PNG (IPA #6-148258082). Current pipeline: ${JSON.stringify(requests.slice(0,5).map(r => ({ id: r.request_code, service: r.services?.name, status: r.status, quote: r.quotes?.[0]?.total_price, client: r.clients?.full_name })))}. Be direct. Reference specific request codes.`}
          initMessage={`✦ Owner Mode active. ${requests.length} request(s) in pipeline.\n\n${ready.length > 0 ? `${ready.length} ready: ${ready.map(r => r.request_code).join(', ')}.\n\n` : 'No requests ready yet.\n\n'}Ask me about cases, exceptions, or decisions.`}
        />
      </div>
    </div>
  )
}

// ── AUTH PAGE ─────────────────────────────────────────────────────────────────
export function AuthPage() {
  const navigate = useNavigate()
  const isMobile = useIsMobile()
  const [mode, setMode] = useState<'signin'|'signup'>('signin')
  const [email, setEmail] = useState(''); const [password, setPassword] = useState('')
  const [name, setName] = useState(''); const [orgName, setOrgName] = useState('')
  const [loading, setLoading] = useState(false); const [error, setError] = useState(''); const [success, setSuccess] = useState('')

  const handleSignIn = async () => {
    if (!email || !password) { setError('Enter email and password.'); return }
    setLoading(true); setError('')
    const { error: e } = await supabase.auth.signInWithPassword({ email, password })
    setLoading(false)
    if (e) setError(e.message)
    else window.location.href = '/'
  }

  const handleSignUp = async () => {
    if (!email || !password || !name) { setError('Fill in all required fields.'); return }
    setLoading(true); setError('')
    const { data, error: e } = await supabase.auth.signUp({ email, password, options: { data: { full_name: name } } })
    if (e) { setError(e.message); setLoading(false); return }
    if (data.user) {
      let orgId: string | null = null
      if (orgName) { const { data: org } = await supabase.from('organisations').insert({ name: orgName, type: 'private' }).select().single(); orgId = org?.id || null }
      await supabase.from('clients').insert({ user_id: data.user.id, full_name: name, email, organisation_id: orgId, role: 'client' })
    }
    setLoading(false)
    setSuccess('Account created! Check your email to confirm, then sign in.')
  }

  return (
    <div style={{ minHeight: '100vh', background: '#0a0b0e', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '16px' }}>
      <div style={{ width: '100%', maxWidth: '420px' }}>
        <div style={{ textAlign: 'center', marginBottom: '24px' }}>
          <div style={{ width: '40px', height: '40px', background: 'linear-gradient(135deg,#C9A84C,#E8C96A)', borderRadius: '9px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'Space Mono, monospace', fontWeight: 700, fontSize: '12px', color: '#0a0b0e', margin: '0 auto 12px' }}>AI</div>
          <div style={{ fontFamily: 'Syne, sans-serif', fontSize: '20px', fontWeight: 800, color: '#C9A84C', marginBottom: '4px' }}>AI Digital Bridge Solutions PNG</div>
          <div style={{ fontSize: '11px', color: '#7a7870' }}>Autonomous Service Delivery OS · IPA #6-148258082</div>
        </div>
        <div style={{ background: '#111318', border: '1px solid rgba(201,168,76,0.18)', borderRadius: '12px', padding: isMobile ? '18px 16px' : '24px' }}>
          <div style={{ display: 'flex', gap: '4px', marginBottom: '18px', background: 'rgba(255,255,255,0.03)', borderRadius: '7px', padding: '3px' }}>
            {(['signin','signup'] as const).map(m => (
              <button key={m} onClick={() => { setMode(m); setError(''); setSuccess('') }} style={{ flex: 1, padding: '7px', borderRadius: '5px', cursor: 'pointer', fontFamily: 'Syne, sans-serif', fontWeight: 700, fontSize: '11px', background: mode === m ? '#C9A84C' : 'transparent', color: mode === m ? '#0a0b0e' : '#7a7870', border: 'none', transition: 'all 0.15s' }}>
                {m === 'signin' ? 'Sign In' : 'Create Account'}
              </button>
            ))}
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {mode === 'signup' && <Input label="Full Name" value={name} onChange={setName} placeholder="e.g. John Doe" required />}
            {mode === 'signup' && <Input label="Organisation Name (optional)" value={orgName} onChange={setOrgName} placeholder="e.g. Waigani Dept" />}
            <Input label="Email" value={email} onChange={setEmail} type="email" placeholder="you@organisation.com.pg" required />
            <Input label="Password" value={password} onChange={setPassword} type="password" placeholder="Min 8 characters" required />
            {error && <div style={{ padding: '8px 11px', background: 'rgba(248,113,113,0.07)', border: '1px solid rgba(248,113,113,0.22)', borderRadius: '5px', fontSize: '11px', color: '#f87171' }}>{error}</div>}
            {success && <div style={{ padding: '8px 11px', background: 'rgba(52,211,153,0.07)', border: '1px solid rgba(52,211,153,0.22)', borderRadius: '5px', fontSize: '11px', color: '#34d399' }}>{success}</div>}
            <Button onClick={mode === 'signin' ? handleSignIn : handleSignUp} loading={loading} style={{ width: '100%', justifyContent: 'center', padding: '11px', marginTop: '4px' }}>
              {mode === 'signin' ? 'Sign In →' : 'Create Account →'}
            </Button>
          </div>
        </div>
        <div style={{ textAlign: 'center', marginTop: '14px' }}>
          <button onClick={() => navigate('/')} style={{ fontSize: '11px', color: '#7a7870', background: 'none', border: 'none', cursor: 'pointer' }}>← Back to platform</button>
        </div>
      </div>
    </div>
  )
}
