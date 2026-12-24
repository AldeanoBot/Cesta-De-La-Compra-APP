import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Settings,
  ShoppingBag,
  ShoppingBasket,
  Tag,
  WifiOff,
} from 'lucide-react';
import { BarcodeScannerModal, type ScannedProductResult } from './components/BarcodeScannerModal';
import { BasketView } from './components/BasketView';
import { OffersView } from './components/OffersView';
import { OnboardingTutorial, type OnboardingMode } from './components/OnboardingTutorial';
import { PermissionsGateModal } from './components/PermissionsGateModal';
import { ProductFormModal } from './components/ProductFormModal';
import { SettingsView } from './components/SettingsView';
import { ShoppingListView } from './components/ShoppingListView';
import { useOnlineStatus } from './hooks/usePWAInstall';
import {
  APPEARANCE_STORAGE_KEY,
  applyAppearancePreferences,
  loadAppearancePreferences,
  type AppearancePreferences,
} from './utils/appearance';
import { resolveProductEmoji } from './utils/emojis';
import { getMessages, type LanguageCode } from './utils/i18n';
import {
  hasCompletedPermissionsGate,
  markPermissionsGateCompleted,
  sendImmediateNotificationCrossPlatform,
  syncBackgroundNotifications,
} from './utils/nativeBridge';
import {
  createSeedItems,
  getBasketItems,
  getDueAlerts,
  INITIAL_STORE_OFFERS,
  parseBulkQuickEntries,
  resolveRealisticProductPhotoUrl,
  type ReminderTiming,
  type ShoppingItem,
  type StoreOffer,
} from './utils/shopping';

type ActiveTab = 'list' | 'basket' | 'offers' | 'settings';

const STORAGE_KEYS = {
  items: 'micesta_items_v2',
  favoriteStores: 'micesta_fav_stores_v2',
  learnedBarcodes: 'micesta_learned_barcodes_v1',
  extraOffers: 'micesta_ai_offers_v1',
  notificationsEnabled: 'micesta_notif_enabled_v1',
  defaultReminderTiming: 'micesta_default_reminder_v1',
  language: 'micesta_lang_v1',
  onboardingDone: 'micesta_onboarding_done_v1',
};

