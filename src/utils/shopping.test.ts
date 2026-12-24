import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateCartTotals,
  computeReminderDate,
  createSeedItems,
  formatEuro,
  getBasketItems,
  getDueAlerts,
  getUpcomingPurchases,
  groupItemsByStore,
  guessProductIllustrationSpec,
  lookupBarcodeCatalog,
  rankOffersForUserStores,
  renderAiIllustrationDataUrl,
  resolveRealisticProductPhotoUrl,
  shouldAutoGenerateAiImage,
  STUDIO_PRODUCT_PHOTOS,
  type ShoppingItem,
  type StoreOffer,
} from './shopping';

const sampleItems: ShoppingItem[] = [
  {
    id: '1',
    name: 'Aceite',
    price: 8.95,
    quantity: 2,
    store: 'Mercadona',
    notes: '',
    imageSource: 'none',
    buyDate: '2026-12-23',
    reminderTiming: '1_day_before',
    selected: true,
    purchased: false,
    category: 'Despensa',
    createdAt: '2026-12-22T08:00:00Z',
  },
  {
    id: '2',
    name: 'Leche',
    price: 1.05,
    quantity: 3,
    store: 'Lidl',
    notes: '',
    imageSource: 'none',
    buyDate: '2026-12-24',
    reminderTiming: 'same_day',
    selected: false,
    purchased: false,
    category: 'Lácteos y Bebidas',
    createdAt: '2026-12-22T08:00:00Z',
  },
];

test('calculateCartTotals calculates exact cent totals for selected and all items', () => {
  const totals = calculateCartTotals(sampleItems);
  // 8.95 * 2 = 17.90, 1.05 * 3 = 3.15, sum = 21.05
  assert.equal(totals.totalSelected, 17.9);
  assert.equal(totals.totalAll, 21.05);
  assert.equal(totals.selectedCount, 1);
  assert.equal(totals.totalCount, 2);
  assert.equal(totals.selectedUnits, 2);
  assert.equal(totals.totalUnits, 5);
  assert.equal(totals.byStore['Mercadona'].selectedTotal, 17.9);
  assert.equal(totals.byStore['Lidl'].selectedTotal, 0);
  assert.equal(totals.byStore['Lidl'].total, 3.15);
});

test('formatEuro renders Spanish comma decimals with Euro symbol', () => {
  assert.equal(formatEuro(17.9), '17,90 €');
  assert.equal(formatEuro(0), '0,00 €');
});

test('computeReminderDate calculates 1 day before and custom hours accurately', () => {
  const oneDay = computeReminderDate('2026-12-25', '1_day_before');
  assert.ok(oneDay);
  assert.equal(oneDay.getFullYear(), 2026);
  assert.equal(oneDay.getMonth(), 11);
  assert.equal(oneDay.getDate(), 24);
  assert.equal(oneDay.getHours(), 9);

  const custom = computeReminderDate('2026-12-25', 'custom_hours', 3);
  assert.ok(custom);
  assert.equal(custom.getDate(), 25);
  assert.equal(custom.getHours(), 6);
});

test('getDueAlerts detects due reminders and excludes purchased items', () => {
  const now = new Date(2026, 11, 22, 10, 0, 0); // Dec 22, 2026 10:00
  const alerts = getDueAlerts(sampleItems, now);
  // Item 1 buyDate is 2026-12-23, 1 day before = Dec 22 09:00 -> already due!
  // Item 2 buyDate is 2026-12-24, same day = Dec 24 09:00 -> 47h away -> upcoming_soon
  assert.equal(alerts.length, 2);
  assert.equal(alerts[0].item.id, '1');
  assert.equal(alerts[0].status, 'due_now');
  assert.equal(alerts[1].item.id, '2');
  assert.equal(alerts[1].status, 'upcoming_soon');
});

test('rankOffersForUserStores prioritizes stores where user shops', () => {
  const offers: StoreOffer[] = [
    {
      id: 'o1',
      store: 'Alcampo',
      title: 'Oferta Alcampo',
      originalPrice: 10,
      offerPrice: 5,
      discountLabel: '-50%',
      validUntil: 'Hoy',
      category: 'Otros',
    },
    {
      id: 'o2',
      store: 'Mercadona',
      title: 'Oferta Mercadona',
      originalPrice: 10,
      offerPrice: 8,
      discountLabel: '-20%',
      validUntil: 'Hoy',
      category: 'Despensa',
    },
  ];
  const ranked = rankOffersForUserStores(offers, sampleItems, []);
  assert.equal(ranked[0].store, 'Mercadona');
  assert.equal(ranked[0].matchesUserStore, true);
  assert.equal(ranked[0].savingsPercent, 20);
  assert.equal(ranked[1].matchesUserStore, false);
});

