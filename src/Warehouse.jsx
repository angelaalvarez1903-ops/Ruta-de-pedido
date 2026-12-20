import React, { useState } from 'react'
import { LineEditor } from './Orders.jsx'
import { Badge, findClient, Icon, Modal, money, orderTotal } from './ui.jsx'

function Receipt({ order, client, onClose }) {
  const name = client?.name ?? order.clientId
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
  return <Modal className="receipt-modal" title={`Comprobante · ${order.id}`} onClose={onClose}>
    <div className="receipt-content">
      <p className="eyebrow">RUTA DE PEDIDO</p>
      <h3>{name}</h3><p>{order.clientId}{client?.nit && ` · NIT ${client.nit}`} · {order.payment}</p>
      <table><thead><tr><th>Artículo</th><th>Cant.</th><th>Subtotal</th></tr></thead><tbody>{order.lines.map((line) => <tr key={line.id}><td>{line.name}<small>{line.presentation} · {money(line.price)}</small></td><td>{line.quantity}</td><td>{money(line.quantity * line.price)}</td></tr>)}</tbody></table>
      <div className="order-total"><span>Total</span><strong>{total}</strong></div>
    </div>
    <div className="modal-actions print-actions"><a className="button secondary" href={`https://wa.me/?text=${encodeURIComponent(text)}`} target="_blank" rel="noopener noreferrer">Abrir WhatsApp</a><button className="button primary" onClick={() => window.print()}><Icon name="print" size={17} /> Imprimir</button></div>
  </Modal>
}

const groups = [
  { name: 'Para sacar por Unidad', match: (line) => line.presentation === 'Unidad' },
  { name: 'Para sacar por Paquete / Docena / Caja', match: (line) => line.presentation !== 'Unidad' },
]

function WarehouseCard({ order, client, highlighted, onChange, onEdit, onRemove, onReceipt, canDispatch, dispatching }) {
  const complete = order.status === 'dispatched'
  const canChange = canDispatch && !complete
  const picked = order.lines.filter((line) => line.picked).length
  const lineCount = order.lines.length

  function toggleLine(id) {
    onChange(order.id, { status: 'preparing', lines: order.lines.map((line) => line.id === id ? { ...line, picked: !line.picked } : line) })
  }

  return <article className={`panel warehouse-card${highlighted ? ' highlighted' : ''}`}>
    <header className="warehouse-card-header"><div><div className="order-meta"><span>{order.id}</span><span>{order.time}</span></div><h2>{client?.name ?? order.clientId}</h2></div><Badge status={order.status} /></header>
    {order.note && <div className="order-note"><strong>Comentario</strong><p>{order.note}</p></div>}
    <div className="warehouse-lines">
      {groups.map((group) => {
        const lines = order.lines.filter(group.match)
        return <section className="pick-group" key={group.name}><h3>{group.name}</h3>{!lines.length && <p className="pick-empty">Sin artículos.</p>}{lines.map((line) => <div className={`pick-row${line.picked ? ' picked' : ''}`} key={line.id}>
          <label className="pick-label"><input aria-label={`Marcar ${line.name}`} type="checkbox" checked={line.picked} disabled={!canChange || dispatching} onChange={() => toggleLine(line.id)} /><span><strong>{line.name}</strong><small>{line.quantity} × {line.presentation}</small></span></label>
          {canChange && <div className="pick-actions"><button className="button secondary small" disabled={dispatching} onClick={() => onEdit(order.id, line)}>Editar <span className="sr-only">{line.name}</span></button><button className="icon-button" disabled={dispatching} onClick={() => onRemove(order.id, line)} aria-label={`Quitar ${line.name} por agotado`}><Icon name="trash" size={17} /></button></div>}
        </div>)}</section>
      })}
    </div>
    <footer className="warehouse-card-footer">
      <div className="warehouse-progress"><span>{picked}/{lineCount} listos</span><strong>{money(orderTotal(order.lines))}</strong></div>
      <progress value={picked} max={lineCount || 1} aria-label={`Artículos listos de ${order.id}`} />
      <div className="warehouse-actions">
        <button className="button secondary small" onClick={() => onReceipt(order.id)} disabled={!lineCount}><Icon name="print" size={16} /> Comprobante</button>
        {canChange && <button className="button primary small" disabled={dispatching || !lineCount || picked !== lineCount} onClick={() => onChange(order.id, { status: 'dispatched' })}><Icon name="check" size={16} /> Despachar</button>}
      </div>
    </footer>
  </article>
}

export default function Warehouse({ clients, orders, notice, sound, onToggleSound, onChange, canDispatch, dispatching }) {
  const [filter, setFilter] = useState('active')
  const [edit, setEdit] = useState(null)
  const [removal, setRemoval] = useState(null)
  const [receiptId, setReceiptId] = useState(null)
  const receipt = orders.find((order) => order.id === receiptId)
  const visible = orders.filter((order) => filter === 'active' ? order.status !== 'dispatched' : order.status === 'dispatched')
  const activeCount = orders.filter((order) => order.status !== 'dispatched').length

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
    <div className="warehouse-toolbar"><div className="segmented" aria-label="Filtrar pedidos"><button type="button" aria-pressed={filter === 'active'} onClick={() => setFilter('active')}>En cola <span>{activeCount}</span></button><button type="button" aria-pressed={filter === 'done'} onClick={() => setFilter('done')}>Despachados <span>{orders.length - activeCount}</span></button></div><span className="warehouse-local"><Icon name="monitor" size={17} /> {canDispatch ? 'Vista de despacho' : 'Solo lectura'}</span></div>
    <div className="warehouse-grid">
      {visible.map((order) => <WarehouseCard key={order.id} order={order} client={findClient(clients, order.clientId)} highlighted={notice?.id === order.id && order.status !== 'dispatched'} onChange={onChange} canDispatch={canDispatch} dispatching={dispatching} onEdit={(id, line) => setEdit({ id, line })} onRemove={(id, line) => setRemoval({ id, line })} onReceipt={setReceiptId} />)}
    </div>
    {!visible.length && <div className="panel empty warehouse-empty"><Icon name="box" size={24} /><p>{filter === 'done' ? 'Aún no hay pedidos despachados.' : 'No hay pedidos en cola.'}</p></div>}
    {edit && <LineEditor title="Ajustar artículo para despacho" line={edit.line} onClose={() => setEdit(null)} onSave={(updated) => { updateLines(edit.id, (lines) => lines.map((line) => line.id === updated.id ? updated : line)); setEdit(null) }} />}
    {removal && <Modal title="Quitar artículo agotado" onClose={() => setRemoval(null)}><p>Se quitará <strong>{removal.line.name}</strong> del pedido y se ajustará el total.</p><div className="modal-actions"><button className="button secondary" onClick={() => setRemoval(null)}>Cancelar</button><button className="button danger" onClick={() => { updateLines(removal.id, (lines) => lines.filter((line) => line.id !== removal.line.id)); setRemoval(null) }}>Quitar artículo</button></div></Modal>}
    {receipt && <Receipt order={receipt} client={findClient(clients, receipt.clientId)} onClose={() => setReceiptId(null)} />}
  </>
}
