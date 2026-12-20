import React, { useState } from 'react'
import { LineEditor } from './Orders.jsx'
import { Badge, findClient, Icon, Modal, money, orderTotal } from './ui.jsx'
function loadJsPdf() {
 if (window.jspdf?.jsPDF) return Promise.resolve(window.jspdf.jsPDF)
 return new Promise((resolve, reject) => {
 const script = document.createElement('script')
 script.src = 'https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js'
 script.onload = () => resolve(window.jspdf.jsPDF)
 script.onerror = () => reject(new Error('No se pudo cargar el generador de PDF'))
 document.head.appendChild(script)
 })
}
function getLogoDataUrl() {
 return new Promise((resolve) => {
 const img = new Image()
 img.crossOrigin = 'anonymous'
 img.onload = () => {
 try {
 const canvas = document.createElement('canvas')
 canvas.width = img.naturalWidth
 canvas.height = img.naturalHeight
 canvas.getContext('2d').drawImage(img, 0, 0)
 resolve(canvas.toDataURL('image/png'))
 } catch {
 resolve(null)
 } }
 img.onerror = () => resolve(null)
 img.src = '/logo.png'
 })
}
function Receipt({ order, client, onClose }) {
 const [sharing, setSharing] = useState(false)
 const name = client?.name ?? 'Cliente'
 const total = money(orderTotal(order.lines))
 const text = [
 `Ruta de Pedido · ${order.id}`,
 `Cliente: ${name}`,
 `Pago: ${order.payment}`,
 '',
 ...order.lines.map((line) => `${line.quantity} × ${line.name} (${line.presentation}): ${money(line.quantity * line.price)}`),
 '',
 `Total: ${total}`,
 ].join('\n')
 async function handleSharePdf() {
 setSharing(true)
 try {
 const JsPDF = await loadJsPdf()
 const doc = new JsPDF({ unit: 'mm', format: 'a4' })
 const logoData = await getLogoDataUrl()
 let y = 16
 if (logoData) {
 doc.addImage(logoData, 'PNG', 14, y, 24, 24)
 doc.setFontSize(10)
 doc.setTextColor(110)
 doc.text('RUTA DE PEDIDO', 44, y + 6)
 doc.setFontSize(16)
 doc.setTextColor(20)
 doc.text(String(name), 44, y + 14)
 doc.setFontSize(10)
 doc.setTextColor(80)
 doc.text(`${order.id}${client?.nit ? ` · NIT ${client.nit}` : ''} · ${order.payment}`, 44, y + 21)
 y += 32
 } else {
 doc.setFontSize(10)
 doc.setTextColor(110)
 doc.text('RUTA DE PEDIDO', 14, y)
 y += 7
 doc.setFontSize(16)
 doc.setTextColor(20)
 doc.text(String(name), 14, y)
 y += 6
 doc.setFontSize(10)
 doc.setTextColor(80)
 doc.text(`${order.id}${client?.nit ? ` · NIT ${client.nit}` : ''} · ${order.payment}`, 14, y)
 y += 10
 }
 doc.setDrawColor(210)
 doc.line(14, y, 196, y)
 y += 7
 doc.setFontSize(10)
 doc.setTextColor(40)
 doc.text('Artículo', 14, y)
 doc.text('Cant.', 140, y, { align: 'right' })
 doc.text('Subtotal', 196, y, { align: 'right' })
 y += 4
 doc.line(14, y, 196, y)
 y += 6
 order.lines.forEach((line) => {
 if (y > 270) {
 doc.addPage()
 y = 20
 }
 const label = `${line.name} (${line.presentation} · ${money(line.price)})`
 const wrapped = doc.splitTextToSize(label, 110)
 doc.text(wrapped, 14, y)
 doc.text(String(line.quantity), 140, y, { align: 'right' }) doc.text(money(line.quantity * line.price), 196, y, { align: 'right' })
 y += Math.max(7, wrapped.length * 5 + 2)
 })
 doc.line(14, y, 196, y)
 y += 8
 doc.setFontSize(13)
 doc.setTextColor(0)
 doc.text(`Total: ${total}`, 196, y, { align: 'right' })
 const blob = doc.output('blob')
 const filename = `Comprobante-${order.id}.pdf`
 const file = new File([blob], filename, { type: 'application/pdf' })
 if (navigator.canShare && navigator.canShare({ files: [file] })) {
 await navigator.share({
 files: [file],
 title: `Comprobante ${order.id}`,
 text: `Comprobante de pedido para ${name}`,
 })
 } else {
 doc.save(filename)
 }
 } catch (err) {
 if (err?.name !== 'AbortError') {
 alert('No se pudo generar el PDF. Intenta nuevamente.')
 }
 } finally {
 setSharing(false)
 }
 }
 return <Modal className="receipt-modal" title={`Comprobante · ${order.id}`} onClose={onClose}>
 <div className="receipt-content">
 <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '8px' }}>
 <img src="/logo.png" alt="Logo" style={{ width: '48px', height: '48px', objectFit: 'contain' }} onError={(e) => { e.currentTarget.style.display = 'none' }} />
 <div>
 <p className="eyebrow" style={{ margin: 0 }}>RUTA DE PEDIDO</p>
 <h3 style={{ margin: '2px 0' }}>{name}</h3>
 <p style={{ margin: 0 }}>{order.id}{client?.nit && ` · NIT ${client.nit}`} · {order.payment}</p>
 </div>
 </div>
 <table><thead><tr><th>Artículo</th><th>Cant.</th><th>Subtotal</th></tr></thead><tbody>{order.lines.map((line) => <tr key={line.id}><td>{line.name}<small>{line.presentation} · {money(line.price)}</small></td><td>{line.quantity}</td><td>{money(line.quantity * line.price)}</td></tr>)}</tbody></table>
 <div className="order-total"><span>Total</span><strong>{total}</strong></div>
 </div>
 <div className="modal-actions print-actions">
 <button className="button primary" disabled={sharing} onClick={handleSharePdf}>{sharing ? 'Creando PDF...' : 'Compartir PDF'}</button>
 <a className="button secondary" href={`https://wa.me/?text=${encodeURIComponent(text)}`} target="_blank" rel="noopener noreferrer">Texto WhatsApp</a>
 <button className="button secondary" onClick={() => window.print()}><Icon name="print" size={17} /> Imprimir</button>
 </div>
 </Modal>
}
const groups = [
 { name: 'Para sacar por Unidad / Docena', match: (line) => line.presentation === 'Unidad' || line.presentation === 'Docena' },
 { name: 'Para sacar por Paquete / Caja', match: (line) => line.presentation !== 'Unidad' && line.presentation !== 'Docena' },
]
function ShortfallModal({ line, onClose, onSave }) {
 const initialMissing = Number(line.missingQty) > 0 ? Number(line.missingQty) : line.quantity
 const initialAvailable = Number(line.missingQty) > 0 ? line.quantity : 0
 const [available, setAvailable] = useState(String(initialAvailable))
 const [missing, setMissing] = useState(String(initialMissing))
 function handleSubmit(e) {
 e.preventDefault()
 onSave(Math.max(0, Number(available) || 0), Math.max(0, Number(missing) || 0))
 }
 return <Modal title={`Faltante · ${line.name}`} onClose={onClose}>
 <form onSubmit={handleSubmit}>
 <p>Pidieron <strong>{line.quantity} × {line.presentation}</strong>. Indica cuánto hay en bodega ahora y cuánto falta por ir a buscar:</p>
 <label style={{ display: 'block', marginBottom: '10px' }}>
 <span>Cantidad que SÍ hay en bodega</span>
 <input type="number" min="0" step="1" value={available} onChange={(e) => setAvailable(e.target.value)} required />
 </label> <label style={{ display: 'block', marginBottom: '14px' }}>
 <span>Cantidad que FALTA por conseguir</span>
 <input type="number" min="0" step="1" value={missing} onChange={(e) => setMissing(e.target.value)} required />
 </label>
 <div className="modal-actions">
 <button type="button" className="button secondary" onClick={onClose}>Cancelar</button>
 <button type="submit" className="button primary">Guardar faltante</button>
 </div>
 </form>
 </Modal>
}
function FoundModal({ item, onClose, onConfirm }) {
 const [foundQty, setFoundQty] = useState(String(item.missingQty))
 function handleSubmit(e) {
 e.preventDefault()
 onConfirm(Math.max(0, Number(foundQty) || 0))
 }
 return <Modal title={`Conseguido · ${item.name}`} onClose={onClose}>
 <form onSubmit={handleSubmit}>
 <p>Cliente: <strong>{item.clientName}</strong> ({item.orderId})</p>
 <p>En bodega había: <strong>{item.availableQty}</strong> · Faltaban: <strong>{item.missingQty} {item.presentation}</strong></p>
 <label style={{ display: 'block', marginBottom: '14px' }}>
 <span>¿Cuántos lograste conseguir? (Pon 0 si no hubo)</span>
 <input type="number" min="0" step="1" value={foundQty} onChange={(e) => setFoundQty(e.target.value)} required />
 </label>
 <div className="modal-actions">
 <button type="button" className="button secondary" onClick={onClose}>Cancelar</button>
 <button type="submit" className="button primary">Actualizar pedido</button>
 </div>
 </form>
 </Modal>
}
function WarehouseCard({ order, client, highlighted, onChange, onDeleteOrder, onEdit, onShortfall, onRemove, onReceipt, isAdmin, canDispatch, dispatching }) {
 const complete = order.status === 'dispatched'
 const canChange = canDispatch && !complete
 const picked = order.lines.filter((line) => line.picked).length
 const lineCount = order.lines.length
 const hasMissing = order.lines.some((line) => Number(line.missingQty) > 0)
 function toggleLine(id) {
 onChange(order.id, { status: 'preparing', lines: order.lines.map((line) => line.id === id ? { ...line, picked: !line.picked } : line) })
 }
 return <article className={`panel warehouse-card${highlighted ? ' highlighted' : ''}`}>
 <header className="warehouse-card-header"><div><div className="order-meta"><span>{order.id}</span><span>{order.time}</span></div><h2>{client?.name ?? 'Cliente'}</h2></div><Badge status={order.status} /></header>
 {order.note && <div className="order-note"><strong>Comentario</strong><p>{order.note}</p></div>}
 <div className="warehouse-lines">
 {groups.map((group) => {
 const lines = order.lines.filter(group.match)
 return <section className="pick-group" key={group.name}><h3>{group.name}</h3>{!lines.length && <p className="pick-empty">Sin artículos.</p>}{lines.map((line) => <div className={`pick-row${line.picked ? ' picked' : ''}`} key={line.id}>
 <label className="pick-label"><input aria-label={`Marcar ${line.name}`} type="checkbox" checked={line.picked} disabled={!canChange || dispatching} onChange={() => toggleLine(line.id)} /><span><strong>{line.name}</strong><small>{line.quantity} × {line.presentation}{Number(line.missingQty) > 0 ? ` · Faltan ${line.missingQty} por conseguir` : ''}</small></span></label>
 {canChange && <div className="pick-actions">
 <button className="button secondary small" disabled={dispatching} onClick={() => onShortfall(order.id, line)}>Faltante</button>
 <button className="button secondary small" disabled={dispatching} onClick={() => onEdit(order.id, line)}>Editar <span className="sr-only">{line.name}</span></button>
 <button className="icon-button" disabled={dispatching} onClick={() => onRemove(order.id, line)} aria-label={`Quitar ${line.name} por agotado`}><Icon name="trash" size={17} /></button>
 </div>}
 </div>)}</section>
 })}
 </div>
 <footer className="warehouse-card-footer">
 <div className="warehouse-progress"><span>{picked}/{lineCount} listos</span><strong>{money(orderTotal(order.lines))}</strong></div>
 <progress value={picked} max={lineCount || 1} aria-label={`Artículos listos de ${order.id}`} />
 <div className="warehouse-actions">
 <button className="button secondary small" onClick={() => onReceipt(order.id)} disabled={!lineCount}><Icon name="print" size={16} /> Comprobante</button>
 {canChange && <button className="button primary small" disabled={dispatching || !lineCount || picked !== lineCount || hasMissing} onClick={() => onChange(order.id, { status: 'dispatched' })}><Icon name="check" size={16} /> Despachar</button>}
 {isAdmin && <button className="icon-button" disabled={dispatching} onClick={() => onDeleteOrder(order)} aria-label={`Eliminar pedido ${order.id}`}><Icon name="trash" size={17} /></button>}
 </div>
 </footer>
 </article>
}
export default function Warehouse({ clients, orders, notice, sound, onToggleSound, onChange, onDelete, isAdmin, canDispatch, dispatching }) { const [filter, setFilter] = useState('active')
 const [edit, setEdit] = useState(null)
 const [shortfall, setShortfall] = useState(null)
 const [foundItem, setFoundItem] = useState(null)
 const [removal, setRemoval] = useState(null)
 const [deleteTarget, setDeleteTarget] = useState(null)
 const [receiptId, setReceiptId] = useState(null)
 const receipt = orders.find((order) => order.id === receiptId)
 const activeOrders = orders.filter((order) => order.status !== 'dispatched')
 const missingItems = activeOrders.flatMap((order) => {
 const client = findClient(clients, order.clientId)
 return order.lines
 .filter((line) => Number(line.missingQty) > 0)
 .map((line) => ({
 orderId: order.id,
 clientName: client?.name ?? 'Cliente',
 lineId: line.id,
 name: line.name,
 presentation: line.presentation,
 availableQty: line.quantity,
 missingQty: Number(line.missingQty),
 }))
 })
 const visible = orders.filter((order) => filter === 'active' ? order.status !== 'dispatched' : order.status === 'dispatched')
 function updateLines(orderId, transform) {
 const order = orders.find((item) => item.id === orderId)
 if (!order || order.status === 'dispatched') return
 onChange(orderId, { status: 'preparing', lines: transform(order.lines) })
 }
 return <>
 <section className="workspace-heading" aria-labelledby="warehouse-title">
 <div><p className="eyebrow section-kicker"><span /> DESPACHO / 02</p><h1 id="warehouse-title">Bodega / Pantalla</h1><p>Revisa las órdenes y marca los artículos conforme salen.</p></div>
 <button className={`button secondary${sound ? ' sound-active' : ''}`} aria-pressed={sound} onClick={onToggleSound}><Icon name="bell" size={17} /> {sound ? 'Timbre activado' : 'Activar timbre'}</button>
 </section>
 {notice && <div className="warehouse-notice" role="status"><Icon name="bell" size={18} /> {notice.message} · {notice.id}</div>}
 <div className="warehouse-toolbar">
 <div className="segmented" aria-label="Filtrar pedidos">
 <button type="button" aria-pressed={filter === 'active'} onClick={() => setFilter('active')}>En cola <span>{activeOrders.length}</span></button>
 <button type="button" aria-pressed={filter === 'missing'} onClick={() => setFilter('missing')}>Por conseguir <span>{missingItems.length}</span></button>
 <button type="button" aria-pressed={filter === 'done'} onClick={() => setFilter('done')}>Despachados <span>{orders.length - activeOrders.length}</span></button>
 </div>
 <span className="warehouse-local"><Icon name="monitor" size={17} /> {canDispatch ? 'Vista de despacho' : 'Solo lectura'}</span>
 </div>
 {filter === 'missing' ? (
 <div className="warehouse-grid">
 {missingItems.map((item) => (
 <article className="panel warehouse-card" key={`${item.orderId}-${item.lineId}`}>
 <header className="warehouse-card-header">
 <div>
 <div className="order-meta"><span>{item.orderId}</span><span>{item.clientName}</span></div>
 <h2>{item.name}</h2>
 </div>
 </header>
 <p>Faltan por conseguir: <strong>{item.missingQty} {item.presentation}</strong> (En bodega: {item.availableQty})</p>
 {canDispatch && (
 <div className="warehouse-actions">
 <button className="button primary small" disabled={dispatching} onClick={() => setFoundItem(item)}>Conseguí / Actualizar</button>
 </div>
 )}
 </article>
 ))}
 {!missingItems.length && <div className="panel empty warehouse-empty"><Icon name="box" size={24} /><p>No hay artículos faltantes por conseguir.</p></div>}
 </div>
 ) : (
 <>
 <div className="warehouse-grid">
 {visible.map((order) => <WarehouseCard key={order.id} order={order} client={findClient(clients, order.clientId)} highlighted={notice?.id === order.id && order.status !== 'dispatched'} onChange={onChange} onDeleteOrder={setDeleteTarget} isAdmin={isAdmin} canDispatch={canDispatch} dispatching={dispatching} onEdit={(id, line) => setEdit({ id, line })} onShortfall={(id, line) => setShortfall({ id, line })} onRemove={(id, line) => setRemoval({ id, line })} onReceipt={setReceiptId} />)}
 </div>
 {!visible.length && <div className="panel empty warehouse-empty"><Icon name="box" size={24} /><p>{filter === 'done' ? 'Aún no hay pedidos despachados.' : 'No hay pedidos en cola.'}</p></div>}
 </>
 )} {edit && <LineEditor title="Ajustar artículo para despacho" line={edit.line} onClose={() => setEdit(null)} onSave={(updated) => { updateLines(edit.id, (lines) => lines.map((line) => line.id === updated.id ? { ...updated, missingQty: 0 } : line)); setEdit(null) }} />}
 {shortfall && <ShortfallModal line={shortfall.line} onClose={() => setShortfall(null)} onSave={(availNum, missNum) => {
 updateLines(shortfall.id, (lines) => lines.map((line) => line.id === shortfall.line.id ? { ...line, quantity: availNum, missingQty: missNum, picked: false } : line))
 setShortfall(null)
 }} />}
 {foundItem && <FoundModal item={foundItem} onClose={() => setFoundItem(null)} onConfirm={(foundQty) => {
 const totalFinal = foundItem.availableQty + foundQty
 updateLines(foundItem.orderId, (lines) => totalFinal > 0
 ? lines.map((line) => line.id === foundItem.lineId ? { ...line, quantity: totalFinal, missingQty: 0 } : line)
 : lines.filter((line) => line.id !== foundItem.lineId)
 )
 setFoundItem(null)
 }} />}
 {removal && <Modal title="Quitar artículo agotado" onClose={() => setRemoval(null)}><p>Se quitará <strong>{removal.line.name}</strong> del pedido y se ajustará el total.</p><div className="modal-actions"><button className="button secondary" onClick={() => setRemoval(null)}>Cancelar</button><button className="button danger" onClick={() => { updateLines(removal.id, (lines) => lines.filter((line) => line.id !== removal.line.id)); setRemoval(null) }}>Quitar artículo</button></div></Modal>}
 {deleteTarget && <Modal title={`Eliminar pedido ${deleteTarget.id}`} onClose={() => setDeleteTarget(null)}><p>¿Seguro que deseas eliminar permanentemente el pedido <strong>{deleteTarget.id}</strong>?</p><div className="modal-actions"><button className="button secondary" onClick={() => setDeleteTarget(null)}>Cancelar</button><button className="button danger" onClick={() => { onDelete(deleteTarget.id); setDeleteTarget(null) }}>Eliminar pedido</button></div></Modal>}
 {receipt && <Receipt order={receipt} client={findClient(clients, receipt.clientId)} onClose={() => setReceiptId(null)} />}
 </>
                                                                                                                                            }
