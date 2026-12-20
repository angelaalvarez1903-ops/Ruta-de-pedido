import React, { useEffect, useRef } from 'react'
import { statuses } from './order-data.js'

const icons = {
  arrow: 'M4 12h15m-6-6 6 6-6 6',
  mail: 'M3 5h18v14H3zM3 6l9 7 9-7',
  lock: 'M5 10h14v11H5zM8 10V7a4 4 0 1 1 8 0v3m-4 5v2',
  order: 'M7 3h10l3 3v15H4V3h3m10 0v4h3M8 11h8m-8 5h8',
  users: 'M16 21v-2a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v2m19 0v-2a4 4 0 0 0-3-4M9.5 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm7.5-8a4 4 0 0 1 0 8',
  box: 'm3 7 9-4 9 4v10l-9 4-9-4V7Zm0 0 9 4 9-4m-9 4v10M7.5 5l9 4v4',
  exit: 'M10 4H4v16h6m-1-8h12m-4-4 4 4-4 4',
  plus: 'M12 5v14M5 12h14',
  search: 'M10.5 17a6.5 6.5 0 1 0 0-13 6.5 6.5 0 0 0 0 13Zm5-1.5L21 21',
  trash: 'M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7',
  cross: 'm6 6 12 12M18 6 6 18',
  check: 'm4 12 5 5L20 6',
  bell: 'M18 8a6 6 0 0 0-12 0c0 8-3 8-3 10h18c0-2-3-2-3-10m-9 13a3 3 0 0 0 6 0',
  print: 'M7 8V3h10v5M7 17H3V8h18v9h-4m-10-3h10v7H7zm10-3h1',
  monitor: 'M3 4h18v13H3zM8 21h8m-4-4v4',
  clock: 'M12 7v5l4 2m5-2a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z',
}

export function Icon({ name, size = 20 }) {
  return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round"><path d={icons[name]} /></svg>
}

export function Brand() {
  return <span className="brand"><img src="/marca.svg" width="39" height="39" alt="" /><span>Ruta<span className="brand-accent"> de Pedido</span></span></span>
}

const moneyFormat = new Intl.NumberFormat('es-GT', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

export const money = (cents) => `Q ${moneyFormat.format(cents / 100)}`
export const findClient = (clients, id) => clients.find((client) => client.id === id)
export const orderTotal = (lines) => lines.reduce((total, line) => total + line.quantity * line.price, 0)

export function readLine(data) {
  const name = String(data.get('name') ?? '').trim()
  const quantity = Number(data.get('quantity'))
  const rawPrice = data.get('price')
  const price = Math.round(Number(rawPrice) * 100)
  if (!name || !Number.isSafeInteger(quantity) || quantity < 1 || typeof rawPrice !== 'string' || rawPrice.trim() === '' || !Number.isSafeInteger(price) || price < 0) return null
  return { name, quantity, price, presentation: data.get('presentation') }
}

export function Badge({ status }) {
  return <span className={`badge badge-${status}`}><span />{statuses[status]}</span>
}

export function Modal({ title, children, onClose, className = '' }) {
  const dialog = useRef(null)
  useEffect(() => {
    const element = dialog.current
    element.showModal()
    return () => element.close()
  }, [])

  return <dialog ref={dialog} aria-label={title} className={`modal ${className}`} onCancel={(event) => { event.preventDefault(); onClose() }} onClick={(event) => { if (event.target === event.currentTarget) onClose() }}>
    <div className="modal-inner">
      <header className="modal-header"><h2>{title}</h2><button type="button" className="icon-button" onClick={onClose} aria-label="Cerrar"><Icon name="cross" /></button></header>
      {children}
    </div>
  </dialog>
}
