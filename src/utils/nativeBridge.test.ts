import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildScheduledNotifications,
  formatDistanceLabel,
  hashStringToPositiveInt32,
  haversineDistanceMeters,
  parseOverpassSupermarkets,
  splitOffersByUserAndNearby,
} from './nativeBridge';
import { rankOffersForUserStores, INITIAL_STORE_OFFERS, type ShoppingItem } from './shopping';

test('INITIAL_STORE_OFFERS covers many stores beyond user added sites', () => {
  const stores = new Set(INITIAL_STORE_OFFERS.map((o) => o.store));
  assert.ok(stores.size >= 12);
  assert.ok(stores.has('Mercadona'));
  assert.ok(stores.has('Lidl'));
  assert.ok(stores.has('Carrefour'));
  assert.ok(stores.has('Hipercor'));
  assert.ok(stores.has('Primor'));
});

test('splitOffersByUserAndNearby separates added stores from other nearby supermarkets', () => {
  const ranked = rankOffersForUserStores(INITIAL_STORE_OFFERS, [], ['Mercadona']);
  const nearby = [
    {
      name: 'Carrefour Express Gran Vía',
      brand: 'Carrefour',
      distanceMeters: 280,
      distanceLabel: 'a 300 m',
      lat: 40.42,
      lon: -3.7,
    },
    {
      name: 'Lidl Fuencarral',
      brand: 'Lidl',
      distanceMeters: 950,
      distanceLabel: 'a 950 m',
      lat: 40.425,
      lon: -3.702,
    },
  ];

  const { myStoreOffers, otherNearbyOffers } = splitOffersByUserAndNearby(
    ranked,
    ['Mercadona'],
    nearby
  );

  assert.equal(myStoreOffers.length, 1);
  assert.equal(myStoreOffers[0].store, 'Mercadona');

  assert.ok(otherNearbyOffers.length >= 12);
  assert.equal(otherNearbyOffers.some((o) => o.store === 'Mercadona'), false);
  // Carrefour should appear first among nearby because 280m < 950m
  assert.equal(otherNearbyOffers[0].store, 'Carrefour');
  assert.equal(otherNearbyOffers[0].nearbyDistanceLabel, 'a 300 m');
  assert.equal(otherNearbyOffers[1].store, 'Lidl');
  assert.equal(otherNearbyOffers[1].nearbyDistanceLabel, 'a 950 m');
});

test('parseOverpassSupermarkets deduplicates closest stores and calculates readable distance', () => {
  const elements = [
    { lat: 40.417, lon: -3.704, tags: { name: 'Lidl Centro', brand: 'Lidl', shop: 'supermarket' } },
    { lat: 40.43, lon: -3.71, tags: { name: 'Lidl Centro', brand: 'Lidl', shop: 'supermarket' } },
    { center: { lat: 40.419, lon: -3.706 }, tags: { name: 'Dia', shop: 'supermarket' } },
    { lat: 40.419, lon: -3.706, tags: { shop: 'supermarket' } },
  ];
  const parsed = parseOverpassSupermarkets(elements, 40.4168, -3.7038);
  assert.equal(parsed.length, 2);
  assert.equal(parsed[0].name, 'Lidl Centro');
  assert.ok(parsed[0].distanceMeters < parsed[1].distanceMeters);
  assert.equal(formatDistanceLabel(150), 'a 150 m');
  assert.equal(formatDistanceLabel(1850), 'a 1,9 km');
  assert.ok(haversineDistanceMeters(40.4168, -3.7038, 40.417, -3.704) < 100);
});

test('buildScheduledNotifications schedules future and active alarms cleanly and skips disabled/purchased', () => {
  const now = new Date('2026-05-10T10:00:00Z').getTime();
  const sampleItems: ShoppingItem[] = [
    {
      id: 'item-future',
      name: 'Aceite',
      price: 7,
      quantity: 1,
      store: 'Mercadona',
      notes: '',
      imageSource: 'none',
      buyDate: '2026-05-15',
      reminderTiming: '1_day_before',
      selected: true,
      purchased: false,
      category: 'Despensa',
      createdAt: '2026-05-01T10:00:00Z',
    },
    {
      id: 'item-bought',
      name: 'Pan',
      price: 1,
      quantity: 1,
      store: 'Lidl',
      notes: '',
      imageSource: 'none',
      buyDate: '2026-05-15',
      reminderTiming: '1_day_before',
      selected: true,
      purchased: true,
      category: 'Panadería y Café',
      createdAt: '2026-05-01T10:00:00Z',
    },
    {
      id: 'item-none',
      name: 'Sal',
      price: 0.5,
      quantity: 1,
      store: 'Dia',
      notes: '',
      imageSource: 'none',
      buyDate: '2026-05-15',
      reminderTiming: 'none',
      selected: true,
      purchased: false,
      category: 'Despensa',
      createdAt: '2026-05-01T10:00:00Z',
    },
  ];

  assert.equal(buildScheduledNotifications(sampleItems, false, now).length, 0);

  const specs = buildScheduledNotifications(sampleItems, true, now);
  assert.equal(specs.length, 1);
  assert.equal(specs[0].itemId, 'item-future');
  assert.equal(specs[0].id, hashStringToPositiveInt32('item-future'));
  assert.ok(specs[0].scheduleAtMs > now);
  assert.match(specs[0].title, /Aceite/);
});
