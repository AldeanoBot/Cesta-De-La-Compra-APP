import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Camera,
  Check,
  Edit3,
  Loader2,
  Minus,
  PackageOpen,
  Plus,
  ScanBarcode,
  Search,
  ShoppingCart,
  Store,
  Trash2,
} from 'lucide-react';
import { compressUploadedImage } from '../utils/imageUtils';
import { formatTemplate, getMessages, type Messages } from '../utils/i18n';
import {
  formatEuro,
  formatReminderTimingLabel,
  groupItemsByStore,
  type ShoppingItem,
} from '../utils/shopping';

interface ShoppingListViewProps {
  items: ShoppingItem[];
  userStores: string[];
  generatingImageIds?: Record<string, boolean>;
  messages?: Messages;
  onAddStore: (storeName: string) => void;
  onRemoveEmptyStore: (storeName: string) => void;
  onQuickAdd: (name: string, price: number, store: string) => void;
  onOpenNewModal: (defaultStore?: string) => void;
  onOpenScanner: () => void;
  onEditItem: (item: ShoppingItem) => void;
  onDeleteItem: (id: string) => void;
  onToggleSelected: (id: string) => void;
  onToggleStoreSelected: (storeKey: string, selected: boolean) => void;
  onUpdateQuantity: (id: string, delta: number) => void;
  onImportItemImage: (id: string, dataUrl: string) => void;
}

