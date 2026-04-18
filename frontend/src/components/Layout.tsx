// src/components/Layout.tsx — Fully responsive layout
import { useState, useEffect } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'

const NAV_ITEMS = [
  { path: '/',            icon: '⬡',  label: 'Overview'         },
  { path: '/catalog',     icon: '📦', label: 'Service Catalogue' },
  { path: '/request/new', icon: '📥', label: 'New Request'       },
  { path: '/portal',      icon: '🖥', label: 'Client Portal'     },
  { path: '/owner',       icon: '🔔', label: 'Owner Workbench', ownerOnly: true },
]

const LAYERS = [
  { n:1, short:'Intake',   icon:'📥', color:'#38bdf8' },
  { n:2, short:'Decision', icon:'🧠', color:'#a78bfa' },
  { n:3, short:'Workflow', icon:'⚙️', color:'#34d399' },
  { n:4, short:'PoC',      icon:'🔍', color:'#fbbf24' },
  { n:5, short:'Quote',    icon:'💳', color:'#fb923c' },
  { n:6, short:'Prep',     icon:'📁', color:'#f472b6' },
  { n:7, short:'Monitor',  icon:'📡', color:'#e879f9' },
  { n:8, short:'Owner',    icon:'🔔', color:'#C9A84C' },
]

