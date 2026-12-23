import { ORDER_NUMBER_PREFIX, type Order, type OrderStatus, type Product } from '@trs/shared'
import { buildCatalog } from './catalog'

/**
 * The demo's memory: products with their stock per size, and orders. Kept in
 * the browser (localStorage) so an order placed on the phone shows up in the
 * "Gestion" page with the stock already taken off. `resetDemo()` starts over.
 */

export type DemoSource = 'site' | 'whatsapp' | 'boutique'
export type DemoOrder = Order & { source: DemoSource }

export interface DemoMovement {
  id: string
  product_id: string
  product_name: string
  size: string
  delta: number
  reason: 'order' | 'cancel' | 'restock' | 'sale_in_store'
  created_at: string
}

interface DemoState {
  version: number
  products: Product[]
  orders: DemoOrder[]
  movements: DemoMovement[]
}

const KEY = 'basic_store_demo_v1'
const VERSION = 1
const HOUR = 3_600_000

let state: DemoState | null = null
let revision = 0
const listeners = new Set<() => void>()

function uid(prefix: string) {
  return `${prefix}-${Math.random().toString(36).slice(2, 10)}`
}

export function orderNumber() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  let s = ''
  for (let i = 0; i < 6; i++) s += chars[Math.floor(Math.random() * chars.length)]
  return `${ORDER_NUMBER_PREFIX}-${new Date().getFullYear()}-${s}`
}

/** A few orders of the last two days, so the back-office is not empty. */
function seedOrders(products: Product[], now: number): DemoOrder[] {
  const by = (slug: string) => products.find((p) => p.slug === slug)!
  const make = (
    hoursAgo: number,
    status: OrderStatus,
    source: DemoSource,
    customer: { first_name: string; last_name: string; phone: string; city: string },
    lines: { slug: string; size: string; qty?: number }[],
    zone: 'abidjan' | 'interior' | 'pickup' = 'abidjan',
  ): DemoOrder => {
    const created = new Date(now - hoursAgo * HOUR).toISOString()
    const items = lines.map((l) => {
      const p = by(l.slug)
      return { product_id: p.id, product_name: p.name, product_price: p.price, size: l.size, color: p.colors[0] ?? null, quantity: l.qty ?? 1 }
    })
    const fee = zone === 'pickup' ? 0 : zone === 'interior' ? 3000 : 1500
    const subtotal = items.reduce((s, i) => s + i.product_price * i.quantity, 0)
    const total = subtotal + fee
    const id = uid('order')
    const paid = status === 'delivered'
    return {
      id,
      preorder_number: orderNumber(),
      customer_id: uid('cust'),
      status,
      total_price: total,
      subtotal_price: subtotal,
      deposit_amount: 0,
      deposit_percentage: 0,
      remaining_amount: paid ? 0 : total,
      amount_paid: paid ? total : 0,
      discount_amount: 0,
      payment_method: 'cash_on_delivery',
      payment_status: paid ? 'paid' : 'pending',
      delivery_zone: zone,
      delivery_city: customer.city,
      delivery_fee: fee,
      stock_reserved: true,
      created_at: created,
      updated_at: created,
      customers: { first_name: customer.first_name, last_name: customer.last_name, phone: customer.phone, city: customer.city },
      order_items: items,
      order_tracking: [{ id: uid('trk'), status, created_at: created, notes: '' }],
      source,
    }
  }
  return [
    make(0.4, 'pending', 'site', { first_name: 'Awa', last_name: 'K.', phone: '07 •• •• •• 01', city: 'Abidjan - Cocody' }, [{ slug: 'robe-midi-noire', size: 'M' }]),
    make(1.5, 'pending', 'whatsapp', { first_name: 'Junior', last_name: 'B.', phone: '05 •• •• •• 02', city: 'Abidjan - Yopougon' }, [{ slug: 'pantalon-cargo-kaki', size: '42' }, { slug: 't-shirt-oversize-noir', size: 'L' }]),
    make(3, 'confirmed', 'site', { first_name: 'Mariam', last_name: 'T.', phone: '01 •• •• •• 03', city: 'Bouaké' }, [{ slug: 'crop-top-cotele-rose', size: 'S', qty: 2 }, { slug: 'jean-baggy-delave', size: '38' }], 'interior'),
    make(5, 'out_for_delivery', 'whatsapp', { first_name: 'Ibrahim', last_name: 'D.', phone: '07 •• •• •• 04', city: 'Abidjan - Marcory' }, [{ slug: 'sneakers-basses-noires', size: '42' }]),
    make(7, 'delivered', 'boutique', { first_name: 'Client', last_name: 'boutique', phone: '', city: 'Angré' }, [{ slug: 'casquette-basic', size: 'TU' }, { slug: 'chaine-maille-doree', size: 'TU' }], 'pickup'),
    make(26, 'delivered', 'site', { first_name: 'Koffi', last_name: 'A.', phone: '05 •• •• •• 05', city: 'Abidjan - Plateau' }, [{ slug: 'hoodie-basic-gris', size: 'L' }]),
    make(30, 'delivered', 'whatsapp', { first_name: 'Fatou', last_name: 'S.', phone: '07 •• •• •• 06', city: 'Abidjan - Angré' }, [{ slug: 'claquettes-cuir', size: '41' }, { slug: 'sac-banane-noir', size: 'TU' }]),
  ]
}

