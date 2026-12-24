export type ReminderTiming =
  | 'none'
  | 'same_day'
  | '1_day_before'
  | '2_days_before'
  | '1_week_before'
  | 'custom_hours';

export type ImageSourceType = 'none' | 'upload' | 'ai' | 'preset';

export interface ShoppingItem {
  id: string;
  name: string;
  price: number;
  quantity: number;
  packUnit?: string;
  store: string;
  notes: string;
  imageUrl?: string;
  imageSource: ImageSourceType;
  emoji?: string;
  barcode?: string;
  buyDate?: string; // YYYY-MM-DD
  reminderTiming: ReminderTiming;
  customHoursBefore?: number;
  selected: boolean;
  purchased: boolean;
  category: string;
  createdAt: string;
}

export interface StoreOffer {
  id: string;
  store: string;
  title: string;
  originalPrice: number;
  offerPrice: number;
  discountLabel: string;
  validUntil: string;
  category: string;
  barcode?: string;
  imageUrl?: string;
  notes?: string;
}

export interface RankedOffer extends StoreOffer {
  matchesUserStore: boolean;
  savingsEuro: number;
  savingsPercent: number;
}

export interface CartTotals {
  totalAll: number;
  totalSelected: number;
  selectedCount: number;
  totalCount: number;
  totalUnits: number;
  selectedUnits: number;
  byStore: Record<
    string,
    {
      total: number;
      selectedTotal: number;
      count: number;
      selectedCount: number;
    }
  >;
}

export interface DueAlertItem {
  item: ShoppingItem;
  reminderDate: Date;
  buyDateObj: Date;
  status: 'overdue' | 'due_now' | 'upcoming_soon';
  hoursUntilReminder: number;
  reminderLabel: string;
}

export interface BarcodeCatalogEntry {
  barcode: string;
  name: string;
  price: number;
  store: string;
  category: string;
  notes: string;
  imageUrl?: string;
  storePrices?: Record<string, number>;
}

export interface AiIllustrationSpec {
  title: string;
  category: string;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  motif: 'bottle' | 'bag' | 'box' | 'fruit' | 'dairy' | 'bakery' | 'clean' | 'basket';
}

export const DEFAULT_STORES = [
  'Mercadona',
  'Carrefour',
  'Lidl',
  'Aldi',
  'Dia',
  'Alcampo',
  'El Corte Inglés',
  'Eroski',
  'Consum',
  'Frutería local',
];

export const PRODUCT_CATEGORIES = [
  'Despensa',
  'Frescos y Fruta',
  'Lácteos y Bebidas',
  'Carnes y Pescado',
  'Panadería y Café',
  'Limpieza y Hogar',
  'Higiene Personal',
  'Deporte y Fitness',
  'Farmacia y Salud',
  'Mascotas',
  'Otros',
];

export const BARCODE_CATALOG: Record<string, BarcodeCatalogEntry> = {
  '8480000105011': {
    barcode: '8480000105011',
    name: 'Aceite de Oliva Virgen Extra 1L',
    price: 8.95,
    store: 'Mercadona',
    category: 'Despensa',
    notes: 'Botella cristal 1L · Cosecha nacional',
    imageUrl: '/src/assets/images/product_olive_oil_1797957211210.jpg',
    storePrices: {
      mercadona: 8.95,
      lidl: 8.29,
      aldi: 8.35,
      carrefour: 9.15,
      dia: 8.79,
      alcampo: 8.49,
      consum: 8.89,
      eroski: 8.99,
      hipercor: 9.45,
      'el corte ingles': 9.5,
    },
  },
  '8410076472113': {
    barcode: '8410076472113',
    name: 'Café en Grano Tueste Natural 500g',
    price: 5.45,
    store: 'Carrefour',
    category: 'Panadería y Café',
    notes: '100% Arábica · Ideal cafetera espresso',
    imageUrl: '/src/assets/images/product_coffee_beans_1797957211378.jpg',
    storePrices: {
      carrefour: 5.45,
      mercadona: 5.15,
      lidl: 4.89,
      aldi: 4.95,
      dia: 5.29,
      alcampo: 5.05,
      consum: 5.35,
      eroski: 5.39,
      hipercor: 5.85,
      'el corte ingles': 5.9,
    },
  },
  '8422245011902': {
    barcode: '8422245011902',
    name: 'Bebida de Avena Barista 1L',
    price: 1.65,
    store: 'Lidl',
    category: 'Lácteos y Bebidas',
    notes: 'Sin azúcares añadidos · Pack ahorro',
    imageUrl: '/src/assets/images/product_oat_milk_1797957214234.jpg',
    storePrices: {
      lidl: 1.65,
      aldi: 1.62,
      mercadona: 1.75,
      carrefour: 1.85,
      dia: 1.72,
      alcampo: 1.69,
      consum: 1.79,
      eroski: 1.82,
      hipercor: 1.99,
      'el corte ingles': 2.05,
    },
  },
  '8436012345678': {
    barcode: '8436012345678',
    name: 'Fresón de Huelva Caja 500g',
    price: 2.79,
    store: 'Aldi',
    category: 'Frescos y Fruta',
    notes: 'Temporada · Revisar madurez',
    imageUrl: '/src/assets/images/product_berries_box_1797957212451.jpg',
    storePrices: {
      aldi: 2.79,
      lidl: 2.85,
      mercadona: 2.95,
      carrefour: 3.19,
      dia: 2.89,
      alcampo: 2.75,
      consum: 2.99,
      eroski: 3.09,
      hipercor: 3.45,
      'el corte ingles': 3.5,
    },
  },
  '5449000000996': {
    barcode: '5449000000996',
    name: 'Refresco Cola Original 2L',
    price: 2.15,
    store: 'Carrefour',
    category: 'Lácteos y Bebidas',
    notes: 'Botella familiar 2 litros',
    storePrices: {
      carrefour: 2.15,
      mercadona: 2.09,
      lidl: 1.95,
      aldi: 1.95,
      dia: 2.12,
      alcampo: 1.99,
      consum: 2.18,
      eroski: 2.2,
      hipercor: 2.35,
      'el corte ingles': 2.39,
    },
  },
  '8410128010124': {
    barcode: '8410128010124',
    name: 'Leche Entera Clásica 1L (Pack 6)',
    price: 6.3,
    store: 'Mercadona',
    category: 'Lácteos y Bebidas',
    notes: '1,05 €/litro en pack',
    storePrices: {
      mercadona: 6.3,
      lidl: 5.94,
      aldi: 5.94,
      carrefour: 6.48,
      dia: 6.18,
      alcampo: 6.06,
      consum: 6.36,
      eroski: 6.42,
      hipercor: 6.9,
    },
  },
  '8480000234896': {
    barcode: '8480000234896',
    name: 'Detergente Líquido Marsella 40 lavados',
    price: 4.85,
    store: 'Mercadona',
    category: 'Limpieza y Hogar',
    notes: 'Garrafa 3 litros',
    storePrices: {
      mercadona: 4.85,
      lidl: 4.49,
      aldi: 4.55,
      carrefour: 5.15,
      dia: 4.79,
      alcampo: 4.65,
      consum: 4.95,
      eroski: 5.05,
      hipercor: 5.45,
    },
  },
  '4056489123456': {
    barcode: '4056489123456',
    name: 'Pan Integral de Masa Madre 450g',
    price: 1.89,
    store: 'Lidl',
    category: 'Panadería y Café',
    notes: 'Horneado diario',
    storePrices: {
      lidl: 1.89,
      aldi: 1.85,
      mercadona: 1.99,
      carrefour: 2.15,
      dia: 1.95,
      alcampo: 1.92,
      consum: 2.05,
      eroski: 2.1,
      hipercor: 2.39,
    },
  },
};

