import React, { useState } from 'react';
import { Loader2, Plus, Sparkles, Store, Tag } from 'lucide-react';
import { getMessages, type Messages } from '../utils/i18n';
import {
  formatEuro,
  rankOffersForUserStores,
  type ShoppingItem,
  type StoreOffer,
} from '../utils/shopping';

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
  const [selectedStoreFilter, setSelectedStoreFilter] = useState<string>('all');
  const [newStoreInput, setNewStoreInput] = useState('');
  const [isLoadingAi, setIsLoadingAi] = useState(false);
  const [aiError, setAiError] = useState('');
  const [addedIds, setAddedIds] = useState<Record<string, boolean>>({});

  const userItemStores = Array.from(
    new Set(items.map((i) => i.store.trim()).filter(Boolean))
  );
  const activeStores = Array.from(new Set([...userItemStores, ...favoriteStores]));

  const rankedAll = rankOffersForUserStores(offers, items, favoriteStores);
  const matchingOffers =
    activeStores.length > 0
      ? rankedAll.filter((o) => o.matchesUserStore || o.id.startsWith('ai-'))
      : rankedAll.filter((o) => o.id.startsWith('ai-'));

  const visibleOffers =
    selectedStoreFilter === 'all'
      ? matchingOffers
      : matchingOffers.filter(
          (o) => o.store.toLowerCase() === selectedStoreFilter.toLowerCase()
        );

  const handleAddCustomStore = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newStoreInput.trim();
    if (!trimmed) return;
    if (!favoriteStores.some((s) => s.toLowerCase() === trimmed.toLowerCase())) {
      onToggleFavoriteStore(trimmed);
    }
    setNewStoreInput('');
  };

  const handleFetchAiOffers = async () => {
    setAiError('');
    setIsLoadingAi(true);
    try {
      const resp = await fetch('/api/ai/offers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          stores: activeStores,
          itemNames: items.map((i) => i.name),
        }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        setAiError(data.error || 'No se pudieron obtener ofertas recomendadas ahora.');
        return;
      }
      if (Array.isArray(data.offers) && data.offers.length > 0) {
        onAppendAiOffers(data.offers);
      }
    } catch {
      setAiError('Error de conexión al buscar ofertas personalizadas.');
    } finally {
      setIsLoadingAi(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-stone-900 dark:text-white tracking-tight font-display text-balance">
            {messages.offers.title}
          </h1>
          <p className="text-sm text-stone-600 dark:text-stone-400 mt-1">
            {messages.offers.subtitle}
          </p>
        </div>

        <button
          type="button"
          onClick={handleFetchAiOffers}
          disabled={isLoadingAi}
          className="min-h-[44px] px-4 py-2 rounded-xl bg-emerald-900 hover:bg-emerald-950 text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0 disabled:opacity-50"
        >
          {isLoadingAi ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <Sparkles className="w-4 h-4" />
          )}
          <span>{messages.offers.aiButton}</span>
        </button>
      </div>

      {aiError && (
        <div
          role="alert"
          className="rounded-xl border border-amber-200 dark:border-amber-900 bg-amber-50 dark:bg-amber-950/40 px-4 py-3 text-sm text-amber-800 dark:text-amber-200"
        >
          {aiError}
        </div>
      )}

      {/* User preferred stores selector + clean store filter */}
      <section className="rounded-2xl bg-white dark:bg-stone-900 border border-[#E5E2D9] dark:border-stone-800 p-4 sm:p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-stone-900 dark:text-white">
            <Store className="w-4 h-4 text-emerald-900 dark:text-emerald-400" />
            <span>{messages.offers.yourStores}</span>
          </div>

          {matchingOffers.length > 0 && (
            <select
              aria-label={messages.offers.allOffers}
              value={selectedStoreFilter}
              onChange={(e) => setSelectedStoreFilter(e.target.value)}
              className="min-h-[38px] px-3 rounded-xl border border-[#E5E2D9] dark:border-stone-700 bg-[#F6F5F0] dark:bg-stone-800 text-xs font-semibold text-stone-700 dark:text-stone-200"
            >
              <option value="all">
                {messages.offers.allOffers} ({matchingOffers.length})
              </option>
              {Array.from(new Set(matchingOffers.map((o) => o.store))).map((storeName) => (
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
            className="flex-1 min-h-[40px] px-3.5 rounded-xl border border-[#E5E2D9] dark:border-stone-700 bg-[#F6F5F0]/70 dark:bg-stone-800 text-sm text-stone-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-800"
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
          <div className="flex flex-wrap gap-1.5">
            {activeStores.map((storeName) => (
              <button
                key={storeName}
                type="button"
                onClick={() => onToggleFavoriteStore(storeName)}
                className="min-h-[36px] px-3 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 bg-stone-900 dark:bg-emerald-900 text-white"
              >
                {storeName}
              </button>
            ))}
          </div>
        )}
      </section>

      {/* Offers Grid or Brand-New Empty State */}
      {visibleOffers.length === 0 ? (
        <div className="rounded-2xl bg-white dark:bg-stone-900 border border-[#E5E2D9] dark:border-stone-800 p-8 text-center space-y-2">
          <Store className="w-10 h-10 text-stone-400 mx-auto" />
          <h2 className="text-base font-bold text-stone-900 dark:text-white font-display">
            {messages.offers.emptyStoresTitle}
          </h2>
          <p className="text-sm text-stone-500 dark:text-stone-400 max-w-md mx-auto">
            {messages.offers.emptyStoresBody}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {visibleOffers.map((offer) => {
            const wasAdded = addedIds[offer.id];
            return (
              <article
                key={offer.id}
                className="flex flex-col justify-between rounded-2xl bg-white dark:bg-stone-900 border border-[#E5E2D9] dark:border-stone-800 overflow-hidden"
              >
                <div>
                  <div className="relative h-40 w-full bg-[#F6F5F0] dark:bg-stone-800 overflow-hidden">
                    {offer.imageUrl ? (
                      <img
                        src={offer.imageUrl}
                        alt={offer.title}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex flex-col items-center justify-center bg-[#F6F5F0] dark:bg-stone-900 text-emerald-900 dark:text-emerald-300 px-4 text-center">
                        <Tag className="w-8 h-8 mb-2 opacity-70" />
                        <span className="text-xs font-semibold">{offer.store}</span>
                      </div>
                    )}
                  </div>

                  <div className="p-4 space-y-2">
                    <div className="flex items-center gap-2 text-xs text-stone-500 dark:text-stone-400">
                      <span className="font-semibold text-emerald-900 dark:text-emerald-400">
                        {offer.store}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{offer.validUntil}</span>
                      {offer.matchesUserStore && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-medium text-stone-700 dark:text-stone-200">
                            {messages.offers.yourStoreBadge}
                          </span>
                        </>
                      )}
                    </div>

                    <h3 className="text-base font-bold text-stone-900 dark:text-white leading-snug">
                      {offer.title}
                    </h3>

                    {offer.notes && (
                      <p className="text-xs text-stone-600 dark:text-stone-400 line-clamp-2">
                        {offer.notes}
                      </p>
                    )}
                  </div>
                </div>

                <div className="px-4 pb-4 pt-2 border-t border-[#E5E2D9]/70 dark:border-stone-800 flex items-center justify-between gap-3">
                  <div>
                    <div className="flex items-baseline gap-2">
                      <span className="text-xl font-extrabold text-stone-900 dark:text-white tabular-nums">
                        {formatEuro(offer.offerPrice)}
                      </span>
                      <span className="text-xs text-stone-400 line-through tabular-nums">
                        {formatEuro(offer.originalPrice)}
                      </span>
                    </div>
                    <p className="text-xs font-semibold text-emerald-900 dark:text-emerald-400 tabular-nums">
                      {messages.offers.youSave} {formatEuro(offer.savingsEuro)} ({offer.discountLabel})
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      onAddOfferToCart(offer);
                      setAddedIds((prev) => ({ ...prev, [offer.id]: true }));
                    }}
                    className={`min-h-[44px] px-4 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
                      wasAdded
                        ? 'bg-stone-900 dark:bg-stone-700 text-white'
                        : 'bg-emerald-900 hover:bg-emerald-950 text-white'
                    }`}
                  >
                    <Plus className="w-4 h-4" />
                    <span>{wasAdded ? messages.offers.added : messages.offers.add}</span>
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
