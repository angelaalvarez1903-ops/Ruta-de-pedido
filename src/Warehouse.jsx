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
 }
 }
 img.onerror = () => resolve(null)
 img.src = '/logo.png'
 })
}
function shortPres(p) {
 const map = { Unidad: 'U', Docena: 'Doc', Paquete: 'P', Caja: 'Caja' }
 return map[p] || p
}
function Receipt({ order, client, onClose }) {
 const [sharing, setSharing] = useState(false)
 const name = client?.name ?? 'Cliente'
 const totalCents = orderTotal(order.lines)
 const total = money(totalCents)
 const now = new Date()
 const day = String(now.getDate()).padStart(2, '0')
 const month = String(now.getMonth() + 1).padStart(2, '0')
 const year = String(now.getFullYear())
 const text = [
 `NOTA DE ENTREGA · ${order.id}`,
 `Cliente: ${name}`,
 `Pago: ${order.payment}`,
 '',
 ...order.lines.map((line) => `${line.quantity} ${shortPres(line.presentation)} - ${line.name}: ${money(line.quantity * line.price)}`),
 '',
 `TOTAL: ${total}`,
 ].join('\n')
 async function handleSharePdf() {
 setSharing(true)
 try {
 const JsPDF = await loadJsPdf()
 const doc = new JsPDF({ unit: 'mm', format: 'a5' })
 const logoData = await getLogoDataUrl()
 const left = 10
 const right = 138
 const width = right - left
 const blueDark = [24, 58, 108]
 const blueLine = [130, 165, 210]
 const blueTint = [235, 243, 252]
 let y = 10
 if (logoData) { doc.addImage(logoData, 'PNG', left, y, 22, 22)
 }
 doc.setFillColor(...blueDark)
 doc.roundedRect(logoData ? left + 25 : left, y, logoData ? 58 : 75, 11, 2, 2, 'F')
 doc.setTextColor(255, 255, 255)
 doc.setFont('helvetica', 'bold')
 doc.setFontSize(13)
 doc.text('NOTA DE ENTREGA', (logoData ? left + 25 : left) + 4, y + 7.5)
 doc.setTextColor(...blueDark)
 doc.setFontSize(8.5)
 doc.text(`No. ${order.id}`, right, y + 4, { align: 'right' })
 const dateX = right - 42
 const dateY = y + 7
 doc.setDrawColor(...blueDark)
 doc.setLineWidth(0.35)
 doc.rect(dateX, dateY, 42, 13)
 doc.setFillColor(...blueTint)
 doc.rect(dateX, dateY, 42, 5, 'F')
 doc.line(dateX, dateY + 5, right, dateY + 5)
 doc.line(dateX + 14, dateY, dateX + 14, dateY + 13)
 doc.line(dateX + 28, dateY, dateX + 28, dateY + 13)
 doc.setFontSize(6.5)
 doc.text('DÍA', dateX + 7, dateY + 3.5, { align: 'center' })
 doc.text('MES', dateX + 21, dateY + 3.5, { align: 'center' })
 doc.text('AÑO', dateX + 35, dateY + 3.5, { align: 'center' })
 doc.setFont('helvetica', 'normal')
 doc.setFontSize(9)
 doc.setTextColor(20)
 doc.text(day, dateX + 7, dateY + 10.5, { align: 'center' })
 doc.text(month, dateX + 21, dateY + 10.5, { align: 'center' })
 doc.text(year, dateX + 35, dateY + 10.5, { align: 'center' })
 y += 24
 doc.setDrawColor(...blueDark)
 doc.setLineWidth(0.4)
 doc.rect(left, y, width, 26)
 doc.line(left, y + 11, right, y + 11)
 doc.line(left, y + 18.5, right, y + 18.5)
 doc.setFont('helvetica', 'bold')
 doc.setFontSize(7)
 doc.setTextColor(...blueDark)
 doc.text('NOMBRE:', left + 2, y + 3.5)
 doc.setFontSize(14)
 doc.setTextColor(15, 23, 42)
 doc.text(String(name).toUpperCase(), left + 18, y + 8.5)
 doc.setFontSize(7)
 doc.setTextColor(...blueDark)
 doc.text('DIRECCIÓN:', left + 2, y + 15.8)
 doc.setFont('helvetica', 'normal')
 doc.setFontSize(8.5)
 doc.setTextColor(30)
 doc.text(String(client?.address || 'Ciudad'), left + 21, y + 15.8)
 doc.setFont('helvetica', 'bold')
 doc.setFontSize(7)
 doc.setTextColor(...blueDark)
 doc.text('PLAZO / PAGO:', left + 2, y + 23.2)
 doc.text('NIT:', left + 52, y + 23.2)
 doc.text('TEL.:', left + 92, y + 23.2)
 doc.setFont('helvetica', 'normal')
 doc.setFontSize(8.5)
 doc.setTextColor(30)
 doc.text(String(order.payment), left + 23, y + 23.2)
 doc.text(String(client?.nit || 'C/F'), left + 60, y + 23.2)
 doc.text(String(client?.phone || ''), left + 101, y + 23.2)
 y += 29
 const colCant = left + 15
 const colImp = right - 25
 const headerH = 6.5
 const rowH = 6.3 
 const totalRows = Math.max(17, order.lines.length + 2)
 const tableH = headerH + totalRows * rowH
 doc.setFillColor(...blueTint)
 doc.rect(left, y, width, headerH, 'F')
 doc.setDrawColor(...blueDark)
 doc.setLineWidth(0.4)
 doc.rect(left, y, width, tableH)
 doc.line(left, y + headerH, right, y + headerH)
 doc.line(colCant, y, colCant, y + tableH)
 doc.line(colImp, y, colImp, y + tableH)
 doc.setFont('helvetica', 'bold')
 doc.setFontSize(7.5)
 doc.setTextColor(...blueDark)
 doc.text('CANT.', left + 7.5, y + 4.5, { align: 'center' })
 doc.text('DESCRIPCIÓN', (colCant + colImp) / 2, y + 4.5, { align: 'center' })
 doc.text('IMPORTE', (colImp + right) / 2, y + 4.5, { align: 'center' })
 let rowY = y + headerH
 for (let i = 0; i < totalRows; i++) {
 const lineY = rowY + (i + 1) * rowH
 if (i < totalRows - 1) {
 doc.setDrawColor(...blueLine)
 doc.setLineWidth(0.2)
 doc.line(left, lineY, right, lineY)
 }
 const item = order.lines[i]
 if (item) {
 doc.setFont('helvetica', 'bold')
 doc.setFontSize(9)
 doc.setTextColor(15)
 doc.text(String(item.quantity), left + 7.5, rowY + i * rowH + 4.5, { align: 'center' })
 doc.setFont('helvetica', 'normal')
 const desc = `${shortPres(item.presentation)} ${item.name}`
 doc.text(desc.slice(0, 44), colCant + 2.5, rowY + i * rowH + 4.5)
 doc.setFont('helvetica', 'bold')
 doc.text((item.quantity * item.price / 100).toFixed(2), right - 2.5, rowY + i * rowH + 4.5, { align: 'right' })
 }
 }
 y += tableH + 2.5
 // Línea izquierda para apuntar a mano bultos/cajas + recuadro TOTAL Q. a la derecha
 doc.setFont('helvetica', 'bold')
 doc.setFontSize(7.5)
 doc.setTextColor(...blueDark)
 doc.text('BULTOS / SE MANDA:', left, y + 6.5)
 doc.setDrawColor(...blueDark)
 doc.setLineWidth(0.35)
 doc.line(left + 32, y + 7.2, colImp - 27, y + 7.2)
 doc.setLineWidth(0.4)
 doc.rect(colImp - 24, y, (right - (colImp - 24)), 9)
 doc.line(colImp, y, colImp, y + 9)
 doc.setFontSize(8.5)
 doc.text('TOTAL Q.', colImp - 2, y + 6, { align: 'right' })
 doc.setFontSize(12)
 doc.setTextColor(0)
 doc.text((totalCents / 100).toFixed(2), right - 2.5, y + 6.2, { align: 'right' })
 const blob = doc.output('blob')
 const filename = `Comprobante-${String(name).replace(/\s+/g, '_')}-${order.id}.pdf`
 const file = new File([blob], filename, { type: 'application/pdf' })
 if (navigator.canShare && navigator.canShare({ files: [file] })) {
 await navigator.share({
 files: [file],
 title: `Comprobante ${name}`,
 text: `Nota de entrega para ${name}`,
 })
 } else {
 doc.save(filename)
 }
 } catch (err) {
 if (err?.name !== 'AbortError') {
 alert('No se pudo generar el PDF. Intenta nuevamente.') }
 } finally {
 setSharing(false)
 }
 }
 const minRows = Math.max(13, order.lines.length)
 const emptyRows = Array.from({ length: minRows - order.lines.length })
 return <Modal className="receipt-modal" title={`Comprobante · ${name}`} onClose={onClose}>
 <div className="receipt-content" style={{ border: '2px solid #183a6c', borderRadius: '6px', padding: '12px', background: '#fff', color: '#0f172a' }}>
 <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px', gap: '8px' }}>
 <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
 <img src="/logo.png" alt="Logo" style={{ width: '44px', height: '44px', objectFit: 'contain' }} onError={(e) => { e.currentTarget.style.display = 'none' }} />
 <div style={{ background: '#183a6c', color: '#fff', padding: '5px 12px', borderRadius: '4px', fontWeight: 800, fontSize: '14px', letterSpacing: '0.5px' }}>
 NOTA DE ENTREGA
 </div>
 </div>
 <table style={{ width: 'auto', borderCollapse: 'collapse', fontSize: '11px', textAlign: 'center', border: '1px solid #183a6c' }}>
 <thead>
 <tr style={{ background: '#ebf3fc', color: '#183a6c' }}>
 <th style={{ border: '1px solid #183a6c', padding: '2px 6px' }}>DÍA</th>
 <th style={{ border: '1px solid #183a6c', padding: '2px 6px' }}>MES</th>
 <th style={{ border: '1px solid #183a6c', padding: '2px 6px' }}>AÑO</th>
 </tr>
 </thead>
 <tbody>
 <tr>
 <td style={{ border: '1px solid #183a6c', padding: '2px 6px' }}>{day}</td>
 <td style={{ border: '1px solid #183a6c', padding: '2px 6px' }}>{month}</td>
 <td style={{ border: '1px solid #183a6c', padding: '2px 6px' }}>{year}</td>
 </tr>
 </tbody>
 </table>
 </div>
 <div style={{ border: '1.5px solid #183a6c', marginBottom: '8px', fontSize: '12px' }}>
 <div style={{ padding: '6px 8px', borderBottom: '1px solid #183a6c', display: 'flex', alignItems: 'baseline', gap: '8px' }}>
 <strong style={{ color: '#183a6c', fontSize: '11px' }}>NOMBRE:</strong>
 <span style={{ fontSize: '20px', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.3px' }}>{name}</span>
 </div>
 <div style={{ padding: '4px 8px', borderBottom: '1px solid #183a6c' }}>
 <strong style={{ color: '#183a6c', fontSize: '11px' }}>DIRECCIÓN:</strong> {client?.address || 'Ciudad'}
 </div>
 <div style={{ padding: '4px 8px', display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
 <span><strong style={{ color: '#183a6c', fontSize: '11px' }}>PAGO:</strong> {order.payment}</span>
 <span><strong style={{ color: '#183a6c', fontSize: '11px' }}>NIT:</strong> {client?.nit || 'C/F'}</span>
 <span><strong style={{ color: '#183a6c', fontSize: '11px' }}>TEL.:</strong> {client?.phone || '—'}</span>
 </div>
 </div>
 <table style={{ width: '100%', borderCollapse: 'collapse', border: '1.5px solid #183a6c', fontSize: '13px' }}>
 <thead>
 <tr style={{ background: '#ebf3fc', color: '#183a6c', fontSize: '11px' }}>
 <th style={{ border: '1px solid #183a6c', padding: '4px', width: '52px', textAlign: 'center' }}>CANT.</th>
 <th style={{ border: '1px solid #183a6c', padding: '4px', textAlign: 'center' }}>DESCRIPCIÓN</th>
 <th style={{ border: '1px solid #183a6c', padding: '4px', width: '85px', textAlign: 'right' }}>IMPORTE</th>
 </tr>
 </thead>
 <tbody>
 {order.lines.map((line) => (
 <tr key={line.id}>
 <td style={{ borderLeft: '1px solid #183a6c', borderRight: '1px solid #183a6c', borderBottom: '1px solid #93b4dc', padding: '4px', textAlign: 'center', fontWeight: 700 }}>{line.quantity}</td>
 <td style={{ borderLeft: '1px solid #183a6c', borderRight: '1px solid #183a6c', borderBottom: '1px solid #93b4dc', padding: '4px 6px' }}>
 <strong>{shortPres(line.presentation)}</strong> {line.name}
 </td>
 <td style={{ borderLeft: '1px solid #183a6c', borderRight: '1px solid #183a6c', borderBottom: '1px solid #93b4dc', padding: '4px 6px', textAlign: 'right', fontWeight: 700 }}>
 {(line.quantity * line.price / 100).toFixed(2)}
 </td>
 </tr>
 ))}
 {emptyRows.map((_, idx) => (
 <tr key={`empty-${idx}`}>
 <td style={{ borderLeft: '1px solid #183a6c', borderRight: '1px solid #183a6c', borderBottom: '1px solid #93b4dc', height: '22px' }}>&nbsp;</td>
 <td style={{ borderLeft: '1px solid #183a6c', borderRight: '1px solid #183a6c', borderBottom: '1px solid #93b4dc' }}>&nbsp;</td>
 <td style={{ borderLeft: '1px solid #183a6c', borderRight: '1px solid #183a6c', borderBottom: '1px solid #93b4dc' }}>&nbsp;</td> </tr>
 ))}
 </tbody>
 </table>
 <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginTop: '8px', gap: '12px' }}>
 <div style={{ flex: 1, fontSize: '11px', borderBottom: '1.5px solid #183a6c', paddingBottom: '2px' }}>
 <strong style={{ color: '#183a6c' }}>BULTOS / SE MANDA:</strong>
 </div>
 <div style={{ border: '1.5px solid #183a6c', display: 'flex', alignItems: 'center' }}>
 <span style={{ padding: '4px 10px', fontWeight: 800, color: '#183a6c', fontSize: '12px', borderRight: '1.5px solid #183a6c', background: '#ebf3fc' }}>TOTAL Q.</span>
 <strong style={{ padding: '4px 12px', fontSize: '16px', minWidth: '85px', textAlign: 'right' }}>{(totalCents / 100).toFixed(2)}</strong>
 </div>
 </div>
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
 </label>
 <label style={{ display: 'block', marginBottom: '14px' }}>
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
 <div className="modal-actions"> <button type="button" className="button secondary" onClick={onClose}>Cancelar</button>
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
export default function Warehouse({ clients, orders, notice, sound, onToggleSound, onChange, onDelete, isAdmin, canDispatch, dispatching }) {
 const [filter, setFilter] = useState('active')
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
 )}
 {edit && <LineEditor title="Ajustar artículo para despacho" line={edit.line} onClose={() => setEdit(null)} onSave={(updated) => { updateLines(edit.id, (lines) => lines.map((line) => line.id === updated.id ? { ...updated, missingQty: 0 } : line)); setEdit(null) }} />}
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
