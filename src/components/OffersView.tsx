import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Clock, Globe, Loader2, MapPin, Plus, Store, Tag } from 'lucide-react';
import { getMessages, type Messages } from '../utils/i18n';
import {
  fetchLiveOffersCrossPlatform,
  loadSavedGeoLocation,
  loadSavedNearbySupermarkets,
  requestLocationAndFetchNearby,
  splitOffersByUserAndNearby,
  type GeoLocationInfo,
  type NearbySupermarket,
} from '../utils/nativeBridge';
import {
  formatEuro,
  rankOffersForUserStores,
  resolveRealisticProductPhotoUrl,
  type RankedOffer,
  type ShoppingItem,
  type StoreOffer,
} from '../utils/shopping';

const DEFAULT_OFFER_STORES = [
  'Mercadona',
  'Lidl',
  'Carrefour',
  'Dia',
  'Aldi',
  'Alcampo',
  'Consum',
  'Eroski',
  'Hipercor',
  'Spar',
  'El Corte Inglés',
  'Frutería local',
  'Primor',
  'Farmacia',
];

let lastLiveOffersFetchMs = 0;

type OfferScopeFilter = 'all_stores' | 'my_stores';

interface OffersViewProps {
  items: ShoppingItem[];
  offers: StoreOffer[];
  favoriteStores: string[];
  messages?: Messages;
  onToggleFavoriteStore: (store: string) => void;
  onAddOfferToCart: (offer: StoreOffer) => void;
  onAppendAiOffers: (newOffers: StoreOffer[]) => void;
}

