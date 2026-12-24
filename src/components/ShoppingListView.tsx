import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Building2,
  Camera,
  Check,
  ChevronRight,
  Loader2,
  Mic,
  PackageOpen,
  Pill,
  Plus,
  RotateCcw,
  ScanBarcode,
  Search,
  Share2,
  ShoppingBasket,
  ShoppingCart,
  Store,
  Store as StorefrontIcon,
  Tag,
  Trash2,
} from 'lucide-react';
import { type ProductSortOrder } from '../utils/appearance';
import { resolveProductEmoji, stripLeadingEmoji } from '../utils/emojis';
import { compressUploadedImage } from '../utils/imageUtils';
import { formatTemplate, getMessages, type Messages } from '../utils/i18n';
import {
  canUseNativeCameraCapture,
  captureNativePhotoDataUrl,
  requestMicrophonePermission,
} from '../utils/nativeBridge';
import {
  formatEuro,
  formatStoreShareText,
  fromCents,
  groupItemsByStore,
  resolveRealisticProductPhotoUrl,
  sortShoppingItems,
  suggestPackOptionsForProduct,
  toCents,
  type ShoppingItem,
  type StoreProductGroup,
} from '../utils/shopping';

interface ShoppingListViewProps {
  items: ShoppingItem[];
  userStores: string[];
  messages?: Messages;
  onAddStore: (storeName: string) => void;
  onRemoveEmptyStore: (storeName: string) => void;
  onQuickAdd: (name: string, price: number, store: string, packUnit?: string) => void;
  onOpenNewModal: (defaultStore?: string) => void;
  onOpenScanner: (defaultStore?: string) => void;
  onEditItem: (item: ShoppingItem) => void;
  onDeleteItem: (id: string) => void;
  onToggleSelected: (id: string) => void;
  onTogglePurchased: (id: string) => void;
  onClearPurchased: (storeKey: string) => void;
  onToggleStoreSelected: (storeKey: string, selected: boolean) => void;
  onUpdateQuantity: (id: string, delta: number) => void;
  onImportItemImage: (id: string, dataUrl: string) => void;
  onNotify?: (message: string) => void;
  sortOrder?: ProductSortOrder;
  onChangeSortOrder?: (order: ProductSortOrder) => void;
  canUndoDelete?: boolean;
  onUndoDelete?: () => void;
}

function StoreRowBadge({ storeName }: { storeName: string }) {
  const key = storeName.trim().toLowerCase();
  if (key.includes('mercadona')) {
    return (
      <span className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 flex items-center justify-center shrink-0">
        <ShoppingCart className="w-5 h-5" />
      </span>
    );
  }
  if (key.includes('lidl')) {
    return (
      <span className="w-10 h-10 rounded-xl bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 flex items-center justify-center shrink-0">
        <Tag className="w-5 h-5" />
      </span>
    );
  }
  if (key.includes('carrefour')) {
    return (
      <span className="w-10 h-10 rounded-xl bg-sky-50 dark:bg-sky-950/50 text-sky-700 dark:text-sky-300 flex items-center justify-center shrink-0">
        <Building2 className="w-5 h-5" />
      </span>
    );
  }
  if (key === 'dia' || key.includes('super')) {
    return (
      <span className="w-10 h-10 rounded-xl bg-teal-50 dark:bg-teal-950/50 text-teal-700 dark:text-teal-300 flex items-center justify-center shrink-0">
        <StorefrontIcon className="w-5 h-5" />
      </span>
    );
  }
  if (key.includes('aldi')) {
    return (
      <span className="w-10 h-10 rounded-xl bg-orange-50 dark:bg-orange-950/50 text-orange-700 dark:text-orange-300 flex items-center justify-center shrink-0">
        <ShoppingBasket className="w-5 h-5" />
      </span>
    );
  }
  if (key.includes('farmacia') || key.includes('pharmacy')) {
    return (
      <span className="w-10 h-10 rounded-xl bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-300 flex items-center justify-center shrink-0">
        <Pill className="w-5 h-5" />
      </span>
    );
  }
  return (
    <span className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-slate-800 text-emerald-900 dark:text-emerald-400 flex items-center justify-center shrink-0">
      <Store className="w-5 h-5" />
    </span>
  );
}

