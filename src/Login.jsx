import React, { useState } from 'react'
import { Brand, Icon } from './ui.jsx'

function DepotIllustration() {
  return <svg className="depot-art" viewBox="0 0 540 345" aria-hidden="true" fill="none">
    <defs>
      <pattern id="grid" width="32" height="32" patternUnits="userSpaceOnUse"><path d="M32 0H0v32" stroke="#aec69a" strokeOpacity=".12" /></pattern>
      <linearGradient id="parcel" x1="0" y1="0" x2="1" y2="1" gradientUnits="objectBoundingBox"><stop stopColor="#e4f5ae"/><stop offset="1" stopColor="#a4c771"/></linearGradient>
    </defs>
    <rect x="32" y="14" width="476" height="312" rx="2" fill="url(#grid)" stroke="#72937c" strokeOpacity=".32" />
    <path d="M32 42V14h29m418 0h29v28M32 298v28h29m418 0h29v-28" stroke="#b0cc9a" strokeOpacity=".75" />
    <path d="M72 249h40l40 23h39m111 0h53l85-48h36M90 117h82l27 16m191 10h44l26-15h18" stroke="#98b79c" strokeDasharray="4 6" />
    <circle cx="72" cy="249" r="4" fill="#d7ef9a"/><circle cx="478" cy="128" r="4" fill="#d7ef9a"/>
    <path d="m104 210 161-92 166 91-164 94-163-93Z" fill="#0d2019" stroke="#72937c" />
    <path d="m119 208 146-82 150 82-148 84-148-84Z" stroke="#72937c" strokeOpacity=".55" />
    <path d="m148 177 72-41 70 40v51l-70 40-72-41v-49Z" fill="#294c3b" stroke="#bdd2b3" strokeWidth="1.4" />
    <path d="m148 177 72 41 70-42m-70 42v49m-41-108 72 41v24l10-6v-24" stroke="#bdd2b3" strokeWidth="1.4" strokeLinejoin="round" />
    <path d="m243 154 74-42 72 41v72l-72 41-74-41v-71Z" fill="#315741" stroke="#bdd2b3" strokeWidth="1.4" />
    <path d="m243 154 74 42 72-43m-72 43v70m-44-129 73 42v25l12-7v-24" stroke="#bdd2b3" strokeWidth="1.4" strokeLinejoin="round" />
    <path d="m258 199 25 14v15l-25-14z" fill="#c6d8b3"/><path d="m263 206 15 9m-15-4 9 6" stroke="#315741" />
    <path d="m192 102 73-42 73 42v53l-73 42-73-42v-53Z" fill="url(#parcel)" stroke="#193128" strokeWidth="1.6" />
    <path d="m192 102 73 42 73-42m-73 42v53m-43-112 75 42v24l12-7v-24l-75-42" stroke="#193128" strokeWidth="1.6" strokeLinejoin="round" />
    <path d="m205 134 25 14v16l-25-14z" fill="#f4f7da"/><path d="m210 141 14 8m-14-3 9 5" stroke="#365745" />
    <path d="M62 69h16m-8-8v16m399 199h16m-8-8v16" stroke="#aec69a" strokeOpacity=".8" />
    <g fill="#b7c9b5" fontSize="9" fontFamily="monospace" letterSpacing="1.4"><text x="85" y="72">RUTA / 01</text><text x="398" y="307">DESPACHO</text></g>
  </svg>
}

export default function Login({ onSignIn, notice, sessionError }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function submit(event) {
    event.preventDefault()
    if (!onSignIn || busy) return
    const form = event.currentTarget
    const fields = new FormData(form)
    setError('')
    setBusy(true)
    try {
      await onSignIn(fields.get('email').trim(), fields.get('password'))
    } catch {
      setError('No se pudo iniciar sesión. Revisá tus datos y volvé a intentar.')
    } finally {
      form.elements.namedItem('password').value = ''
      setBusy(false)
    }
  }

  return <main className="login-layout">
    <section className="login-art" aria-label="Ruta de Pedido, pedidos y despacho">
      <Brand />
      <div className="hero-content">
        <p className="eyebrow hero-kicker"><span /> OPERACIONES / GUATEMALA</p>
        <h1>Del pedido<br /> al <em>despacho.</em></h1>
        <p className="hero-copy">Un solo espacio para ventas y bodega. Del catálogo a la entrega, con cada detalle en su lugar.</p>
        <DepotIllustration />
      </div>
      <footer className="hero-footer"><span>01 — CONTROL DE OPERACIONES</span><span>GTM / Q</span></footer>
    </section>
    <section className="login-content" aria-labelledby="login-title">
      <div className="login-top"><span className="eyebrow">ACCESO AL EQUIPO</span><span className="status-tag"><span /> {notice ? 'ACCESO PENDIENTE' : 'ACCESO A CUENTAS'}</span></div>
      <form className="login-card" method="post" onSubmit={submit}>
        <span className="login-mark"><Icon name="lock" size={24} /></span>
        <h2 id="login-title">Iniciar sesión</h2>
        <p>El espacio de trabajo de tu equipo de ventas y bodega.</p>
        <fieldset className="login-fields" disabled={!onSignIn || busy} aria-describedby={notice ? 'login-notice' : undefined}>
          <label>Correo electrónico<span className="input-icon"><Icon name="mail" /><input type="email" name="email" autoComplete="username" placeholder="correo@empresa.com" required /></span></label>
          <label>Contraseña<span className="input-icon"><Icon name="lock" /><input type="password" name="password" autoComplete="current-password" placeholder="••••••••" required /></span></label>
        </fieldset>
        <button className="button primary login-submit" type="submit" disabled={!onSignIn || busy}>{busy ? 'Iniciando sesión…' : 'Iniciar sesión'} <Icon name="arrow" size={18} /></button>
        {notice && <p id="login-notice" className="login-notice" role="status">{notice}</p>}
        {(error || sessionError) && <p className="login-notice" role="alert">{error || sessionError}</p>}
      </form>
      <footer className="login-footer"><span>RUTA DE PEDIDO</span><span>ES / QUETZALES (Q)</span></footer>
    </section>
  </main>
}