export const OffersView: React.FC<OffersViewProps> = ({
  items,
  offers,
  favoriteStores,
  messages: providedMessages,
  onToggleFavoriteStore,
  onAddOfferToCart,
  onAppendAiOffers,
}) => {
  const messages = providedMessages || getMessages('es');
  const [scopeFilter, setScopeFilter] = useState<OfferScopeFilter>('all_stores');
  const [selectedStoreFilter, setSelectedStoreFilter] = useState<string>('all');
  const [newStoreInput, setNewStoreInput] = useState('');
  const [isLoadingAi, setIsLoadingAi] = useState(false);
  const [aiError, setAiError] = useState('');
  const [addedIds, setAddedIds] = useState<Record<string, boolean>>({});
  const [lastUpdatedAt, setLastUpdatedAt] = useState<Date>(() => new Date());

  const [geoLocation, setGeoLocation] = useState<GeoLocationInfo | null>(() => loadSavedGeoLocation());
  const [nearbySupermarkets, setNearbySupermarkets] = useState<NearbySupermarket[]>(() =>
    loadSavedNearbySupermarkets()
  );
  const [locating, setLocating] = useState(false);
  const [locationNotice, setLocationNotice] = useState('');

  const userItemStores = useMemo(
    () => Array.from(new Set(items.map((i) => i.store.trim()).filter(Boolean))),
    [items]
  );
  const activeStores = useMemo(
    () => Array.from(new Set([...userItemStores, ...favoriteStores])),
    [userItemStores, favoriteStores]
  );
  const effectiveStores = activeStores.length > 0 ? activeStores : DEFAULT_OFFER_STORES;

  const rankedAll = useMemo(
    () => rankOffersForUserStores(offers, items, favoriteStores),
    [offers, items, favoriteStores]
  );

  const scopedOffers = useMemo(
    () => (scopeFilter === 'my_stores' ? rankedAll.filter((o) => o.matchesUserStore) : rankedAll),
    [rankedAll, scopeFilter]
  );

  const visibleOffers = useMemo(
    () =>
      selectedStoreFilter === 'all'
        ? scopedOffers
        : scopedOffers.filter(
            (o) => o.store.toLowerCase() === selectedStoreFilter.toLowerCase()
          ),
    [scopedOffers, selectedStoreFilter]
  );

  const { myStoreOffers, otherNearbyOffers } = useMemo(
    () => splitOffersByUserAndNearby(visibleOffers, activeStores, nearbySupermarkets),
    [visibleOffers, activeStores, nearbySupermarkets]
  );

  useEffect(() => {
    if (
      selectedStoreFilter !== 'all' &&
      !scopedOffers.some((o) => o.store.toLowerCase() === selectedStoreFilter.toLowerCase())
    ) {
      setSelectedStoreFilter('all');
    }
  }, [scopedOffers, selectedStoreFilter]);

  const handleAddCustomStore = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newStoreInput.trim();
    if (!trimmed) return;
    if (!favoriteStores.some((s) => s.toLowerCase() === trimmed.toLowerCase())) {
      onToggleFavoriteStore(trimmed);
    }
    setNewStoreInput('');
  };

  const handleRefreshLocation = useCallback(async () => {
    setLocating(true);
    setLocationNotice('');
    try {
      const res = await requestLocationAndFetchNearby();
      if (res.location) {
        setGeoLocation(res.location);
      }
      if (res.nearbySupermarkets.length > 0) {
        setNearbySupermarkets(res.nearbySupermarkets);
      }
      if (res.status === 'granted') {
        const place = res.location?.cityLabel ? `en ${res.location.cityLabel}` : 'cerca de ti';
        setLocationNotice(
          res.nearbySupermarkets.length > 0
            ? `Ubicación actualizada (${place}): ${res.nearbySupermarkets.length} comercios cercanos detectados.`
            : `Ubicación actualizada (${place}). Mostrando ofertas de supermercados cercanos.`
        );
      } else {
        setLocationNotice(
          'No se pudo obtener tu GPS exacto ahora. Mostramos igualmente ofertas de todos los supermercados cercanos habituales.'
        );
      }
    } finally {
      setLocating(false);
    }
  }, []);

  const handleFetchLiveOffers = useCallback(
    async (silent = false) => {
      if (!silent) {
        setAiError('');
      }
      setIsLoadingAi(true);
      try {
        const res = await fetchLiveOffersCrossPlatform(
          effectiveStores,
          items.map((i) => i.name),
          nearbySupermarkets
        );
        lastLiveOffersFetchMs = Date.now();
        setLastUpdatedAt(res.updatedAt ? new Date(res.updatedAt) : new Date());
        if (Array.isArray(res.offers) && res.offers.length > 0) {
          onAppendAiOffers(res.offers);
        }
      } catch {
        if (!silent) {
          setAiError('No se pudieron actualizar ofertas nuevas ahora. Mostramos el catálogo guardado.');
        }
      } finally {
        setIsLoadingAi(false);
      }
    },
    [effectiveStores, items, nearbySupermarkets, onAppendAiOffers]
  );

  // Automatic 24/7 live refresh on mount (if older than 90s) + periodic refresh every 3 minutes
  useEffect(() => {
    if (Date.now() - lastLiveOffersFetchMs > 90_000) {
      void handleFetchLiveOffers(true);
    }
    const interval = window.setInterval(() => {
      void handleFetchLiveOffers(true);
    }, 180_000);
    return () => window.clearInterval(interval);
  }, [handleFetchLiveOffers]);

  const formattedTime = lastUpdatedAt.toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  });

  const renderOfferCard = (
    offer: RankedOffer & { nearbyDistanceLabel?: string }
  ) => {
    const wasAdded = addedIds[offer.id];
    return (
      <article
        key={offer.id}
        data-testid={`offer-card-${offer.id}`}
        className="flex flex-col justify-between rounded-2xl bg-white dark:bg-[#171A21] border border-slate-200 dark:border-slate-800 overflow-hidden shadow-2xs hover:border-slate-300 dark:hover:border-slate-700 transition-colors"
      >
        <div>
          <div className="relative aspect-[4/3] w-full bg-slate-50 dark:bg-slate-800 overflow-hidden">
            {offer.imageUrl ? (
              <img
                src={offer.imageUrl}
                alt={offer.title}
                referrerPolicy="no-referrer"
                onError={(e) => {
                  const fallback = resolveRealisticProductPhotoUrl(
                    offer.title,
                    offer.category
                  );
                  if (
                    e.currentTarget.src !== fallback &&
                    !e.currentTarget.dataset.fallbackApplied
                  ) {
                    e.currentTarget.dataset.fallbackApplied = '1';
                    e.currentTarget.src = fallback;
                  }
                }}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center bg-slate-50 dark:bg-slate-800 text-emerald-900 dark:text-emerald-300 px-4 text-center">
                <Tag className="w-8 h-8 mb-2 opacity-70" />
                <span className="text-xs font-semibold">{offer.store}</span>
              </div>
            )}
          </div>

          <div className="p-4 space-y-2">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500 dark:text-slate-400">
              <span className="font-semibold text-emerald-900 dark:text-emerald-400">
                {offer.store}
              </span>
              {offer.nearbyDistanceLabel && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1 font-semibold text-sky-800 dark:text-sky-300">
                    <MapPin className="w-3 h-3" />
                    <span>{offer.nearbyDistanceLabel}</span>
                  </span>
                </>
              )}
              <span aria-hidden="true">·</span>
              <span>{offer.validUntil}</span>
              {offer.matchesUserStore && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-medium text-slate-700 dark:text-slate-200">
                    {messages.offers.yourStoreBadge}
                  </span>
                </>
              )}
            </div>

            <h3 className="text-base font-bold text-slate-900 dark:text-white leading-snug">
              {offer.title}
            </h3>

            {offer.notes && (
              <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-2">
                {offer.notes}
              </p>
            )}
          </div>
        </div>

        <div className="px-4 pb-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
          <div>
            <div className="flex items-baseline gap-2">
              <span className="text-xl font-extrabold text-slate-900 dark:text-white tabular-nums">
                {formatEuro(offer.offerPrice)}
              </span>
              {offer.originalPrice > offer.offerPrice && (
                <span className="text-xs text-slate-400 line-through tabular-nums">
                  {formatEuro(offer.originalPrice)}
                </span>
              )}
            </div>
            <p className="text-xs font-semibold text-emerald-900 dark:text-emerald-400 tabular-nums">
              {offer.savingsEuro > 0
                ? `${messages.offers.youSave} ${formatEuro(offer.savingsEuro)} (${offer.discountLabel})`
                : offer.discountLabel}
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              onAddOfferToCart(offer);
              setAddedIds((prev) => ({ ...prev, [offer.id]: true }));
            }}
            className={`min-h-[42px] px-4 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
              wasAdded
                ? 'bg-slate-900 dark:bg-slate-700 text-white'
                : 'bg-emerald-900 hover:bg-emerald-950 text-white'
            }`}
          >
            <Plus className="w-4 h-4" />
            <span>{wasAdded ? messages.offers.added : messages.offers.add}</span>
          </button>
        </div>
      </article>
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white tracking-tight font-display text-balance">
            {messages.offers.title}
          </h1>
          <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-sm text-slate-600 dark:text-slate-400">
            <span>{messages.offers.subtitle}</span>
            <span
              data-testid="offers-live-status"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-900 dark:text-emerald-400 tabular-nums"
            >
              <Clock className="w-3.5 h-3.5" />
              <span>
                {messages.offers.live247Badge} · {messages.offers.updatedAtLabel} {formattedTime}
              </span>
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            data-testid="offers-refresh-location-btn"
            onClick={() => void handleRefreshLocation()}
            disabled={locating}
            className="min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#171A21] hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-100 text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0 disabled:opacity-50"
          >
            {locating ? (
              <Loader2 className="w-4 h-4 animate-spin text-emerald-900 dark:text-emerald-400" />
            ) : (
              <MapPin className="w-4 h-4 text-emerald-900 dark:text-emerald-400" />
            )}
            <span>
              {geoLocation?.cityLabel ? `Zona: ${geoLocation.cityLabel}` : 'Detectar cercanos'}
            </span>
          </button>

          <button
            type="button"
            data-testid="fetch-live-offers-btn"
            onClick={() => void handleFetchLiveOffers(false)}
            disabled={isLoadingAi}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-emerald-900 hover:bg-emerald-950 text-white text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0 disabled:opacity-50 shadow-2xs"
          >
            {isLoadingAi ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Globe className="w-4 h-4" />
            )}
            <span>{messages.offers.aiButton}</span>
          </button>
        </div>
      </div>

      {locationNotice && (
        <div
          role="status"
          className="rounded-xl border border-sky-200 dark:border-sky-900 bg-sky-50 dark:bg-sky-950/30 px-4 py-2.5 text-xs font-medium text-sky-900 dark:text-sky-200 flex items-center gap-2"
        >
          <MapPin className="w-4 h-4 shrink-0" />
          <span>{locationNotice}</span>
        </div>
      )}

      {aiError && (
        <div
          role="alert"
          className="rounded-xl border border-amber-200 dark:border-amber-900 bg-amber-50 dark:bg-amber-950/40 px-4 py-3 text-sm text-amber-800 dark:text-amber-200"
        >
          {aiError}
        </div>
      )}

      {/* Filter card: All Supermarkets vs My Stores Only + Store Dropdown */}
      <section className="rounded-2xl bg-white dark:bg-[#171A21] border border-slate-200 dark:border-slate-800 p-4 sm:p-5 space-y-3.5 shadow-2xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* Scope Toggle: All Supermarkets vs Only My Sites */}
          <div
            role="tablist"
            aria-label={messages.offers.filterAllStores}
            className="inline-flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800"
          >
            <button
              type="button"
              role="tab"
              aria-selected={scopeFilter === 'all_stores'}
              data-testid="offers-scope-all"
              onClick={() => setScopeFilter('all_stores')}
              className={`min-h-[36px] px-3 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                scopeFilter === 'all_stores'
                  ? 'bg-white dark:bg-[#171A21] text-slate-900 dark:text-white shadow-2xs'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
              }`}
            >
              {messages.offers.filterAllStores} ({rankedAll.length})
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={scopeFilter === 'my_stores'}
              data-testid="offers-scope-mine"
              onClick={() => setScopeFilter('my_stores')}
              className={`min-h-[36px] px-3 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                scopeFilter === 'my_stores'
                  ? 'bg-white dark:bg-[#171A21] text-slate-900 dark:text-white shadow-2xs'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
              }`}
            >
              {messages.offers.filterMyStores} ({activeStores.length})
            </button>
          </div>

          {scopedOffers.length > 0 && (
            <select
              aria-label={messages.offers.allOffers}
              data-testid="offers-store-filter"
              value={selectedStoreFilter}
              onChange={(e) => setSelectedStoreFilter(e.target.value)}
              className="min-h-[38px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200"
            >
              <option value="all">
                {messages.offers.allOffers} ({scopedOffers.length})
              </option>
              {Array.from(new Set(scopedOffers.map((o) => o.store))).map((storeName) => (
                <option key={storeName} value={storeName}>
                  {storeName}
                </option>
              ))}
            </select>
          )}
        </div>

        <form onSubmit={handleAddCustomStore} className="flex items-center gap-2">
          <input
            type="text"
            value={newStoreInput}
            onChange={(e) => setNewStoreInput(e.target.value)}
            placeholder={messages.offers.addStorePlaceholder}
            aria-label={messages.offers.addStorePlaceholder}
            className="flex-1 min-h-[40px] px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-900"
          />
          <button
            type="submit"
            disabled={!newStoreInput.trim()}
            className="min-h-[40px] px-4 rounded-xl bg-emerald-900 hover:bg-emerald-950 disabled:opacity-40 text-white text-xs font-semibold whitespace-nowrap shrink-0"
          >
            {messages.offers.addStoreBtn}
          </button>
        </form>

        {activeStores.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 mr-1">
              {messages.offers.yourStores}:
            </span>
            {activeStores.map((storeName) => (
              <button
                key={storeName}
                type="button"
                onClick={() => onToggleFavoriteStore(storeName)}
                className="min-h-[34px] px-3 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 bg-slate-900 dark:bg-emerald-900 text-white"
              >
                {storeName}
              </button>
            ))}
          </div>
        )}
      </section>

      {/* Two-tier Offers Layout:
          1. Added Stores Offers ("Ofertas de tus sitios añadidos")
          2. Below it: Other Supermarkets Near Your Location ("Otros supermercados cerca de tu ubicación") */}
      {visibleOffers.length === 0 ? (
        <div
          data-testid="offers-empty-state"
          className="rounded-2xl bg-white dark:bg-[#171A21] border border-slate-200 dark:border-slate-800 p-8 text-center space-y-2"
        >
          {isLoadingAi ? (
            <Loader2 className="w-10 h-10 text-emerald-900 dark:text-emerald-400 animate-spin mx-auto" />
          ) : (
            <Store className="w-10 h-10 text-slate-400 mx-auto" />
          )}
          <h2 className="text-base font-bold text-slate-900 dark:text-white font-display">
            {scopeFilter === 'my_stores' && activeStores.length === 0
              ? messages.offers.emptyMyStoresTitle
              : messages.offers.emptyStoresTitle}
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto">
            {scopeFilter === 'my_stores' && activeStores.length === 0
              ? messages.offers.emptyMyStoresBody
              : messages.offers.emptyStoresBody}
          </p>
        </div>
      ) : (
        <div className="space-y-8" data-testid="offers-grid">
          {myStoreOffers.length > 0 && (
            <section className="space-y-3" data-testid="offers-my-stores-section">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-lg font-bold text-slate-900 dark:text-white font-display flex items-center gap-2">
                  <Store className="w-4 h-4 text-emerald-900 dark:text-emerald-400" />
                  <span>Ofertas de tus sitios añadidos ({myStoreOffers.length})</span>
                </h2>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {myStoreOffers.map((offer) => renderOfferCard(offer))}
              </div>
            </section>
          )}

          {otherNearbyOffers.length > 0 && (
            <section className="space-y-3" data-testid="offers-nearby-section">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-lg font-bold text-slate-900 dark:text-white font-display flex items-center gap-2">
                    <MapPin className="w-4 h-4 text-sky-700 dark:text-sky-400" />
                    <span>
                      {activeStores.length > 0
                        ? `Otros sitios cerca de tu ubicación (${otherNearbyOffers.length})`
                        : `Supermercados cerca de tu ubicación y ofertas generales (${otherNearbyOffers.length})`}
                    </span>
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    {geoLocation?.cityLabel
                      ? `Ordenado según comercios próximos a ${geoLocation.cityLabel}`
                      : 'Ofertas de otros supermercados que aún no has añadido a tu lista'}
                  </p>
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {otherNearbyOffers.map((offer) => renderOfferCard(offer))}
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
};
