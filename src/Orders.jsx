import React, { useEffect, useRef, useState } from 'react'
import { catalogLine, presentations } from './order-data.js'
import { Badge, findClient, Icon, Modal, money, orderTotal, readLine } from './ui.jsx'
const blankOrder = { clientId: '', lines: [], payment: 'Efectivo', note: '' }
const cleanSearch = (text) => text.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().trim()
export function LineEditor({ title, line, onClose, onSave }) {
 const [error, setError] = useState('')
 function submit(event) {
 event.preventDefault()
 const editedLine = readLine(new FormData(event.currentTarget))
 if (!editedLine) {
 setError('Completa el nombre, la cantidad y el precio de la presentación.')
 return
 }
 onSave({ ...line, ...editedLine, id: line?.id ?? crypto.randomUUID(), picked: false })
 }
 return <Modal title={title} onClose={onClose}>
 <form className="modal-form" onSubmit={submit}>
 <label>Nombre del artículo<input name="name" defaultValue={line?.name} readOnly={Boolean(line)} maxLength="90" required /></label>
 <div className="field-grid">
 <label>Cantidad<input name="quantity" type="number" min="1" max="100000" step="1" defaultValue={line?.quantity ?? 1} required /></label>
 <label>Presentación<select name="presentation" defaultValue={line?.presentation ?? 'Unidad'}>{presentations.map((value) => <option key={value}>{value}</option>)}</select></label>
 </div>
 <label>Precio por presentación (Q)<input name="price" type="number" min="0" max="1000000" step="0.01" defaultValue={line ? (line.price / 100).toFixed(2) : ''} required /></label>
 {error && <p className="error" role="alert">{error}</p>}
 <div className="modal-actions"><button type="button" className="button secondary" onClick={onClose}>Cancelar</button><button className="button primary">{line ? 'Guardar cambios' : 'Agregar al pedido'}</button></div>
 </form>
 </Modal>
}
function Catalog({ products, onAdd }) {
 const [query, setQuery] = useState('')
 const [selection, setSelection] = useState({})
 const visible = products.filter((product) => cleanSearch(`${product.name} ${product.id} ${product.detail}`).includes(cleanSearch(query)))
 return <>
 <label className="input-icon catalog-search"><Icon name="search" size={18} /><input type="search" aria-label="Buscar en el catálogo" placeholder="Buscar por nombre o código…" value={query} onChange={(event) => setQuery(event.target.value)} /></label>
 <div className="catalog-list">
 {visible.map((product) => {
 const presentation = selection[product.id] ?? 'Unidad'
 return <div className="product-row" key={product.id}>
 <span className="product-icon"><Icon name="box" size={18} /></span>
 <div className="product-description"><strong>{product.name}</strong><small>{product.detail}</small></div>
 <select aria-label={`Presentación de ${product.name}`} value={presentation} onChange={(event) => setSelection({ ...selection, [product.id]: event.target.value })}>{presentations.map((value) => <option key={value}>{value}</option>)}</select>
 <strong className="catalog-price">{money(product.prices[presentations.indexOf(presentation)])}</strong>
 <button type="button" className="icon-button add-button" aria-label={`Agregar ${product.name}`} onClick={() => onAdd(catalogLine(product, presentation))}><Icon name="plus" size={19} /></button>
 </div>
 })}
 {!visible.length && <p className="empty">{query.trim() ? `No encontramos artículos para «${query}».` : 'No hay artículos en el catálogo.'}</p>}
 </div> </>
}
export default function Orders({ clients, products, orders, canUseCredit, isAdmin, onSave, onDelete, draft, setDraft }) {
 const [manual, setManual] = useState(false)
 const [confirmDelete, setConfirmDelete] = useState(null)
 const [error, setError] = useState('')
 const [saving, setSaving] = useState(false)
 const heading = useRef(null)
 const client = findClient(clients, draft.clientId)
 useEffect(() => { setError('') }, [draft.id])
 function change(fields) {
 setError('')
 setDraft((previous) => ({ ...previous, ...fields }))
 }
 function addLine(line) {
 setDraft((previous) => {
 const match = line.productId && previous.lines.find((item) => item.productId === line.productId && item.presentation === line.presentation && item.price === line.price)
 const lines = match ? previous.lines.map((item) => item.id === match.id ? { ...item, quantity: item.quantity + 1, picked: false } : item) : [...previous.lines, line]
 return { ...previous, lines }
 })
 setError('')
 }
 function updateLine(id, changes) {
 change({ lines: draft.lines.map((line) => line.id === id ? { ...line, ...changes, picked: false } : line) })
 }
 async function submit(event) {
 event.preventDefault()
 if (saving) return
 if (!client || !draft.lines.length || (draft.payment === 'Crédito' && (!canUseCredit || !client.credit))) {
 setError('Selecciona un cliente, agrega al menos un artículo y revisa la forma de pago.')
 return
 }
 if (draft.lines.some((line) => !Number.isSafeInteger(line.quantity) || line.quantity < 1 || !Number.isSafeInteger(line.price) || line.price < 0)) {
 setError('Revisa la cantidad y el precio de los artículos.')
 return
 }
 setError('')
 setSaving(true)
 try {
 await onSave(draft)
 setDraft((current) => current === draft ? blankOrder : current)
 } catch {
 setError('No se pudo guardar el pedido. Revisá la conexión antes de volver a intentar.')
 } finally {
 setSaving(false)
 }
 }
 return <>
 <section className="workspace-heading" aria-labelledby="orders-title">
 <div><p className="eyebrow section-kicker"><span /> VENTAS / 01</p><h1 id="orders-title" ref={heading} tabIndex={-1}>{draft.id ? `Editar ${draft.id}` : 'Nuevo pedido'}</h1><p>Elige un cliente y agrega artículos para preparar el despacho.</p></div>
 <a className="button secondary" href="#lista-pedidos"><Icon name="order" size={17} /> Ver pedidos</a>
 </section>
 <form className="order-layout" method="post" onSubmit={submit}>
 <div className="stack">
 <section className="panel">
 <header className="panel-header"><div className="step-label">01</div><div><h2>Cliente y pago</h2><p>Identifica a quién le entregas el pedido.</p></div></header>
 <div className="panel-body field-grid">
 <label>Cliente<select value={draft.clientId} required onChange={(event) => {
 const clientId = event.target.value
 change({ clientId, payment: draft.payment === 'Crédito' && !findClient(clients, clientId)?.credit ? 'Efectivo' : draft.payment })
 }}><option value="">Seleccionar cliente</option>{clients.map((item) => <option value={item.id} key={item.id}>{item.name}{item.nit ? ` · NIT ${item.nit}` : ''}</option>)}</select></label>
 <label>Forma de pago<select value={draft.payment} onChange={(event) => change({ payment: event.target.value })}><option>Efectivo</option><option>Transferencia</option><option disabled={!canUseCredit || !client?.credit}>Crédito</option></select>{client && !client.credit && <small>Este cliente no tiene crédito habilitado.</small>}</label>
 </div>
 </section>
 <section className="panel">
 <header className="panel-header"><div className="step-label">02</div><div><h2>Catálogo de productos</h2><p>Los precios se muestran en quetzales (Q).</p></div></header>
 <div className="panel-body"><Catalog products={products} onAdd={addLine} /></div>
 </section>
 </div> <section className="panel summary-panel" aria-labelledby="summary-title">
 <header className="panel-header"><div className="step-label">03</div><div><h2 id="summary-title">Resumen del pedido</h2><p>{draft.lines.length} {draft.lines.length === 1 ? 'línea' : 'líneas'} en el pedido</p></div></header>
 <div className="panel-body summary-body">
 {!draft.lines.length && <div className="summary-empty"><Icon name="box" size={24} /><strong>El pedido está vacío</strong><span>Agrega productos del catálogo o un artículo manual.</span></div>}
 {draft.lines.map((line) => <div className="draft-row" key={line.id}>
 <div className="draft-title"><div><strong>{line.name}</strong><small>{line.presentation}</small></div><button type="button" className="icon-button" aria-label={`Quitar ${line.name}`} onClick={() => change({ lines: draft.lines.filter((item) => item.id !== line.id) })}><Icon name="trash" size={16} /></button></div>
 <div className="draft-fields"><label>Cant.<input aria-label={`Cantidad de ${line.name}`} type="number" min="1" max="100000" step="1" required value={line.quantity || ''} onChange={(event) => updateLine(line.id, { quantity: Number(event.target.value) })} /></label><label>Precio (Q)<input aria-label={`Precio de ${line.name} en quetzales`} type="number" min="0" max="1000000" step="0.01" required value={line.price === null ? '' : line.price / 100} onChange={(event) => updateLine(line.id, { price: event.target.value === '' ? null : Math.round(Number(event.target.value) * 100) })} /></label><strong>{money(line.quantity * line.price)}</strong></div>
 </div>)}
 <button type="button" className="button manual-button" onClick={() => setManual(true)}><Icon name="plus" size={17} /> Artículo manual</button>
 <label>Comentarios <small className="inline-note">Opcional</small><textarea value={draft.note} maxLength="300" onChange={(event) => change({ note: event.target.value })} placeholder="Agregá una indicación para bodega." rows="2" /></label>
 <div className="order-total"><span>Total del pedido</span><strong>{money(orderTotal(draft.lines))}</strong></div>
 {error && <p className="error" role="alert">{error}</p>}
 <button className="button primary full-width" disabled={saving}>{saving ? 'Guardando…' : draft.id ? 'Guardar cambios' : 'Enviar a bodega'} <Icon name="arrow" size={18} /></button>
 {draft.id && <button type="button" className="button secondary full-width" onClick={() => setDraft(blankOrder)}>Cancelar edición</button>}
 </div>
 </section>
 </form>
 <section className="panel orders-list" id="lista-pedidos" aria-labelledby="list-title">
 <header className="panel-header"><div className="step-label"><Icon name="clock" size={20} /></div><div><h2 id="list-title">Pedidos recientes</h2><p>Abre un pedido pendiente o en preparación para editarlo.</p></div></header>
 <div className="panel-body">
 {!orders.length && <p className="empty">Aún no hay pedidos.</p>}
 {orders.map((order) => <div className="saved-order" key={order.id}>
 <div><strong>{findClient(clients, order.clientId)?.name ?? 'Cliente'}</strong><small>{order.id} · {order.time}</small></div>
 <Badge status={order.status} />
 <strong>{money(orderTotal(order.lines))}</strong>
 <div style={{ display: 'flex', gap: '6px' }}>
 {order.status !== 'dispatched' && <button className="button secondary small" disabled={saving} onClick={() => { setDraft(order); heading.current.focus({ preventScroll: true }); heading.current.scrollIntoView({ block: 'nearest' }) }}>Editar <span className="sr-only">{order.id}</span></button>}
 {isAdmin && <button type="button" className="icon-button" aria-label={`Eliminar pedido ${order.id}`} onClick={() => setConfirmDelete(order)}><Icon name="trash" size={16} /></button>}
 </div>
 </div>)}
 </div>
 </section>
 {manual && <LineEditor title="Agregar artículo manual" onClose={() => setManual(false)} onSave={(line) => { addLine(line); setManual(false) }} />}
 {confirmDelete && <Modal title={`Eliminar pedido ${confirmDelete.id}`} onClose={() => setConfirmDelete(null)}>
 <p>¿Seguro que deseas eliminar permanentemente el pedido <strong>{confirmDelete.id}</strong>?</p>
 <div className="modal-actions">
 <button type="button" className="button secondary" onClick={() => setConfirmDelete(null)}>Cancelar</button>
 <button type="button" className="button danger" onClick={() => { onDelete(confirmDelete.id); setConfirmDelete(null) }}>Eliminar pedido</button>
 </div>
 </Modal>}
 </>
}
export { blankOrder }