test('lookupBarcodeCatalog resolves known Spanish EAN barcodes', () => {
  const found = lookupBarcodeCatalog('8480000105011');
  assert.ok(found);
  assert.equal(found.store, 'Mercadona');
  assert.equal(found.price, 8.95);
  assert.equal(lookupBarcodeCatalog('0000000000000'), null);
});

test('renderAiIllustrationDataUrl encodes SVG safely as data URL', () => {
  const url = renderAiIllustrationDataUrl({
    title: 'Café <Especial>',
    category: 'Desayuno',
    primaryColor: '#0D9488',
    secondaryColor: '#CCFBF1',
    accentColor: '#0F172A',
    motif: 'bag',
  });
  assert.ok(url.startsWith('data:image/svg+xml;charset=utf-8,'));
  assert.ok(!url.includes('<script'));
});

test('getBasketItems separates active selected items to buy from purchased items', () => {
  const list: ShoppingItem[] = [
    ...sampleItems,
    { ...sampleItems[0], id: '3', name: 'Pan', selected: true, purchased: true },
  ];
  const { toBuy, purchased } = getBasketItems(list);
  assert.equal(toBuy.length, 1);
  assert.equal(toBuy[0].id, '1');
  assert.equal(purchased.length, 1);
  assert.equal(purchased[0].id, '3');
});

test('getUpcomingPurchases sorts scheduled purchases chronologically with urgency labels', () => {
  const now = new Date(2026, 11, 22, 10, 0, 0); // 2026-12-22
  const upcoming = getUpcomingPurchases(sampleItems, now);
  assert.equal(upcoming.length, 2);
  assert.equal(upcoming[0].item.id, '1'); // 2026-12-23 -> Comprar mañana
  assert.equal(upcoming[0].daysUntilBuy, 1);
  assert.equal(upcoming[0].urgencyLabel, 'Comprar mañana');
  assert.equal(upcoming[1].item.id, '2'); // 2026-12-24 -> En 2 días
  assert.equal(upcoming[1].urgencyLabel, 'En 2 días');
});

test('shouldAutoGenerateAiImage returns true only when shopper has not imported an image', () => {
  assert.equal(shouldAutoGenerateAiImage({ imageSource: 'none' }), true);
  assert.equal(
    shouldAutoGenerateAiImage({ imageUrl: 'data:image/jpeg;base64,abc', imageSource: 'upload' }),
    false
  );
  assert.equal(
    shouldAutoGenerateAiImage({ imageUrl: undefined, imageSource: 'upload' }),
    false
  );
  assert.equal(
    shouldAutoGenerateAiImage({ imageUrl: '/src/assets/images/x.jpg', imageSource: 'preset' }),
    false
  );
  assert.equal(
    shouldAutoGenerateAiImage({ imageUrl: 'data:image/svg+xml;charset=utf-8,abc', imageSource: 'ai' }),
    false
  );
});

test('guessProductIllustrationSpec maps Spanish grocery names to coherent motifs', () => {
  assert.equal(guessProductIllustrationSpec('Leche entera', 'Lácteos y Bebidas').motif, 'dairy');
  assert.equal(guessProductIllustrationSpec('Manzanas', 'Frescos y Fruta').motif, 'fruit');
  assert.equal(guessProductIllustrationSpec('Detergente', 'Limpieza y Hogar').motif, 'clean');
});

test('groupItemsByStore groups products cleanly by store without mixing places', () => {
  const mixed: ShoppingItem[] = [
    { ...sampleItems[0], id: 'm1', name: 'Tomate', price: 2, quantity: 1, store: 'Mercadona' },
    { ...sampleItems[1], id: 'a1', name: 'Pan', price: 1.5, quantity: 2, store: 'Alcampo', selected: true },
    { ...sampleItems[0], id: 'm2', name: 'Queso', price: 3.5, quantity: 1, store: 'mercadona' },
    { ...sampleItems[0], id: 'u1', name: 'Pilas', price: 4, quantity: 1, store: '' },
  ];

  const groups = groupItemsByStore(mixed, 'Sin lugar');
  assert.equal(groups.length, 3);
  assert.equal(groups[0].store, 'Alcampo');
  assert.deepEqual(groups[0].items.map((i) => i.id), ['a1']);
  assert.equal(groups[0].totalSelected, 3);

  assert.equal(groups[1].store, 'Mercadona');
  assert.deepEqual(groups[1].items.map((i) => i.id), ['m1', 'm2']);
  assert.equal(groups[1].totalAll, 5.5);

  assert.equal(groups[2].store, 'Sin lugar');
  assert.deepEqual(groups[2].items.map((i) => i.id), ['u1']);
});