function fresh(): DemoState {
  const products = buildCatalog()
  return { version: VERSION, products, orders: seedOrders(products, Date.now()), movements: [] }
}

function save() {
  try {
    localStorage.setItem(KEY, JSON.stringify(state))
  } catch {
    /* private mode: the demo still works for this visit */
  }
  revision++
  listeners.forEach((l) => l())
}

/** Changes on every save (for useSyncExternalStore). */
export function demoRevision() {
  return revision
}

export function demoState(): DemoState {
  if (state) return state
  try {
    const raw = localStorage.getItem(KEY)
    const parsed = raw ? (JSON.parse(raw) as DemoState) : null
    state = parsed && parsed.version === VERSION && Array.isArray(parsed.products) ? parsed : fresh()
  } catch {
    state = fresh()
  }
  return state
}

export function subscribeDemo(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export function resetDemo() {
  state = fresh()
  save()
}

export function sizeStock(p: Product, size: string): number {
  return p.size_stock?.[size] ?? 0
}

/** Changes a size's stock and logs it. Returns false when there is not enough. */
export function moveStock(productId: string, size: string, delta: number, reason: DemoMovement['reason']): boolean {
  const s = demoState()
  const p = s.products.find((x) => x.id === productId)
  if (!p) return false
  const current = sizeStock(p, size)
  if (current + delta < 0) return false
  p.size_stock = { ...(p.size_stock ?? {}), [size]: current + delta }
  p.stock = Object.values(p.size_stock).reduce((a, b) => a + b, 0)
  p.status = p.stock === 0 ? 'unavailable' : 'available'
  s.movements.unshift({ id: uid('mv'), product_id: p.id, product_name: p.name, size, delta, reason, created_at: new Date().toISOString() })
  s.movements = s.movements.slice(0, 50)
  save()
  return true
}

export function addOrder(order: DemoOrder) {
  demoState().orders.unshift(order)
  save()
}

export function setOrderStatus(id: string, status: OrderStatus) {
  const s = demoState()
  const o = s.orders.find((x) => x.id === id)
  if (!o) return
  if ((status === 'cancelled' || status === 'returned') && o.stock_reserved) {
    for (const i of o.order_items ?? []) if (i.product_id && i.size) moveStock(i.product_id, i.size, i.quantity, 'cancel')
    o.stock_reserved = false
  }
  o.status = status
  if (status === 'delivered') {
    o.amount_paid = o.total_price
    o.remaining_amount = 0
    o.payment_status = 'paid'
  }
  o.updated_at = new Date().toISOString()
  o.order_tracking = [...(o.order_tracking ?? []), { id: uid('trk'), status, created_at: o.updated_at, notes: '' }]
  save()
}
