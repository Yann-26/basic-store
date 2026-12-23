import type { Gender, Product, ProductCategoryId } from '@trs/shared'

/**
 * Demo catalogue: the pieces the site shows while no database is connected
 * (see `config.demo`). To use the shop's real photos, put them in
 * `public/demo/products/` under the same name (or change `photo`), and edit
 * names, prices and stock here.
 */
interface DemoPiece {
  slug: string
  name: string
  category: ProductCategoryId
  subcategory: string
  gender: Gender
  price: number
  compare_at_price?: number
  color: string
  /** Units in the shop, per size. */
  stock: Record<string, number>
  description: string
  featured?: boolean
  /** Days since it arrived (drives "Nouveautés"). */
  age: number
  photo?: string
}

const PIECES: DemoPiece[] = [
  { slug: 't-shirt-oversize-noir', name: 'T-shirt oversize noir', category: 'clothing', subcategory: 'T-shirts', gender: 'unisex', price: 7500, color: 'Noir', stock: { S: 3, M: 8, L: 6, XL: 2, XXL: 0 }, description: 'Coton épais 240 g, coupe large et épaules tombantes. Le basique qui va avec tout.', featured: true, age: 2 },
  { slug: 't-shirt-oversize-sable', name: 'T-shirt oversize sable', category: 'clothing', subcategory: 'T-shirts', gender: 'unisex', price: 7500, color: 'Sable', stock: { S: 2, M: 5, L: 4, XL: 1 }, description: 'Le même oversize en coloris sable, coton épais qui garde sa forme au lavage.', age: 2 },
  { slug: 'hoodie-basic-gris', name: 'Hoodie Basic gris chiné', category: 'clothing', subcategory: 'Sweats & Hoodies', gender: 'unisex', price: 15000, compare_at_price: 18000, color: 'Gris chiné', stock: { M: 2, L: 1, XL: 1 }, description: 'Molleton gratté, capuche doublée et poche kangourou. Pour les soirées fraîches et la clim du bureau.', featured: true, age: 5 },
  { slug: 'jogging-molleton-noir', name: 'Jogging molleton noir', category: 'clothing', subcategory: 'Pantalons', gender: 'unisex', price: 10000, color: 'Noir', stock: { S: 4, M: 6, L: 5, XL: 3 }, description: 'Taille élastique avec cordon, bas resserré. À porter avec le hoodie ou un t-shirt oversize.', age: 9 },
  { slug: 'pantalon-cargo-kaki', name: 'Pantalon cargo kaki', category: 'clothing', subcategory: 'Pantalons', gender: 'men', price: 12000, color: 'Kaki', stock: { '38': 2, '40': 5, '42': 4, '44': 1 }, description: 'Toile de coton solide, poches à rabat sur les côtés, coupe droite décontractée.', featured: true, age: 4 },
  { slug: 'jean-baggy-delave', name: 'Jean baggy délavé', category: 'clothing', subcategory: 'Jeans', gender: 'unisex', price: 14000, color: 'Bleu délavé', stock: { '36': 1, '38': 3, '40': 4, '42': 2 }, description: 'Coupe large et taille haute, denim 100 % coton délavé à la pierre.', age: 6 },
  { slug: 'short-large-olive', name: 'Short large olive', category: 'clothing', subcategory: 'Shorts', gender: 'men', price: 8000, color: 'Olive', stock: { M: 3, L: 4, XL: 2 }, description: 'Short ample au genou, toile légère pour la chaleur d’Abidjan.', age: 12 },
  { slug: 'chemise-lin-beige', name: 'Chemise en lin beige', category: 'clothing', subcategory: 'Chemises', gender: 'men', price: 11000, color: 'Beige', stock: { M: 2, L: 3, XL: 0 }, description: 'Lin respirant, manches longues à retrousser. Élégante sans avoir chaud.', age: 15 },
  { slug: 'robe-midi-noire', name: 'Robe midi noire', category: 'clothing', subcategory: 'Robes', gender: 'women', price: 12500, compare_at_price: 15000, color: 'Noir', stock: { S: 2, M: 3, L: 1 }, description: 'Col en V, taille marquée et jupe fluide. Du bureau à la sortie du soir.', featured: true, age: 3 },
  { slug: 'crop-top-cotele-rose', name: 'Crop top côtelé rose', category: 'clothing', subcategory: 'T-shirts', gender: 'women', price: 5000, color: 'Rose', stock: { S: 5, M: 4, L: 2 }, description: 'Maille côtelée stretch, coupe courte. Parfait avec le jean baggy.', age: 7 },
  { slug: 'sneakers-basses-noires', name: 'Sneakers basses noires', category: 'shoes', subcategory: 'Sneakers', gender: 'unisex', price: 22000, compare_at_price: 25000, color: 'Noir', stock: { '40': 1, '41': 3, '42': 2, '43': 2, '44': 0 }, description: 'Tige en cuir synthétique, semelle blanche cousue. Confortables toute la journée.', featured: true, age: 1 },
  { slug: 'sneakers-daim-marron', name: 'Sneakers daim marron', category: 'shoes', subcategory: 'Sneakers', gender: 'men', price: 24000, color: 'Marron', stock: { '41': 2, '42': 2, '43': 1 }, description: 'Daim souple et semelle crème, pour un look casual chic.', age: 10 },
  { slug: 'claquettes-cuir', name: 'Claquettes en cuir', category: 'shoes', subcategory: 'Sandales', gender: 'unisex', price: 9000, color: 'Marron', stock: { '40': 3, '41': 4, '42': 4, '43': 2, '44': 1 }, description: 'Deux brides en cuir, semelle confort. Du quartier à la plage d’Assinie.', age: 20 },
  { slug: 'casquette-basic', name: 'Casquette Basic', category: 'accessories', subcategory: 'Casquettes & Chapeaux', gender: 'unisex', price: 5000, color: 'Noir', stock: { TU: 12 }, description: 'Six pans en coton, réglable à l’arrière. Taille unique.', age: 8 },
  { slug: 'sac-banane-noir', name: 'Sac banane noir', category: 'bags', subcategory: 'Sacoches', gender: 'unisex', price: 6000, color: 'Noir', stock: { TU: 2 }, description: 'Nylon déperlant, deux poches zippées et sangle réglable. Téléphone, clés, cash : tout tient.', age: 11 },
  { slug: 'montre-acier-noire', name: 'Montre acier cadran noir', category: 'jewelry', subcategory: 'Montres', gender: 'men', price: 10000, color: 'Noir', stock: { TU: 4 }, description: 'Boîtier acier, cadran noir épuré, bracelet silicone.', age: 14 },
  { slug: 'chaine-maille-doree', name: 'Chaîne maille dorée', category: 'jewelry', subcategory: 'Colliers', gender: 'unisex', price: 4000, color: 'Doré', stock: { TU: 7 }, description: 'Maille cubaine finition dorée, fermoir mousqueton. 50 cm.', age: 16 },
]

const DAY = 86_400_000

export function buildCatalog(now = Date.now()): Product[] {
  return PIECES.map((p, i) => {
    const sizes = Object.keys(p.stock)
    const stock = Object.values(p.stock).reduce((a, b) => a + b, 0)
    const created = new Date(now - p.age * DAY).toISOString()
    return {
      id: `demo-${i + 1}`,
      name: p.name,
      slug: p.slug,
      description: p.description,
      price: p.price,
      compare_at_price: p.compare_at_price ?? null,
      category: p.category,
      subcategory: p.subcategory,
      gender: p.gender,
      status: stock === 0 ? 'unavailable' : 'available',
      stock,
      sizes,
      colors: [p.color],
      materials: null,
      features: [],
      tags: [],
      is_featured: !!p.featured,
      is_active: true,
      size_stock: { ...p.stock },
      low_stock_threshold: 2,
      product_media: [
        {
          id: `demo-media-${i + 1}`,
          product_id: `demo-${i + 1}`,
          file_path: p.photo ?? `/demo/products/${p.slug}.webp`,
          media_type: 'image',
          is_main: true,
          alt_text: p.name,
          sort_order: 0,
          color: null,
        },
      ],
      created_at: created,
      updated_at: created,
    }
  })
}
