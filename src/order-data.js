export const presentations = ['Unidad', 'Docena', 'Paquete', 'Caja']

export const statuses = { pending: 'Pendiente', preparing: 'En preparación', dispatched: 'Despachado' }

export function catalogLine(product, presentation) {
  return { id: crypto.randomUUID(), productId: product.id, name: product.name, price: product.prices[presentations.indexOf(presentation)], presentation, quantity: 1, picked: false }
}