export const ShoppingListView: React.FC<ShoppingListViewProps> = ({
  items,
  userStores,
  messages: providedMessages,
  onAddStore,
  onRemoveEmptyStore,
  onQuickAdd,
  onOpenNewModal,
  onOpenScanner,
  onEditItem,
  onDeleteItem,
  onTogglePurchased,
  onClearPurchased,
  onImportItemImage,
  onNotify,
  sortOrder = 'added',
  onChangeSortOrder,
  canUndoDelete = false,
  onUndoDelete,
}) => {
  const messages = providedMessages || getMessages('es');
  const [selectedStoreKey, setSelectedStoreKey] = useState<string | null>(null);
  const [showFullList, setShowFullList] = useState(false);
  const [newStoreName, setNewStoreName] = useState('');
  const [draftName, setDraftName] = useState('');
  const [draftPrice, setDraftPrice] = useState('');
  const [draftPackUnit, setDraftPackUnit] = useState('Unidad');
  const [searchQuery, setSearchQuery] = useState('');
  const [uploadingItemId, setUploadingItemId] = useState<string | null>(null);
  const [isDictating, setIsDictating] = useState(false);
  const draftInputRef = useRef<HTMLInputElement | null>(null);

  const directoryStores = useMemo(() => {
    const merged: string[] = [];
    const seen = new Set<string>();
    for (const candidate of userStores) {
      const clean = (candidate || '').trim();
      if (!clean) continue;
      const key = clean.toLowerCase();
      if (!seen.has(key)) {
        seen.add(key);
        merged.push(clean);
      }
    }
    return merged;
  }, [userStores]);

  const storeGroups = useMemo(
    () => groupItemsByStore(items, messages.list.unassignedStore, directoryStores),
    [items, messages.list.unassignedStore, directoryStores]
  );

  useEffect(() => {
    if (selectedStoreKey && !storeGroups.some((g) => g.storeKey === selectedStoreKey)) {
      setSelectedStoreKey(null);
    }
  }, [selectedStoreKey, storeGroups]);

  useEffect(() => {
    setSearchQuery('');
    setDraftName('');
    setDraftPrice('');
    setDraftPackUnit('Unidad');
  }, [selectedStoreKey]);

  const activeGroup: StoreProductGroup | null = useMemo(
    () => (selectedStoreKey ? storeGroups.find((g) => g.storeKey === selectedStoreKey) || null : null),
    [selectedStoreKey, storeGroups]
  );

  const filteredStoreItems = useMemo(() => {
    if (!activeGroup) return [];
    const filtered = activeGroup.items.filter((item) => {
      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase();
      const hay = `${item.name} ${item.notes} ${item.category} ${item.packUnit || ''}`.toLowerCase();
      return hay.includes(q);
    });
    return sortShoppingItems(filtered, sortOrder);
  }, [activeGroup, searchQuery, sortOrder]);

  const draftPreviewEmoji = useMemo(() => {
    const firstChunk = draftName.split(',')[0]?.trim() || '';
    return firstChunk ? resolveProductEmoji(firstChunk, 'Despensa') : '🛍️';
  }, [draftName]);

  const suggestedPacks = useMemo(() => suggestPackOptionsForProduct(draftName), [draftName]);

  const handleOpenOtherStore = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newStoreName.trim();
    if (!trimmed) return;
    onAddStore(trimmed);
    setNewStoreName('');
    setShowFullList(false);
    setSelectedStoreKey(trimmed.toLowerCase());
  };

  const handleStoreQuickSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeGroup) return;
    const trimmed = draftName.trim();
    if (!trimmed) return;
    const price = Number(draftPrice.replace(',', '.'));
    onQuickAdd(
      trimmed,
      Number.isFinite(price) && price >= 0 ? price : 0,
      activeGroup.store,
      draftPackUnit && draftPackUnit !== 'Unidad' ? draftPackUnit : undefined
    );
    setDraftName('');
    setDraftPrice('');
    setDraftPackUnit('Unidad');
  };

  const handleDirectRowPhotoImport = async (
    itemId: string,
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploadingItemId(itemId);
    try {
      const dataUrl = await compressUploadedImage(file);
      onImportItemImage(itemId, dataUrl);
    } finally {
      setUploadingItemId(null);
    }
  };

  const handleShareStore = async () => {
    if (!activeGroup) return;
    const shareText = formatStoreShareText(activeGroup.store, activeGroup.items);
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: `MiCesta · ${activeGroup.store}`,
          text: shareText,
        });
        return;
      } catch (err) {
        if (err instanceof Error && err.name === 'AbortError') return;
      }
    }
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      try {
        await navigator.clipboard.writeText(shareText);
        onNotify?.(formatTemplate(messages.list.shareCopied, { store: activeGroup.store }));
        return;
      } catch {
        // Ignore clipboard errors gracefully
      }
    }
    onNotify?.(formatTemplate(messages.list.shareCopied, { store: activeGroup.store }));
  };

  const handleVoiceDictate = async () => {
    if (typeof window === 'undefined' || isDictating) return;

    const micPerm = await requestMicrophonePermission();
    if (micPerm === 'denied') {
      onNotify?.('Permiso de micrófono denegado. Actívalo en los ajustes de MiCesta.');
      return;
    }
    if (micPerm === 'unavailable') {
      onNotify?.('No se detectó un micrófono disponible en este dispositivo.');
      return;
    }

    const win = window as unknown as {
      SpeechRecognition?: new () => {
        lang: string;
        interimResults: boolean;
        maxAlternatives?: number;
        onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript?: string }>> }) => void) | null;
        onerror: ((e?: { error?: string }) => void) | null;
        onend: (() => void) | null;
        start: () => void;
      };
      webkitSpeechRecognition?: new () => {
        lang: string;
        interimResults: boolean;
        maxAlternatives?: number;
        onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript?: string }>> }) => void) | null;
        onerror: ((e?: { error?: string }) => void) | null;
        onend: (() => void) | null;
        start: () => void;
      };
    };
    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!SpeechRec) {
      draftInputRef.current?.focus();
      onNotify?.(
        'Micrófono listo. En este WebView/navegador toca el cuadro y usa el micrófono de tu teclado para dictar.'
      );
      return;
    }

    try {
      const rec = new SpeechRec();
      rec.lang = typeof document !== 'undefined' ? document.documentElement.lang || 'es-ES' : 'es-ES';
      rec.interimResults = false;
      rec.maxAlternatives = 1;
      setIsDictating(true);
      onNotify?.('Escuchando... di el producto que quieres añadir.');
      rec.onresult = (event) => {
        const transcript = event.results?.[0]?.[0]?.transcript?.trim();
        if (transcript) {
          setDraftName((prev) => (prev ? `${prev}, ${transcript}` : transcript));
          onNotify?.(`Dictado añadido: "${transcript}"`);
        }
        setIsDictating(false);
      };
      rec.onerror = (err) => {
        setIsDictating(false);
        if (err?.error === 'not-allowed' || err?.error === 'service-not-allowed') {
          onNotify?.('El permiso de micrófono está bloqueado en este dispositivo.');
        } else if (err?.error === 'no-speech') {
          onNotify?.('No se detectó voz. Acércate al micrófono e inténtalo de nuevo.');
        } else if (err?.error === 'network') {
          onNotify?.('El reconocimiento de voz necesita conexión a internet activa.');
        } else {
          draftInputRef.current?.focus();
          onNotify?.('Dictado directo no disponible aquí; usa el micrófono de tu teclado.');
        }
      };
      rec.onend = () => setIsDictating(false);
      rec.start();
    } catch {
      setIsDictating(false);
      draftInputRef.current?.focus();
      onNotify?.('Toca el cuadro de texto y usa el micrófono de tu teclado para dictar.');
    }
  };

  const renderProductThumb = (item: ShoppingItem, compact = false) => {
    const isUploading = uploadingItemId === item.id;
    const sizeClass = compact ? 'w-11 h-11' : 'w-12 h-12';
    const hasCustomPhoto =
      Boolean(item.imageUrl) && (item.imageSource === 'upload' || item.imageSource === 'preset');
    const emoji = item.emoji || resolveProductEmoji(item.name, item.category);
    const thumbContent = (
      <>
        {isUploading ? (
          <Loader2 className="w-5 h-5 animate-spin text-emerald-900 dark:text-emerald-400" />
        ) : hasCustomPhoto && item.imageUrl ? (
          <>
            <img
              src={item.imageUrl}
              alt={item.name}
              referrerPolicy="no-referrer"
              onError={(e) => {
                const fallback = resolveRealisticProductPhotoUrl(item.name, item.category);
                if (e.currentTarget.src !== fallback && !e.currentTarget.dataset.fallbackApplied) {
                  e.currentTarget.dataset.fallbackApplied = '1';
                  e.currentTarget.src = fallback;
                }
              }}
              className="w-full h-full object-cover"
            />
            <span
              className="absolute bottom-0.5 right-0.5 text-[11px] leading-none bg-white/90 dark:bg-slate-900/90 rounded px-0.5 shadow-xs"
              aria-hidden="true"
            >
              {emoji}
            </span>
          </>
        ) : (
          <span
            className="text-2xl leading-none select-none"
            role="img"
            aria-label={item.name}
            data-testid={`product-emoji-${item.id}`}
          >
            {emoji}
          </span>
        )}
        <span className="opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity absolute inset-0 bg-slate-900/45 text-white flex items-center justify-center">
          <Camera className="w-4 h-4" />
        </span>
      </>
    );

    const titleText =
      item.imageSource === 'upload'
        ? messages.list.changePhotoQuick
        : messages.list.uploadPhotoQuick;

    if (canUseNativeCameraCapture()) {
      return (
        <button
          type="button"
          onClick={async () => {
            setUploadingItemId(item.id);
            const dataUrl = await captureNativePhotoDataUrl('PROMPT');
            if (dataUrl) {
              onImportItemImage(item.id, dataUrl);
            }
            setUploadingItemId(null);
          }}
          aria-label={`${messages.list.uploadPhotoQuick} ${item.name}`}
          title={titleText}
          className={`group relative ${sizeClass} rounded-xl overflow-hidden bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 flex items-center justify-center cursor-pointer shrink-0`}
        >
          {thumbContent}
        </button>
      );
    }

    return (
      <label
        className={`group relative ${sizeClass} rounded-xl overflow-hidden bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 flex items-center justify-center cursor-pointer shrink-0`}
        title={titleText}
      >
        {thumbContent}
        <input
          type="file"
          accept="image/*"
          capture="environment"
          aria-label={`${messages.list.uploadPhotoQuick} ${item.name}`}
          onChange={(e) => void handleDirectRowPhotoImport(item.id, e)}
          className="sr-only"
        />
      </label>
    );
  };

  // =========================================================================
  // FULL LIST VIEW ("Ver lista completa") — Overview grouped by store
  // =========================================================================
  if (showFullList && !activeGroup) {
    const groupsWithItems = storeGroups.filter((g) => g.items.length > 0);

    return (
      <div className="space-y-4 max-w-4xl mx-auto" data-testid="full-list-view">
        <div className="flex items-center justify-between gap-3">
          <button
            type="button"
            data-testid="back-to-stores-btn"
            onClick={() => setShowFullList(false)}
            className="min-h-[38px] px-2 -ml-2 rounded-lg text-sm font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-200/60 dark:hover:bg-slate-800 flex items-center gap-2 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>{messages.list.backToStores}</span>
          </button>
        </div>

        <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white tracking-tight font-display">
          {messages.list.viewFullListBtn}
        </h1>

        {groupsWithItems.length === 0 ? (
          <div className="rounded-2xl bg-white dark:bg-[#171A21] border border-slate-200 dark:border-slate-800 p-8 text-center space-y-2.5">
            <PackageOpen className="w-10 h-10 text-slate-400 mx-auto" />
            <h2 className="text-base font-bold text-slate-900 dark:text-white font-display">
              {messages.list.emptyListTitle}
            </h2>
            <p className="text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto">
              {messages.list.emptyBody}
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {groupsWithItems.map((group) => {
              const pending = group.items.filter((i) => !i.purchased);
              const pendingCents = pending.reduce(
                (acc, item) => acc + toCents(item.price) * Math.max(1, item.quantity),
                0
              );

              return (
                <section
                  key={group.storeKey}
                  className="rounded-2xl bg-white dark:bg-[#171A21] border border-slate-200 dark:border-slate-800 overflow-hidden shadow-xs"
                >
                  <button
                    type="button"
                    onClick={() => {
                      setShowFullList(false);
                      setSelectedStoreKey(group.storeKey);
                    }}
                    className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3 text-left hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <StoreRowBadge storeName={group.store} />
                      <div className="min-w-0">
                        <h2 className="text-base font-bold text-slate-900 dark:text-white font-display truncate">
                          {group.store}
                        </h2>
                        <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                          {formatTemplate(messages.list.pendingItemsCount, { count: pending.length })}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-base font-extrabold text-emerald-900 dark:text-emerald-400 tabular-nums">
                        {formatEuro(fromCents(pendingCents))}
                      </span>
                      <ChevronRight className="w-4 h-4 text-slate-400" />
                    </div>
                  </button>

                  <div className="divide-y divide-slate-100 dark:divide-slate-800">
                    {sortShoppingItems(group.items, sortOrder).map((item) => {
                      const lineTotal = item.price * item.quantity;
                      const displayName = stripLeadingEmoji(item.name) || item.name;
                      return (
                        <div key={item.id} className="px-4 py-3 flex items-center gap-3">
                          {renderProductThumb(item, true)}
                          <div className="flex-1 min-w-0">
                            <button
                              type="button"
                              onClick={() => onEditItem(item)}
                              className={`text-left text-sm font-semibold block truncate w-full ${
                                item.purchased
                                  ? 'line-through text-slate-400'
                                  : 'text-slate-900 dark:text-white'
                              }`}
                            >
                              {item.quantity} × {displayName}
                            </button>
                            <div className="flex flex-wrap items-center gap-x-2 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                              {item.packUnit && item.packUnit !== 'Unidad' && (
                                <span className="font-medium text-slate-600 dark:text-slate-300">
                                  {item.packUnit}
                                </span>
                              )}
                              {item.price > 0 && (
                                <span className="font-medium text-emerald-900 dark:text-emerald-400">
                                  {formatEuro(lineTotal)}
                                </span>
                              )}
                            </div>
                          </div>
                          <button
                            type="button"
                            aria-label={
                              item.purchased
                                ? `Desmarcar ${item.name}`
                                : `Marcar comprado ${item.name}`
                            }
                            aria-pressed={item.purchased}
                            onClick={() => onTogglePurchased(item.id)}
                            className={`w-10 h-10 rounded-xl border flex items-center justify-center transition-colors shrink-0 ${
                              item.purchased
                                ? 'bg-emerald-900 border-emerald-900 text-white'
                                : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-emerald-900'
                            }`}
                          >
                            <Check className="w-4 h-4" strokeWidth={2.5} />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </section>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  // =========================================================================
  // LEVEL 2: INSIDE SELECTED STORE — Only place where products can be added
  // =========================================================================
  if (activeGroup) {
    const isUnassigned = activeGroup.storeKey === '__unassigned__';
    const pendingItems = activeGroup.items.filter((item) => !item.purchased);
    const boughtItems = activeGroup.items.filter((item) => item.purchased);
    const pendingTotalCents = pendingItems.reduce(
      (sum, item) => sum + toCents(item.price) * Math.max(1, item.quantity),
      0
    );

    return (
      <div
        className="space-y-4 max-w-4xl mx-auto"
        data-testid={`store-detail-${activeGroup.storeKey}`}
      >
        {/* Top Navigation Row: ← Tiendas + scanner / full details */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            data-testid="back-to-stores-btn"
            onClick={() => setSelectedStoreKey(null)}
            className="min-h-[38px] px-2.5 -ml-2 rounded-xl text-sm font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-200/60 dark:hover:bg-slate-800 flex items-center gap-2 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>{messages.list.backToStores}</span>
          </button>

          {!isUnassigned && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                data-tour="scanner"
                data-testid="store-scanner-btn"
                onClick={() => onOpenScanner(activeGroup.store)}
                className="min-h-[38px] px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#171A21] text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center gap-1.5 transition-colors shadow-2xs"
              >
                <ScanBarcode className="w-4 h-4 text-emerald-900 dark:text-emerald-400" />
                <span>{messages.list.scanShort}</span>
              </button>

              <button
                type="button"
                data-testid="store-add-details-btn"
                onClick={() => onOpenNewModal(activeGroup.store)}
                className="min-h-[38px] px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#171A21] text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center gap-1.5 transition-colors shadow-2xs"
              >
                <Camera className="w-3.5 h-3.5 text-emerald-900 dark:text-emerald-400" />
                <span>{messages.list.addMoreDetailsBtn}</span>
              </button>
            </div>
          )}
        </div>

        {/* Store Header Banner */}
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <StoreRowBadge storeName={activeGroup.store} />
            <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white tracking-tight font-display truncate">
              {activeGroup.store}
            </h1>
          </div>

          {!isUnassigned && activeGroup.items.length === 0 && (
            <button
              type="button"
              data-testid="remove-empty-store-btn"
              onClick={() => {
                onRemoveEmptyStore(activeGroup.store);
                setSelectedStoreKey(null);
              }}
              className="min-h-[36px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 flex items-center gap-1.5 shrink-0"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>{messages.list.removeEmptyStore}</span>
            </button>
          )}
        </div>

        {/* Quick-Add Composer + Store Toolbar Card */}
        <section className="rounded-2xl bg-white dark:bg-[#171A21] border border-slate-200 dark:border-slate-800 p-4 space-y-3 shadow-xs">
          {!isUnassigned && (
            <div className="space-y-2.5">
              <form
                onSubmit={handleStoreQuickSubmit}
                data-testid={`store-quick-add-${activeGroup.storeKey}`}
                className="flex items-center gap-1.5 sm:gap-2"
              >
                <div className="relative flex-1 min-w-0">
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-lg leading-none"
                  >
                    {draftPreviewEmoji}
                  </span>
                  <input
                    ref={draftInputRef}
                    type="text"
                    value={draftName}
                    onChange={(e) => setDraftName(e.target.value)}
                    placeholder={formatTemplate(messages.list.addInStorePlaceholder, {
                      store: activeGroup.store,
                    })}
                    aria-label={formatTemplate(messages.list.addInStorePlaceholder, {
                      store: activeGroup.store,
                    })}
                    className="w-full min-w-0 min-h-[44px] pl-10 pr-3 sm:pr-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-900"
                  />
                </div>

                <input
                  type="text"
                  inputMode="decimal"
                  value={draftPrice}
                  onChange={(e) => setDraftPrice(e.target.value)}
                  placeholder="€"
                  aria-label={`${messages.list.quickPricePlaceholder} ${activeGroup.store}`}
                  className="w-14 sm:w-20 min-h-[44px] px-2.5 sm:px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm tabular-nums text-center sm:text-left text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-900 shrink-0"
                />

                <button
                  type="button"
                  data-testid="dictate-btn"
                  aria-label={messages.list.dictateBtn}
                  title={messages.list.dictateBtn}
                  onClick={() => void handleVoiceDictate()}
                  className={`min-h-[44px] min-w-[42px] sm:min-w-[44px] rounded-xl border border-slate-200 dark:border-slate-700 flex items-center justify-center transition-colors shrink-0 ${
                    isDictating
                      ? 'bg-amber-600 text-white border-amber-600 animate-pulse'
                      : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <Mic className="w-4 h-4" />
                </button>

                <button
                  type="submit"
                  disabled={!draftName.trim()}
                  aria-label={messages.list.addBtn}
                  data-testid="quick-add-submit-btn"
                  className="min-h-[44px] min-w-[44px] px-3 rounded-xl bg-emerald-900 hover:bg-emerald-950 disabled:opacity-45 text-white flex items-center justify-center transition-colors shrink-0"
                >
                  <Plus className="w-5 h-5" />
                </button>
              </form>

              {draftName.trim().length > 0 && (
                <div
                  data-testid="quick-add-pack-options"
                  className="flex flex-wrap items-center gap-1.5"
                >
                  <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 mr-0.5">
                    Grupo / formato:
                  </span>
                  {suggestedPacks.map((packOpt) => {
                    const isActive = draftPackUnit === packOpt;
                    return (
                      <button
                        key={packOpt}
                        type="button"
                        onClick={() => setDraftPackUnit(packOpt)}
                        className={`min-h-[30px] px-2.5 rounded-lg border text-xs font-semibold transition-colors ${
                          isActive
                            ? 'bg-emerald-900 border-emerald-900 text-white'
                            : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-emerald-900/50'
                        }`}
                      >
                        {packOpt}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* Row 2: Share + Clear Bought + Undo + Independent Pending Summary */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                data-testid="share-store-btn"
                disabled={activeGroup.items.length === 0}
                onClick={() => void handleShareStore()}
                className="min-h-[38px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 disabled:opacity-40 flex items-center gap-1.5 transition-colors"
              >
                <Share2 className="w-3.5 h-3.5" />
                <span>{messages.list.shareStore}</span>
              </button>

              <button
                type="button"
                data-testid="clear-bought-btn"
                disabled={boughtItems.length === 0}
                onClick={() => onClearPurchased(activeGroup.storeKey)}
                className="min-h-[38px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 disabled:opacity-40 flex items-center gap-1.5 transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>
                  {formatTemplate(messages.list.clearBoughtBtn, { count: boughtItems.length })}
                </span>
              </button>

              {canUndoDelete && onUndoDelete && (
                <button
                  type="button"
                  data-testid="undo-delete-btn"
                  onClick={onUndoDelete}
                  className="min-h-[38px] px-3 rounded-xl border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 text-xs font-semibold text-amber-900 dark:text-amber-300 hover:bg-amber-100 flex items-center gap-1.5 transition-colors"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>{messages.list.undoDelete}</span>
                </button>
              )}
            </div>

            <div
              data-testid="store-independent-total"
              className="text-xs sm:text-sm font-medium text-slate-600 dark:text-slate-300 tabular-nums ml-auto"
            >
              {formatTemplate(messages.list.pendingSummary, {
                count: pendingItems.length,
                total: formatEuro(fromCents(pendingTotalCents)),
              })}
            </div>
          </div>
        </section>

        {/* Search & Sort Bar inside store */}
        {activeGroup.items.length > 2 && (
          <div className="flex items-center gap-2">
            <div className="relative flex-1 min-w-0">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={messages.list.searchPlaceholder}
                aria-label={messages.list.searchPlaceholder}
                className="w-full min-h-[38px] pl-9 pr-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#171A21] text-xs sm:text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-900"
              />
            </div>

            {onChangeSortOrder && (
              <select
                aria-label={messages.list.sortLabel}
                data-testid="store-sort-select"
                value={sortOrder}
                onChange={(e) => onChangeSortOrder(e.target.value as ProductSortOrder)}
                className="min-h-[38px] px-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#171A21] text-xs font-semibold text-slate-700 dark:text-slate-200"
              >
                <option value="added">{messages.list.sortAdded}</option>
                <option value="name">{messages.list.sortName}</option>
                <option value="price">{messages.list.sortPrice}</option>
              </select>
            )}
          </div>
        )}

        {/* Store Product Rows */}
        {filteredStoreItems.length === 0 ? (
          <div className="rounded-2xl bg-white dark:bg-[#171A21] border border-slate-200 dark:border-slate-800 p-8 text-center space-y-2.5">
            <PackageOpen className="w-9 h-9 text-slate-400 mx-auto" />
            <p className="text-sm text-slate-600 dark:text-slate-300 max-w-md mx-auto">
              {activeGroup.items.length === 0
                ? formatTemplate(messages.list.emptyStoreBody, { store: activeGroup.store })
                : messages.list.emptyFilteredTitle}
            </p>
          </div>
        ) : (
          <div
            aria-label={activeGroup.store}
            data-testid="shopping-items-list"
            className="space-y-2"
          >
            {filteredStoreItems.map((item) => {
              const lineTotal = item.price * item.quantity;
              const cleanTitle = stripLeadingEmoji(item.name) || item.name;
              return (
                <article
                  key={item.id}
                  data-testid={`product-card-${item.id}`}
                  className="rounded-2xl bg-white dark:bg-[#171A21] border border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 p-3 flex items-center gap-3 transition-colors"
                >
                  <div className={item.purchased ? 'opacity-50 transition-opacity shrink-0' : 'shrink-0'}>
                    {renderProductThumb(item)}
                  </div>

                  {/* Title + inline price/edit trigger */}
                  <div className={`flex-1 min-w-0 ${item.purchased ? 'opacity-60' : ''}`}>
                    <button
                      type="button"
                      onClick={() => onEditItem(item)}
                      className="text-left w-full group"
                    >
                      <div
                        className={`text-sm sm:text-base font-semibold leading-snug truncate ${
                          item.purchased
                            ? 'line-through text-slate-400 dark:text-slate-500'
                            : 'text-slate-900 dark:text-white group-hover:text-emerald-900 dark:group-hover:text-emerald-400'
                        }`}
                      >
                        {item.quantity} × {cleanTitle}
                      </div>

                      <div className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                        {item.packUnit && item.packUnit !== 'Unidad' && (
                          <>
                            <span className="font-semibold text-slate-700 dark:text-slate-300">
                              {item.packUnit}
                            </span>
                            <span aria-hidden="true">·</span>
                          </>
                        )}
                        {item.price > 0 ? (
                          <span className="font-bold text-emerald-900 dark:text-emerald-400">
                            {formatEuro(lineTotal)}
                          </span>
                        ) : (
                          <span className="underline decoration-dotted underline-offset-2 text-slate-400 dark:text-slate-500">
                            {messages.list.setPriceBtn}
                          </span>
                        )}
                        {item.buyDate && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>{item.buyDate}</span>
                          </>
                        )}
                      </div>
                    </button>
                  </div>

                  {/* Right Actions: Check (Purchased) + Delete */}
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      aria-label={
                        item.purchased
                          ? `Desmarcar comprado ${item.name}`
                          : `Marcar comprado ${item.name}`
                      }
                      aria-pressed={item.purchased}
                      data-testid={`toggle-bought-${item.id}`}
                      onClick={() => onTogglePurchased(item.id)}
                      className={`w-10 h-10 rounded-xl border flex items-center justify-center transition-colors ${
                        item.purchased
                          ? 'bg-emerald-900 border-emerald-900 text-white'
                          : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-emerald-900'
                      }`}
                    >
                      <Check className="w-4 h-4" strokeWidth={2.5} />
                    </button>

                    <button
                      type="button"
                      aria-label={`Eliminar ${item.name}`}
                      data-testid={`delete-item-${item.id}`}
                      onClick={() => onDeleteItem(item.id)}
                      className="w-10 h-10 rounded-xl text-slate-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 flex items-center justify-center transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {/* Bottom-Right Store Total Summary: Precio Total: (cantidad) */}
        <div className="flex justify-end pt-2">
          <div
            data-testid="store-bottom-total"
            className="rounded-2xl bg-white dark:bg-[#171A21] border border-slate-200 dark:border-slate-800 shadow-sm px-5 py-3 text-right"
          >
            <span className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white tabular-nums">
              {formatTemplate(messages.list.totalPriceLabel, {
                total: formatEuro(activeGroup.totalAll),
              })}
            </span>
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // LEVEL 1: CLEAN QUOTY STORE DIRECTORY — Starts completely empty until user adds sites
  // =========================================================================
  const visibleStoreGroups = storeGroups.filter(
    (g) => g.storeKey !== '__unassigned__' || g.items.length > 0
  );

  return (
    <div className="space-y-5 max-w-4xl mx-auto">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white tracking-tight font-display">
            {messages.list.title}
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
            {messages.list.subtitle}
          </p>
        </div>
      </div>

      {visibleStoreGroups.length === 0 ? (
        <div
          data-testid="empty-stores-state"
          data-tour="add"
          className="rounded-2xl bg-white dark:bg-[#171A21] border border-slate-200 dark:border-slate-800 p-8 text-center space-y-2.5 shadow-2xs"
        >
          <Store className="w-10 h-10 text-emerald-900 dark:text-emerald-400 mx-auto opacity-85" />
          <h2 className="text-base font-bold text-slate-900 dark:text-white font-display">
            {messages.list.emptyListTitle}
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto">
            {messages.list.emptyBody}
          </p>
        </div>
      ) : (
        <div
          className="grid grid-cols-1 md:grid-cols-2 gap-3"
          data-testid="store-directory-grid"
          data-tour="add"
        >
          {visibleStoreGroups.map((group) => {
            const pendingCount = group.items.filter((i) => !i.purchased).length;

            return (
              <button
                key={group.storeKey}
                type="button"
                data-testid={`open-store-${group.storeKey}`}
                onClick={() => {
                  setShowFullList(false);
                  setSelectedStoreKey(group.storeKey);
                }}
                className="w-full rounded-2xl bg-white dark:bg-[#171A21] border border-slate-200 dark:border-slate-800 hover:border-emerald-900/50 dark:hover:border-emerald-500/50 px-4 py-3.5 flex items-center justify-between gap-3 text-left transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-900 shadow-2xs"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <StoreRowBadge storeName={group.store} />
                  <div className="min-w-0">
                    <span className="block text-base font-bold text-slate-900 dark:text-white truncate">
                      {group.store}
                    </span>
                    <span
                      data-testid={`store-card-status-${group.storeKey}`}
                      className={`block text-xs tabular-nums mt-0.5 ${
                        pendingCount > 0
                          ? 'font-semibold text-emerald-900 dark:text-emerald-400'
                          : 'text-slate-500 dark:text-slate-400'
                      }`}
                    >
                      {pendingCount > 0
                        ? `${formatTemplate(messages.list.pendingItemsCount, { count: pendingCount })}${
                            group.totalAll > 0 ? ` · ${formatEuro(group.totalAll)}` : ''
                          }`
                        : messages.list.nothingPending}
                    </span>
                  </div>
                </div>

                <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
              </button>
            );
          })}
        </div>
      )}

      {/* Add new store + Open */}
      <form onSubmit={handleOpenOtherStore} className="flex items-center gap-2.5 pt-1">
        <input
          type="text"
          value={newStoreName}
          onChange={(e) => setNewStoreName(e.target.value)}
          placeholder={messages.list.addStorePlaceholder}
          aria-label={messages.list.addStorePlaceholder}
          data-testid="add-store-input"
          className="flex-1 min-w-0 min-h-[46px] px-4 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#171A21] text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-900"
        />
        <button
          type="submit"
          disabled={!newStoreName.trim()}
          data-testid="add-store-btn"
          className="min-h-[46px] px-5 rounded-2xl bg-emerald-900 hover:bg-emerald-950 disabled:opacity-45 text-sm font-bold text-white transition-colors whitespace-nowrap shrink-0"
        >
          {messages.list.openStoreBtn}
        </button>
      </form>

      {/* Full-width Ver lista completa */}
      {visibleStoreGroups.length > 0 && (
        <button
          type="button"
          data-testid="view-full-list-btn"
          onClick={() => setShowFullList(true)}
          className="w-full min-h-[48px] rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#171A21] hover:bg-slate-50 dark:hover:bg-slate-800 text-sm font-bold text-slate-800 dark:text-white transition-colors"
        >
          {messages.list.viewFullListBtn}
        </button>
      )}
    </div>
  );
};