test('createSeedItems starts completely empty with no pre-loaded products or stores', () => {
  assert.deepEqual(createSeedItems(), []);
});

test('groupItemsByStore keeps registered empty stores ready and merges matching items case-insensitively', () => {
  const groups = groupItemsByStore(
    [{ ...sampleItems[0], id: 'm1', name: 'Aceite', price: 8.95, quantity: 1, store: 'mercadona' }],
    'Sin lugar',
    ['Mercadona', 'Frutería']
  );

  assert.equal(groups.length, 2);
  assert.equal(groups[0].store, 'Frutería');
  assert.equal(groups[0].totalCount, 0);
  assert.equal(groups[0].totalAll, 0);

  assert.equal(groups[1].store, 'Mercadona');
  assert.equal(groups[1].totalCount, 1);
  assert.equal(groups[1].items[0].name, 'Aceite');
});

test('resolveRealisticProductPhotoUrl maps products to realistic local studio JPG photos without mixing potatoes and apples', () => {
  assert.equal(resolveRealisticProductPhotoUrl('Patatas', 'Despensa'), STUDIO_PRODUCT_PHOTOS.potatoes);
  assert.notEqual(resolveRealisticProductPhotoUrl('Patatas', 'Despensa'), STUDIO_PRODUCT_PHOTOS.apples);
  assert.equal(resolveRealisticProductPhotoUrl('Tomates maduros', 'Frescos y Fruta'), STUDIO_PRODUCT_PHOTOS.vegetables);
  assert.equal(resolveRealisticProductPhotoUrl('Plátanos de Canarias', 'Frescos y Fruta'), STUDIO_PRODUCT_PHOTOS.bananas_citrus);
  assert.equal(resolveRealisticProductPhotoUrl('Manzanas rojas', 'Frescos y Fruta'), STUDIO_PRODUCT_PHOTOS.apples);
  assert.equal(resolveRealisticProductPhotoUrl('Queso curado', 'Lácteos y Bebidas'), STUDIO_PRODUCT_PHOTOS.cheese_yogurt);
  assert.equal(resolveRealisticProductPhotoUrl('Agua mineral', 'Lácteos y Bebidas'), STUDIO_PRODUCT_PHOTOS.water_drinks);
  assert.equal(resolveRealisticProductPhotoUrl('Pechuga de pollo', 'Carnes y Pescado'), STUDIO_PRODUCT_PHOTOS.meat);
  assert.equal(resolveRealisticProductPhotoUrl('Leche entera', 'Lácteos y Bebidas'), STUDIO_PRODUCT_PHOTOS.dairy);
  assert.equal(resolveRealisticProductPhotoUrl('Pan de masa madre', 'Panadería y Café'), STUDIO_PRODUCT_PHOTOS.bread);
  assert.equal(resolveRealisticProductPhotoUrl('Salmón fresco', 'Carnes y Pescado'), STUDIO_PRODUCT_PHOTOS.salmon);
  assert.equal(resolveRealisticProductPhotoUrl('Detergente líquido', 'Limpieza y Hogar'), STUDIO_PRODUCT_PHOTOS.laundry);
});

test('formatStoreShareText formats an independent store list cleanly', async () => {
  const { formatStoreShareText } = await import('./shopping');
  const text = formatStoreShareText('Mercadona', [
    {
      id: '1',
      name: 'Patatas',
      price: 2.4,
      quantity: 1,
      store: 'Mercadona',
      notes: '',
      imageSource: 'none',
      reminderTiming: 'none',
      selected: true,
      purchased: false,
      category: 'Despensa',
      createdAt: '2026-01-01',
    },
  ]);
  assert.match(text, /Mercadona \(2,40 €\)/);
  assert.match(text, /Patatas — 2,40 €/);
});

test('parseBulkQuickEntries splits comma-separated products and leading/trailing quantities', async () => {
  const { parseBulkQuickEntries } = await import('./shopping');
  const parsed = parseBulkQuickEntries('2 leche entera, pan de molde, patatas x3');
  assert.deepEqual(parsed, [
    { name: 'leche entera', quantity: 2 },
    { name: 'pan de molde', quantity: 1 },
    { name: 'patatas', quantity: 3 },
  ]);
  assert.deepEqual(parseBulkQuickEntries('   '), []);
});

test('sortShoppingItems orders by name or total price without mutating original array', async () => {
  const { sortShoppingItems } = await import('./shopping');
  const byName = sortShoppingItems(sampleItems, 'name');
  assert.deepEqual(byName.map((i) => i.name), ['Aceite', 'Leche']);
  const byPrice = sortShoppingItems(sampleItems, 'price');
  assert.deepEqual(byPrice.map((i) => i.name), ['Aceite', 'Leche']);
  const asAdded = sortShoppingItems([sampleItems[1], sampleItems[0]], 'added');
  assert.deepEqual(asAdded.map((i) => i.name), ['Leche', 'Aceite']);
});

