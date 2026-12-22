import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Plus,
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
import { ProductFormModal } from './components/ProductFormModal';
import { SettingsView } from './components/SettingsView';
import { ShoppingListView } from './components/ShoppingListView';
import { useOnlineStatus } from './hooks/usePWAInstall';
import { getMessages, type LanguageCode } from './utils/i18n';
import {
  createSeedItems,
  getBasketItems,
  getDueAlerts,
  INITIAL_STORE_OFFERS,
  resolveRealisticProductPhotoUrl,
  shouldAutoGenerateAiImage,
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
  const [isScannerOpen, setIsScannerOpen] = useState(false);
  const [toastMsg, setToastMsg] = useState('');
  const [generatingImageIds, setGeneratingImageIds] = useState<Record<string, boolean>>({});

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

  useEffect(() => {
    if (
      notificationsEnabled &&
      typeof Notification !== 'undefined' &&
      Notification.permission === 'granted' &&
      dueAlerts.some((a) => a.status === 'due_now')
    ) {
      const notifiedKey = `micesta_notified_${new Date().toISOString().slice(0, 10)}`;
      if (!sessionStorage.getItem(notifiedKey)) {
        sessionStorage.setItem(notifiedKey, '1');
        const first = dueAlerts.find((a) => a.status === 'due_now');
        if (first) {
          try {
            new Notification(`Recordatorio de compra: ${first.item.name}`, {
              body: `Para comprar en ${first.item.store} (${first.item.buyDate}).`,
            });
          } catch {
            // Ignore notification errors in restricted contexts
          }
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

  // Real product photography ONLY when the shopper did not upload an image beforehand
  const resolveAutoProductPhotoForItem = async (
    itemId: string,
    name: string,
    category: string
  ) => {
    setGeneratingImageIds((prev) => ({ ...prev, [itemId]: true }));
    try {
      const res = await fetch('/api/ai/illustrate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, category }),
      });
      let resolvedUrl = '';
      if (res.ok) {
        const data = (await res.json()) as { imageUrl?: string };
        resolvedUrl = data.imageUrl || '';
      }
      if (!resolvedUrl) {
        resolvedUrl = resolveRealisticProductPhotoUrl(name, category);
      }
      setItems((prev) =>
        prev.map((item) =>
          item.id === itemId && shouldAutoGenerateAiImage(item)
            ? { ...item, imageUrl: resolvedUrl, imageSource: 'ai' }
            : item
        )
      );
    } catch {
      const fallbackUrl = resolveRealisticProductPhotoUrl(name, category);
      setItems((prev) =>
        prev.map((item) =>
          item.id === itemId && shouldAutoGenerateAiImage(item)
            ? { ...item, imageUrl: fallbackUrl, imageSource: 'ai' }
            : item
        )
      );
    } finally {
      setGeneratingImageIds((prev) => {
        const copy = { ...prev };
        delete copy[itemId];
        return copy;
      });
    }
  };

  const handleQuickAdd = (name: string, price: number, store: string) => {
    const resolvedStore = store.trim() || messages.list.unassignedStore;
    registerStoreIfNeeded(resolvedStore);
    const instantPhotoUrl = resolveRealisticProductPhotoUrl(name, 'Despensa');
    const newItem: ShoppingItem = {
      id: `item-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name,
      price,
      quantity: 1,
      store: resolvedStore,
      notes: '',
      imageUrl: instantPhotoUrl,
      imageSource: 'none',
      reminderTiming: 'none',
      selected: true,
      purchased: false,
      category: 'Despensa',
      createdAt: new Date().toISOString(),
    };
    setItems((prev) => [newItem, ...prev]);
    setToastMsg(`"${name}" añadido en ${resolvedStore}.`);
    if (shouldAutoGenerateAiImage(newItem)) {
      void resolveAutoProductPhotoForItem(newItem.id, newItem.name, newItem.category);
    }
  };

  const handleSaveItem = (
    itemData: Omit<ShoppingItem, 'id' | 'createdAt'>,
    existingId?: string
  ) => {
    registerStoreIfNeeded(itemData.store);
    if (itemData.barcode) {
      setLearnedBarcodes((prev) => ({
        ...prev,
        [itemData.barcode!]: {
          barcode: itemData.barcode!,
          name: itemData.name,
          price: itemData.price,
          store: itemData.store,
          category: itemData.category,
          notes: itemData.notes,
          imageUrl: itemData.imageUrl,
        },
      }));
    }

    const needsAutoPhoto = shouldAutoGenerateAiImage(itemData);
    const resolvedItemData =
      needsAutoPhoto && !itemData.imageUrl
        ? {
            ...itemData,
            imageUrl: resolveRealisticProductPhotoUrl(itemData.name, itemData.category),
          }
        : itemData;

    if (existingId) {
      setItems((prev) =>
        prev.map((item) => (item.id === existingId ? { ...item, ...resolvedItemData } : item))
      );
      setToastMsg(`"${itemData.name}" actualizado.`);
      if (needsAutoPhoto) {
        void resolveAutoProductPhotoForItem(existingId, itemData.name, itemData.category);
      }
    } else {
      const created: ShoppingItem = {
        ...resolvedItemData,
        id: `item-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        createdAt: new Date().toISOString(),
      };
      setItems((prev) => [created, ...prev]);
      setToastMsg(`"${itemData.name}" añadido.`);
      if (needsAutoPhoto) {
        void resolveAutoProductPhotoForItem(created.id, created.name, created.category);
      }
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
    setPrefilledScan(scanned);
    if (!isProductModalOpen) {
      setEditingItem(null);
      setModalDefaultStore(undefined);
      setIsProductModalOpen(true);
    }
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
      barcode: offer.barcode,
      reminderTiming: 'none',
      selected: true,
      purchased: false,
      category: offer.category || 'Despensa',
      createdAt: new Date().toISOString(),
    };
    setItems((prev) => [newItem, ...prev]);
    setToastMsg(`Oferta de ${offer.store} añadida a tu lista.`);
    if (shouldAutoGenerateAiImage(newItem)) {
      void resolveAutoProductPhotoForItem(newItem.id, newItem.name, newItem.category);
    }
  };

  const navItems: Array<{ id: ActiveTab; label: string; badge?: number }> = [
    { id: 'list', label: messages.nav.list, badge: userStores.length },
    { id: 'basket', label: messages.nav.basket, badge: basketItems.toBuy.length },
    { id: 'offers', label: messages.nav.offers },
    { id: 'settings', label: messages.nav.settings },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[#F6F5F0] dark:bg-stone-950 text-stone-900 dark:text-stone-100">
      {/* Top Bar: Clean Modernist 3-Zone Header */}
      <header className="sticky top-0 z-30 h-14 md:h-16 bg-white/95 dark:bg-stone-900/95 backdrop-blur-md border-b border-[#E5E2D9] dark:border-stone-800">
        <div className="max-w-6xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-6">
          {/* Zone 1: Brand wordmark */}
          <a
            href="#lista"
            onClick={(e) => {
              e.preventDefault();
              setActiveTab('list');
            }}
            className="text-xl font-bold tracking-tight text-stone-900 dark:text-white font-display whitespace-nowrap shrink-0"
          >
            MiCesta
          </a>

          {/* Zone 2: Desktop single-line nav links (no Android) */}
          <nav className="hidden md:flex items-center gap-7" aria-label="Navegación principal">
            {navItems.map((tab) => (
              <button
                key={tab.id}
                type="button"
                data-tour={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`min-h-[40px] px-1 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 border-b-2 ${
                  activeTab === tab.id
                    ? 'border-emerald-900 text-emerald-950 dark:border-emerald-400 dark:text-emerald-400'
                    : 'border-transparent text-stone-500 dark:text-stone-300 hover:text-stone-900 dark:hover:text-white'
                }`}
              >
                {tab.label}
                {tab.badge !== undefined && tab.badge > 0 ? ` (${tab.badge})` : ''}
              </button>
            ))}
          </nav>

          {/* Zone 3: Single primary CTA */}
          <div className="shrink-0">
            <button
              type="button"
              data-tour="add"
              onClick={() => {
                setEditingItem(null);
                setPrefilledScan(null);
                setModalDefaultStore(undefined);
                setIsProductModalOpen(true);
              }}
              className="min-h-[40px] px-4 rounded-xl bg-emerald-900 hover:bg-emerald-950 text-white text-xs sm:text-sm font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span>{messages.nav.addProduct}</span>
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
            generatingImageIds={generatingImageIds}
            messages={messages}
            onAddStore={handleAddStore}
            onRemoveEmptyStore={handleRemoveEmptyStore}
            onQuickAdd={handleQuickAdd}
            onOpenNewModal={(defaultStore) => {
              setEditingItem(null);
              setPrefilledScan(null);
              setModalDefaultStore(defaultStore);
              setIsProductModalOpen(true);
            }}
            onOpenScanner={() => setIsScannerOpen(true)}
            onEditItem={(item) => {
              setEditingItem(item);
              setPrefilledScan(null);
              setModalDefaultStore(undefined);
              setIsProductModalOpen(true);
            }}
            onDeleteItem={(id) => {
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
              setExtraOffers((prev) => [...newOffers, ...prev]);
              setToastMsg(`Se encontraron ${newOffers.length} ofertas nuevas para tus tiendas.`);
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
            notificationsEnabled={notificationsEnabled}
            onToggleNotificationsEnabled={(enabled) => setNotificationsEnabled(enabled)}
            defaultReminderTiming={defaultReminderTiming}
            onChangeDefaultReminderTiming={(timing) => setDefaultReminderTiming(timing)}
            messages={messages}
          />
        )}
      </main>

      {/* Mobile Bottom 4-Tab Thumb-Zone Navigation (no Android) */}
      <nav
        aria-label="Navegación móvil"
        className="md:hidden fixed bottom-0 left-0 right-0 z-30 bg-white/95 dark:bg-stone-900/95 backdrop-blur-md border-t border-[#E5E2D9] dark:border-stone-800 pb-safe"
      >
        <div className="grid grid-cols-4 h-16">
          <button
            type="button"
            data-tour="list"
            onClick={() => setActiveTab('list')}
            className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold transition-colors ${
              activeTab === 'list'
                ? 'text-emerald-900 dark:text-emerald-400'
                : 'text-stone-500 dark:text-stone-400'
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
                : 'text-stone-500 dark:text-stone-400'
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
                : 'text-stone-500 dark:text-stone-400'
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
                : 'text-stone-500 dark:text-stone-400'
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
          className="fixed bottom-20 md:bottom-6 right-4 z-40 rounded-xl bg-stone-900 dark:bg-stone-800 text-white px-4 py-2.5 text-xs font-semibold shadow-lg"
        >
          {toastMsg}
        </div>
      )}

      {/* First-run Language Picker + Spotlight Tutorial */}
      <OnboardingTutorial
        mode={onboardingMode}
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
        defaultReminderTiming={defaultReminderTiming}
        messages={messages}
        onClose={() => {
          setIsProductModalOpen(false);
          setEditingItem(null);
          setPrefilledScan(null);
          setModalDefaultStore(undefined);
        }}
        onSave={handleSaveItem}
        onOpenScanner={() => setIsScannerOpen(true)}
      />

      <BarcodeScannerModal
        isOpen={isScannerOpen}
        onClose={() => setIsScannerOpen(false)}
        onApplyProduct={handleApplyScannedProduct}
        learnedBarcodes={learnedBarcodes}
      />
    </div>
  );
}