const STORE_PRICE_MULTIPLIERS: Array<[string, number]> = [
  ['aldi', 0.92],
  ['lidl', 0.93],
  ['alcampo', 0.95],
  ['dia', 0.97],
  ['consum', 0.99],
  ['mercadona', 1.0],
  ['spar', 1.03],
  ['carrefour', 1.04],
  ['eroski', 1.05],
  ['hipercor', 1.12],
  ['el corte ingles', 1.14],
];

function getStoreMultiplier(storeName: string): number {
  const norm = normalizeText(storeName);
  if (!norm) return 1.0;
  for (const [key, mult] of STORE_PRICE_MULTIPLIERS) {
    if (norm.includes(key)) return mult;
  }
  return 1.0;
}

function estimateBaseCategoryPrice(name: string, category: string): number {
  const lower = normalizeText(name);
  if (lower.includes('aceite')) return 7.95;
  if (lower.includes('cafe')) return 4.45;
  if (lower.includes('salmon') || lower.includes('carne') || lower.includes('ternera')) return 6.95;
  if (lower.includes('detergente')) return 4.95;
  if (lower.includes('pack 6') || lower.includes('pack x6')) return 5.4;
  if (lower.includes('leche') || lower.includes('avena') || lower.includes('pan')) return 1.45;
  switch (category) {
    case 'Carnes y Pescado':
      return 5.5;
    case 'Limpieza y Hogar':
      return 3.85;
    case 'Farmacia y Salud':
      return 7.5;
    case 'Frescos y Fruta':
      return 2.45;
    case 'Lácteos y Bebidas':
      return 1.65;
    case 'Panadería y Café':
      return 2.25;
    default:
      return 2.65;
  }
}

export function resolveProductPriceForStore(params: {
  barcode: string;
  name: string;
  category: string;
  store: string;
  basePrice?: number;
  learnedPricesByStore?: Record<string, number>;
}): { price: number; source: 'learned_store' | 'catalog_store' | 'estimated_store' } {
  const storeNorm = normalizeText(params.store);
  if (params.learnedPricesByStore && storeNorm) {
    for (const [k, v] of Object.entries(params.learnedPricesByStore)) {
      if (normalizeText(k) === storeNorm && Number.isFinite(v) && v > 0) {
        return { price: Math.round(v * 100) / 100, source: 'learned_store' };
      }
    }
  }

  const cleanCode = (params.barcode || '').replace(/\D/g, '');
  const catalog = cleanCode ? BARCODE_CATALOG[cleanCode] : undefined;
  if (catalog?.storePrices && storeNorm) {
    for (const [k, v] of Object.entries(catalog.storePrices)) {
      if (storeNorm.includes(k) || k.includes(storeNorm)) {
        return { price: Math.round(v * 100) / 100, source: 'catalog_store' };
      }
    }
  }

  const base =
    typeof params.basePrice === 'number' && params.basePrice > 0
      ? params.basePrice
      : catalog?.price && catalog.price > 0
        ? catalog.price
        : estimateBaseCategoryPrice(params.name, params.category);
  const adjusted = Math.round(base * getStoreMultiplier(params.store) * 100) / 100;
  return { price: adjusted, source: 'estimated_store' };
}

export function toCents(value: number): number {
  if (!Number.isFinite(value) || value < 0) return 0;
  return Math.round(value * 100);
}

export function fromCents(cents: number): number {
  return Math.round(cents) / 100;
}

export function formatEuro(amount: number): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  return `${safe.toFixed(2).replace('.', ',')} €`;
}

export function calculateCartTotals(items: ShoppingItem[]): CartTotals {
  let totalAllCents = 0;
  let totalSelectedCents = 0;
  let selectedCount = 0;
  let totalUnits = 0;
  let selectedUnits = 0;
  const byStoreCents: Record<
    string,
    { totalCents: number; selectedCents: number; count: number; selectedCount: number }
  > = {};

  for (const item of items) {
    const qty = Math.max(1, Math.floor(Number(item.quantity) || 1));
    const unitCents = toCents(Number(item.price) || 0);
    const lineCents = unitCents * qty;
    const storeKey = (item.store || 'Sin tienda').trim() || 'Sin tienda';

    if (!byStoreCents[storeKey]) {
      byStoreCents[storeKey] = {
        totalCents: 0,
        selectedCents: 0,
        count: 0,
        selectedCount: 0,
      };
    }

    totalAllCents += lineCents;
    totalUnits += qty;
    byStoreCents[storeKey].totalCents += lineCents;
    byStoreCents[storeKey].count += 1;

    if (item.selected) {
      totalSelectedCents += lineCents;
      selectedCount += 1;
      selectedUnits += qty;
      byStoreCents[storeKey].selectedCents += lineCents;
      byStoreCents[storeKey].selectedCount += 1;
    }
  }

  const byStore: CartTotals['byStore'] = {};
  for (const [store, data] of Object.entries(byStoreCents)) {
    byStore[store] = {
      total: fromCents(data.totalCents),
      selectedTotal: fromCents(data.selectedCents),
      count: data.count,
      selectedCount: data.selectedCount,
    };
  }

  return {
    totalAll: fromCents(totalAllCents),
    totalSelected: fromCents(totalSelectedCents),
    selectedCount,
    totalCount: items.length,
    totalUnits,
    selectedUnits,
    byStore,
  };
}