test('resolveProductEmoji matches food, household, fitness, and native user emojis cleanly', async () => {
  const { resolveProductEmoji, extractExplicitEmoji, stripLeadingEmoji } = await import('./emojis');

  // Fitness & sport
  assert.equal(resolveProductEmoji('Pesas de 5kg', 'Deporte y Fitness'), '🏋️');
  assert.equal(resolveProductEmoji('Gomas elásticas', 'Deporte y Fitness'), '🪢');
  assert.equal(resolveProductEmoji('Esterilla yoga'), '🧘');

  // Household & hardware
  assert.equal(resolveProductEmoji('Papel higiénico'), '🧻');
  assert.equal(resolveProductEmoji('Detergente líquido'), '🧺');
  assert.equal(resolveProductEmoji('Bombilla LED'), '💡');
  assert.equal(resolveProductEmoji('Destornillador'), '🔧');
  assert.equal(resolveProductEmoji('Pilas AA'), '🔋');

  // Groceries (including user complaint: patatas must NOT look like apples)
  assert.equal(resolveProductEmoji('Patatas'), '🥔');
  assert.equal(resolveProductEmoji('Manzanas'), '🍎');
  assert.equal(resolveProductEmoji('Ibuprofeno 600mg'), '💊');

  // Direct normal Unicode emoji compatibility
  assert.equal(extractExplicitEmoji('🏋️ Mancuernas 10kg'), '🏋️');
  assert.equal(resolveProductEmoji('🔥 Oferta sartén'), '🔥');
  assert.equal(stripLeadingEmoji('🔥 Oferta sartén'), 'Oferta sartén');
});

test('suggestPackOptionsForProduct offers contextual group/pack options for eggs, potatoes, and milk', async () => {
  const { suggestPackOptionsForProduct, INITIAL_STORE_OFFERS, formatStoreShareText } = await import(
    './shopping'
  );

  const eggOptions = suggestPackOptionsForProduct('Huevos camperos');
  assert.ok(eggOptions.includes('Docena (12)'));
  assert.ok(eggOptions.includes('Media docena (6)'));

  const potatoOptions = suggestPackOptionsForProduct('Patatas');
  assert.ok(potatoOptions.includes('Bolsa / Malla'));
  assert.ok(potatoOptions.includes('Por Kg'));

  const milkOptions = suggestPackOptionsForProduct('Leche entera');
  assert.ok(milkOptions.includes('Pack x6'));

  const distinctStores = new Set(INITIAL_STORE_OFFERS.map((o) => o.store));
  assert.ok(distinctStores.size >= 6);

  const shareWithPack = formatStoreShareText('Mercadona', [
    {
      ...sampleItems[0],
      name: 'Huevos',
      packUnit: 'Docena (12)',
      price: 2.5,
      quantity: 1,
    },
  ]);
  assert.match(shareWithPack, /Huevos \(Docena \(12\)\)/);
});
test('resolveProductPriceForStore adapts catalog prices by store and prioritizes learned store overrides', async () => {
  const { resolveProductPriceForStore } = await import('./shopping');

  const mercadonaPrice = resolveProductPriceForStore({
    barcode: '8480000105011',
    name: 'Aceite de Oliva Virgen Extra 1L',
    category: 'Despensa',
    store: 'Mercadona',
  });
  assert.equal(mercadonaPrice.price, 8.95);
  assert.equal(mercadonaPrice.source, 'catalog_store');

  const lidlPrice = resolveProductPriceForStore({
    barcode: '8480000105011',
    name: 'Aceite de Oliva Virgen Extra 1L',
    category: 'Despensa',
    store: 'Lidl',
  });
  assert.equal(lidlPrice.price, 8.29);
  assert.equal(lidlPrice.source, 'catalog_store');

  const learnedOverride = resolveProductPriceForStore({
    barcode: '8480000105011',
    name: 'Aceite de Oliva Virgen Extra 1L',
    category: 'Despensa',
    store: 'Lidl',
    learnedPricesByStore: { lidl: 7.5 },
  });
  assert.equal(learnedOverride.price, 7.5);
  assert.equal(learnedOverride.source, 'learned_store');

  const estimatedOther = resolveProductPriceForStore({
    barcode: '9999999999999',
    name: 'Leche fresca',
    category: 'Lácteos y Bebidas',
    store: 'Aldi',
    basePrice: 2.0,
  });
  assert.equal(estimatedOther.source, 'estimated_store');
  assert.equal(estimatedOther.price, 1.84);
});
