// src/components/ui.tsx
// Shared UI primitives for AIBS SDOS

import { useState, useRef, useEffect, useCallback } from 'react'
import type { ServiceClass, RequestStatus, WorkflowLayer, WorkflowState } from '../types/database'

// ── CONSTANTS ──────────────────────────────────────────────────────────────

export const CLASS_INFO: Record<ServiceClass, { color: string; bg: string; border: string; desc: string }> = {
  A: { color: '#34d399', bg: 'rgba(52,211,153,0.1)',  border: 'rgba(52,211,153,0.3)',  desc: 'Fully Automatable' },
  B: { color: '#fbbf24', bg: 'rgba(251,191,36,0.1)',  border: 'rgba(251,191,36,0.3)',  desc: 'Semi-Autonomous'   },
  C: { color: '#f87171', bg: 'rgba(248,113,113,0.1)', border: 'rgba(248,113,113,0.3)', desc: 'Expert-Controlled'  },
}

export const STATUS_INFO: Record<RequestStatus, { label: string; color: string }> = {
  draft:          { label: 'Draft',                  color: '#7a7870' },
  submitted:      { label: 'Submitted',              color: '#38bdf8' },
  validating:     { label: 'Validating',             color: '#a78bfa' },
  awaiting_info:  { label: 'Awaiting Info',          color: '#f87171' },
  quoted:         { label: 'Quoted',                 color: '#fb923c' },
  approved:       { label: 'Approved',               color: '#34d399' },
  preparing:      { label: 'Preparing',              color: '#f472b6' },
  ready:          { label: 'Ready for Production',   color: '#C9A84C' },
  complete:       { label: 'Complete',               color: '#34d399' },
  exception:      { label: 'Exception',              color: '#f87171' },
  cancelled:      { label: 'Cancelled',              color: '#7a7870' },
}

export const LAYERS: { id: WorkflowLayer; n: number; name: string; short: string; icon: string; color: string; desc: string }[] = [
  { id: 'intake',   n: 1, name: 'Client Intake',         short: 'Intake',   icon: '📥', color: '#38bdf8', desc: 'Captures identity, service, scope, files, dates' },
  { id: 'decision', n: 2, name: 'Decision Engine',       short: 'Decision', icon: '🧠', color: '#a78bfa', desc: 'Validates inputs, calculates price, defines scope' },
  { id: 'workflow', n: 3, name: 'Workflow Orchestration',short: 'Workflow', icon: '⚙️', color: '#34d399', desc: 'Creates tasks, deadlines, reminders, triggers'      },
  { id: 'poc',      n: 4, name: 'Proof-of-Concept',      short: 'PoC',      icon: '🔍', color: '#fbbf24', desc: 'Shows scope, deliverables, cost, missing items'    },
  { id: 'quote',    n: 5, name: 'Quote & Commercial',    short: 'Quote',    icon: '💳', color: '#fb923c', desc: 'Auto-sends quote, scope, assumptions, timeframe'   },
  { id: 'prep',     n: 6, name: 'Delivery Preparation',  short: 'Prep',     icon: '📁', color: '#f472b6', desc: 'Creates folders, checklists, draft outputs'        },
  { id: 'monitor',  n: 7, name: 'Execution Monitor',     short: 'Monitor',  icon: '📡', color: '#e879f9', desc: 'Tracks complete, waiting, late, escalation'        },
  { id: 'owner',    n: 8, name: 'Owner Notification',    short: 'Owner',    icon: '🔔', color: '#C9A84C', desc: 'Notifies owner only when fully production-ready'   },
]

// ── BADGE COMPONENTS ────────────────────────────────────────────────────────

export function ClassBadge({ cls }: { cls: ServiceClass }) {
  const c = CLASS_INFO[cls]
  return (
    <span style={{
      fontSize: '9px', padding: '2px 7px', borderRadius: '3px',
      background: c.bg, color: c.color, border: `1px solid ${c.border}`,
      fontFamily: 'Space Mono, monospace', fontWeight: 700, whiteSpace: 'nowrap',
    }}>
      {cls} · {c.desc}
    </span>
  )
}

export function StatusBadge({ status }: { status: RequestStatus }) {
  const s = STATUS_INFO[status]
  return (
    <span style={{
      fontSize: '9px', padding: '2px 8px', borderRadius: '3px',
      background: s.color + '18', color: s.color,
      border: `1px solid ${s.color}30`,
      fontFamily: 'Space Mono, monospace', whiteSpace: 'nowrap',
    }}>
      {s.label}
    </span>
  )
}

export function PriceBadge({ price, currency = 'PGK' }: { price: number; currency?: string }) {
  return (
    <span style={{ fontFamily: 'Space Mono, monospace', fontSize: '12px', color: '#C9A84C', fontWeight: 700 }}>
      K{price.toLocaleString()} {currency}
    </span>
  )
}