export interface StoreProductGroup {
  storeKey: string;
  store: string;
  items: ShoppingItem[];
  totalAll: number;
  totalSelected: number;
  selectedCount: number;
  totalCount: number;
  selectedUnits: number;
  totalUnits: number;
}

export function groupItemsByStore(
  items: ShoppingItem[],
  unassignedLabel = 'Sin lugar',
  registeredStores: string[] = []
): StoreProductGroup[] {
  const buckets = new Map<
    string,
    {
      store: string;
      items: ShoppingItem[];
      allCents: number;
      selectedCents: number;
      selectedCount: number;
      selectedUnits: number;
      totalUnits: number;
      isUnassigned: boolean;
    }
  >();

  for (const rawStore of registeredStores) {
    const cleanStore = (rawStore || '').trim();
    if (!cleanStore || cleanStore.toLowerCase() === unassignedLabel.toLowerCase()) {
      continue;
    }
    const storeKey = cleanStore.toLowerCase();
    if (!buckets.has(storeKey)) {
      buckets.set(storeKey, {
        store: cleanStore,
        items: [],
        allCents: 0,
        selectedCents: 0,
        selectedCount: 0,
        selectedUnits: 0,
        totalUnits: 0,
        isUnassigned: false,
      });
    }
  }

  for (const item of items) {
    const cleanStore = (item.store || '').trim();
    const isUnassigned = !cleanStore || cleanStore.toLowerCase() === unassignedLabel.toLowerCase();
    const storeKey = isUnassigned ? '__unassigned__' : cleanStore.toLowerCase();
    const displayStore = isUnassigned ? unassignedLabel : cleanStore;

    let bucket = buckets.get(storeKey);
    if (!bucket) {
      bucket = {
        store: displayStore,
        items: [],
        allCents: 0,
        selectedCents: 0,
        selectedCount: 0,
        selectedUnits: 0,
        totalUnits: 0,
        isUnassigned,
      };
      buckets.set(storeKey, bucket);
    }

    const qty = Math.max(1, Math.floor(Number(item.quantity) || 1));
    const lineCents = toCents(Number(item.price) || 0) * qty;

    bucket.items.push(item);
    bucket.allCents += lineCents;
    bucket.totalUnits += qty;
    if (item.selected) {
      bucket.selectedCents += lineCents;
      bucket.selectedCount += 1;
      bucket.selectedUnits += qty;
    }
  }

  return Array.from(buckets.entries())
    .sort(([, a], [, b]) => {
      if (a.isUnassigned !== b.isUnassigned) return a.isUnassigned ? 1 : -1;
      return a.store.localeCompare(b.store, 'es', { sensitivity: 'base' });
    })
    .map(([storeKey, bucket]) => ({
      storeKey,
      store: bucket.store,
      items: bucket.items,
      totalAll: fromCents(bucket.allCents),
      totalSelected: fromCents(bucket.selectedCents),
      selectedCount: bucket.selectedCount,
      totalCount: bucket.items.length,
      selectedUnits: bucket.selectedUnits,
      totalUnits: bucket.totalUnits,
    }));
}

export function computeReminderDate(
  buyDate: string | undefined,
  timing: ReminderTiming,
  customHoursBefore?: number
): Date | null {
  if (!buyDate || timing === 'none') return null;
  const parts = buyDate.split('-').map(Number);
  if (parts.length !== 3 || parts.some((n) => Number.isNaN(n))) return null;
  const [year, month, day] = parts;
  // Anchor shopping day at 09:00 local time
  const target = new Date(year, month - 1, day, 9, 0, 0, 0);
  if (Number.isNaN(target.getTime())) return null;

  let offsetHours = 0;
  switch (timing) {
    case 'same_day':
      offsetHours = 0;
      break;
    case '1_day_before':
      offsetHours = 24;
      break;
    case '2_days_before':
      offsetHours = 48;
      break;
    case '1_week_before':
      offsetHours = 24 * 7;
      break;
    case 'custom_hours':
      offsetHours = Math.max(1, Number(customHoursBefore) || 12);
      break;
  }

  return new Date(target.getTime() - offsetHours * 3600 * 1000);
}

export function formatReminderTimingLabel(
  timing: ReminderTiming,
  customHoursBefore?: number
): string {
  switch (timing) {
    case 'none':
      return 'Sin alerta';
    case 'same_day':
      return 'El mismo día (09:00)';
    case '1_day_before':
      return '1 día antes';
    case '2_days_before':
      return '2 días antes';
    case '1_week_before':
      return '1 semana antes';
    case 'custom_hours':
      return `${Math.max(1, customHoursBefore || 12)} horas antes`;
  }
}

export function getDueAlerts(items: ShoppingItem[], now: Date = new Date()): DueAlertItem[] {
  const alerts: DueAlertItem[] = [];
  const nowMs = now.getTime();

  for (const item of items) {
    if (item.purchased || !item.buyDate || item.reminderTiming === 'none') {
      continue;
    }
    const reminderDate = computeReminderDate(
      item.buyDate,
      item.reminderTiming,
      item.customHoursBefore
    );
    if (!reminderDate) continue;

    const [y, m, d] = item.buyDate.split('-').map(Number);
    const buyDateObj = new Date(y, m - 1, d, 23, 59, 59, 999);
    const hoursUntilReminder = (reminderDate.getTime() - nowMs) / (3600 * 1000);

    let status: DueAlertItem['status'];
    if (nowMs > buyDateObj.getTime()) {
      status = 'overdue';
    } else if (hoursUntilReminder <= 0) {
      status = 'due_now';
    } else if (hoursUntilReminder <= 72) {
      status = 'upcoming_soon';
    } else {
      continue;
    }

    alerts.push({
      item,
      reminderDate,
      buyDateObj,
      status,
      hoursUntilReminder,
      reminderLabel: formatReminderTimingLabel(item.reminderTiming, item.customHoursBefore),
    });
  }

  return alerts.sort((a, b) => a.reminderDate.getTime() - b.reminderDate.getTime());
}

