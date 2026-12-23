import { BRAND, computeOrderTotals, normalizeCategory, shuffleBySeed, type DeliveryZone, type Product } from '@trs/shared'
import type { TrackingView } from '../services/engagementService'
import { addOrder, demoState, moveStock, orderNumber, sizeStock, type DemoOrder } from './store'

/**
 * Answers the storefront's API calls from the demo data, with no server or
 * database. Only what a visitor needs is covered (catalogue, settings,
 * checkout, order tracking); everything else answers "not in the demo".
 */

export class DemoUnavailable extends Error {
  readonly status = 503
  readonly code = 'DEMO'
  constructor() {
    super('Disponible dans la version complète (démo).')
    this.name = 'ApiError'
  }
}

const DELIVERY = { abidjan: 1500, interior: 3000, freeFrom: 0 }

export const DEMO_SETTINGS: Record<string, unknown> = {
  store_name: BRAND.name,
  /** The shop's logo, e.g. '/demo/logo.png' once the file is in public/demo/ (empty: the drawn "S" roundel). */
  store_logo: '',
  store_tagline: BRAND.tagline,
  store_description: BRAND.description,
  store_email: BRAND.email,
  store_phone: BRAND.phone,
  store_whatsapp: BRAND.phone,
  store_address: 'Angré Nouveau CHU, Djorogobité 1',
  store_city: 'Abidjan',
  store_country: "Côte d'Ivoire",
  social_instagram: BRAND.social.instagram,
  delivery_fee_abidjan: DELIVERY.abidjan,
  delivery_fee_interior: DELIVERY.interior,
  free_delivery_from: DELIVERY.freeFrom,
  cash_on_delivery_enabled: true,
  online_payment_enabled: false,
  delivery_days_min: 1,
  delivery_days_max: 3,
  max_items_per_order: 10,
  currency: 'XOF',
  language: 'fr',
  seo_title: 'Basic Store | La qualité à bon prix.',
  seo_description: BRAND.description,
  hero_title: 'La qualité.\nÀ bon prix.',
  hero_subtitle: 'Vêtements, chaussures et accessoires sélectionnés pour vous. Commandez en ligne ou sur WhatsApp, on livre partout en Côte d’Ivoire.',
  hero_background_desktop: '/demo/hero-desktop.webp',
  hero_background_mobile: '/demo/products/hoodie-basic-gris.webp',
  announcement_text: 'Livraison à Abidjan 1 500 F · Paiement à la livraison',
  storefront_theme: 'light',
  welcome_card: { enabled: false },
  lookbook: { enabled: false, shoots: [] },
  rack: { enabled: false, items: [] },
  motion_reel: { enabled: false, items: [] },
  referral: { enabled: false },
  showcase_product_ids: [],
}

type Query = URLSearchParams

function activeProducts(): Product[] {
  return demoState().products.filter((p) => p.is_active)
}

function listProducts(q: Query) {
  let items = activeProducts()
  const category = q.get('category')
  if (category) items = items.filter((p) => p.category === normalizeCategory(category))
  const sub = q.get('subcategory')
  if (sub) items = items.filter((p) => p.subcategory === sub)
  const gender = q.get('gender')
  if (gender) items = items.filter((p) => p.gender === gender || p.gender === 'unisex')
  const search = q.get('search')?.trim().toLowerCase()
  if (search) items = items.filter((p) => `${p.name} ${p.subcategory ?? ''} ${p.description ?? ''}`.toLowerCase().includes(search))
  const min = Number(q.get('minPrice'))
  if (min) items = items.filter((p) => p.price >= min)
  const max = Number(q.get('maxPrice'))
  if (max) items = items.filter((p) => p.price <= max)
  const size = q.get('size')
  if (size) items = items.filter((p) => sizeStock(p, size) > 0)
  if (q.get('featured') === 'true') items = items.filter((p) => p.is_featured)

  const sort = q.get('sort') || 'shuffle'
  const time = (p: Product) => new Date(p.created_at ?? 0).getTime()
  if (sort === 'newest') items = [...items].sort((a, b) => time(b) - time(a))
  else if (sort === 'oldest') items = [...items].sort((a, b) => time(a) - time(b))
  else if (sort === 'price_asc') items = [...items].sort((a, b) => a.price - b.price)
  else if (sort === 'price_desc') items = [...items].sort((a, b) => b.price - a.price)
  else if (sort === 'name') items = [...items].sort((a, b) => a.name.localeCompare(b.name, 'fr'))
  else items = shuffleBySeed(items, (p) => p.id, Number(q.get('seed')) || 1)

  const total = items.length
  const offset = Number(q.get('offset')) || 0
  const limit = Number(q.get('limit')) || 24
  return { items: items.slice(offset, offset + limit), total }
}

function findProduct(slug: string) {
  return activeProducts().find((p) => p.slug === slug || p.id === slug)
}

interface CheckoutBody {
  customer: { firstName: string; lastName: string; phone: string; whatsapp?: string; email?: string; city?: string; address?: string; notes?: string }
  items: { product_id: string; size: string; color?: string; quantity: number }[]
  payment_method: 'cash_on_delivery' | 'online'
  delivery_zone: DeliveryZone
}