// ── LAYER PROGRESS ─────────────────────────────────────────────────────────

export function LayerProgress({ states }: { states?: WorkflowState[] }) {
  return (
    <div style={{ display: 'flex', gap: '3px', flexWrap: 'wrap' }}>
      {LAYERS.map(l => {
        const state = states?.find(s => s.layer === l.id)
        const done = state?.status === 'done'
        const running = state?.status === 'running'
        const error = state?.status === 'error'
        return (
          <div key={l.id} title={`${l.name}: ${state?.status || 'pending'}`} style={{
            display: 'flex', alignItems: 'center', gap: '3px',
            padding: '2px 7px', borderRadius: '3px',
            background: done ? l.color + '14' : running ? l.color + '20' : error ? 'rgba(248,113,113,0.1)' : 'rgba(255,255,255,0.02)',
            border: `1px solid ${done ? l.color + '32' : running ? l.color + '50' : error ? 'rgba(248,113,113,0.3)' : 'rgba(255,255,255,0.04)'}`,
            opacity: done || running ? 1 : 0.45,
            transition: 'all 0.3s',
          }}>
            <span style={{ fontSize: '9px' }}>{l.icon}</span>
            <span style={{ fontSize: '8px', color: done ? l.color : running ? l.color : '#7a7870', fontFamily: 'Space Mono, monospace' }}>
              {l.short}
            </span>
            {done && <span style={{ fontSize: '8px', color: l.color }}>✓</span>}
            {running && <span style={{ fontSize: '8px', color: l.color, animation: 'pulse 1s infinite' }}>…</span>}
            {error && <span style={{ fontSize: '8px', color: '#f87171' }}>!</span>}
          </div>
        )
      })}
    </div>
  )
}

// ── SPINNER ────────────────────────────────────────────────────────────────

export function Spinner({ size = 16, color = '#C9A84C' }: { size?: number; color?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" style={{ animation: 'spin 1s linear infinite' }}>
      <style>{`@keyframes spin { to { transform: rotate(360deg) } }`}</style>
      <circle cx="12" cy="12" r="10" fill="none" stroke={color} strokeWidth="2.5" strokeDasharray="31.4" strokeDashoffset="10" strokeLinecap="round" />
    </svg>
  )
}

// ── SECTION HEADER ─────────────────────────────────────────────────────────

export function SectionHeader({ title, accent, right }: { title: string; accent?: string; right?: React.ReactNode }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '14px' }}>
      <h2 style={{ fontFamily: 'Syne, sans-serif', fontSize: '14px', fontWeight: 700 }}>
        {title}{accent && <span style={{ color: '#C9A84C' }}> {accent}</span>}
      </h2>
      {right}
    </div>
  )
}

// ── STAT CARD ──────────────────────────────────────────────────────────────

export function StatCard({ label, value, sub, color = '#C9A84C' }: { label: string; value: string | number; sub?: string; color?: string }) {
  return (
    <div style={{ background: '#111318', border: '1px solid rgba(255,255,255,0.05)', borderRadius: '9px', padding: '13px 15px' }}>
      <div style={{ fontSize: '8px', color: '#7a7870', textTransform: 'uppercase', letterSpacing: '1.5px', marginBottom: '6px', fontFamily: 'Space Mono, monospace' }}>{label}</div>
      <div style={{ fontFamily: 'Syne, sans-serif', fontSize: '24px', fontWeight: 800, color }}>{value}</div>
      {sub && <div style={{ fontSize: '10px', color: '#7a7870', marginTop: '3px' }}>{sub}</div>}
    </div>
  )
}

// ── EMPTY STATE ────────────────────────────────────────────────────────────

export function EmptyState({ icon, title, body, action }: { icon: string; title: string; body: string; action?: React.ReactNode }) {
  return (
    <div style={{ textAlign: 'center', padding: '60px 20px' }}>
      <div style={{ fontSize: '36px', marginBottom: '12px' }}>{icon}</div>
      <div style={{ fontFamily: 'Syne, sans-serif', fontSize: '13px', fontWeight: 700, color: '#7a7870', marginBottom: '6px' }}>{title}</div>
      <div style={{ fontSize: '11px', color: '#7a7870', marginBottom: '16px', maxWidth: '320px', margin: '0 auto 16px' }}>{body}</div>
      {action}
    </div>
  )
}

// ── BUTTON ─────────────────────────────────────────────────────────────────