function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export default function App() {
  const isOnline = useOnlineStatus();
  const [activeTab, setActiveTab] = useState<ActiveTab>('list');

  const [items, setItems] = useState<ShoppingItem[]>(() =>
    readStorage<ShoppingItem[]>(STORAGE_KEYS.items, createSeedItems())
  );
  const [favoriteStores, setFavoriteStores] = useState<string[]>(() =>
    readStorage<string[]>(STORAGE_KEYS.favoriteStores, [])
  );
  const [learnedBarcodes, setLearnedBarcodes] = useState<Record<string, ScannedProductResult>>(() =>
    readStorage<Record<string, ScannedProductResult>>(STORAGE_KEYS.learnedBarcodes, {})
  );
  const [extraOffers, setExtraOffers] = useState<StoreOffer[]>(() =>
    readStorage<StoreOffer[]>(STORAGE_KEYS.extraOffers, [])
  );
  const [notificationsEnabled, setNotificationsEnabled] = useState<boolean>(() =>
    readStorage<boolean>(STORAGE_KEYS.notificationsEnabled, true)
  );
  const [defaultReminderTiming, setDefaultReminderTiming] = useState<ReminderTiming>(() =>
    readStorage<ReminderTiming>(STORAGE_KEYS.defaultReminderTiming, '1_day_before')
  );
  const [language, setLanguage] = useState<LanguageCode>(() =>
    readStorage<LanguageCode>(STORAGE_KEYS.language, 'es')
  );
  const [permissionsGateOpen, setPermissionsGateOpen] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('autostart') === '1') return false;
    }
    return !hasCompletedPermissionsGate();
  });
  const [onboardingDone, setOnboardingDone] = useState<boolean>(() =>
    readStorage<boolean>(STORAGE_KEYS.onboardingDone, false)
  );
  const [onboardingMode, setOnboardingMode] = useState<OnboardingMode>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('autostart') === '1') return 'closed';
    }
    return readStorage<boolean>(STORAGE_KEYS.onboardingDone, false) ? 'closed' : 'language';
  });

  const [isProductModalOpen, setIsProductModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<ShoppingItem | null>(null);
  const [prefilledScan, setPrefilledScan] = useState<ScannedProductResult | null>(null);
  const [modalDefaultStore, setModalDefaultStore] = useState<string | undefined>(undefined);
  const [scannerDefaultStore, setScannerDefaultStore] = useState<string | undefined>(undefined);
  const [isScannerOpen, setIsScannerOpen] = useState(false);
  const [toastMsg, setToastMsg] = useState('');
  const [lastDeletedBatches, setLastDeletedBatches] = useState<ShoppingItem[][]>([]);
  const [appearance, setAppearance] = useState<AppearancePreferences>(() => {
    const initial = loadAppearancePreferences();
    applyAppearancePreferences(initial);
    return initial;
  });

  const messages = useMemo(() => getMessages(language), [language]);

  // Persist to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.items, JSON.stringify(items));
    } catch {
      // Ignore quota errors gracefully
    }
  }, [items]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.favoriteStores, JSON.stringify(favoriteStores));
    } catch {
      // Ignore
    }
  }, [favoriteStores]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.learnedBarcodes, JSON.stringify(learnedBarcodes));
    } catch {
      // Ignore
    }
  }, [learnedBarcodes]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.extraOffers, JSON.stringify(extraOffers));
    } catch {
      // Ignore
    }
  }, [extraOffers]);

  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEYS.notificationsEnabled,
        JSON.stringify(notificationsEnabled)
      );
    } catch {
      // Ignore
    }
  }, [notificationsEnabled]);

  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEYS.defaultReminderTiming,
        JSON.stringify(defaultReminderTiming)
      );
    } catch {
      // Ignore
    }
  }, [defaultReminderTiming]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.language, JSON.stringify(language));
    } catch {
      // Ignore
    }
    if (typeof document !== 'undefined') {
      document.documentElement.lang = language;
    }
  }, [language]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.onboardingDone, JSON.stringify(onboardingDone));
    } catch {
      // Ignore
    }
  }, [onboardingDone]);

  useEffect(() => {
    applyAppearancePreferences(appearance);
    try {
      localStorage.setItem(APPEARANCE_STORAGE_KEY, JSON.stringify(appearance));
    } catch {
      // Ignore
    }
  }, [appearance]);

  const handleCompleteOnboarding = useCallback(() => {
    setOnboardingDone(true);
    setOnboardingMode('closed');
  }, []);

  const handleEnsureListVisible = useCallback(() => {
    setActiveTab('list');
  }, []);

  useEffect(() => {
    if (!toastMsg) return;
    const t = window.setTimeout(() => setToastMsg(''), 3000);
    return () => window.clearTimeout(t);
  }, [toastMsg]);

  const dueAlerts = useMemo(() => getDueAlerts(items), [items]);
  const basketItems = useMemo(() => getBasketItems(items), [items]);
  const allOffers = useMemo(() => [...extraOffers, ...INITIAL_STORE_OFFERS], [extraOffers]);

  // Sync OS-level scheduled LocalNotifications so alerts fire even with the app completely closed
  useEffect(() => {
    void syncBackgroundNotifications(items, notificationsEnabled);
  }, [items, notificationsEnabled]);

  useEffect(() => {
    if (
      notificationsEnabled &&
      dueAlerts.some((a) => a.status === 'due_now')
    ) {
      const notifiedKey = `micesta_notified_${new Date().toISOString().slice(0, 10)}`;
      if (!sessionStorage.getItem(notifiedKey)) {
        sessionStorage.setItem(notifiedKey, '1');
        const first = dueAlerts.find((a) => a.status === 'due_now');
        if (first) {
          void sendImmediateNotificationCrossPlatform(
            `Recordatorio de compra: ${first.item.name}`,
            `Para comprar en ${first.item.store} (${first.item.buyDate}).`
          );
        }
      }
    }
  }, [dueAlerts, notificationsEnabled]);

  const userStores = useMemo(
    () =>
      Array.from(
        new Set(
          [...favoriteStores, ...items.map((i) => i.store)]
            .map((s) => s.trim())
            .filter(
              (s) => Boolean(s) && s.toLowerCase() !== messages.list.unassignedStore.toLowerCase()
            )
        )
      ),
    [items, favoriteStores, messages.list.unassignedStore]
  );

  const registerStoreIfNeeded = useCallback(
    (storeName: string) => {
      const clean = storeName.trim();
      if (!clean || clean.toLowerCase() === messages.list.unassignedStore.toLowerCase()) {
        return;
      }
      setFavoriteStores((prev) =>
        prev.some((s) => s.toLowerCase() === clean.toLowerCase()) ? prev : [...prev, clean]
      );
    },
    [messages.list.unassignedStore]
  );

  const handleAddStore = (storeName: string) => {
    const clean = storeName.trim();
    if (!clean) return;
    setFavoriteStores((prev) =>
      prev.some((s) => s.toLowerCase() === clean.toLowerCase()) ? prev : [...prev, clean]
    );
    setToastMsg(`"${clean}" añadido a tus sitios de compra.`);
  };

  const handleRemoveEmptyStore = (storeName: string) => {
    setFavoriteStores((prev) =>
      prev.filter((s) => s.toLowerCase() !== storeName.toLowerCase())
    );
    setToastMsg(`Sitio "${storeName}" eliminado.`);
  };

  const handleQuickAdd = (
    rawInput: string,
    price: number,
    store: string,
    packUnit?: string
  ) => {
    const resolvedStore = store.trim();
    if (!resolvedStore || resolvedStore.toLowerCase() === messages.list.unassignedStore.toLowerCase()) {
      return;
    }
    const entries = parseBulkQuickEntries(rawInput);
    if (entries.length === 0) return;

    registerStoreIfNeeded(resolvedStore);
    const createdItems: ShoppingItem[] = entries.map((entry, idx) => ({
      id: `item-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
      name: entry.name,
      price: entries.length === 1 ? price : 0,
      quantity: entry.quantity,
      packUnit: packUnit && packUnit !== 'Unidad' ? packUnit : undefined,
      store: resolvedStore,
      notes: '',
      imageUrl: undefined,
      imageSource: 'none',
      emoji: resolveProductEmoji(entry.name, 'Despensa'),
      reminderTiming: 'none',
      selected: true,
      purchased: false,
      category: 'Despensa',
      createdAt: new Date().toISOString(),
    }));

    setItems((prev) => [...createdItems, ...prev]);
    setToastMsg(
      createdItems.length === 1
        ? `"${createdItems[0].name}" añadido en ${resolvedStore}.`
        : `${createdItems.length} productos añadidos en ${resolvedStore}.`
    );
  };

  const handleSaveItem = (
    itemData: Omit<ShoppingItem, 'id' | 'createdAt'>,
    existingId?: string
  ) => {
    registerStoreIfNeeded(itemData.store);
    if (itemData.barcode) {
      setLearnedBarcodes((prev) => {
        const existing = prev[itemData.barcode!];
        const nextPricesByStore = { ...(existing?.pricesByStore || {}) };
        if (itemData.store.trim() && itemData.price > 0) {
          nextPricesByStore[itemData.store.trim().toLowerCase()] = itemData.price;
        }
        return {
          ...prev,
          [itemData.barcode!]: {
            barcode: itemData.barcode!,
            name: itemData.name,
            price: itemData.price,
            store: itemData.store,
            category: itemData.category,
            notes: itemData.notes,
            imageUrl: itemData.imageUrl,
            pricesByStore: nextPricesByStore,
          },
        };
      });
    }

    const hasRealPhoto =
      Boolean(itemData.imageUrl) &&
      (itemData.imageSource === 'upload' || itemData.imageSource === 'preset');

    const resolvedItemData: Omit<ShoppingItem, 'id' | 'createdAt'> = {
      ...itemData,
      imageUrl: hasRealPhoto ? itemData.imageUrl : undefined,
      imageSource: hasRealPhoto ? itemData.imageSource : 'none',
      emoji: itemData.emoji || resolveProductEmoji(itemData.name, itemData.category),
    };

    if (existingId) {
      setItems((prev) =>
        prev.map((item) => (item.id === existingId ? { ...item, ...resolvedItemData } : item))
      );
      setToastMsg(`"${itemData.name}" actualizado.`);
    } else {
      const created: ShoppingItem = {
        ...resolvedItemData,
        id: `item-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        createdAt: new Date().toISOString(),
      };
      setItems((prev) => [created, ...prev]);
      setToastMsg(`"${itemData.name}" añadido en ${itemData.store}.`);
    }
    setEditingItem(null);
    setPrefilledScan(null);
    setModalDefaultStore(undefined);
  };

  const handleImportItemImage = (id: string, dataUrl: string) => {
    setItems((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, imageUrl: dataUrl, imageSource: 'upload' } : item
      )
    );
    setToastMsg('Foto subida correctamente.');
  };

  const handleToggleStoreSelected = (storeKey: string, selected: boolean) => {
    setItems((prev) =>
      prev.map((item) => {
        const cleanStore = (item.store || '').trim();
        const isUnassigned =
          !cleanStore || cleanStore.toLowerCase() === messages.list.unassignedStore.toLowerCase();
        const itemKey = isUnassigned ? '__unassigned__' : cleanStore.toLowerCase();
        return itemKey === storeKey ? { ...item, selected } : item;
      })
    );
  };

  const handleApplyScannedProduct = (scanned: ScannedProductResult) => {
    const locked = modalDefaultStore || scanned.store || scannerDefaultStore;
    if (!locked) return;

    // When opened inside ProductFormModal, populate the open form fields
    if (isProductModalOpen) {
      setPrefilledScan({
        ...scanned,
        store: locked,
      });
      return;
    }

    // When opened via "Añadir mediante escaneo" inside a store and name is resolved, add directly!
    if (scanned.name.trim()) {
      handleSaveItem({
        name: scanned.name.trim(),
        price: Number.isFinite(scanned.price) && scanned.price >= 0 ? scanned.price : 0,
        quantity: 1,
        packUnit: scanned.packUnit,
        store: locked,
        notes: scanned.notes || '',
        barcode: scanned.barcode,
        imageUrl: scanned.imageUrl,
        imageSource: scanned.imageUrl ? 'preset' : 'none',
        emoji: resolveProductEmoji(scanned.name, scanned.category || 'Despensa'),
        reminderTiming: 'none',
        selected: true,
        purchased: false,
        category: scanned.category || 'Despensa',
      });
      return;
    }

    setPrefilledScan({
      ...scanned,
      store: locked,
    });
    setEditingItem(null);
    setModalDefaultStore(locked);
    setIsProductModalOpen(true);
  };

  const handleAddOfferToCart = (offer: StoreOffer) => {
    registerStoreIfNeeded(offer.store);
    const newItem: ShoppingItem = {
      id: `item-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: offer.title,
      price: offer.offerPrice,
      quantity: 1,
      store: offer.store,
      notes: offer.notes || `Oferta: ${offer.discountLabel} (${offer.validUntil})`,
      imageUrl: offer.imageUrl || resolveRealisticProductPhotoUrl(offer.title, offer.category),
      imageSource: offer.imageUrl ? 'preset' : 'none',
      emoji: resolveProductEmoji(offer.title, offer.category),
      barcode: offer.barcode,
      reminderTiming: 'none',
      selected: true,
      purchased: false,
      category: offer.category || 'Despensa',
      createdAt: new Date().toISOString(),
    };
    setItems((prev) => [newItem, ...prev]);
    setToastMsg(`Oferta de ${offer.store} añadida a tu lista.`);
  };

  const navItems: Array<{ id: ActiveTab; label: string; badge?: number }> = [
    { id: 'list', label: messages.nav.list, badge: userStores.length },
    { id: 'basket', label: messages.nav.basket, badge: basketItems.toBuy.length },
    { id: 'offers', label: messages.nav.offers },
    { id: 'settings', label: messages.nav.settings },
  ];

  const lockedStoreForModal = modalDefaultStore || editingItem?.store || scannerDefaultStore;

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F8FA] dark:bg-[#0E1015] text-slate-900 dark:text-slate-100">
      {/* Top Bar: Classic Quoty Clean 3-Zone Header */}
      <header className="sticky top-0 z-30 h-14 md:h-16 bg-white/95 dark:bg-[#171A21]/95 backdrop-blur-md border-b border-slate-200 dark:border-slate-800">
        <div className="max-w-6xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-6">
          {/* Zone 1: Brand mark & wordmark */}
          <a
            href="#lista"
            onClick={(e) => {
              e.preventDefault();
              setActiveTab('list');
            }}
            className="flex items-center gap-2.5 text-xl font-bold tracking-tight text-slate-900 dark:text-white font-display whitespace-nowrap shrink-0"
          >
            <span className="w-8 h-8 rounded-xl bg-emerald-900 text-white flex items-center justify-center shrink-0">
              <ShoppingBasket className="w-4 h-4" />
            </span>
            <span>MiCesta</span>
          </a>

          {/* Zone 2: Desktop single-line nav links */}
          <nav className="hidden md:flex items-center gap-7" aria-label="Navegación principal">
            {navItems.map((tab) => (
              <button
                key={tab.id}
                type="button"
                data-tour={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`min-h-[40px] px-1 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 border-b-2 ${
                  activeTab === tab.id
                    ? 'border-emerald-900 text-emerald-900 dark:border-emerald-400 dark:text-emerald-400'
                    : 'border-transparent text-slate-500 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {tab.label}
                {tab.badge !== undefined && tab.badge > 0 ? ` (${tab.badge})` : ''}
              </button>
            ))}
          </nav>

          {/* Zone 3: Contextual Basket Shortcut (products are added strictly inside a chosen store) */}
          <div className="shrink-0">
            <button
              type="button"
              data-testid="header-basket-btn"
              onClick={() => setActiveTab('basket')}
              className="min-h-[40px] px-3.5 rounded-xl bg-emerald-900 hover:bg-emerald-950 text-white text-xs sm:text-sm font-semibold flex items-center gap-2 transition-colors whitespace-nowrap shrink-0"
            >
              <ShoppingBag className="w-4 h-4" />
              <span>
                {messages.nav.basket} ({basketItems.toBuy.length})
              </span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 pt-6 pb-24 md:pb-12">
        {activeTab === 'list' && (
          <ShoppingListView
            items={items}
            userStores={userStores}
            messages={messages}
            onAddStore={handleAddStore}
            onRemoveEmptyStore={handleRemoveEmptyStore}
            onQuickAdd={handleQuickAdd}
            onOpenNewModal={(defaultStore) => {
              if (!defaultStore) return;
              setEditingItem(null);
              setPrefilledScan(null);
              setModalDefaultStore(defaultStore);
              setIsProductModalOpen(true);
            }}
            onOpenScanner={(defaultStore) => {
              setScannerDefaultStore(defaultStore);
              setIsScannerOpen(true);
            }}
            onEditItem={(item) => {
              setEditingItem(item);
              setPrefilledScan(null);
              setModalDefaultStore(item.store);
              setIsProductModalOpen(true);
            }}
            onDeleteItem={(id) => {
              const target = items.find((item) => item.id === id);
              if (target) {
                setLastDeletedBatches((prev) => [[target], ...prev].slice(0, 10));
              }
              setItems((prev) => prev.filter((item) => item.id !== id));
              setToastMsg('Producto eliminado de la lista.');
            }}
            onToggleSelected={(id) => {
              setItems((prev) =>
                prev.map((item) =>
                  item.id === id ? { ...item, selected: !item.selected } : item
                )
              );
            }}
            onTogglePurchased={(id) => {
              setItems((prev) =>
                prev.map((item) =>
                  item.id === id ? { ...item, purchased: !item.purchased } : item
                )
              );
            }}
            onClearPurchased={(storeKey) => {
              const removed = items.filter((item) => {
                if (!item.purchased) return false;
                const cleanStore = (item.store || '').trim();
                const isUnassigned =
                  !cleanStore ||
                  cleanStore.toLowerCase() === messages.list.unassignedStore.toLowerCase();
                const itemKey = isUnassigned ? '__unassigned__' : cleanStore.toLowerCase();
                return itemKey === storeKey;
              });
              if (removed.length === 0) return;
              const removedIds = new Set(removed.map((r) => r.id));
              setLastDeletedBatches((prev) => [removed, ...prev].slice(0, 10));
              setItems((prev) => prev.filter((item) => !removedIds.has(item.id)));
              setToastMsg(`${removed.length} comprados eliminados.`);
            }}
            onToggleStoreSelected={handleToggleStoreSelected}
            onUpdateQuantity={(id, delta) => {
              setItems((prev) =>
                prev.map((item) =>
                  item.id === id
                    ? { ...item, quantity: Math.max(1, item.quantity + delta) }
                    : item
                )
              );
            }}
            onImportItemImage={handleImportItemImage}
            onNotify={(msg) => setToastMsg(msg)}
            sortOrder={appearance.sort}
            onChangeSortOrder={(sort) => setAppearance((prev) => ({ ...prev, sort }))}
            canUndoDelete={lastDeletedBatches.length > 0}
            onUndoDelete={() => {
              const [latestBatch, ...rest] = lastDeletedBatches;
              if (!latestBatch || latestBatch.length === 0) return;
              setItems((prev) => [...latestBatch, ...prev]);
              setLastDeletedBatches(rest);
              setToastMsg(
                latestBatch.length === 1
                  ? `"${latestBatch[0].name}" restaurado.`
                  : `${latestBatch.length} productos restaurados.`
              );
            }}
          />
        )}

        {activeTab === 'basket' && (
          <BasketView
            items={items}
            messages={messages}
            onToggleSelected={(id) => {
              setItems((prev) =>
                prev.map((item) =>
                  item.id === id ? { ...item, selected: !item.selected } : item
                )
              );
            }}
            onTogglePurchased={(id) => {
              setItems((prev) =>
                prev.map((item) =>
                  item.id === id ? { ...item, purchased: !item.purchased } : item
                )
              );
              setToastMsg('Estado de compra actualizado.');
            }}
            onUpdateQuantity={(id, delta) => {
              setItems((prev) =>
                prev.map((item) =>
                  item.id === id
                    ? { ...item, quantity: Math.max(1, item.quantity + delta) }
                    : item
                )
              );
            }}
            onEditItem={(item) => {
              setEditingItem(item);
              setPrefilledScan(null);
              setModalDefaultStore(item.store);
              setIsProductModalOpen(true);
            }}
          />
        )}

        {activeTab === 'offers' && (
          <OffersView
            items={items}
            offers={allOffers}
            favoriteStores={favoriteStores}
            messages={messages}
            onToggleFavoriteStore={(storeName) => {
              setFavoriteStores((prev) => {
                const exists = prev.some((s) => s.toLowerCase() === storeName.toLowerCase());
                return exists
                  ? prev.filter((s) => s.toLowerCase() !== storeName.toLowerCase())
                  : [...prev, storeName];
              });
            }}
            onAddOfferToCart={handleAddOfferToCart}
            onAppendAiOffers={(newOffers) => {
              setExtraOffers((prev) => {
                const incomingMap = new Map(
                  newOffers.map((o) => [`${o.store.toLowerCase()}::${o.title.toLowerCase()}`, o])
                );
                const updatedExisting = prev.map((existing) => {
                  const k = `${existing.store.toLowerCase()}::${existing.title.toLowerCase()}`;
                  return incomingMap.get(k) || existing;
                });
                const existingKeys = new Set(
                  updatedExisting.map((o) => `${o.store.toLowerCase()}::${o.title.toLowerCase()}`)
                );
                const fresh = newOffers.filter(
                  (o) => !existingKeys.has(`${o.store.toLowerCase()}::${o.title.toLowerCase()}`)
                );
                return [...fresh, ...updatedExisting].slice(0, 36);
              });
            }}
          />
        )}

        {activeTab === 'settings' && (
          <SettingsView
            language={language}
            onChangeLanguage={(code) => setLanguage(code)}
            onReplayTutorial={() => {
              setActiveTab('list');
              setOnboardingMode('tutorial');
            }}
            onOpenPermissionsModal={() => setPermissionsGateOpen(true)}
            notificationsEnabled={notificationsEnabled}
            onToggleNotificationsEnabled={(enabled) => setNotificationsEnabled(enabled)}
            defaultReminderTiming={defaultReminderTiming}
            onChangeDefaultReminderTiming={(timing) => setDefaultReminderTiming(timing)}
            appearance={appearance}
            onChangeAppearance={setAppearance}
            messages={messages}
          />
        )}
      </main>

      {/* Mobile Bottom 4-Tab Navigation */}
      <nav
        aria-label="Navegación móvil"
        className="md:hidden fixed bottom-0 left-0 right-0 z-30 bg-white/95 dark:bg-[#171A21]/95 backdrop-blur-md border-t border-slate-200 dark:border-slate-800 pb-safe"
      >
        <div className="grid grid-cols-4 h-16">
          <button
            type="button"
            data-tour="list"
            onClick={() => setActiveTab('list')}
            className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold transition-colors ${
              activeTab === 'list'
                ? 'text-emerald-900 dark:text-emerald-400'
                : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            <ShoppingBasket className="w-5 h-5" />
            <span>{messages.nav.list}</span>
          </button>

          <button
            type="button"
            data-tour="basket"
            onClick={() => setActiveTab('basket')}
            className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold transition-colors ${
              activeTab === 'basket'
                ? 'text-emerald-900 dark:text-emerald-400'
                : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            <ShoppingBag className="w-5 h-5" />
            <span>{messages.nav.basket}</span>
          </button>

          <button
            type="button"
            data-tour="offers"
            onClick={() => setActiveTab('offers')}
            className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold transition-colors ${
              activeTab === 'offers'
                ? 'text-emerald-900 dark:text-emerald-400'
                : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            <Tag className="w-5 h-5" />
            <span>{messages.nav.offers}</span>
          </button>

          <button
            type="button"
            data-tour="settings"
            onClick={() => setActiveTab('settings')}
            className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold transition-colors ${
              activeTab === 'settings'
                ? 'text-emerald-900 dark:text-emerald-400'
                : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            <Settings className="w-5 h-5" />
            <span>{messages.nav.settings}</span>
          </button>
        </div>
      </nav>

      {/* Offline indicator */}
      {!isOnline && (
        <div className="fixed bottom-20 md:bottom-5 left-4 z-40 flex items-center gap-2 rounded-xl bg-amber-700 px-3.5 py-2 text-xs font-semibold text-white shadow-lg">
          <WifiOff className="w-4 h-4" />
          <span>{messages.offlineBanner}</span>
        </div>
      )}

      {/* Action toast */}
      {toastMsg && (
        <div
          role="status"
          data-testid="app-toast"
          className="fixed bottom-20 md:bottom-6 left-4 right-4 sm:right-auto sm:max-w-md z-40 rounded-xl bg-slate-900 dark:bg-slate-800 text-white px-4 py-2.5 text-xs font-semibold shadow-lg pointer-events-none"
        >
          {toastMsg}
        </div>
      )}

      {/* First-run Permissions Gate BEFORE anything else */}
      <PermissionsGateModal
        isOpen={permissionsGateOpen}
        onComplete={() => {
          markPermissionsGateCompleted();
          setPermissionsGateOpen(false);
        }}
      />

      {/* First-run Language Picker + Spotlight Tutorial */}
      <OnboardingTutorial
        mode={permissionsGateOpen ? 'closed' : onboardingMode}
        language={language}
        messages={messages}
        onSelectLanguage={(code) => setLanguage(code)}
        onStartTutorial={() => setOnboardingMode('tutorial')}
        onComplete={handleCompleteOnboarding}
        onEnsureListVisible={handleEnsureListVisible}
      />

      {/* Modals */}
      <ProductFormModal
        isOpen={isProductModalOpen}
        editingItem={editingItem}
        prefilledScan={prefilledScan}
        userStores={userStores}
        defaultStore={modalDefaultStore}
        lockedStore={lockedStoreForModal}
        defaultReminderTiming={defaultReminderTiming}
        messages={messages}
        onClose={() => {
          setIsProductModalOpen(false);
          setEditingItem(null);
          setPrefilledScan(null);
          setModalDefaultStore(undefined);
        }}
        onSave={handleSaveItem}
        onOpenScanner={() => {
          setScannerDefaultStore(lockedStoreForModal);
          setIsScannerOpen(true);
        }}
      />

      <BarcodeScannerModal
        isOpen={isScannerOpen}
        defaultStore={scannerDefaultStore}
        userStores={userStores}
        onClose={() => setIsScannerOpen(false)}
        onApplyProduct={handleApplyScannedProduct}
        learnedBarcodes={learnedBarcodes}
      />
    </div>
  );
}