export interface UpcomingPurchase {
  item: ShoppingItem;
  buyDateObj: Date;
  daysUntilBuy: number;
  urgencyLabel: string;
  reminderLabel: string;
}

export function getBasketItems(items: ShoppingItem[]): {
  toBuy: ShoppingItem[];
  purchased: ShoppingItem[];
} {
  return {
    toBuy: items.filter((item) => item.selected && !item.purchased),
    purchased: items.filter((item) => item.purchased),
  };
}

export function getUpcomingPurchases(
  items: ShoppingItem[],
  now: Date = new Date()
): UpcomingPurchase[] {
  const startOfToday = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate(),
    0,
    0,
    0,
    0
  );

  const upcoming: UpcomingPurchase[] = [];
  for (const item of items) {
    if (item.purchased || !item.buyDate) continue;
    const parts = item.buyDate.split('-').map(Number);
    if (parts.length !== 3 || parts.some((n) => Number.isNaN(n))) continue;
    const [y, m, d] = parts;
    const buyDateObj = new Date(y, m - 1, d, 0, 0, 0, 0);
    const daysUntilBuy = Math.round(
      (buyDateObj.getTime() - startOfToday.getTime()) / (24 * 3600 * 1000)
    );

    let urgencyLabel: string;
    if (daysUntilBuy < 0) {
      urgencyLabel = `Atrasada (${Math.abs(daysUntilBuy)} d)`;
    } else if (daysUntilBuy === 0) {
      urgencyLabel = 'Comprar hoy';
    } else if (daysUntilBuy === 1) {
      urgencyLabel = 'Comprar mañana';
    } else if (daysUntilBuy <= 7) {
      urgencyLabel = `En ${daysUntilBuy} días`;
    } else {
      urgencyLabel = item.buyDate;
    }

    upcoming.push({
      item,
      buyDateObj,
      daysUntilBuy,
      urgencyLabel,
      reminderLabel: formatReminderTimingLabel(
        item.reminderTiming,
        item.customHoursBefore
      ),
    });
  }

  return upcoming.sort((a, b) => a.buyDateObj.getTime() - b.buyDateObj.getTime());
}

export function rankOffersForUserStores(
  offers: StoreOffer[],
  items: ShoppingItem[],
  favoriteStores: string[] = []
): RankedOffer[] {
  const userStores = new Set(
    [
      ...items.map((item) => item.store.trim().toLowerCase()),
      ...favoriteStores.map((store) => store.trim().toLowerCase()),
    ].filter(Boolean)
  );

  const ranked: RankedOffer[] = offers.map((offer) => {
    const storeLower = offer.store.trim().toLowerCase();
    const matchesUserStore = userStores.has(storeLower);
    const origCents = toCents(offer.originalPrice);
    const offerCents = toCents(offer.offerPrice);
    const savingsCents = Math.max(0, origCents - offerCents);
    const savingsPercent =
      origCents > 0 ? Math.round((savingsCents / origCents) * 100) : 0;

    return {
      ...offer,
      matchesUserStore,
      savingsEuro: fromCents(savingsCents),
      savingsPercent,
    };
  });

  return ranked.sort((a, b) => {
    if (a.matchesUserStore !== b.matchesUserStore) {
      return a.matchesUserStore ? -1 : 1;
    }
    return b.savingsPercent - a.savingsPercent;
  });
}

export function lookupBarcodeCatalog(rawCode: string): BarcodeCatalogEntry | null {
  const clean = rawCode.replace(/\D/g, '');
  if (!clean) return null;
  if (BARCODE_CATALOG[clean]) {
    return BARCODE_CATALOG[clean];
  }
  return null;
}

export function shouldAutoGenerateAiImage(draft: {
  imageUrl?: string;
  imageSource: ImageSourceType;
}): boolean {
  if (draft.imageSource === 'upload') return false;
  if (draft.imageUrl && draft.imageSource !== 'none') return false;
  return true;
}

export const STUDIO_PRODUCT_PHOTOS = {
  olive_oil: '/src/assets/images/product_olive_oil_1797957211210.jpg',
  coffee: '/src/assets/images/product_coffee_beans_1797957211378.jpg',
  dairy: '/src/assets/images/product_oat_milk_1797957214234.jpg',
  berries: '/src/assets/images/product_berries_box_1797957212451.jpg',
  apples: '/src/assets/images/product_fresh_apples_1797967241613.jpg',
  bread: '/src/assets/images/product_artisan_bread_1797967241325.jpg',
  eggs: '/src/assets/images/product_fresh_eggs_1797967240985.jpg',
  pasta: '/src/assets/images/product_pasta_pantry_1797967242071.jpg',
  salmon: '/src/assets/images/product_fresh_salmon_1797967241249.jpg',
  laundry: '/src/assets/images/product_laundry_soap_1797967241576.jpg',
  potatoes: '/src/assets/images/product_fresh_potatoes_1798030355329.jpg',
  vegetables: '/src/assets/images/product_fresh_vegetables_1798030354058.jpg',
  bananas_citrus: '/src/assets/images/product_bananas_citrus_1798030356313.jpg',
  cheese_yogurt: '/src/assets/images/product_cheese_yogurt_1798030355681.jpg',
  water_drinks: '/src/assets/images/product_water_drinks_1798030355966.jpg',
  meat: '/src/assets/images/product_fresh_meat_1798030356154.jpg',
} as const;

