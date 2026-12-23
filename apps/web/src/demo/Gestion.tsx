import { useMemo, useState, useSyncExternalStore } from 'react'
import { Link } from 'react-router-dom'
import { Helmet } from 'react-helmet-async'
import clsx from 'clsx'
import { FaWhatsapp } from 'react-icons/fa'
import { HiArrowPath, HiMinus, HiPlus } from 'react-icons/hi2'
import { formatCurrency, NEXT_ORDER_STATUS, ORDER_STATUS_LABELS, type OrderStatus, type Product } from '@trs/shared'
import { StarMark } from '../components/ui/Logo'
import { demoRevision, demoState, moveStock, resetDemo, setOrderStatus, sizeStock, subscribeDemo, type DemoOrder, type DemoSource } from './store'

/**
 * "Espace gestion" of the demo: what the shop owner sees on their phone —
 * today's sales, the orders to handle (site, WhatsApp, shop) and the stock per
 * size. Runs on the demo data, with no sign-in.
 */

/** A size is flagged when 1 piece or none is left. */
const LOW = 1
const INK = 'text-[#111]'
const MUTED = 'text-[#6B665E]'
const CARD = 'rounded-2xl border border-[#E4DED3] bg-white'

const SOURCE_LABEL: Record<DemoSource, string> = { site: 'Site', whatsapp: 'WhatsApp', boutique: 'Boutique' }
const NEXT_LABEL: Partial<Record<OrderStatus, string>> = {
  pending: 'Confirmer',
  confirmed: 'Préparer',
  preparing: 'Donner au livreur',
  out_for_delivery: 'Livrée et encaissée',
}
const STATUS_STYLE: Record<OrderStatus, string> = {
  pending: 'bg-amber-100 text-amber-800',
  confirmed: 'bg-sky-100 text-sky-800',
  preparing: 'bg-violet-100 text-violet-800',
  out_for_delivery: 'bg-blue-100 text-blue-800',
  delivered: 'bg-emerald-100 text-emerald-800',
  cancelled: 'bg-red-100 text-red-700',
  returned: 'bg-orange-100 text-orange-800',
}
const OPEN: OrderStatus[] = ['pending', 'confirmed', 'preparing', 'out_for_delivery']

function useDemo() {
  const version = useSyncExternalStore(subscribeDemo, demoRevision)
  return useMemo(() => ({ ...demoState(), version }), [version])
}

function isToday(iso: string) {
  const d = new Date(iso)
  const n = new Date()
  return d.getFullYear() === n.getFullYear() && d.getMonth() === n.getMonth() && d.getDate() === n.getDate()
}

function ago(iso: string) {
  const min = Math.max(1, Math.round((Date.now() - new Date(iso).getTime()) / 60000))
  if (min < 60) return `il y a ${min} min`
  const h = Math.round(min / 60)
  return h < 24 ? `il y a ${h} h` : `il y a ${Math.round(h / 24)} j`
}

function photo(p?: Product) {
  return p?.product_media?.[0]?.file_path ?? ''
}

function Stat({ label, value, hint, tone }: { label: string; value: string; hint?: string; tone?: 'warn' }) {
  return (
    <div className={clsx(CARD, 'p-4')}>
      <p className={clsx('text-xs', MUTED)}>{label}</p>
      <p className={clsx('mt-1 text-2xl font-semibold', tone === 'warn' ? 'text-amber-700' : INK)}>{value}</p>
      {hint && <p className={clsx('mt-0.5 text-[11px]', MUTED)}>{hint}</p>}
    </div>
  )
}