export function Button({
  children, onClick, variant = 'primary', disabled = false, loading = false, style: extraStyle,
}: {
  children: React.ReactNode; onClick?: () => void
  variant?: 'primary' | 'secondary' | 'danger' | 'ghost'
  disabled?: boolean; loading?: boolean; style?: React.CSSProperties
}) {
  const styles: Record<string, React.CSSProperties> = {
    primary:   { background: '#C9A84C', color: '#0a0b0e', border: 'none' },
    secondary: { background: 'rgba(255,255,255,0.05)', color: '#e8e6df', border: '1px solid rgba(255,255,255,0.1)' },
    danger:    { background: 'rgba(248,113,113,0.12)', color: '#f87171', border: '1px solid rgba(248,113,113,0.3)' },
    ghost:     { background: 'transparent', color: '#7a7870', border: '1px solid rgba(255,255,255,0.07)' },
  }
  return (
    <button
      onClick={onClick}
      disabled={disabled || loading}
      style={{
        padding: '9px 16px', borderRadius: '7px', cursor: disabled || loading ? 'not-allowed' : 'pointer',
        fontFamily: 'Syne, sans-serif', fontWeight: 700, fontSize: '12px',
        opacity: disabled || loading ? 0.55 : 1, transition: 'opacity 0.15s',
        display: 'inline-flex', alignItems: 'center', gap: '6px',
        ...styles[variant], ...extraStyle,
      }}
    >
      {loading && <Spinner size={12} color={variant === 'primary' ? '#0a0b0e' : '#C9A84C'} />}
      {children}
    </button>
  )
}

// ── INPUT ──────────────────────────────────────────────────────────────────

export function Input({
  label, value, onChange, type = 'text', placeholder, required = false, error, rows,
}: {
  label: string; value: string; onChange: (v: string) => void
  type?: string; placeholder?: string; required?: boolean; error?: boolean; rows?: number
}) {
  const base: React.CSSProperties = {
    width: '100%', background: '#181b22', border: `1px solid ${error ? '#f87171' : 'rgba(255,255,255,0.09)'}`,
    borderRadius: '6px', padding: '8px 11px', color: '#e8e6df', fontSize: '12px',
    outline: 'none', fontFamily: 'inherit', transition: 'border-color 0.15s',
  }
  return (
    <div>
      <label style={{ display: 'block', fontSize: '10px', color: error ? '#f87171' : '#7a7870', marginBottom: '4px', fontFamily: 'Space Mono, monospace' }}>
        {label}{required && <span style={{ color: '#f87171' }}> *</span>}
      </label>
      {rows ? (
        <textarea value={value} onChange={e => onChange(e.target.value)} placeholder={placeholder} rows={rows} style={{ ...base, resize: 'vertical' }} />
      ) : (
        <input type={type} value={value} onChange={e => onChange(e.target.value)} placeholder={placeholder} style={base} />
      )}
    </div>
  )
}

export function Select({
  label, value, onChange, options, required = false, error,
}: {
  label: string; value: string; onChange: (v: string) => void
  options: string[]; required?: boolean; error?: boolean
}) {
  return (
    <div>
      <label style={{ display: 'block', fontSize: '10px', color: error ? '#f87171' : '#7a7870', marginBottom: '4px', fontFamily: 'Space Mono, monospace' }}>
        {label}{required && <span style={{ color: '#f87171' }}> *</span>}
      </label>
      <select
        value={value}
        onChange={e => onChange(e.target.value)}
        style={{
          width: '100%', background: '#181b22', border: `1px solid ${error ? '#f87171' : 'rgba(255,255,255,0.09)'}`,
          borderRadius: '6px', padding: '8px 11px', color: value ? '#e8e6df' : '#7a7870',
          fontSize: '12px', outline: 'none',
        }}
      >
        <option value="">Select…</option>
        {options.map(o => <option key={o} value={o}>{o}</option>)}
      </select>
    </div>
  )
}

// ── AI CHAT BOX ────────────────────────────────────────────────────────────

type Msg = { role: 'user' | 'assistant'; content: string; typing?: boolean }

async function streamAI(
  msgs: { role: string; content: string }[],
  onChunk: (t: string) => void,
  onDone: () => void,
  system?: string
) {
  const sys = system || `You are the Genesis Orchestrator for the AIBS Autonomous Service Delivery OS, built for AI Digital Bridge Solutions PNG (Mariosu Fave, Port Moresby). You have PhD-level expertise in autonomous service delivery, PNG ICT governance, DICT regulations, GovPNG stack (SevisPass/SevisDEx), Sovereign AI DC, Genesis Blueprint v4.9. Be authoritative, precise, and direct. End responses with one concrete next action.`
  try {
    const r = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ model: 'claude-sonnet-4-20250514', max_tokens: 700, stream: true, system: sys, messages: msgs }),
    })
    if (!r.ok) { onChunk('AI engine unavailable.'); onDone(); return }
    const reader = r.body!.getReader(); const dec = new TextDecoder()
    while (true) {
      const { done, value } = await reader.read(); if (done) break
      for (const line of dec.decode(value).split('\n')) {
        if (line.startsWith('data: ')) {
          const d = line.slice(6).trim(); if (d === '[DONE]') continue
          try { const j = JSON.parse(d); const t = j?.delta?.text || ''; if (t) onChunk(t) } catch { /**/ }
        }
      }
    }
  } catch { onChunk('Connection error.') }
  onDone()
}