function normalizeText(input: string): string {
  return (input || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

export function hasDirectStudioPhotoKeyword(name: string): boolean {
  const lower = normalizeText(name);
  const directKeywords = [
    'patata',
    'papa',
    'boniato',
    'tomate',
    'cebolla',
    'zanahoria',
    'lechuga',
    'pimiento',
    'calabacin',
    'pepino',
    'ajo',
    'manzana',
    'pera',
    'platano',
    'banana',
    'naranja',
    'mandarina',
    'limon',
    'fresa',
    'freson',
    'arandano',
    'frambuesa',
    'huevo',
    'aceite',
    'cafe',
    'pan',
    'hogaza',
    'salmon',
    'pescado',
    'merluza',
    'atun',
    'pollo',
    'carne',
    'ternera',
    'cerdo',
    'jamon',
    'leche',
    'queso',
    'yogur',
    'agua',
    'pasta',
    'espagueti',
    'macarron',
    'arroz',
    'detergente',
    'suavizante',
    'lejia',
  ];
  return directKeywords.some((kw) => lower.includes(kw));
}

export function resolveRealisticProductPhotoUrl(name: string, category: string): string {
  const lower = normalizeText(name);

  if (
    lower.includes('patata') ||
    /\bpapas?\b/.test(lower) ||
    lower.includes('boniato') ||
    lower.includes('potato')
  ) {
    return STUDIO_PRODUCT_PHOTOS.potatoes;
  }
  if (
    lower.includes('tomate') ||
    lower.includes('cebolla') ||
    lower.includes('zanahoria') ||
    lower.includes('lechuga') ||
    lower.includes('pimiento') ||
    lower.includes('pepino') ||
    lower.includes('calabacin') ||
    lower.includes('espinaca') ||
    lower.includes('brocoli') ||
    lower.includes('verdura') ||
    lower.includes('ensalada') ||
    /\bajos?\b/.test(lower)
  ) {
    return STUDIO_PRODUCT_PHOTOS.vegetables;
  }
  if (
    lower.includes('huevo') ||
    lower.includes('egg') ||
    lower.includes('tortilla')
  ) {
    return STUDIO_PRODUCT_PHOTOS.eggs;
  }
  if (
    lower.includes('aceite') ||
    lower.includes('vinagre') ||
    lower.includes('salsa') ||
    lower.includes('olive')
  ) {
    return STUDIO_PRODUCT_PHOTOS.olive_oil;
  }
  if (
    lower.includes('cafe') ||
    lower.includes('coffee') ||
    /\bte\b/.test(lower) ||
    lower.includes('cacao') ||
    lower.includes('nescafe')
  ) {
    return STUDIO_PRODUCT_PHOTOS.coffee;
  }
  if (
    lower.includes('pan') ||
    lower.includes('barra') ||
    lower.includes('hogaza') ||
    lower.includes('croissant') ||
    lower.includes('galleta') ||
    lower.includes('harina') ||
    lower.includes('bread') ||
    lower.includes('bollo')
  ) {
    return STUDIO_PRODUCT_PHOTOS.bread;
  }
  if (
    lower.includes('salmon') ||
    lower.includes('pescado') ||
    lower.includes('merluza') ||
    lower.includes('atun') ||
    lower.includes('bacalao') ||
    lower.includes('dorada') ||
    lower.includes('sardina') ||
    lower.includes('gamba')
  ) {
    return STUDIO_PRODUCT_PHOTOS.salmon;
  }
  if (
    lower.includes('pollo') ||
    lower.includes('carne') ||
    lower.includes('ternera') ||
    lower.includes('cerdo') ||
    lower.includes('jamon') ||
    lower.includes('pavo') ||
    lower.includes('lomo') ||
    lower.includes('hamburguesa') ||
    lower.includes('salchicha')
  ) {
    return STUDIO_PRODUCT_PHOTOS.meat;
  }
  if (
    lower.includes('fresa') ||
    lower.includes('freson') ||
    lower.includes('arandano') ||
    lower.includes('frambuesa') ||
    lower.includes('berry')
  ) {
    return STUDIO_PRODUCT_PHOTOS.berries;
  }
  if (
    lower.includes('platano') ||
    lower.includes('banana') ||
    lower.includes('naranja') ||
    lower.includes('mandarina') ||
    lower.includes('limon') ||
    lower.includes('kiwi') ||
    lower.includes('mango') ||
    lower.includes('melocoton')
  ) {
    return STUDIO_PRODUCT_PHOTOS.bananas_citrus;
  }
  if (
    lower.includes('manzana') ||
    lower.includes('pera') ||
    lower.includes('fruta')
  ) {
    return STUDIO_PRODUCT_PHOTOS.apples;
  }
  if (
    lower.includes('queso') ||
    lower.includes('yogur') ||
    lower.includes('mantequilla') ||
    lower.includes('nata') ||
    lower.includes('cuajada') ||
    lower.includes('kefir')
  ) {
    return STUDIO_PRODUCT_PHOTOS.cheese_yogurt;
  }
  if (
    lower.includes('agua') ||
    lower.includes('zumo') ||
    lower.includes('refresco') ||
    lower.includes('cola') ||
    lower.includes('cerveza') ||
    lower.includes('vino') ||
    lower.includes('botella')
  ) {
    return STUDIO_PRODUCT_PHOTOS.water_drinks;
  }
  if (
    lower.includes('leche') ||
    lower.includes('avena') ||
    lower.includes('bebida') ||
    lower.includes('milk')
  ) {
    return STUDIO_PRODUCT_PHOTOS.dairy;
  }
  if (
    lower.includes('detergente') ||
    lower.includes('suavizante') ||
    lower.includes('lejia') ||
    lower.includes('limpia') ||
    lower.includes('jabon') ||
    lower.includes('champu') ||
    lower.includes('gel') ||
    lower.includes('papel')
  ) {
    return STUDIO_PRODUCT_PHOTOS.laundry;
  }
  if (
    lower.includes('pasta') ||
    lower.includes('espagueti') ||
    lower.includes('macarron') ||
    lower.includes('arroz') ||
    lower.includes('lenteja') ||
    lower.includes('garbanzo') ||
    lower.includes('alubia')
  ) {
    return STUDIO_PRODUCT_PHOTOS.pasta;
  }

  switch (category) {
    case 'Frescos y Fruta':
      return STUDIO_PRODUCT_PHOTOS.vegetables;
    case 'Lácteos y Bebidas':
      return STUDIO_PRODUCT_PHOTOS.dairy;
    case 'Carnes y Pescado':
      return STUDIO_PRODUCT_PHOTOS.meat;
    case 'Panadería y Café':
      return STUDIO_PRODUCT_PHOTOS.bread;
    case 'Limpieza y Hogar':
    case 'Higiene Personal':
      return STUDIO_PRODUCT_PHOTOS.laundry;
    default:
      return STUDIO_PRODUCT_PHOTOS.pasta;
  }
}

export const DEFAULT_PACK_OPTIONS = [
  'Unidad',
  'Pack x4',
  'Pack x6',
  'Pack x12',
  'Media docena (6)',
  'Docena (12)',
  'Bolsa / Malla',
  'Caja',
  'Por Kg',
] as const;

export function suggestPackOptionsForProduct(name: string): string[] {
  const lower = normalizeText(name);
  if (!lower.trim()) {
    return ['Unidad', 'Pack', 'Caja', 'Bolsa / Malla', 'Por Kg'];
  }
  if (lower.includes('huevo')) {
    return ['Docena (12)', 'Media docena (6)', 'Pack x24', 'Caja', 'Unidad'];
  }
  if (
    lower.includes('patata') ||
    lower.includes('cebolla') ||
    lower.includes('naranja') ||
    lower.includes('mandarina') ||
    lower.includes('manzana') ||
    lower.includes('pera') ||
    lower.includes('limon') ||
    lower.includes('ajo') ||
    lower.includes('tomate') ||
    lower.includes('platano')
  ) {
    return ['Bolsa / Malla', 'Por Kg', 'Pack', 'Caja', 'Unidad'];
  }
  if (
    lower.includes('leche') ||
    lower.includes('agua') ||
    lower.includes('cerveza') ||
    lower.includes('refresco') ||
    lower.includes('cola') ||
    lower.includes('zumo') ||
    lower.includes('batido')
  ) {
    return ['Pack x6', 'Caja x6', 'Pack x12', 'Pack x24', 'Unidad'];
  }
  if (
    lower.includes('yogur') ||
    lower.includes('actimel') ||
    lower.includes('danone') ||
    lower.includes('natilla') ||
    lower.includes('flan')
  ) {
    return ['Pack x4', 'Pack x6', 'Pack x8', 'Pack x12', 'Unidad'];
  }
  if (
    lower.includes('atun') ||
    lower.includes('sardina') ||
    lower.includes('conserva') ||
    lower.includes('papel') ||
    lower.includes('servilleta') ||
    lower.includes('panal')
  ) {
    return ['Pack x3', 'Pack x6', 'Pack x12', 'Bolsa / Malla', 'Unidad'];
  }
  if (
    lower.includes('carne') ||
    lower.includes('pollo') ||
    lower.includes('filete') ||
    lower.includes('salmon') ||
    lower.includes('pescado') ||
    lower.includes('fruta') ||
    lower.includes('verdura')
  ) {
    return ['Por Kg', 'Bandeja / Pack', 'Bolsa / Malla', 'Unidad'];
  }
  return ['Unidad', 'Pack', 'Caja', 'Bolsa / Malla', 'Por Kg'];
}

export function formatStoreShareText(
  storeName: string,
  items: ShoppingItem[]
): string {
  const activeItems = items.filter((item) => item.selected);
  const targetItems = activeItems.length > 0 ? activeItems : items;
  if (targetItems.length === 0) {
    return `${storeName}: lista vacía.`;
  }
  const totals = calculateCartTotals(targetItems);
  const lines = targetItems.map((item) => {
    const lineTotal = formatEuro(item.price * item.quantity);
    const qtyLabel = item.quantity > 1 ? ` x${item.quantity}` : '';
    const packLabel = item.packUnit && item.packUnit !== 'Unidad' ? ` (${item.packUnit})` : '';
    return `• ${item.name}${packLabel}${qtyLabel} — ${lineTotal}`;
  });
  return `${storeName} (${formatEuro(totals.totalAll)}):\n${lines.join('\n')}`;
}

export interface BulkQuickEntry {
  name: string;
  quantity: number;
}

export function parseBulkQuickEntries(rawInput: string): BulkQuickEntry[] {
  return (rawInput || '')
    .split(/[,;\n]+/)
    .map((chunk) => chunk.trim())
    .filter(Boolean)
    .map((chunk) => {
      const leadingQty = chunk.match(/^(\d+)\s*(?:x\s*)?(.+)$/i);
      if (leadingQty) {
        const qty = Math.max(1, Math.min(99, parseInt(leadingQty[1], 10) || 1));
        const cleanName = leadingQty[2].trim();
        if (cleanName) return { name: cleanName, quantity: qty };
      }
      const trailingQty = chunk.match(/^(.+?)\s*x\s*(\d+)$/i);
      if (trailingQty) {
        const qty = Math.max(1, Math.min(99, parseInt(trailingQty[2], 10) || 1));
        const cleanName = trailingQty[1].trim();
        if (cleanName) return { name: cleanName, quantity: qty };
      }
      return { name: chunk, quantity: 1 };
    })
    .filter((entry) => Boolean(entry.name));
}

export function sortShoppingItems(
  items: ShoppingItem[],
  order: 'added' | 'name' | 'price'
): ShoppingItem[] {
  if (order === 'added') return items;
  return [...items].sort((a, b) => {
    if (order === 'name') {
      return a.name.localeCompare(b.name, 'es', { sensitivity: 'base' });
    }
    return b.price * b.quantity - a.price * a.quantity;
  });
}

export function guessProductIllustrationSpec(
  name: string,
  category: string
): AiIllustrationSpec {
  const lower = `${name} ${category}`.toLowerCase();
  let motif: AiIllustrationSpec['motif'] = 'box';
  let primaryColor = '#0D9488';
  let secondaryColor = '#CCFBF1';

  if (lower.includes('aceite') || lower.includes('agua') || lower.includes('zumo') || lower.includes('vino') || lower.includes('botella') || lower.includes('refresco')) {
    motif = 'bottle';
    primaryColor = '#0D9488';
    secondaryColor = '#CCFBF1';
  } else if (lower.includes('leche') || lower.includes('avena') || lower.includes('yogur') || lower.includes('queso') || lower.includes('lácteo')) {
    motif = 'dairy';
    primaryColor = '#0284C7';
    secondaryColor = '#E0F2FE';
  } else if (lower.includes('fruta') || lower.includes('fresón') || lower.includes('manzana') || lower.includes('tomate') || lower.includes('plátano') || lower.includes('verdura') || lower.includes('fresco')) {
    motif = 'fruit';
    primaryColor = '#059669';
    secondaryColor = '#D1FAE5';
  } else if (lower.includes('pan') || lower.includes('café') || lower.includes('bollo') || lower.includes('galleta')) {
    motif = 'bakery';
    primaryColor = '#B45309';
    secondaryColor = '#FEF3C7';
  } else if (lower.includes('detergente') || lower.includes('limpia') || lower.includes('jabón') || lower.includes('lejía') || lower.includes('higiene')) {
    motif = 'clean';
    primaryColor = '#0369A1';
    secondaryColor = '#E0F2FE';
  } else if (lower.includes('arroz') || lower.includes('pasta') || lower.includes('harina') || lower.includes('legumbre')) {
    motif = 'bag';
    primaryColor = '#0F766E';
    secondaryColor = '#CCFBF1';
  }

  return {
    title: name || 'Producto',
    category: category || 'Despensa',
    primaryColor,
    secondaryColor,
    accentColor: '#0F172A',
    motif,
  };
}

function escapeXml(unsafe: string): string {
  return unsafe
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function renderAiIllustrationDataUrl(spec: AiIllustrationSpec): string {
  const safeTitle = escapeXml((spec.title || 'Producto').slice(0, 24));
  const safeCat = escapeXml((spec.category || 'Compra').slice(0, 20));
  const p = /^#[0-9a-fA-F]{6}$/.test(spec.primaryColor) ? spec.primaryColor : '#0D9488';
  const s = /^#[0-9a-fA-F]{6}$/.test(spec.secondaryColor) ? spec.secondaryColor : '#CCFBF1';
  const a = /^#[0-9a-fA-F]{6}$/.test(spec.accentColor) ? spec.accentColor : '#0F172A';

  let shapeSvg = '';
  switch (spec.motif) {
    case 'bottle':
      shapeSvg = `<rect x="132" y="54" width="36" height="22" rx="4" fill="${a}"/><path d="M126 76 h48 l12 36 v104 a14 14 0 0 1 -14 14 h-48 a14 14 0 0 1 -14 -14 V112 z" fill="${p}"/><rect x="122" y="124" width="56" height="58" rx="6" fill="#FFFFFF" opacity="0.92"/><rect x="130" y="140" width="40" height="6" rx="3" fill="${a}" opacity="0.7"/><rect x="136" y="154" width="28" height="4" rx="2" fill="${p}" opacity="0.6"/>`;
      break;
    case 'dairy':
      shapeSvg = `<path d="M114 96 L150 64 L186 96 V222 a10 10 0 0 1 -10 10 H124 a10 10 0 0 1 -10 -10 z" fill="${p}"/><path d="M114 96 L150 64 L150 232 H124 a10 10 0 0 1 -10 -10 z" fill="#FFFFFF" opacity="0.16"/><rect x="142" y="52" width="16" height="12" rx="3" fill="${a}"/><rect x="124" y="126" width="52" height="64" rx="8" fill="#FFFFFF" opacity="0.92"/><circle cx="150" cy="154" r="14" fill="${s}"/>`;
      break;
    case 'fruit':
      shapeSvg = `<circle cx="150" cy="154" r="54" fill="${p}"/><ellipse cx="132" cy="134" rx="14" ry="8" transform="rotate(-25 132 134)" fill="#FFFFFF" opacity="0.28"/><path d="M148 100 C148 80 168 72 180 80 C172 96 158 102 148 100 z" fill="#16A34A"/><rect x="146" y="82" width="8" height="22" rx="4" fill="${a}"/>`;
      break;
    case 'bag':
      shapeSvg = `<path d="M110 92 h80 l10 128 a12 12 0 0 1 -12 12 H112 a12 12 0 0 1 -12 -12 z" fill="${p}"/><path d="M130 92 C130 66 170 66 170 92" fill="none" stroke="${a}" stroke-width="8" stroke-linecap="round"/><rect x="120" y="128" width="60" height="54" rx="8" fill="#FFFFFF" opacity="0.92"/><rect x="132" y="144" width="36" height="6" rx="3" fill="${a}" opacity="0.75"/>`;
      break;
    case 'bakery':
      shapeSvg = `<ellipse cx="150" cy="160" rx="68" ry="42" fill="${p}"/><path d="M112 144 q18 -14 36 0 M144 140 q18 -14 36 0" stroke="#FFFFFF" stroke-width="5" stroke-linecap="round" fill="none" opacity="0.65"/><circle cx="150" cy="96" r="14" fill="${a}" opacity="0.14"/>`;
      break;
    case 'clean':
      shapeSvg = `<path d="M124 72 h42 l12 22 h-18 v18 l22 28 v84 a12 12 0 0 1 -12 12 h-48 a12 12 0 0 1 -12 -12 v-84 l14 -28 z" fill="${p}"/><rect x="122" y="144" width="52" height="52" rx="8" fill="#FFFFFF" opacity="0.9"/><circle cx="192" cy="84" r="8" fill="${s}"/><circle cx="208" cy="104" r="5" fill="${a}" opacity="0.35"/>`;
      break;
    default:
      shapeSvg = `<rect x="104" y="88" width="92" height="134" rx="14" fill="${p}"/><rect x="116" y="114" width="68" height="66" rx="8" fill="#FFFFFF" opacity="0.92"/><circle cx="150" cy="147" r="16" fill="${s}"/>`;
  }

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 280" width="300" height="280">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${s}"/>
      <stop offset="100%" stop-color="#F8FAFC"/>
    </linearGradient>
  </defs>
  <rect width="300" height="280" rx="20" fill="url(#bg)"/>
  <circle cx="248" cy="48" r="36" fill="${p}" opacity="0.12"/>
  <circle cx="48" cy="232" r="44" fill="${p}" opacity="0.10"/>
  ${shapeSvg}
  <text x="150" y="256" text-anchor="middle" font-family="system-ui, -apple-system, sans-serif" font-size="13" font-weight="700" fill="${a}">${safeTitle}</text>
  <text x="150" y="34" text-anchor="middle" font-family="system-ui, -apple-system, sans-serif" font-size="11" font-weight="600" fill="${p}" letter-spacing="0.8">${safeCat.toUpperCase()}</text>
</svg>`;

  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

export function createSeedItems(): ShoppingItem[] {
  return [];
}

export const INITIAL_STORE_OFFERS: StoreOffer[] = [
  {
    id: 'offer-1',
    store: 'Mercadona',
    title: 'Aceite de Oliva Virgen Extra 1L · 2ª unidad -30%',
    originalPrice: 8.95,
    offerPrice: 7.45,
    discountLabel: '-17% en pack',
    validUntil: 'Hasta el domingo',
    category: 'Despensa',
    barcode: '8480000105011',
    imageUrl: '/src/assets/images/product_olive_oil_1797957211210.jpg',
    notes: 'Promoción semanal de despensa en Mercadona',
  },
  {
    id: 'offer-2',
    store: 'Carrefour',
    title: 'Café en Grano Especialidad 500g · 3x2 Club',
    originalPrice: 5.45,
    offerPrice: 3.63,
    discountLabel: '-33% unidad',
    validUntil: 'Folleto quincenal',
    category: 'Panadería y Café',
    barcode: '8410076472113',
    imageUrl: '/src/assets/images/product_coffee_beans_1797957211378.jpg',
    notes: 'Acumula cheque ahorro Carrefour',
  },
  {
    id: 'offer-3',
    store: 'Lidl',
    title: 'Bebida de Avena Barista 1L · Súper Sábado',
    originalPrice: 1.65,
    offerPrice: 1.19,
    discountLabel: '-28%',
    validUntil: 'Solo este fin de semana',
    category: 'Lácteos y Bebidas',
    barcode: '8422245011902',
    imageUrl: '/src/assets/images/product_oat_milk_1797957214234.jpg',
    notes: 'Con cupón Lidl Plus activado',
  },
  {
    id: 'offer-4',
    store: 'Aldi',
    title: 'Fresón Nacional Caja 500g · Frescura del día',
    originalPrice: 3.19,
    offerPrice: 2.29,
    discountLabel: '-28%',
    validUntil: 'Hasta agotar existencias',
    category: 'Frescos y Fruta',
    barcode: '8436012345678',
    imageUrl: '/src/assets/images/product_berries_box_1797957212451.jpg',
    notes: 'Origen Huelva categoría Extra',
  },
  {
    id: 'offer-5',
    store: 'Dia',
    title: 'Detergente Líquido Concentrado 45 lavados',
    originalPrice: 5.99,
    offerPrice: 3.99,
    discountLabel: '-33%',
    validUntil: 'Folleto Club Dia',
    category: 'Limpieza y Hogar',
    imageUrl: STUDIO_PRODUCT_PHOTOS.laundry,
    notes: 'Descuento directo con tarjeta Club Dia',
  },
  {
    id: 'offer-6',
    store: 'Alcampo',
    title: 'Pack 6 Leche Semidesnatada 1L',
    originalPrice: 6.4,
    offerPrice: 5.1,
    discountLabel: '-20%',
    validUntil: 'Semana del ahorro',
    category: 'Lácteos y Bebidas',
    imageUrl: STUDIO_PRODUCT_PHOTOS.dairy,
    notes: '0,85 € el litro comprando el pack',
  },
  {
    id: 'offer-7',
    store: 'Consum',
    title: 'Patatas Lavadas Malla 3kg · Origen Nacional',
    originalPrice: 4.35,
    offerPrice: 2.99,
    discountLabel: '-31%',
    validUntil: 'Oferta fresca de hoy',
    category: 'Frescos y Fruta',
    imageUrl: STUDIO_PRODUCT_PHOTOS.potatoes,
    notes: 'Malla ahorro para cocer o freír',
  },
  {
    id: 'offer-8',
    store: 'Eroski',
    title: 'Huevos Camperos Docena (12 uds.)',
    originalPrice: 3.15,
    offerPrice: 2.39,
    discountLabel: '-24%',
    validUntil: 'Promoción semanal Eroski',
    category: 'Despensa',
    imageUrl: STUDIO_PRODUCT_PHOTOS.eggs,
    notes: 'Gallinas criadas en libertad · Pack 12',
  },
  {
    id: 'offer-9',
    store: 'Hipercor',
    title: 'Lomos de Salmón Fresco Noruego 400g',
    originalPrice: 9.8,
    offerPrice: 7.25,
    discountLabel: '-26%',
    validUntil: 'Fin de semana frescos',
    category: 'Carnes y Pescado',
    imageUrl: STUDIO_PRODUCT_PHOTOS.salmon,
    notes: 'Envasado al vacío · Pescadería Hipercor',
  },
  {
    id: 'offer-10',
    store: 'Spar',
    title: 'Pan Artesano Masa Madre Hogaza 500g',
    originalPrice: 2.15,
    offerPrice: 1.55,
    discountLabel: '-28%',
    validUntil: 'Horneado hoy',
    category: 'Panadería y Café',
    imageUrl: STUDIO_PRODUCT_PHOTOS.bread,
    notes: 'Recién hecho en tu Spar cercano',
  },
  {
    id: 'offer-11',
    store: 'El Corte Inglés',
    title: 'Pack Queso Curado + Yogures Artesanos',
    originalPrice: 6.95,
    offerPrice: 4.95,
    discountLabel: '-29%',
    validUntil: 'Supermercado ECI',
    category: 'Lácteos y Bebidas',
    imageUrl: STUDIO_PRODUCT_PHOTOS.cheese_yogurt,
    notes: '2ª unidad al 50% en lácteos seleccionados',
  },
  {
    id: 'offer-12',
    store: 'Frutería local',
    title: 'Pack Fruta y Verdura de Temporada 4kg',
    originalPrice: 8.5,
    offerPrice: 5.9,
    discountLabel: '-31%',
    validUntil: 'Cosecha de proximidad',
    category: 'Frescos y Fruta',
    imageUrl: STUDIO_PRODUCT_PHOTOS.vegetables,
    notes: 'Plátano, manzana, tomate y calabacín fresco',
  },
  {
    id: 'offer-13',
    store: 'Primor',
    title: 'Gel Familiar + Champú Hidratante Pack 2x750ml',
    originalPrice: 6.8,
    offerPrice: 4.49,
    discountLabel: '-34%',
    validUntil: 'Semana higiene',
    category: 'Higiene Personal',
    imageUrl: STUDIO_PRODUCT_PHOTOS.laundry,
    notes: 'Oferta perfumería e higiene diaria',
  },
  {
    id: 'offer-14',
    store: 'Farmacia',
    title: 'Agua Termal + Cuidado Diario Sensible',
    originalPrice: 11.9,
    offerPrice: 8.95,
    discountLabel: '-25%',
    validUntil: 'Promoción farmacia cercana',
    category: 'Farmacia y Salud',
    imageUrl: STUDIO_PRODUCT_PHOTOS.water_drinks,
    notes: 'Disponible en farmacias adheridas',
  },
];
