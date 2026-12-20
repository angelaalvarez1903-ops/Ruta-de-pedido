import { initializeApp } from 'https://www.gstatic.com/firebasejs/11.10.0/firebase-app.js'
import { getAuth, onAuthStateChanged, signInWithEmailAndPassword, signOut as firebaseSignOut } from 'https://www.gstatic.com/firebasejs/11.10.0/firebase-auth.js'
import { initializeFirestore, persistentLocalCache, persistentMultipleTabManager, collection, doc, onSnapshot, addDoc, updateDoc, deleteDoc, serverTimestamp, increment, arrayUnion } from 'https://www.gstatic.com/firebasejs/11.10.0/firebase-firestorejs'from 'https://gstatic.com
 const firebaseConfig = {
apiKey: 'AIzaSyAXtAGSQcSqxNY2K1cL5J7IVHxlEMFQWIw',
 authDomain: 'catalogoprecios-8e075.firebaseapp.com',
 projectId: 'catalogoprecios-8e075',
 storageBucket: 'catalogoprecios-8e075.firebasestorage.app',
 messagingSenderId: '69175157912',
 appId: '1:69175157912:web:3be1a514e8708ead795ced',
}
const app = initializeApp(firebaseConfig)
const auth = getAuth(app)
const db = initializeFirestore(app, {
 localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() })
})
const rolesByEmail = {
 'angelaalvarez1903@gmail.com': 'administradora',
 'angelaguarcas1903@gmail.com': 'ventas',
 'vendedor2@catalogo.com': 'ventas',
 'bodega1@catalogo.com': 'bodega',
 'bodega2@catalogo.com': 'bodega',
 'bodega3@catalogo.com': 'bodega',
 'bodega4@catalogo.com': 'bodega',
 'bodega5@catalogo.com': 'bodega',
 'pantalla@catalogo.com': 'pantalla',
}
const cents = (value) => Math.round((Number(value) || 0) * 100)
const quetzales = (value) => Number(value || 0) / 100
const first = (...values) => values.find((value) => value !== undefined && value !== null)
const text = (value) => String(value ?? '')
const gtNow = () => new Date().toLocaleString('es-GT', { dateStyle: 'short', timeStyle: 'short' 
})
function mapProduct(snapshot) {
 const d = snapshot.data()
 return {
 id: snapshot.id,
 name: text(first(d.nombre, d.name, 'Producto sin nombre')),
 detail: text(first(d.detalle, d.descripcion, d.marca, '')),
 prices: [
 cents(first(d.precioUnidad, d.prices?.[0], 0)),
 cents(first(d.precioDocena, d.prices?.[1], 0)),
 cents(first(d.precioPaquete, d.prices?.[2], 0)),
 cents(first(d.precioCaja, d.prices?.[3], 0)),
 ],
 }
}
function mapClient(snapshot) {
 const d = snapshot.data()
 const history = Array.isArray(d.historial) ? d.historial : []
 return {
 id: snapshot.id,
 name: text(first(d.nombre, d.name, '')),
 nit: text(d.nit),
 phone: text(first(d.telefono, d.phone, '')),
 address: text(first(d.direccion, d.address, '')), credit: Boolean(first(d.credito, d.credit, false)),
 balance: cents(first(d.saldo, d.balance, 0)),
 history: history.map((item) => ({
 id: text(item.id || Math.random()),
 type: text(item.tipo || 'movimiento'),
 amount: cents(item.monto || 0),
 date: text(item.fecha || ''),
 note: text(item.nota || ''),
 user: text(item.usuario || ''),
 })),
 }
}
function mapOrder(snapshot) {
 const d = snapshot.data()
 const lines = Array.isArray(d.lines) ? d.lines : (Array.isArray(d.detalles) ? d.detalles : [])
 return {
 id: text(first(d.codigo, d.orderNumber, snapshot.id)),
 _docId: snapshot.id,
 clientId: text(first(d.clientId, d.clienteId, d.cliente, '')),
 payment: text(first(d.payment, d.formaPago, 'Efectivo')),
 note: text(first(d.note, d.comentario, '')),
 status: first(d.status, d.estado, 'pending'),
 time: text(first(d.time, d.fechaTexto, d.createdAt?.toDate?.()?.toLocaleString('es-GT'), '')
),
 lines: lines.map((line, index) => ({
 id: text(first(line.id, String(index))),
 productId: first(line.productId, line.productoId),
 name: text(first(line.name, line.nombre, 'Artículo')),
 presentation: text(first(line.presentation, line.presentacion, 'Unidad')),
 quantity: Number(first(line.quantity, line.cantidad, 1)),
 price: Number(first(line.precioCentavos, cents(first(line.price, line.precio, 0)))),
 picked: Boolean(first(line.picked, line.preparado, false)),
 missingQty: Number(first(line.missingQty, 0)),
 })),
 }
}
function requireRole(session, allowed) {
 if (!session?.uid || !allowed.includes(session.role)) throw new Error('No tienes permiso para realizar esta operación.')
}
function observeCollection(name, mapper, next, error) {
 return onSnapshot(collection(db, name), (snapshot) => next(snapshot.docs.map(mapper)), error)
}
const adapter = {
 observeSession(onSession, onError) {
 return onAuthStateChanged(auth, (user) => {
 if (!user) return onSession(null)
 const role = rolesByEmail[(user.email || '').toLowerCase()]
 onSession(role ? { uid: user.uid, role, email: user.email } : null)
 }, onError)
 },
 async signIn(email, password) {
 const normalized = email.trim().toLowerCase()
 if (!rolesByEmail[normalized]) throw new Error('Cuenta sin función asignada en la aplicación.')
 await signInWithEmailAndPassword(auth, normalized, password)
 },
 signOut() { return firebaseSignOut(auth) },
 observeData(session, onData, onError) {
 if (!session?.uid) throw new Error('Sesión no válida.')
 const state = { products: null, clients: null, orders: null }
 const emit = () => { if (Object.values(state).every((value) => value !== null)) onData(state
) }
 const unsubs = [ observeCollection('productos', mapProduct, (v) => { state.products = v.filter((p) => p.name); emit() }, onError),
 observeCollection('clientes', mapClient, (v) => { state.clients = v; emit() }, onError),
 observeCollection('pedidos', mapOrder, (v) => { state.orders = v; emit() }, onError),
 ]
 return () => unsubs.forEach((unsubscribe) => unsubscribe())
 },
 async saveClient(session, fields) {
 requireRole(session, ['administradora', 'ventas'])
 const ref = await addDoc(collection(db, 'clientes'), {
 nombre: fields.name, nit: fields.nit || '', telefono: fields.phone || '',
 direccion: fields.address || '', credito: false, saldo: 0, historial: [],
 createdAt: serverTimestamp(),
 })
 return { id: ref.id }
 },
 async toggleClientCredit(session, clientId, credit) {
 requireRole(session, ['administradora'])
 const entry = {
 id: crypto.randomUUID(),
 tipo: credit ? 'credito_habilitado' : 'credito_deshabilitado',
 monto: 0,
 fecha: gtNow(),
 nota: credit ? 'Crédito habilitado' : 'Crédito deshabilitado',
 usuario: session.email || '',
 }
 await updateDoc(doc(db, 'clientes', clientId), {
 credito: Boolean(credit),
 historial: arrayUnion(entry),
 updatedAt: serverTimestamp(),
 })
 },
 async addClientPayment(session, clientId, amountCents, currentBalanceCents, mode = 'abono') {
 requireRole(session, ['administradora', 'ventas'])
 const newBalance = mode === 'cargo'
 ? currentBalanceCents + amountCents
 : Math.max(0, currentBalanceCents - amountCents)
 const entry = {
 id: crypto.randomUUID(),
 tipo: mode === 'cargo' ? 'cargo_manual' : 'abono',
 monto: quetzales(amountCents),
 fecha: gtNow(),
 nota: mode === 'cargo' ? 'Saldo anterior / cargo manual' : 'Abono recibido',
 usuario: session.email || '',
 }
 await updateDoc(doc(db, 'clientes', clientId), {
 saldo: quetzales(newBalance),
 historial: arrayUnion(entry),
 updatedAt: serverTimestamp(),
 })
 },
 async saveOrder(session, order) {
 requireRole(session, ['administradora', 'ventas'])
 const totalCents = order.lines.reduce((acc, line) => acc + line.quantity * line.price, 0)
 const payload = {
 clienteId: order.clientId, formaPago: order.payment, comentario: order.note || '',
 estado: 'pending', status: 'pending',
 lines: order.lines.map((line) => ({ ...line, price: quetzales(line.price), precioCentavos:
 line.price })),
 updatedAt: serverTimestamp(),
 }
 if (order.id) {
 const found = (window.__rutaOrderDocs || {})[order.id]
 if (!found) throw new Error('No se encontró el identificador del pedido para editar.')
 await updateDoc(doc(db, 'pedidos', found), payload)
 return { id: order.id }
 }
 const ref = await addDoc(collection(db, 'pedidos'), { ...payload, createdAt: serverTimestamp (), fechaTexto: gtNow() })
 const id = `PED-${ref.id.slice(-6).toUpperCase()}`
 await updateDoc(ref, { codigo: id })
 if (order.payment === 'Crédito' && order.clientId) {
 const entry = {
 id: crypto.randomUUID(),
 tipo: 'pedido_credito',
 monto: quetzales(totalCents),
 fecha: gtNow(),
 nota: `Pedido a crédito (${id})`,
 usuario: session.email || '',
 }
 await updateDoc(doc(db, 'clientes', order.clientId), {
 saldo: increment(quetzales(totalCents)),
 historial: arrayUnion(entry),
 })
 }
 return { id }
 },
 async updateOrder(session, id, changes) {
 requireRole(session, ['administradora', 'bodega'])
 const docId = (window.__rutaOrderDocs || {})[id]
 if (!docId) throw new Error('No se encontró el pedido.')
 const payload = { updatedAt: serverTimestamp() }
 if (changes.status) { payload.status = changes.status; payload.estado = changes.status }
 if (changes.lines) payload.lines = changes.lines.map((line) => ({ ...line, price: quetzales(
line.price), precioCentavos: line.price }))
 await updateDoc(doc(db, 'pedidos', docId), payload)
 },
 async deleteOrder(session, id) {
 requireRole(session, ['administradora'])
 const docId = (window.__rutaOrderDocs || {})[id]
 if (!docId) throw new Error('No se encontró el pedido.')
 await deleteDoc(doc(db, 'pedidos', docId))
 },
}
const originalObserveData = adapter.observeData
adapter.observeData = (session, onData, onError) => originalObserveData(session, (data) => {
 window.__rutaOrderDocs = Object.fromEntries(data.orders.map((order) => [order.id, order._docId
]))
 onData(data)
}, onError)
export default adapter