export const ShoppingListView: React.FC<ShoppingListViewProps> = ({
  items,
  userStores,
  generatingImageIds = {},
  messages: providedMessages,
  onAddStore,
  onRemoveEmptyStore,
  onQuickAdd,
  onOpenNewModal,
  onOpenScanner,
  onEditItem,
  onDeleteItem,
  onToggleSelected,
  onToggleStoreSelected,
  onUpdateQuantity,
  onImportItemImage,
}) => {
  const messages = providedMessages || getMessages('es');
  const [selectedStoreKey, setSelectedStoreKey] = useState<string | null>(null);
  const [newStoreName, setNewStoreName] = useState('');
  const [draftName, setDraftName] = useState('');
  const [draftPrice, setDraftPrice] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectionModeFilter, setSelectionModeFilter] = useState<'all' | 'selected' | 'unselected'>('all');
  const [uploadingItemId, setUploadingItemId] = useState<string | null>(null);

  // Build strict per-store groups (each group has its own independent totals)
  const storeGroups = useMemo(
    () => groupItemsByStore(items, messages.list.unassignedStore, userStores),
    [items, messages.list.unassignedStore, userStores]
  );

  // Return cleanly to directory if active store disappears
  useEffect(() => {
    if (selectedStoreKey && !storeGroups.some((g) => g.storeKey === selectedStoreKey)) {
      setSelectedStoreKey(null);
    }
  }, [selectedStoreKey, storeGroups]);

  // Reset inside-store filters when changing store
  useEffect(() => {
    setSearchQuery('');
    setSelectionModeFilter('all');
    setDraftName('');
    setDraftPrice('');
  }, [selectedStoreKey]);

  const activeGroup = useMemo(
    () => (selectedStoreKey ? storeGroups.find((g) => g.storeKey === selectedStoreKey) || null : null),
    [selectedStoreKey, storeGroups]
  );

  const filteredStoreItems = useMemo(() => {
    if (!activeGroup) return [];
    return activeGroup.items.filter((item) => {
      if (selectionModeFilter === 'selected' && !item.selected) return false;
      if (selectionModeFilter === 'unselected' && item.selected) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const hay = `${item.name} ${item.notes} ${item.category}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [activeGroup, selectionModeFilter, searchQuery]);

  const handleAddStoreSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newStoreName.trim();
    if (!trimmed) return;
    onAddStore(trimmed);
    setNewStoreName('');
  };

  const handleStoreQuickSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeGroup) return;
    const trimmed = draftName.trim();
    if (!trimmed) return;
    const price = Number(draftPrice.replace(',', '.'));
    onQuickAdd(trimmed, Number.isFinite(price) && price >= 0 ? price : 0, activeGroup.store);
    setDraftName('');
    setDraftPrice('');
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

  // =========================================================================
  // LEVEL 2: INSIDE SELECTED STORE (e.g. Mercadona or Froiz)
  // =========================================================================
  if (activeGroup) {
    const isUnassigned = activeGroup.storeKey === '__unassigned__';
    const allStoreSelected =
      activeGroup.items.length > 0 && activeGroup.items.every((item) => item.selected);
    const displayedStoreTotal =
      activeGroup.selectedCount > 0 ? activeGroup.totalSelected : activeGroup.totalAll;

    return (
      <div className="space-y-5" data-testid={`store-detail-${activeGroup.storeKey}`}>
        {/* Top Store Header with Back + Independent Account Total */}
        <section className="rounded-2xl bg-white dark:bg-stone-900 border border-[#E5E2D9] dark:border-stone-800 p-5 sm:p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              data-testid="back-to-stores-btn"
              onClick={() => setSelectedStoreKey(null)}
              className="min-h-[40px] px-3.5 rounded-xl border border-[#E5E2D9] dark:border-stone-700 bg-[#F6F5F0] dark:bg-stone-800 hover:bg-stone-200/70 dark:hover:bg-stone-700 text-xs font-semibold text-stone-800 dark:text-stone-100 flex items-center gap-2 transition-colors"
            >
              <ArrowLeft className="w-4 h-4 text-emerald-900 dark:text-emerald-400" />
              <span>{messages.list.backToStores}</span>
            </button>

            <div className="flex items-center gap-2">
              <button
                type="button"
                data-tour="scanner"
                onClick={onOpenScanner}
                className="min-h-[40px] px-3.5 rounded-xl border border-[#E5E2D9] dark:border-stone-700 text-xs font-semibold text-stone-700 dark:text-stone-200 hover:bg-[#F6F5F0] dark:hover:bg-stone-800 flex items-center gap-1.5 transition-colors"
              >
                <ScanBarcode className="w-4 h-4 text-emerald-900 dark:text-emerald-400" />
                <span>{messages.list.scanShort}</span>
              </button>

              {!isUnassigned && (
                <button
                  type="button"
                  onClick={() => onOpenNewModal(activeGroup.store)}
                  className="min-h-[40px] px-3.5 rounded-xl bg-emerald-900 hover:bg-emerald-950 text-white text-xs font-semibold flex items-center gap-1.5 transition-colors"
                >
                  <Plus className="w-4 h-4" />
                  <span>{messages.list.addMoreDetailsBtn}</span>
                </button>
              )}
            </div>
          </div>

          <div className="pt-1 border-t border-[#E5E2D9]/80 dark:border-stone-800 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="space-y-1 min-w-0">
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-amber-800 dark:text-amber-400">
                {messages.list.independentAccount}
              </p>
              <h1 className="text-2xl sm:text-3xl font-bold text-stone-900 dark:text-white tracking-tight font-display truncate">
                {activeGroup.store}
              </h1>
              <p className="text-xs text-stone-500 dark:text-stone-400 tabular-nums">
                {activeGroup.selectedCount} / {activeGroup.totalCount}{' '}
                {messages.list.filterInBasket.toLowerCase()} ·{' '}
                {formatTemplate(messages.list.storeItemCount, { count: activeGroup.totalCount })}
              </p>
            </div>

            <div className="sm:text-right rounded-xl bg-[#F6F5F0] dark:bg-stone-800/80 border border-[#E5E2D9] dark:border-stone-700 px-4 py-3 shrink-0">
              <div className="text-[11px] font-semibold text-stone-500 dark:text-stone-400">
                {formatTemplate(messages.list.storeTotalLabel, { store: activeGroup.store })}
              </div>
              <div
                data-testid="store-independent-total"
                className="text-2xl sm:text-3xl font-extrabold text-emerald-950 dark:text-white tabular-nums tracking-tight"
              >
                {formatEuro(displayedStoreTotal)}
              </div>
              {activeGroup.totalAll !== displayedStoreTotal && (
                <div className="text-[11px] text-stone-500 dark:text-stone-400 tabular-nums">
                  {formatTemplate(messages.list.storeFullListLabel, { store: activeGroup.store })}{' '}
                  <strong>{formatEuro(activeGroup.totalAll)}</strong>
                </div>
              )}
            </div>
          </div>

          {/* Direct quick-add inside this store without retyping store name */}
          {!isUnassigned && (
            <form
              onSubmit={handleStoreQuickSubmit}
              data-testid={`store-quick-add-${activeGroup.storeKey}`}
              className="pt-2 grid grid-cols-12 sm:flex sm:items-center gap-2.5"
            >
              <input
                type="text"
                value={draftName}
                onChange={(e) => setDraftName(e.target.value)}
                placeholder={formatTemplate(messages.list.addInStorePlaceholder, {
                  store: activeGroup.store,
                })}
                aria-label={formatTemplate(messages.list.addInStorePlaceholder, {
                  store: activeGroup.store,
                })}
                className="col-span-12 sm:flex-1 min-w-0 min-h-[44px] px-3.5 rounded-xl border border-[#E5E2D9] dark:border-stone-700 bg-[#F6F5F0]/70 dark:bg-stone-800 text-sm text-stone-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-800"
              />
              <input
                type="text"
                inputMode="decimal"
                value={draftPrice}
                onChange={(e) => setDraftPrice(e.target.value)}
                placeholder={messages.list.quickPricePlaceholder}
                aria-label={`${messages.list.quickPricePlaceholder} ${activeGroup.store}`}
                className="col-span-5 sm:w-28 min-h-[44px] px-3 rounded-xl border border-[#E5E2D9] dark:border-stone-700 bg-[#F6F5F0]/70 dark:bg-stone-800 text-sm tabular-nums text-stone-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-800"
              />
              <button
                type="submit"
                disabled={!draftName.trim()}
                className="col-span-7 sm:w-auto min-h-[44px] px-5 rounded-xl bg-emerald-900 hover:bg-emerald-950 disabled:opacity-40 text-white text-sm font-semibold flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
              >
                <Plus className="w-4 h-4" />
                <span>{messages.list.addBtn}</span>
              </button>
            </form>
          )}
        </section>

        {/* Search + Filter strip inside store */}
        {activeGroup.items.length > 0 && (
          <div className="flex flex-col sm:flex-row gap-2.5 items-stretch sm:items-center justify-between">
            <div className="relative flex-1 min-w-0">
              <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={messages.list.searchPlaceholder}
                aria-label={messages.list.searchPlaceholder}
                className="w-full min-h-[42px] pl-10 pr-4 rounded-xl border border-[#E5E2D9] dark:border-stone-800 bg-white dark:bg-stone-900 text-sm text-stone-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-800"
              />
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <div className="flex items-center gap-1 p-1 bg-stone-200/70 dark:bg-stone-800 rounded-xl">
                {(['all', 'selected', 'unselected'] as const).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setSelectionModeFilter(mode)}
                    className={`min-h-[34px] px-3 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                      selectionModeFilter === mode
                        ? 'bg-white dark:bg-stone-900 text-stone-900 dark:text-white shadow-sm'
                        : 'text-stone-600 dark:text-stone-300 hover:text-stone-900'
                    }`}
                  >
                    {mode === 'all'
                      ? messages.list.filterAll
                      : mode === 'selected'
                        ? messages.list.filterInBasket
                        : messages.list.filterUnselected}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => onToggleStoreSelected(activeGroup.storeKey, !allStoreSelected)}
                className="min-h-[42px] px-3 rounded-xl border border-[#E5E2D9] dark:border-stone-800 bg-white dark:bg-stone-900 text-xs font-semibold text-emerald-900 dark:text-emerald-400 hover:bg-[#F6F5F0] whitespace-nowrap"
              >
                {allStoreSelected ? messages.list.deselectAll : messages.list.selectAll}
              </button>
            </div>
          </div>
        )}

        {/* Store Product List */}
        {filteredStoreItems.length === 0 ? (
          <div className="rounded-2xl bg-white dark:bg-stone-900 border border-[#E5E2D9] dark:border-stone-800 p-8 text-center space-y-3">
            <PackageOpen className="w-10 h-10 text-stone-400 mx-auto" />
            <p className="text-sm text-stone-600 dark:text-stone-300 max-w-md mx-auto">
              {activeGroup.items.length === 0
                ? formatTemplate(messages.list.emptyStoreBody, { store: activeGroup.store })
                : messages.list.emptyFilteredTitle}
            </p>
          </div>
        ) : (
          <section
            aria-label={activeGroup.store}
            data-testid="shopping-items-list"
            className="rounded-2xl bg-white dark:bg-stone-900 border border-[#E5E2D9] dark:border-stone-800 divide-y divide-[#E5E2D9]/70 dark:divide-stone-800 overflow-hidden"
          >
            {filteredStoreItems.map((item) => {
              const lineTotal = item.price * item.quantity;
              const isGeneratingImage = Boolean(generatingImageIds[item.id]) && !item.imageUrl;
              const isUploading = uploadingItemId === item.id;

              return (
                <article
                  key={item.id}
                  className={`p-4 sm:p-5 flex gap-3.5 items-start transition-opacity ${
                    item.selected ? '' : 'opacity-65'
                  }`}
                >
                  {/* Selection Checkbox */}
                  <button
                    type="button"
                    role="checkbox"
                    aria-checked={item.selected}
                    aria-label={`Seleccionar ${item.name}`}
                    onClick={() => onToggleSelected(item.id)}
                    className={`mt-1 min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl border transition-colors shrink-0 ${
                      item.selected
                        ? 'bg-emerald-900 border-emerald-900 text-white'
                        : 'bg-[#F6F5F0] dark:bg-stone-800 border-stone-300 dark:border-stone-700 text-transparent hover:border-emerald-800'
                    }`}
                  >
                    <Check className="w-5 h-5" strokeWidth={2.5} />
                  </button>

                  {/* Realistic Product Photo + 1-Tap Direct Upload */}
                  <div className="shrink-0 flex flex-col items-center gap-1.5">
                    <label
                      className="group relative w-16 h-16 sm:w-[72px] sm:h-[72px] rounded-xl overflow-hidden bg-[#F6F5F0] dark:bg-stone-800 border border-[#E5E2D9] dark:border-stone-700 flex items-center justify-center cursor-pointer"
                      title={
                        item.imageSource === 'upload'
                          ? messages.list.changePhotoQuick
                          : messages.list.uploadPhotoQuick
                      }
                    >
                      {isUploading ? (
                        <Loader2 className="w-5 h-5 animate-spin text-emerald-900 dark:text-emerald-400" />
                      ) : item.imageUrl ? (
                        <img
                          src={item.imageUrl}
                          alt={item.name}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      ) : isGeneratingImage ? (
                        <Loader2 className="w-5 h-5 animate-spin text-emerald-900 dark:text-emerald-400" />
                      ) : (
                        <ShoppingCart className="w-5 h-5 text-stone-400" />
                      )}

                      <span className="absolute bottom-1 right-1 h-6 w-6 rounded-lg bg-stone-900/75 text-white flex items-center justify-center shadow-sm group-hover:bg-emerald-900 transition-colors">
                        <Camera className="w-3.5 h-3.5" />
                      </span>
                      <input
                        type="file"
                        accept="image/*"
                        aria-label={`${messages.list.uploadPhotoQuick} ${item.name}`}
                        onChange={(e) => void handleDirectRowPhotoImport(item.id, e)}
                        className="sr-only"
                      />
                    </label>
                  </div>

                  {/* Product Details & Controls */}
                  <div className="flex-1 min-w-0 space-y-1.5">
                    <div className="flex items-start justify-between gap-3">
                      <h2 className="text-sm sm:text-base font-bold text-stone-900 dark:text-white leading-snug">
                        {item.name}
                      </h2>
                      <div className="text-right shrink-0">
                        <div className="text-base font-extrabold text-stone-900 dark:text-white tabular-nums">
                          {formatEuro(lineTotal)}
                        </div>
                        {item.quantity > 1 && (
                          <div className="text-[11px] text-stone-400 tabular-nums">
                            {formatEuro(item.price)} / ud
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-stone-500 dark:text-stone-400">
                      <span>{item.category}</span>
                      {item.imageSource === 'upload' && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-emerald-900 dark:text-emerald-400 font-medium">
                            {messages.modal.importedByBuyer}
                          </span>
                        </>
                      )}
                      {item.buyDate && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="tabular-nums">
                            {messages.list.noticePrefix} {item.buyDate} (
                            {formatReminderTimingLabel(item.reminderTiming, item.customHoursBefore)})
                          </span>
                        </>
                      )}
                    </div>

                    {item.notes && (
                      <p className="text-xs text-stone-500 dark:text-stone-400 leading-relaxed">
                        {item.notes}
                      </p>
                    )}

                    <div className="pt-1.5 flex flex-wrap items-center justify-between gap-2">
                      <div className="inline-flex items-center rounded-xl border border-[#E5E2D9] dark:border-stone-700 bg-[#F6F5F0] dark:bg-stone-800">
                        <button
                          type="button"
                          aria-label={`Reducir cantidad de ${item.name}`}
                          onClick={() => onUpdateQuantity(item.id, -1)}
                          className="min-h-[36px] min-w-[36px] flex items-center justify-center text-stone-600 dark:text-stone-300 hover:text-stone-900"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="px-2.5 text-xs font-bold tabular-nums text-stone-900 dark:text-white">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          aria-label={`Aumentar cantidad de ${item.name}`}
                          onClick={() => onUpdateQuantity(item.id, 1)}
                          className="min-h-[36px] min-w-[36px] flex items-center justify-center text-stone-600 dark:text-stone-300 hover:text-stone-900"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          aria-label={`${messages.list.edit} ${item.name}`}
                          onClick={() => onEditItem(item)}
                          className="min-h-[36px] px-3 rounded-xl text-xs font-semibold text-stone-600 dark:text-stone-300 hover:bg-[#F6F5F0] dark:hover:bg-stone-800 flex items-center gap-1.5"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                          <span>{messages.list.edit}</span>
                        </button>
                        <button
                          type="button"
                          aria-label={`Eliminar ${item.name}`}
                          onClick={() => onDeleteItem(item.id)}
                          className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-xl text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </section>
        )}
      </div>
    );
  }

  // =========================================================================
  // LEVEL 1: MODERNIST STORE DIRECTORY (Mercadona, Froiz, etc.)
  // =========================================================================
  return (
    <div className="space-y-6">
      {/* Add Shopping Place Header Card */}
      <section className="rounded-2xl bg-white dark:bg-stone-900 border border-[#E5E2D9] dark:border-stone-800 p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="min-w-0">
            <h1 className="text-2xl sm:text-3xl font-bold text-stone-900 dark:text-white tracking-tight font-display">
              {messages.list.title}
            </h1>
            <p className="text-xs sm:text-sm text-stone-500 dark:text-stone-400 mt-1">
              {messages.list.subtitle}
            </p>
          </div>

          <button
            type="button"
            data-tour="scanner"
            onClick={onOpenScanner}
            className="min-h-[42px] px-4 rounded-xl border border-[#E5E2D9] dark:border-stone-700 text-stone-700 dark:text-stone-200 text-xs font-semibold flex items-center justify-center gap-2 hover:bg-[#F6F5F0] dark:hover:bg-stone-800 transition-colors whitespace-nowrap shrink-0 self-start sm:self-auto"
          >
            <ScanBarcode className="w-4 h-4 text-emerald-900 dark:text-emerald-400" />
            <span>{messages.list.scanCode}</span>
          </button>
        </div>

        <form onSubmit={handleAddStoreSubmit} className="flex flex-col sm:flex-row gap-2.5">
          <div className="relative flex-1">
            <Store className="w-4 h-4 text-emerald-900 dark:text-emerald-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={newStoreName}
              onChange={(e) => setNewStoreName(e.target.value)}
              placeholder={messages.list.addStorePlaceholder}
              aria-label={messages.list.addStoreHeading}
              data-testid="add-store-input"
              className="w-full min-h-[46px] pl-10 pr-3.5 rounded-xl border border-[#E5E2D9] dark:border-stone-700 bg-[#F6F5F0]/70 dark:bg-stone-800 text-sm text-stone-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-800"
            />
          </div>
          <button
            type="submit"
            disabled={!newStoreName.trim()}
            data-testid="add-store-btn"
            className="min-h-[46px] px-5 rounded-xl bg-emerald-900 hover:bg-emerald-950 disabled:opacity-40 text-white text-sm font-semibold flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>{messages.list.addStoreBtn}</span>
          </button>
        </form>
      </section>

      {/* Store Cards Directory or Clean Brand-New Empty State */}
      {storeGroups.length === 0 ? (
        <div className="rounded-2xl bg-white dark:bg-stone-900 border border-[#E5E2D9] dark:border-stone-800 p-8 sm:p-10 text-center space-y-3">
          <Store className="w-10 h-10 text-emerald-900/60 dark:text-emerald-400/70 mx-auto" />
          <h2 className="text-lg font-bold text-stone-900 dark:text-white font-display">
            {messages.list.emptyListTitle}
          </h2>
          <p className="text-sm text-stone-500 dark:text-stone-400 max-w-md mx-auto">
            {messages.list.emptyBody}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          <p className="text-xs font-medium text-stone-500 dark:text-stone-400 px-1">
            {messages.list.directoryHint}
          </p>

          <div
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4"
            data-testid="store-directory-grid"
          >
            {storeGroups.map((group) => {
              const isUnassigned = group.storeKey === '__unassigned__';
              const storeTotal = group.selectedCount > 0 ? group.totalSelected : group.totalAll;
              const previewThumbs = group.items
                .filter((i) => Boolean(i.imageUrl))
                .slice(0, 3);

              return (
                <div
                  key={group.storeKey}
                  data-testid={`store-card-${group.storeKey}`}
                  className="group relative rounded-2xl bg-white dark:bg-stone-900 border border-[#E5E2D9] dark:border-stone-800 hover:border-emerald-900/50 dark:hover:border-emerald-500/50 transition-all overflow-hidden flex flex-col justify-between"
                >
                  {/* Main clickable button to enter ONLY this store's list */}
                  <button
                    type="button"
                    data-testid={`open-store-${group.storeKey}`}
                    onClick={() => setSelectedStoreKey(group.storeKey)}
                    className="w-full p-5 text-left flex-1 flex flex-col justify-between gap-4 focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-emerald-800"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0 space-y-1">
                        <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-amber-800 dark:text-amber-400">
                          {messages.list.independentAccount}
                        </p>
                        <h2 className="text-xl font-bold text-stone-900 dark:text-white tracking-tight font-display truncate">
                          {group.store}
                        </h2>
                      </div>
                      <span className="h-9 w-9 rounded-xl bg-[#F6F5F0] dark:bg-stone-800 text-emerald-900 dark:text-emerald-400 flex items-center justify-center shrink-0 group-hover:bg-emerald-900 group-hover:text-white transition-colors">
                        <ArrowRight className="w-4 h-4" />
                      </span>
                    </div>

                    {/* Preview thumbnails of realistic product photos inside this store */}
                    {previewThumbs.length > 0 && (
                      <div className="flex items-center gap-2">
                        {previewThumbs.map((thumb) => (
                          <div
                            key={thumb.id}
                            className="w-11 h-11 rounded-lg overflow-hidden border border-[#E5E2D9] dark:border-stone-700 bg-[#F6F5F0]"
                          >
                            <img
                              src={thumb.imageUrl}
                              alt=""
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-cover"
                            />
                          </div>
                        ))}
                        {group.items.length > previewThumbs.length && (
                          <span className="text-xs font-semibold text-stone-500 dark:text-stone-400 pl-1 tabular-nums">
                            +{group.items.length - previewThumbs.length}
                          </span>
                        )}
                      </div>
                    )}

                    <div className="pt-3 border-t border-[#E5E2D9]/80 dark:border-stone-800 flex items-baseline justify-between gap-2">
                      <span className="text-xs font-medium text-stone-500 dark:text-stone-400 tabular-nums">
                        {formatTemplate(messages.list.storeItemCount, { count: group.totalCount })}
                      </span>
                      <span
                        data-testid={`store-card-total-${group.storeKey}`}
                        className="text-xl font-extrabold text-emerald-950 dark:text-white tabular-nums tracking-tight"
                      >
                        {formatEuro(storeTotal)}
                      </span>
                    </div>
                  </button>

                  {/* Remove store button (non-nested sibling, shown when store is empty) */}
                  {group.items.length === 0 && !isUnassigned && (
                    <div className="px-5 pb-3.5 pt-0 flex justify-end">
                      <button
                        type="button"
                        onClick={() => onRemoveEmptyStore(group.store)}
                        aria-label={`${messages.list.removeEmptyStore} ${group.store}`}
                        className="min-h-[34px] px-2.5 rounded-lg text-xs font-medium text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 flex items-center gap-1"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>{messages.list.removeEmptyStore}</span>
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