export default function Layout({ children, readyCount = 0 }: { children: React.ReactNode; readyCount?: number }) {
  const { client, isOwner, signOut } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [clock, setClock] = useState('')
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [isMobile, setIsMobile] = useState(false)

  useEffect(() => {
    const tick = () => setClock(new Date().toLocaleTimeString('en-PG', { timeZone: 'Pacific/Port_Moresby', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false }) + ' POM')
    tick(); const id = setInterval(tick, 1000); return () => clearInterval(id)
  }, [])

  useEffect(() => {
    const check = () => setIsMobile(window.innerWidth < 768)
    check(); window.addEventListener('resize', check); return () => window.removeEventListener('resize', check)
  }, [])

  // Close sidebar on navigation (mobile)
  useEffect(() => { setSidebarOpen(false) }, [location.pathname])

  const isActive = (path: string) => path === '/' ? location.pathname === '/' : location.pathname.startsWith(path)

  const navStyle = (path: string): React.CSSProperties => ({
    display: 'flex', alignItems: 'center', gap: '8px',
    padding: isMobile ? '11px 14px' : '7px 9px',
    borderRadius: '5px', cursor: 'pointer', transition: 'all 0.15s',
    color: isActive(path) ? '#C9A84C' : '#7a7870',
    fontSize: isMobile ? '13px' : '12px', fontWeight: 500,
    background: isActive(path) ? 'rgba(201,168,76,0.1)' : 'transparent',
    border: `1px solid ${isActive(path) ? 'rgba(201,168,76,0.22)' : 'transparent'}`,
    marginBottom: '2px',
  })

  const navItems = NAV_ITEMS.filter(n => !n.ownerOnly || isOwner)

  return (
    <div style={{ background: '#0a0b0e', color: '#e8e6df', fontFamily: 'Inter, sans-serif', minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>

      {/* HEADER */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: isMobile ? '10px 14px' : '11px 20px', borderBottom: '1px solid rgba(201,168,76,0.16)', background: 'rgba(10,11,14,0.98)', position: 'sticky', top: 0, zIndex: 100, backdropFilter: 'blur(12px)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          {/* Hamburger — mobile only */}
          {isMobile && (
            <button onClick={() => setSidebarOpen(p => !p)} style={{ background: 'none', border: 'none', cursor: 'pointer', padding: '4px', color: '#C9A84C', fontSize: '18px', lineHeight: 1 }}>
              {sidebarOpen ? '✕' : '☰'}
            </button>
          )}
          <div style={{ width: '30px', height: '30px', background: 'linear-gradient(135deg,#C9A84C,#E8C96A)', borderRadius: '6px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'Space Mono, monospace', fontWeight: 700, fontSize: '9px', color: '#0a0b0e', flexShrink: 0, cursor: 'pointer' }} onClick={() => navigate('/')}>AI</div>
          <div style={{ cursor: 'pointer' }} onClick={() => navigate('/')}>
            <div style={{ fontFamily: 'Syne, sans-serif', fontWeight: 800, fontSize: isMobile ? '11px' : '13px' }}>
              <span style={{ color: '#C9A84C' }}>AIBS</span> {isMobile ? 'SDOS' : 'Autonomous Service Delivery OS'}
            </div>
            {!isMobile && <div style={{ fontSize: '8px', color: '#7a7870', letterSpacing: '1.5px', textTransform: 'uppercase', marginTop: '1px' }}>Genesis Blueprint v4.9 · Open Source Stack</div>}
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: isMobile ? '6px' : '10px' }}>
          {readyCount > 0 && (
            <div onClick={() => navigate('/owner')} style={{ padding: '3px 8px', borderRadius: '4px', background: 'rgba(201,168,76,0.14)', border: '1px solid #C9A84C', color: '#C9A84C', fontSize: '9px', fontFamily: 'Space Mono, monospace', cursor: 'pointer', whiteSpace: 'nowrap' }}>
              🔔 {readyCount}
            </div>
          )}
          {!isMobile && (
            <span style={{ display: 'flex', alignItems: 'center', gap: '5px', fontSize: '10px', color: '#34d399' }}>
              <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#34d399', display: 'inline-block', boxShadow: '0 0 6px #34d399' }} />
              {client ? client.full_name : 'Guest'}
            </span>
          )}
          {client ? (
            <button onClick={signOut} style={{ fontSize: '10px', color: '#7a7870', background: 'none', border: '1px solid rgba(255,255,255,0.07)', borderRadius: '4px', padding: '3px 7px', cursor: 'pointer', fontFamily: 'Space Mono, monospace', whiteSpace: 'nowrap' }}>
              {isMobile ? '⏏' : 'Sign Out'}
            </button>
          ) : (
            <button onClick={() => navigate('/auth')} style={{ fontSize: '10px', color: '#C9A84C', background: 'rgba(201,168,76,0.1)', border: '1px solid rgba(201,168,76,0.25)', borderRadius: '4px', padding: '3px 7px', cursor: 'pointer', fontFamily: 'Space Mono, monospace', whiteSpace: 'nowrap' }}>
              Sign In
            </button>
          )}
          {!isMobile && <span style={{ fontFamily: 'Space Mono, monospace', fontSize: '10px', color: '#7a7870', whiteSpace: 'nowrap' }}>{clock}</span>}
        </div>
      </div>

      <div style={{ display: 'flex', flex: 1, minHeight: 0, position: 'relative' }}>

        {/* OVERLAY — mobile sidebar backdrop */}
        {isMobile && sidebarOpen && (
          <div onClick={() => setSidebarOpen(false)} style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', zIndex: 49, top: '50px' }} />
        )}

        {/* SIDEBAR */}
        <div style={{
          width: isMobile ? '220px' : '192px',
          background: '#111318',
          borderRight: '1px solid rgba(255,255,255,0.04)',
          padding: '12px 9px',
          flexShrink: 0,
          overflowY: 'auto',
          display: 'flex',
          flexDirection: 'column',
          transition: 'transform 0.25s ease',
          // Mobile: slide in/out
          ...(isMobile ? {
            position: 'fixed', top: '50px', left: 0, bottom: 0, zIndex: 50,
            transform: sidebarOpen ? 'translateX(0)' : 'translateX(-100%)',
            boxShadow: sidebarOpen ? '4px 0 20px rgba(0,0,0,0.5)' : 'none',
          } : {})
        }}>
          <div style={{ fontSize: '8px', color: '#7a7870', textTransform: 'uppercase', letterSpacing: '2px', padding: '0 7px 7px', fontFamily: 'Space Mono, monospace' }}>Navigation</div>
          {navItems.map(item => (
            <div key={item.path} style={navStyle(item.path)} onClick={() => navigate(item.path)}>
              <span style={{ fontSize: '13px' }}>{item.icon}</span>
              <span style={{ flex: 1 }}>{item.label}</span>
            </div>
          ))}

          <div style={{ height: '1px', background: 'rgba(255,255,255,0.04)', margin: '9px 0' }} />
          <div style={{ fontSize: '8px', color: '#7a7870', textTransform: 'uppercase', letterSpacing: '2px', padding: '0 7px 7px', fontFamily: 'Space Mono, monospace' }}>8 Layers</div>
          {LAYERS.map(l => (
            <div key={l.n} style={{ display: 'flex', alignItems: 'center', gap: '5px', padding: '3px 7px', borderRadius: '4px', marginBottom: '1px' }}>
              <span style={{ fontSize: '10px' }}>{l.icon}</span>
              <span style={{ fontSize: '9px', color: l.color, fontFamily: 'Space Mono, monospace' }}>{l.n}. {l.short}</span>
            </div>
          ))}

          <div style={{ flex: 1 }} />
          <div style={{ padding: '8px 7px', borderTop: '1px solid rgba(255,255,255,0.04)', marginTop: '8px' }}>
            <div style={{ fontSize: '9px', color: '#7a7870', lineHeight: 1.6 }}>
              <div style={{ color: '#C9A84C', fontFamily: 'Space Mono, monospace', marginBottom: '3px', fontSize: '8px' }}>IPA #6-148258082</div>
              md.aibspng@gmail.com<br />+675 7197 8592
            </div>
          </div>
        </div>

        {/* MAIN */}
        <main style={{
          flex: 1, overflowY: 'auto',
          padding: isMobile ? '14px 12px 70px' : '20px 22px 60px',
          minWidth: 0,
        }}>
          {children}
        </main>
      </div>

      {/* FOOTER */}
      <div style={{
        position: 'fixed', bottom: 0,
        left: isMobile ? 0 : '192px',
        right: 0,
        background: 'rgba(10,11,14,0.97)',
        borderTop: '1px solid rgba(255,255,255,0.04)',
        padding: isMobile ? '5px 12px' : '5px 20px',
        display: 'flex', gap: isMobile ? '8px' : '12px',
        alignItems: 'center',
        backdropFilter: 'blur(12px)', zIndex: 40,
        overflowX: 'auto',
      }}>
        {(isMobile
          ? ['AI Digital Bridge Solutions PNG', 'IPA #6-148258082', clock]
          : ['AI Digital Bridge Solutions PNG · SDOS v1.0', 'IPA #6-148258082', 'Supabase + MinIO + Redis', 'Genesis v4.9', 'md.aibspng@gmail.com', clock]
        ).map((item, i, arr) => (
          <span key={i} style={{ fontSize: '8px', color: i === arr.length - 1 ? '#C9A84C' : '#7a7870', fontFamily: 'Space Mono, monospace', whiteSpace: 'nowrap', flexShrink: 0 }}>
            {item}{i < arr.length - 1 && <span style={{ color: 'rgba(255,255,255,0.05)', marginLeft: isMobile ? '8px' : '12px' }}>|</span>}
          </span>
        ))}
      </div>
    </div>
  )
}