function OrderCard({ order, products }: { order: DemoOrder; products: Product[] }) {
  const next = NEXT_ORDER_STATUS[order.status]
  const phone = order.customers?.phone ?? ''
  // Example orders carry masked numbers (no link); a real test order gets its WhatsApp button.
  const reachable = /^\+?[\d\s]{8,}$/.test(phone)
  const digits = phone.replace(/\D/g, '')
  const wa = digits ? `https://wa.me/${digits.length === 10 ? `225${digits}` : digits}?text=${encodeURIComponent(`Bonjour ${order.customers?.first_name ?? ''}, c'est Basic Store pour votre commande ${order.preorder_number}.`)}` : ''
  return (
    <li className={clsx(CARD, 'p-4')}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className={clsx('text-sm font-semibold', INK)}>
            {order.customers?.first_name} {order.customers?.last_name}
          </p>
          <p className={clsx('text-xs', MUTED)}>
            {order.delivery_zone === 'pickup' ? 'Retrait en boutique' : order.delivery_city || 'Abidjan'} · {ago(order.created_at)}
          </p>
        </div>
        <div className="flex flex-col items-end gap-1">
          <span className={clsx('rounded-full px-2.5 py-0.5 text-[11px] font-medium', STATUS_STYLE[order.status])}>{ORDER_STATUS_LABELS[order.status]}</span>
          <span className={clsx('flex items-center gap-1 text-[11px]', order.source === 'whatsapp' ? 'text-emerald-700' : MUTED)}>
            {order.source === 'whatsapp' && <FaWhatsapp />} {SOURCE_LABEL[order.source]}
          </span>
        </div>
      </div>
      <ul className="mt-3 space-y-2">
        {(order.order_items ?? []).map((i, idx) => {
          const p = products.find((x) => x.id === i.product_id)
          return (
            <li key={idx} className="flex items-center gap-3">
              <img src={photo(p)} alt="" className="h-12 w-10 flex-none rounded-lg bg-[#EDE8E0] object-cover" />
              <span className={clsx('flex-1 text-sm', INK)}>
                {i.product_name}
                <span className={clsx('block text-xs', MUTED)}>
                  {i.size && i.size !== 'TU' ? `Taille ${i.size} · ` : ''}×{i.quantity}
                </span>
              </span>
              <span className={clsx('text-sm', INK)}>{formatCurrency(i.product_price * i.quantity)}</span>
            </li>
          )
        })}
      </ul>
      <div className="mt-3 flex items-center justify-between border-t border-[#EFEAE1] pt-3 text-sm">
        <span className={MUTED}>{order.payment_status === 'paid' ? 'Encaissé' : 'À encaisser à la livraison'}</span>
        <span className={clsx('font-semibold', INK)}>{formatCurrency(order.total_price)}</span>
      </div>
      {(next || reachable) && (
        <div className="mt-3 flex gap-2">
          {next && (
            <button onClick={() => setOrderStatus(order.id, next)} className="flex-1 rounded-xl bg-[#111] px-4 py-2.5 text-sm font-medium text-[#fff]">
              {NEXT_LABEL[order.status] ?? ORDER_STATUS_LABELS[next]}
            </button>
          )}
          {reachable && wa && (
            <a href={wa} target="_blank" rel="noopener noreferrer" className="flex items-center justify-center rounded-xl border border-[#E4DED3] px-3 text-emerald-700" aria-label="Écrire au client sur WhatsApp">
              <FaWhatsapp className="h-5 w-5" />
            </a>
          )}
          {next && order.status === 'pending' && (
            <button onClick={() => setOrderStatus(order.id, 'cancelled')} className={clsx('rounded-xl border border-[#E4DED3] px-3 text-xs', MUTED)}>
              Annuler
            </button>
          )}
        </div>
      )}
    </li>
  )
}

function StockRow({ product }: { product: Product }) {
  const sizes = Object.keys(product.size_stock ?? {})
  const total = sizes.reduce((s, z) => s + sizeStock(product, z), 0)
  return (
    <li className={clsx(CARD, 'p-4')}>
      <div className="flex items-center gap-3">
        <img src={photo(product)} alt="" className="h-14 w-12 flex-none rounded-lg bg-[#EDE8E0] object-cover" />
        <div className="flex-1">
          <p className={clsx('text-sm font-medium', INK)}>{product.name}</p>
          <p className={clsx('text-xs', MUTED)}>
            {formatCurrency(product.price)} · {total} en stock
          </p>
        </div>
      </div>
      <div className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-5">
        {sizes.map((size) => {
          const q = sizeStock(product, size)
          return (
            <div key={size} className={clsx('rounded-xl border px-2 py-1.5 text-center', q === 0 ? 'border-red-200 bg-red-50' : q <= LOW ? 'border-amber-200 bg-amber-50' : 'border-[#E4DED3]')}>
              <p className={clsx('text-[11px]', MUTED)}>{size === 'TU' ? 'Taille unique' : size}</p>
              <div className="mt-0.5 flex items-center justify-between">
                <button onClick={() => moveStock(product.id, size, -1, 'sale_in_store')} disabled={q === 0} className={clsx('p-1 disabled:opacity-30', MUTED)} aria-label={`Vente en boutique, ${size}`}>
                  <HiMinus className="h-3.5 w-3.5" />
                </button>
                <span className={clsx('text-sm font-semibold', q === 0 ? 'text-red-700' : q <= LOW ? 'text-amber-700' : INK)}>{q}</span>
                <button onClick={() => moveStock(product.id, size, 1, 'restock')} className={clsx('p-1', MUTED)} aria-label={`Réassort, ${size}`}>
                  <HiPlus className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          )
        })}
      </div>
    </li>
  )
}

