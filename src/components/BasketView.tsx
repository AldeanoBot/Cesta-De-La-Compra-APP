import React, { useMemo, useState } from 'react';
import {
  Bell,
  Calendar,
  Check,
  Clock,
  Minus,
  Plus,
  RotateCcw,
  ShoppingBag,
  ShoppingCart,
  Store,
} from 'lucide-react';
import { resolveProductEmoji, stripLeadingEmoji } from '../utils/emojis';
import { formatTemplate, getMessages, type Messages } from '../utils/i18n';
import {
  formatEuro,
  getBasketItems,
  getDueAlerts,
  getUpcomingPurchases,
  groupItemsByStore,
  type ShoppingItem,
} from '../utils/shopping';

interface BasketViewProps {
  items: ShoppingItem[];
  messages?: Messages;
  onToggleSelected: (id: string) => void;
  onTogglePurchased: (id: string) => void;
  onUpdateQuantity: (id: string, delta: number) => void;
  onEditItem: (item: ShoppingItem) => void;
}

type BasketSection = 'to_buy' | 'upcoming';

export const BasketView: React.FC<BasketViewProps> = ({
  items,
  messages: providedMessages,
  onToggleSelected,
  onTogglePurchased,
  onUpdateQuantity,
  onEditItem,
}) => {
  const messages = providedMessages || getMessages('es');
  const [section, setSection] = useState<BasketSection>('to_buy');

  const { toBuy, purchased } = useMemo(() => getBasketItems(items), [items]);
  const toBuyGroups = useMemo(
    () => groupItemsByStore(toBuy, messages.list.unassignedStore),
    [toBuy, messages.list.unassignedStore]
  );
  const upcoming = useMemo(() => getUpcomingPurchases(items), [items]);
  const dueAlerts = useMemo(() => getDueAlerts(items), [items]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white tracking-tight font-display text-balance">
            {messages.basket.title}
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            {messages.basket.subtitle}
          </p>
        </div>

        {/* Sub-tabs inside Cesta */}
        <div
          role="tablist"
          aria-label={messages.basket.title}
          className="flex items-center gap-1 p-1 bg-slate-200/75 dark:bg-slate-800 rounded-xl shrink-0 self-start sm:self-auto"
        >
          <button
            type="button"
            role="tab"
            aria-selected={section === 'to_buy'}
            onClick={() => setSection('to_buy')}
            className={`min-h-[40px] px-4 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
              section === 'to_buy'
                ? 'bg-white dark:bg-[#171A21] text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
            }`}
          >
            <ShoppingBag className="w-4 h-4 text-emerald-900 dark:text-emerald-400" />
            <span>
              {messages.basket.tabToBuy} ({toBuy.length})
            </span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={section === 'upcoming'}
            onClick={() => setSection('upcoming')}
            className={`min-h-[40px] px-4 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
              section === 'upcoming'
                ? 'bg-white dark:bg-[#171A21] text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
            }`}
          >
            <Calendar className="w-4 h-4 text-emerald-900 dark:text-emerald-400" />
            <span>
              {messages.basket.tabUpcoming} ({upcoming.length})
            </span>
          </button>
        </div>
      </div>

      {section === 'to_buy' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-8 space-y-4">
            {toBuy.length === 0 ? (
              <div className="rounded-2xl bg-white dark:bg-[#171A21] border border-slate-200 dark:border-slate-800 p-8 text-center space-y-2">
                <ShoppingCart className="w-10 h-10 text-slate-400 mx-auto" />
                <h2 className="text-base font-bold text-slate-900 dark:text-white font-display">
                  {messages.basket.emptyTitle}
                </h2>
                <p className="text-sm text-slate-500 dark:text-slate-400 max-w-sm mx-auto">
                  {messages.basket.emptySubtitle}
                </p>
              </div>
            ) : (
              <div className="space-y-4" data-testid="cesta-to-buy-list">
                {toBuyGroups.map((group) => (
                  <section
                    key={group.storeKey}
                    aria-label={group.store}
                    data-testid={`cesta-store-${group.storeKey}`}
                    className="rounded-2xl bg-white dark:bg-[#171A21] border border-slate-200 dark:border-slate-800 overflow-hidden shadow-2xs"
                  >
                    <header className="px-4 sm:px-5 py-3.5 bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2 min-w-0">
                        <Store className="w-4 h-4 text-emerald-900 dark:text-emerald-400 shrink-0" />
                        <h2 className="text-base font-bold text-slate-900 dark:text-white font-display truncate">
                          {group.store}
                        </h2>
                        <span className="text-xs font-medium text-slate-500 dark:text-slate-400 tabular-nums shrink-0">
                          (
                          {formatTemplate(messages.basket.productsUnits, {
                            count: group.totalCount,
                            units: group.totalUnits,
                          })}
                          )
                        </span>
                      </div>
                      <span
                        data-testid={`cesta-store-total-${group.storeKey}`}
                        className="text-base font-extrabold text-emerald-900 dark:text-emerald-400 tabular-nums shrink-0"
                      >
                        {formatEuro(group.totalAll)}
                      </span>
                    </header>

                    <div className="divide-y divide-slate-100 dark:divide-slate-800">
                      {group.items.map((item) => {
                        const hasCustomPhoto =
                          Boolean(item.imageUrl) &&
                          (item.imageSource === 'upload' || item.imageSource === 'preset');
                        const emoji = item.emoji || resolveProductEmoji(item.name, item.category);
                        const displayName = stripLeadingEmoji(item.name) || item.name;

                        return (
                          <article key={item.id} className="p-4 flex items-start gap-3.5">
                            <div className="w-14 h-14 rounded-xl overflow-hidden bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shrink-0 flex items-center justify-center">
                              {hasCustomPhoto && item.imageUrl ? (
                                <img
                                  src={item.imageUrl}
                                  alt={item.name}
                                  referrerPolicy="no-referrer"
                                  className="w-full h-full object-cover"
                                />
                              ) : (
                                <span className="text-2xl leading-none" role="img" aria-label={item.name}>
                                  {emoji}
                                </span>
                              )}
                            </div>

                            <div className="flex-1 min-w-0 space-y-1.5">
                              <div className="flex items-start justify-between gap-2">
                                <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white leading-snug">
                                  {displayName}
                                </h3>
                                <span className="text-base font-extrabold text-slate-900 dark:text-white tabular-nums shrink-0">
                                  {formatEuro(item.price * item.quantity)}
                                </span>
                              </div>

                              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500 dark:text-slate-400">
                                <span className="font-semibold text-emerald-900 dark:text-emerald-400">
                                  {item.store}
                                </span>
                                {item.packUnit && item.packUnit !== 'Unidad' && (
                                  <>
                                    <span aria-hidden="true">·</span>
                                    <span className="font-semibold text-slate-700 dark:text-slate-300">
                                      {item.packUnit}
                                    </span>
                                  </>
                                )}
                                <span aria-hidden="true">·</span>
                                <span className="tabular-nums">{formatEuro(item.price)} / ud</span>
                                {item.notes && (
                                  <>
                                    <span aria-hidden="true">·</span>
                                    <span className="truncate max-w-xs">{item.notes}</span>
                                  </>
                                )}
                              </div>

                              <div className="pt-1 flex flex-wrap items-center justify-between gap-2">
                                <div className="inline-flex items-center rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800">
                                  <button
                                    type="button"
                                    aria-label={`Reducir cantidad de ${item.name} en cesta`}
                                    onClick={() => onUpdateQuantity(item.id, -1)}
                                    className="min-h-[36px] min-w-[36px] flex items-center justify-center text-slate-600 dark:text-slate-300"
                                  >
                                    <Minus className="w-3.5 h-3.5" />
                                  </button>
                                  <span className="px-2.5 text-xs font-bold tabular-nums text-slate-900 dark:text-white">
                                    {item.quantity}
                                  </span>
                                  <button
                                    type="button"
                                    aria-label={`Aumentar cantidad de ${item.name} en cesta`}
                                    onClick={() => onUpdateQuantity(item.id, 1)}
                                    className="min-h-[36px] min-w-[36px] flex items-center justify-center text-slate-600 dark:text-slate-300"
                                  >
                                    <Plus className="w-3.5 h-3.5" />
                                  </button>
                                </div>

                                <div className="flex items-center gap-2">
                                  <button
                                    type="button"
                                    onClick={() => onToggleSelected(item.id)}
                                    className="min-h-[36px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap"
                                  >
                                    {messages.basket.remove}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => onTogglePurchased(item.id)}
                                    className="min-h-[36px] px-3.5 rounded-xl bg-emerald-900 hover:bg-emerald-950 text-white text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap"
                                  >
                                    <Check className="w-3.5 h-3.5" />
                                    <span>{messages.basket.bought}</span>
                                  </button>
                                </div>
                              </div>
                            </div>
                          </article>
                        );
                      })}
                    </div>
                  </section>
                ))}
              </div>
            )}

            {/* Recently Purchased */}
            {purchased.length > 0 && (
              <section className="pt-2 space-y-2.5">
                <h2 className="text-sm font-bold text-slate-700 dark:text-slate-300">
                  {messages.basket.alreadyBought} ({purchased.length})
                </h2>
                <div className="rounded-2xl bg-white dark:bg-[#171A21] border border-slate-200 dark:border-slate-800 divide-y divide-slate-100 dark:divide-slate-800">
                  {purchased.map((item) => (
                    <div key={item.id} className="p-3.5 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-slate-500 line-through truncate">
                          {item.name} ({item.quantity} uds.)
                        </p>
                        <p className="text-xs text-slate-400 tabular-nums">
                          {item.store} · {formatEuro(item.price * item.quantity)}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onTogglePurchased(item.id)}
                        className="min-h-[38px] px-3 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 flex items-center gap-1.5 whitespace-nowrap shrink-0"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>{messages.basket.backToBasket}</span>
                      </button>
                    </div>
                  ))}
                </div>
              </section>
            )}
          </div>

          {/* Independent Accounts Sidebar: NEVER combines Mercadona + Froiz */}
          <aside className="lg:col-span-4 lg:sticky lg:top-20">
            <section
              data-testid="cesta-independent-accounts"
              className="rounded-2xl bg-white dark:bg-[#171A21] border border-slate-200 dark:border-slate-800 p-5 space-y-4 shadow-2xs"
            >
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-emerald-900 dark:text-emerald-400">
                  {messages.basket.independentAccountsTitle}
                </p>
                <h2 className="text-lg font-bold text-slate-900 dark:text-white font-display mt-0.5">
                  {messages.basket.bySupermarket}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  {messages.basket.independentAccountsNote}
                </p>
              </div>

              {toBuyGroups.length === 0 ? (
                <p className="text-xs text-slate-500 dark:text-slate-400 py-2">
                  {messages.basket.emptyTitle}
                </p>
              ) : (
                <div className="space-y-2.5">
                  {toBuyGroups.map((group) => (
                    <div
                      key={group.storeKey}
                      data-testid={`cesta-sidebar-store-${group.storeKey}`}
                      className="rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 p-3.5 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <div className="text-sm font-bold text-slate-900 dark:text-white truncate">
                          {group.store}
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                          {formatTemplate(messages.basket.productsUnits, {
                            count: group.totalCount,
                            units: group.totalUnits,
                          })}
                        </div>
                      </div>
                      <span className="text-lg font-extrabold text-emerald-900 dark:text-emerald-400 tabular-nums shrink-0">
                        {formatEuro(group.totalAll)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </aside>
        </div>
      ) : (
        /* Sub-section 2 inside Cesta: Compras próximas & Alertas */
        <div className="space-y-6" data-testid="cesta-upcoming-section">
          {dueAlerts.length > 0 && (
            <section className="space-y-3">
              <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2 font-display">
                <Bell className="w-4 h-4 text-emerald-900 dark:text-emerald-400" />
                <span>
                  {messages.basket.activeAlerts} ({dueAlerts.length})
                </span>
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {dueAlerts.map(({ item, status, reminderLabel }) => (
                  <div
                    key={item.id}
                    className="rounded-2xl bg-white dark:bg-[#171A21] border border-slate-200 dark:border-slate-800 p-4 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex items-center gap-2 text-xs">
                        <span
                          className={`font-bold ${
                            status === 'overdue'
                              ? 'text-rose-600 dark:text-rose-400'
                              : status === 'due_now'
                                ? 'text-emerald-900 dark:text-emerald-400'
                                : 'text-amber-700 dark:text-amber-400'
                          }`}
                        >
                          {status === 'overdue'
                            ? messages.basket.overdue
                            : status === 'due_now'
                              ? messages.basket.dueNow
                              : messages.basket.upcomingSoon}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="text-slate-500 dark:text-slate-400">{item.store}</span>
                      </div>
                      <p className="text-sm font-bold text-slate-900 dark:text-white truncate">
                        {item.name}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                        {messages.basket.dateLabel} {item.buyDate} · {messages.basket.alertLabel}{' '}
                        {reminderLabel}
                      </p>
                    </div>

                    {!item.selected ? (
                      <button
                        type="button"
                        onClick={() => onToggleSelected(item.id)}
                        className="min-h-[40px] px-3.5 rounded-xl bg-emerald-900 hover:bg-emerald-950 text-white text-xs font-semibold whitespace-nowrap shrink-0"
                      >
                        {messages.basket.moveToBasket}
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onTogglePurchased(item.id)}
                        className="min-h-[40px] px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 whitespace-nowrap shrink-0"
                      >
                        {messages.basket.bought}
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </section>
          )}

          <section className="space-y-3">
            <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2 font-display">
              <Clock className="w-4 h-4 text-slate-500" />
              <span>
                {messages.basket.upcomingCalendar} ({upcoming.length})
              </span>
            </h2>

            {upcoming.length === 0 ? (
              <div className="rounded-2xl bg-white dark:bg-[#171A21] border border-slate-200 dark:border-slate-800 p-8 text-center">
                <Calendar className="w-9 h-9 text-slate-400 mx-auto mb-2" />
                <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                  {messages.basket.noUpcomingTitle}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  {messages.basket.noUpcomingBody}
                </p>
              </div>
            ) : (
              <div className="rounded-2xl bg-white dark:bg-[#171A21] border border-slate-200 dark:border-slate-800 divide-y divide-slate-100 dark:divide-slate-800">
                {upcoming.map(({ item, urgencyLabel, reminderLabel }) => (
                  <div
                    key={item.id}
                    className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex items-center gap-2 text-xs">
                        <span className="font-bold text-emerald-900 dark:text-emerald-400">
                          {urgencyLabel}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="text-slate-500 dark:text-slate-400 tabular-nums">
                          {item.buyDate}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="text-slate-600 dark:text-slate-300 font-medium">
                          {item.store}
                        </span>
                      </div>

                      <p className="text-sm font-bold text-slate-900 dark:text-white truncate">
                        {item.name} ({item.quantity} uds. · {formatEuro(item.price * item.quantity)})
                      </p>

                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {messages.basket.reminderLabel} {reminderLabel}
                      </p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => onEditItem(item)}
                        className="min-h-[40px] px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap"
                      >
                        {messages.basket.editDate}
                      </button>
                      <button
                        type="button"
                        onClick={() => onToggleSelected(item.id)}
                        className={`min-h-[40px] px-3.5 rounded-xl text-xs font-semibold whitespace-nowrap ${
                          item.selected
                            ? 'bg-slate-900 dark:bg-slate-700 text-white'
                            : 'bg-emerald-900 hover:bg-emerald-950 text-white'
                        }`}
                      >
                        {item.selected ? messages.basket.inBasket : messages.basket.addToBasket}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
};