export function ChatBox({
  title, systemPrompt, placeholder, initMessage, height = '320px',
}: {
  title: string; systemPrompt?: string; placeholder: string; initMessage?: string; height?: string
}) {
  const [msgs, setMsgs] = useState<Msg[]>(initMessage ? [{ role: 'assistant', content: initMessage }] : [])
  const [inp, setInp] = useState(''); const [loading, setLoading] = useState(false)
  const bottomRef = useRef<HTMLDivElement>(null)
  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: 'smooth' }) }, [msgs])

  const send = useCallback(async (text?: string) => {
    const q = text || inp.trim(); if (!q || loading) return
    setInp(''); setLoading(true)
    const um: Msg = { role: 'user', content: q }; setMsgs(p => [...p, um])
    const hist = [...msgs, um].map(m => ({ role: m.role, content: m.content }))
    let buf = ''; setMsgs(p => [...p, { role: 'assistant', content: '', typing: true }])
    await streamAI(hist, c => { buf += c; setMsgs(p => { const cp = [...p]; cp[cp.length - 1] = { role: 'assistant', content: buf, typing: true }; return cp }) },
      () => { setMsgs(p => { const cp = [...p]; cp[cp.length - 1] = { role: 'assistant', content: buf, typing: false }; return cp }); setLoading(false) }, systemPrompt)
  }, [inp, msgs, loading, systemPrompt])

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height, background: '#0f1117', borderRadius: '10px', border: '1px solid rgba(255,255,255,0.06)', overflow: 'hidden' }}>
      <div style={{ padding: '8px 12px', borderBottom: '1px solid rgba(255,255,255,0.05)', display: 'flex', alignItems: 'center', gap: '7px', flexShrink: 0 }}>
        <span style={{ width: '5px', height: '5px', borderRadius: '50%', background: '#34d399', boxShadow: '0 0 5px #34d399', display: 'inline-block', flexShrink: 0 }} />
        <span style={{ fontSize: '10px', color: '#7a7870', fontFamily: 'Space Mono, monospace' }}>{title}</span>
      </div>
      <div style={{ flex: 1, overflowY: 'auto', padding: '10px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
        {msgs.length === 0 && <div style={{ fontSize: '11px', color: '#7a7870', textAlign: 'center', marginTop: '20px' }}>Ask anything about this service or request.</div>}
        {msgs.map((m, i) => (
          <div key={i} style={{ display: 'flex', justifyContent: m.role === 'user' ? 'flex-end' : 'flex-start' }}>
            <div style={{ maxWidth: '85%', padding: '8px 11px', borderRadius: '8px', fontSize: '12px', lineHeight: '1.6', background: m.role === 'user' ? 'rgba(201,168,76,0.1)' : '#181b22', border: `1px solid ${m.role === 'user' ? 'rgba(201,168,76,0.22)' : 'rgba(255,255,255,0.05)'}`, color: '#e8e6df', whiteSpace: 'pre-wrap' }}>
              {m.content}{m.typing && <span style={{ color: '#C9A84C' }}>▋</span>}
            </div>
          </div>
        ))}
        <div ref={bottomRef} />
      </div>
      <div style={{ padding: '8px', borderTop: '1px solid rgba(255,255,255,0.05)', display: 'flex', gap: '5px', flexShrink: 0 }}>
        <input value={inp} onChange={e => setInp(e.target.value)} onKeyDown={e => e.key === 'Enter' && !e.shiftKey && send()} placeholder={placeholder} style={{ flex: 1, background: '#181b22', border: '1px solid rgba(201,168,76,0.15)', borderRadius: '5px', padding: '7px 9px', color: '#e8e6df', fontSize: '11px', outline: 'none', fontFamily: 'inherit' }} />
        <button onClick={() => send()} disabled={loading || !inp.trim()} style={{ padding: '7px 11px', borderRadius: '5px', cursor: loading ? 'wait' : 'pointer', background: '#C9A84C', border: 'none', color: '#0a0b0e', fontFamily: 'Syne, sans-serif', fontWeight: 700, fontSize: '11px', opacity: loading || !inp.trim() ? 0.5 : 1 }}>
          {loading ? '…' : '→'}
        </button>
      </div>
    </div>
  )
}
