import React, { useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import firebase from './firebase.js'
import Login from './Login.jsx'
import Orders, { blankOrder } from './Orders.jsx'
import Warehouse from './Warehouse.jsx'
import { Brand, Icon, Modal, money } from './ui.jsx'
import './style.css'
function Clients({ clients, isAdmin, onClose, onSave, onToggleCredit, onPay }) {
 const [query, setQuery] = useState('')
 const [tab, setTab] = useState('all')
 const [adding, setAdding] = useState(false)
 const [payClient, setPayClient] = useState(null)
 const [payAmount, setPayAmount] = useState('')
 const [payType, setPayType] = useState('abono')
 const [saving, setSaving] = useState(false)
 const [error, setError] = useState('')
 const debtors = clients.filter((client) => Number(client.balance) > 0)
 const totalDebt = debtors.reduce((acc, client) => acc + Number(client.balance || 0), 0)
 const baseList = tab === 'debt' ? debtors : clients
 const visible = baseList.filter((client) =>
 `${client.name} ${client.nit || ''} ${client.phone || ''}`.toLowerCase().includes(query.trim().toLowerCase())
 )
 async function submit(event) {
 event.preventDefault()
 if (saving) return
 const fields = new FormData(event.currentTarget)
 const name = fields.get('name').trim()
 if (!name) {
 setError('Ingresá el nombre del cliente.')
 return
 }
 setError('')
 setSaving(true)
 try {
 await onSave({
 name,
 nit: fields.get('nit').trim(),
 phone: fields.get('phone').trim(),
 address: fields.get('address').trim(),
 })
 setAdding(false)
 setQuery('')
 } catch {
 setError('No se pudo guardar el cliente. Volvé a intentar.')
 } finally {
 setSaving(false)
 }
 }
 async function submitPayment(event) {
 event.preventDefault()
 if (saving || !payClient) return
 const centsVal = Math.round((Number(payAmount) || 0) * 100)
 if (centsVal <= 0 && payType === 'abono') {
 setError('Ingresá un monto válido en quetzales.')
 return
 }
 setError('')
 setSaving(true)
 try { if (payType === 'set') {
 const diff = Number(payClient.balance || 0) - centsVal
 await onPay(payClient.id, diff, Number(payClient.balance || 0))
 } else {
 await onPay(payClient.id, centsVal, Number(payClient.balance || 0))
 }
 setPayClient(null)
 setPayAmount('')
 } catch {
 setError('No se pudo registrar el movimiento.')
 } finally {
 setSaving(false)
 }
 }
 return <Modal title="Clientes" className="clients-modal" onClose={onClose}>
 <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px', marginBottom: '12px' }}>
 <div className="segmented" aria-label="Filtrar clientes">
 <button type="button" aria-pressed={tab === 'all'} onClick={() => setTab('all')}>Todos <span>{clients.length}</span></button>
 <button type="button" aria-pressed={tab === 'debt'} onClick={() => setTab('debt')}>Con deuda <span>{debtors.length}</span></button>
 </div>
 {debtors.length > 0 && (
 <span style={{ fontSize: '0.85rem', fontWeight: 700, color: '#b45309' }}>
 Por cobrar: {money(totalDebt)}
 </span>
 )}
 </div>
 <label className="input-icon">
 <Icon name="search" size={18} />
 <input
 type="search"
 aria-label="Buscar cliente"
 placeholder="Buscar por nombre, NIT o teléfono…"
 value={query}
 onChange={(event) => setQuery(event.target.value)}
 />
 </label>
 <div className="client-list">
 {visible.map((client) => (
 <article className="client-row" key={client.id}>
 <div>
 <h3>{client.name}</h3>
 <p>
 {client.nit ? `NIT ${client.nit}` : 'Sin NIT'}
 {client.phone ? ` · ${client.phone}` : ''}
 {client.address ? <><br />{client.address}</> : null}
 </p>
 <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginTop: '8px' }}>
 {isAdmin && (
 <button
 type="button"
 className="button secondary small"
 disabled={saving}
 onClick={async () => {
 setSaving(true)
 try {
 await onToggleCredit(client.id, !client.credit)
 } finally {
 setSaving(false)
 }
 }}
 >
 {client.credit ? 'Quitar crédito' : 'Habilitar crédito'} </button>
 )}
 <button
 type="button"
 className="button primary small"
 disabled={saving}
 onClick={() => {
 setPayClient(client)
 setPayType('abono')
 setPayAmount('')
 setError('')
 }}
 >
 Abonar / Saldo
 </button>
 </div>
 </div>
 <div className="client-balance">
 <small>Saldo pendiente</small>
 <strong>{money(client.balance)}</strong>
 <span className={client.credit ? 'credit-on' : 'credit-off'}>
 {client.credit ? 'Crédito habilitado' : 'Sin crédito'}
 </span>
 </div>
 </article>
 ))}
 {!visible.length && (
 <p className="empty">
 {tab === 'debt' ? 'No hay clientes con deuda pendiente.' : 'No encontramos clientes con esa búsqueda.'}
 </p>
 )}
 </div>
 {payClient && (
 <form className="modal-form" onSubmit={submitPayment} style={{ marginTop: '12px', paddingTop: '12px', borderTop: '1px solid #e5e7eb' }}>
 <h3>Movimiento de saldo · {payClient.name}</h3>
 <p>Saldo actual: <strong>{money(payClient.balance)}</strong></p>
 <div className="field-grid">
 <label>
 Tipo de movimiento
 <select value={payType} onChange={(e) => setPayType(e.target.value)}>
 <option value="abono">Registrar abono (resta deuda)</option>
 <option value="set">Fijar saldo exacto (Q)</option>
 </select>
 </label>
 <label>
 Monto (Q)
 <input
 type="number"
 min="0"
 step="0.01"
 placeholder="0.00"
 value={payAmount}
 onChange={(e) => setPayAmount(e.target.value)}
 required
 />
 </label>
 </div>
 {error && <p className="error" role="alert">{error}</p>}
 <div className="modal-actions">
 <button type="button" className="button secondary" disabled={saving} onClick={() => { setPayClient(null); setError('') }}>Cancelar</button>
 <button type="submit" className="button primary" disabled={saving}>{saving ? 'Guardando…' : 'Guardar movimiento'}</button>
 </div>
 </form>
 )} {!payClient && (adding ? (
 <form className="modal-form" method="post" onSubmit={submit}>
 <label>Nombre<input name="name" maxLength="90" required /></label>
 <div className="field-grid">
 <label>NIT<input name="nit" maxLength="25" /></label>
 <label>Teléfono<input name="phone" type="tel" maxLength="25" /></label>
 </div>
 <label>Dirección<input name="address" maxLength="150" /></label>
 {error && <p className="error" role="alert">{error}</p>}
 <div className="modal-actions">
 <button type="button" className="button secondary" disabled={saving} onClick={() => { setAdding(false); setError('') }}>Cancelar</button>
 <button className="button primary" disabled={saving}>{saving ? 'Guardando…' : 'Guardar cliente'}</button>
 </div>
 </form>
 ) : (
 <div className="modal-actions">
 <button className="button primary" type="button" onClick={() => setAdding(true)}><Icon name="plus" size={17} /> Nuevo cliente</button>
 </div>
 ))}
 </Modal>
}
const roles = ['administradora', 'ventas', 'bodega', 'pantalla']
function Workspace({ session }) {
 const isAdmin = session.role === 'administradora'
 const canSell = isAdmin || session.role === 'ventas'
 const canViewWarehouse = session.role !== 'ventas'
 const canDispatch = isAdmin || session.role === 'bodega'
 const [active, setActive] = useState(canSell ? 'orders' : 'warehouse')
 const [directory, setDirectory] = useState(false)
 const [data, setData] = useState(null)
 const [dataError, setDataError] = useState(false)
 const [draft, setDraft] = useState(blankOrder)
 const [notice, setNotice] = useState(null)
 const [toast, setToast] = useState('')
 const [sound, setSound] = useState(false)
 const [dispatching, setDispatching] = useState(false)
 const audio = useRef(null)
 useEffect(() => firebase.observeData(session, (snapshot) => {
 setData(snapshot)
 setDataError(false)
 }, () => {
 setData(null)
 setDataError(true)
 setDirectory(false)
 setDraft(blankOrder)
 }), [session])
 useEffect(() => () => {
 const context = audio.current
 audio.current = null
 if (context) context.close().catch(() => {})
 }, [])
 function play() {
 const context = audio.current
 if (!context || context.state !== 'running') return
 const start = context.currentTime
 for (const [index, frequency] of [660, 835].entries()) {
 const bell = context.createOscillator()
 const volume = context.createGain()
 const time = start + index * 0.13 
 bell.type = 'sine'
 bell.frequency.value = frequency
 volume.gain.setValueAtTime(0.001, time)
 volume.gain.exponentialRampToValueAtTime(0.12, time + 0.025)
 volume.gain.exponentialRampToValueAtTime(0.001, time + 0.2)
 bell.connect(volume).connect(context.destination)
 bell.start(time)
 bell.stop(time + 0.21)
 }
 }
 async function toggleSound() {
 if (sound) { setSound(false); return }
 try {
 audio.current ??= new window.AudioContext()
 const context = audio.current
 await context.resume()
 if (context !== audio.current) return
 setSound(true)
 play()
 } catch {
 setToast('El navegador no permite activar el timbre.')
 }
 }
 async function saveOrder(order) {
 const { id } = await firebase.saveOrder(session, order)
 setNotice({ id, message: order.id ? 'Pedido actualizado' : 'Nuevo pedido recibido' })
 setToast(order.id ? `Cambios guardados en ${id}.` : `${id} está en la cola de bodega.`)
 if (sound) play()
 }
 async function deleteOrder(id) {
 if (!isAdmin) return
 await firebase.deleteOrder(session, id)
 if (draft.id === id) setDraft(blankOrder)
 setToast(`Pedido ${id} eliminado.`)
 }
 async function changeWarehouseOrder(id, changes) {
 if (!canDispatch || dispatching) return
 setDispatching(true)
 try {
 await firebase.updateOrder(session, id, changes)
 if (draft.id === id) setDraft(blankOrder)
 if (changes.status === 'dispatched') {
 setToast(`${id} se marcó como despachado.`)
 setNotice((previous) => previous?.id === id ? null : previous)
 }
 } catch {
 setToast('No se pudo actualizar el pedido en bodega.')
 } finally {
 setDispatching(false)
 }
 }
 async function exit() {
 try {
 await firebase.signOut()
 window.scrollTo(0, 0)
 } catch {
 setToast('No se pudo cerrar la sesión. Volvé a intentar.')
 }
 } function navigate(screen) {
 setActive(screen)
 setToast('')
 window.scrollTo(0, 0)
 }
 return <div className="app-shell">
 <header className="topbar"><div className="topbar-inner">
 <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
 <img
 src="/logo.png"
 alt="Logo"
 style={{ width: '36px', height: '36px', objectFit: 'contain', borderRadius: '6px' }}
 onError={(e) => { e.currentTarget.style.display = 'none' }}
 />
 <Brand />
 </div>
 <nav className="topnav" aria-label="Navegación principal">
 {canSell && <button aria-current={active === 'orders' && !directory ? 'page' : undefined} onClick={() => navigate('orders')}><Icon name="order" size={18} /> Nuevo Pedido</button>}
 {canSell && <button aria-haspopup="dialog" aria-expanded={directory} disabled={!data} onClick={() => setDirectory(true)}><Icon name="users" size={18} /> Clientes</button>}
 {canViewWarehouse && <button aria-current={active === 'warehouse' && !directory ? 'page' : undefined} onClick={() => navigate('warehouse')}><Icon name="box" size={18} /> Bodega / Pantalla{notice && active !== 'warehouse' && <span className="nav-alert" aria-label="Hay una actualización" />}</button>}
 </nav>
 <button className="button exit-button" onClick={exit}><Icon name="exit" size={18} /> Salir</button>
 </div></header>
 <main className="workspace">
 <div className="workspace-strip"><span className="eyebrow">ESPACIO DE TRABAJO</span><span className="status-tag"><span /> {session.role.toUpperCase()}</span></div>
 {!data && <p className="panel empty" role={dataError ? 'alert' : 'status'}>{dataError ? 'No se pudieron cargar los datos de trabajo.' : 'Cargando datos de trabajo…'}</p>}
 {data && (active === 'orders'
 ? <Orders clients={data.clients} products={data.products} orders={data.orders} canUseCredit={canSell} isAdmin={isAdmin} onSave={saveOrder} onDelete={deleteOrder} draft={draft} setDraft={setDraft} />
 : <Warehouse clients={data.clients} orders={data.orders} notice={notice} sound={sound} onToggleSound={toggleSound} onChange={changeWarehouseOrder} onDelete={deleteOrder} isAdmin={isAdmin} canDispatch={canDispatch} dispatching={dispatching} />)}
 <footer className="app-footer"><span>RUTA DE PEDIDO / GUATEMALA</span><span>ES / QUETZALES (Q)</span></footer>
 </main>
 {toast && <div className="toast" role="status"><span>{toast}</span><button className="icon-button" aria-label="Cerrar aviso" onClick={() => setToast('')}><Icon name="cross" size={17} /></button></div>}
 {directory && data && (
 <Clients
 clients={data.clients}
 isAdmin={isAdmin}
 onClose={() => setDirectory(false)}
 onSave={async (fields) => {
 await firebase.saveClient(session, fields)
 setToast('Cliente guardado.')
 }}
 onToggleCredit={async (clientId, credit) => {
 await firebase.toggleClientCredit(session, clientId, credit)
 setToast(credit ? 'Crédito habilitado.' : 'Crédito deshabilitado.')
 }}
 onPay={async (clientId, amountCents, balanceCents) => {
 await firebase.addClientPayment(session, clientId, amountCents, balanceCents)
 setToast('Saldo actualizado.')
 }}
 />
 )}
 </div>
}
function App() {
 const [session, setSession] = useState(undefined)
 const [sessionError, setSessionError] = useState('')
 useEffect(() => firebase?.observeSession((next) => {
 const denied = next && (!next.uid || !roles.includes(next.role))
 setSession(denied ? null : next)
 setSessionError(denied ? 'Esta cuenta no tiene acceso a Ruta de Pedido.' : '')
 }, () => {
 setSession(null) 
 setSessionError('No se pudo verificar la sesión.')
 }), [])
 if (!firebase) return <Login notice="El inicio de sesión no está configurado. No ingreses datos hasta que se habilite el acceso." />
 if (session === undefined) return <Login notice="Verificando la sesión…" />
 if (!session) return <Login onSignIn={(email, password) => firebase.signIn(email, password)} sessionError={sessionError} />
 return <Workspace key={`${session.uid}:${session.role}`} session={session} />
}
createRoot(document.getElementById('root')).render(<App />)