function createOrder(body: CheckoutBody) {
  const s = demoState()
  const lines = body.items.map((i) => {
    const p = s.products.find((x) => x.id === i.product_id)
    if (!p) throw Object.assign(new Error('Article introuvable'), { status: 400 })
    if (sizeStock(p, i.size) < i.quantity) throw Object.assign(new Error(`${p.name} : plus assez de stock en ${i.size}`), { status: 409 })
    return { p, size: i.size, quantity: i.quantity }
  })
  for (const l of lines) moveStock(l.p.id, l.size, -l.quantity, 'order')
  const totals = computeOrderTotals(
    lines.map((l) => ({ unitPrice: l.p.price, quantity: l.quantity })),
    { zone: body.delivery_zone, payment: 'cash_on_delivery', delivery: DELIVERY },
  )
  const now = new Date().toISOString()
  const id = `order-${Date.now()}`
  const c = body.customer
  const order: DemoOrder = {
    id,
    preorder_number: orderNumber(),
    customer_id: `cust-${Date.now()}`,
    status: 'pending',
    total_price: totals.total,
    subtotal_price: totals.subtotal,
    deposit_amount: 0,
    deposit_percentage: 0,
    remaining_amount: totals.total,
    amount_paid: 0,
    discount_amount: 0,
    payment_method: 'cash_on_delivery',
    payment_status: 'pending',
    customer_notes: c.notes || null,
    delivery_address: c.address || null,
    delivery_city: c.city || null,
    delivery_zone: body.delivery_zone,
    delivery_fee: totals.deliveryFee,
    stock_reserved: true,
    created_at: now,
    updated_at: now,
    customers: { first_name: c.firstName, last_name: c.lastName, phone: c.phone, city: c.city ?? null },
    order_items: lines.map((l) => ({ product_id: l.p.id, product_name: l.p.name, product_price: l.p.price, size: l.size, color: l.p.colors[0] ?? null, quantity: l.quantity })),
    order_tracking: [{ id: `trk-${Date.now()}`, status: 'pending', created_at: now, notes: '' }],
    source: 'site',
  }
  addOrder(order)
  return {
    order_id: id,
    customer_id: order.customer_id,
    preorder_number: order.preorder_number,
    payment_method: 'cash_on_delivery',
    subtotal_price: totals.subtotal,
    discount_amount: 0,
    delivery_fee: totals.deliveryFee,
    total_price: totals.total,
    due_now: 0,
    due_on_delivery: totals.total,
    promo_code: null,
    email_sent: false,
  }
}

function tracking(number: string): TrackingView | null {
  const s = demoState()
  const o = s.orders.find((x) => x.preorder_number === number)
  if (!o) return null
  return {
    preorder_number: o.preorder_number,
    status: o.status,
    payment_status: o.payment_status,
    total_price: o.total_price,
    deposit_amount: 0,
    remaining_amount: o.remaining_amount,
    amount_paid: o.amount_paid ?? 0,
    payment_method: o.payment_method,
    delivery_fee: o.delivery_fee ?? 0,
    delivery_zone: o.delivery_zone ?? null,
    delivery_city: o.delivery_city ?? null,
    estimated_delivery: null,
    created_at: o.created_at,
    customer: { first_name: o.customers?.first_name, phone: o.customers?.phone ?? null },
    items: (o.order_items ?? []).map((i) => {
      const p = s.products.find((x) => x.id === i.product_id)
      return { product_name: i.product_name, product_slug: p?.slug ?? null, image: p?.product_media?.[0]?.file_path ?? null, size: i.size, color: i.color ?? null, quantity: i.quantity, product_price: i.product_price }
    }),
    timeline: (o.order_tracking ?? []).map((t) => ({ status: t.status, notes: t.notes ?? '', location: t.location ?? null, created_at: t.created_at })),
  }
}

function notFound(message = 'Introuvable'): never {
  throw Object.assign(new Error(message), { status: 404 })
}

/** Routes one API call. Throws `{ message, status }` on errors, like the real API. */
export async function demoRequest(endpoint: string, method: string, body: unknown): Promise<unknown> {
  // A short pause so loading states behave as with a real server.
  await new Promise((r) => setTimeout(r, 120))
  const [path = '', qs = ''] = endpoint.split('?')
  const q = new URLSearchParams(qs)
  let m: RegExpMatchArray | null

  if (method === 'GET') {
    if (path === '/settings' || path === '/admin/settings') return DEMO_SETTINGS
    if (path === '/catalog/products') return listProducts(q)
    if ((m = path.match(/^\/catalog\/products\/([^/]+)\/related$/))) {
      const p = findProduct(decodeURIComponent(m[1]!))
      return p ? activeProducts().filter((x) => x.id !== p.id && x.category === p.category).slice(0, 4) : []
    }
    if ((m = path.match(/^\/catalog\/products\/([^/]+)\/reviews$/))) return { summary: { count: 0, average: 0, distribution: [0, 0, 0, 0, 0] }, reviews: [] }
    if ((m = path.match(/^\/catalog\/products\/([^/]+)$/))) return findProduct(decodeURIComponent(m[1]!)) ?? notFound('Pièce introuvable')
    if (path === '/catalog/showcase' || path === '/catalog/collections' || path === '/instagram/feed') return []
    if ((m = path.match(/^\/tracking\/([^/]+)$/))) return tracking(decodeURIComponent(m[1]!)) ?? notFound('Commande introuvable')
    if (path === '/auth/me') throw Object.assign(new Error('Non connecté'), { status: 401 })
  }
  if (method === 'POST') {
    if (path === '/orders') return createOrder(body as CheckoutBody)
    if (path === '/pulse' || path === '/newsletter' || path === '/contact') return { success: true, alreadySubscribed: false }
  }
  throw new DemoUnavailable()
}
