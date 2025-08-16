import React from 'react'

export default function Layout({ nav, children }: { nav: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="app">
      <aside className="sidebar">
        <div className="brand"><span className="dot"></span> Quantum Wallet</div>
        <div className="nav">{nav}</div>
        <div style={{marginTop:'auto', opacity:.75, fontSize:12}}>
          <div className="hr"></div>
          <div>v1.0 · PWA Ready</div>
        </div>
      </aside>
      <section className="content">
        <div className="topbar">
          <div className="tag"><span>🛰️</span> Futuristic UI</div>
          <div className="tag"><span>⚛️</span> QNN Ready</div>
        </div>
        {children}
      </section>
    </div>
  )
}