type Tab = 'today' | 'orders' | 'stock'

export default function Gestion() {
  const { orders, products, movements } = useDemo()
  const [tab, setTab] = useState<Tab>('today')
  const [filter, setFilter] = useState<'open' | 'delivered' | 'all'>('open')
  const [onlyLow, setOnlyLow] = useState(false)

  const today = orders.filter((o) => isToday(o.created_at) && o.status !== 'cancelled')
  const sales = today.reduce((s, o) => s + o.total_price, 0)
  const open = orders.filter((o) => OPEN.includes(o.status))
  const lowSizes = products.flatMap((p) => Object.keys(p.size_stock ?? {}).filter((z) => sizeStock(p, z) <= LOW).map((z) => ({ p, z })))
  const bySource = (s: DemoSource) => today.filter((o) => o.source === s).length
  const shownOrders = orders.filter((o) => (filter === 'open' ? OPEN.includes(o.status) : filter === 'delivered' ? o.status === 'delivered' : true))
  const lowIds = new Set(lowSizes.map((l) => l.p.id))
  const shownStock = onlyLow ? products.filter((p) => lowIds.has(p.id)) : products

  return (
    <div className="min-h-screen bg-[#F4F1EA] pb-16">
      <Helmet>
        <title>Gestion | Basic Store</title>
        <meta name="robots" content="noindex" />
      </Helmet>
      <header className="sticky top-0 z-10 border-b border-[#E4DED3] bg-[#F4F1EA]/95 backdrop-blur">
        <div className="mx-auto flex max-w-3xl items-center gap-3 px-4 py-3">
          <StarMark className="h-8 w-8" />
          <div className="flex-1">
            <p className={clsx('text-sm font-semibold tracking-[0.12em]', INK)}>BASIC STORE</p>
            <p className={clsx('text-[11px]', MUTED)}>Espace gestion</p>
          </div>
          <Link to="/" className={clsx('rounded-full border border-[#D9D2C5] px-3 py-1.5 text-xs', INK)}>
            Voir la boutique
          </Link>
        </div>
        <nav className="mx-auto flex max-w-3xl gap-1 px-4 pb-3" aria-label="Sections">
          {(
            [
              ['today', "Aujourd'hui"],
              ['orders', `Commandes${open.length ? ` (${open.length})` : ''}`],
              ['stock', 'Stock'],
            ] as [Tab, string][]
          ).map(([id, label]) => (
            <button key={id} onClick={() => setTab(id)} className={clsx('flex-1 rounded-xl px-3 py-2 text-sm', tab === id ? 'bg-[#111] font-medium text-[#fff]' : clsx('bg-white', INK))}>
              {label}
            </button>
          ))}
        </nav>
      </header>

      <main className="mx-auto max-w-3xl space-y-5 px-4 pt-5">
        <p className={clsx('rounded-xl bg-[#EDE8E0] px-3 py-2 text-[11px]', MUTED)}>Démonstration avec des commandes d'exemple. Une commande passée sur la boutique apparaît ici, et le stock baisse tout seul.</p>

        {tab === 'today' && (
          <>
            <div className="grid grid-cols-2 gap-3">
              <Stat label="Ventes du jour" value={formatCurrency(sales)} hint={`${today.length} commande${today.length > 1 ? 's' : ''}`} />
              <Stat label="À traiter" value={String(open.length)} hint="à confirmer ou livrer" />
              <Stat label="Tailles presque épuisées" value={String(lowSizes.length)} hint="1 pièce ou moins" tone={lowSizes.length ? 'warn' : undefined} />
              <Stat label="Pièces en stock" value={String(products.reduce((s, p) => s + p.stock, 0))} hint={`${products.length} articles`} />
            </div>

            <section className={clsx(CARD, 'p-4')}>
              <h2 className={clsx('text-sm font-semibold', INK)}>D'où viennent les commandes aujourd'hui</h2>
              <div className="mt-3 grid grid-cols-3 gap-2 text-center">
                {(['site', 'whatsapp', 'boutique'] as DemoSource[]).map((s) => (
                  <div key={s} className="rounded-xl bg-[#F4F1EA] py-3">
                    <p className={clsx('text-xl font-semibold', INK)}>{bySource(s)}</p>
                    <p className={clsx('text-[11px]', MUTED)}>{SOURCE_LABEL[s]}</p>
                  </div>
                ))}
              </div>
            </section>

            <section>
              <div className="mb-2 flex items-center justify-between">
                <h2 className={clsx('text-sm font-semibold', INK)}>Nouvelles commandes</h2>
                <button onClick={() => setTab('orders')} className={clsx('text-xs underline', MUTED)}>
                  Tout voir
                </button>
              </div>
              <ul className="space-y-3">
                {orders.filter((o) => o.status === 'pending').slice(0, 3).map((o) => (
                  <OrderCard key={o.id} order={o} products={products} />
                ))}
                {!orders.some((o) => o.status === 'pending') && <p className={clsx('text-sm', MUTED)}>Aucune nouvelle commande.</p>}
              </ul>
            </section>

            {lowSizes.length > 0 && (
              <section className={clsx(CARD, 'p-4')}>
                <h2 className={clsx('text-sm font-semibold', INK)}>À recommander</h2>
                <ul className="mt-2 divide-y divide-[#EFEAE1]">
                  {lowSizes.slice(0, 6).map(({ p, z }) => (
                    <li key={p.id + z} className="flex items-center justify-between py-2 text-sm">
                      <span className={INK}>
                        {p.name} <span className={MUTED}>{z === 'TU' ? '' : `· ${z}`}</span>
                      </span>
                      <span className={sizeStock(p, z) === 0 ? 'text-red-700' : 'text-amber-700'}>{sizeStock(p, z) === 0 ? 'Épuisé' : `${sizeStock(p, z)} restant${sizeStock(p, z) > 1 ? 's' : ''}`}</span>
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </>
        )}

        {tab === 'orders' && (
          <>
            <div className="flex gap-2">
              {(
                [
                  ['open', 'À traiter'],
                  ['delivered', 'Livrées'],
                  ['all', 'Toutes'],
                ] as const
              ).map(([id, label]) => (
                <button key={id} onClick={() => setFilter(id)} className={clsx('rounded-full px-3 py-1.5 text-xs', filter === id ? 'bg-[#111] text-[#fff]' : clsx('border border-[#D9D2C5]', INK))}>
                  {label}
                </button>
              ))}
            </div>
            <ul className="space-y-3">
              {shownOrders.map((o) => (
                <OrderCard key={o.id} order={o} products={products} />
              ))}
              {shownOrders.length === 0 && <p className={clsx('text-sm', MUTED)}>Rien ici pour l'instant.</p>}
            </ul>
          </>
        )}

        {tab === 'stock' && (
          <>
            <div className="flex items-center justify-between">
              <p className={clsx('text-xs', MUTED)}>− vente en boutique · + réassort</p>
              <label className={clsx('flex items-center gap-2 text-xs', INK)}>
                <input type="checkbox" checked={onlyLow} onChange={(e) => setOnlyLow(e.target.checked)} />
                Presque épuisés
              </label>
            </div>
            <ul className="space-y-3">
              {shownStock.map((p) => (
                <StockRow key={p.id} product={p} />
              ))}
            </ul>
            {movements.length > 0 && (
              <section className={clsx(CARD, 'p-4')}>
                <h2 className={clsx('text-sm font-semibold', INK)}>Derniers mouvements</h2>
                <ul className="mt-2 divide-y divide-[#EFEAE1]">
                  {movements.slice(0, 8).map((m) => (
                    <li key={m.id} className="flex justify-between py-2 text-xs">
                      <span className={INK}>
                        {m.product_name} {m.size !== 'TU' ? `· ${m.size}` : ''}
                        <span className={clsx('block', MUTED)}>
                          {{ order: 'Commande en ligne', cancel: 'Annulation', restock: 'Réassort', sale_in_store: 'Vente en boutique' }[m.reason]} · {ago(m.created_at)}
                        </span>
                      </span>
                      <span className={m.delta < 0 ? 'text-red-700' : 'text-emerald-700'}>{m.delta > 0 ? `+${m.delta}` : m.delta}</span>
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </>
        )}

        <button onClick={() => window.confirm('Remettre la démo à zéro ?') && resetDemo()} className={clsx('mx-auto flex items-center gap-2 text-xs', MUTED)}>
          <HiArrowPath /> Remettre la démo à zéro
        </button>
      </main>
    </div>
  )
}
