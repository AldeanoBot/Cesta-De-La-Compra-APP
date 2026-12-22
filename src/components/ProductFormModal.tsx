import React, { useEffect, useState } from 'react';
import {
  Camera,
  CheckCircle2,
  ImagePlus,
  Loader2,
  ScanBarcode,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { compressUploadedImage } from '../utils/imageUtils';
import { getMessages, type Messages } from '../utils/i18n';
import {
  PRODUCT_CATEGORIES,
  resolveRealisticProductPhotoUrl,
  type ImageSourceType,
  type ReminderTiming,
  type ShoppingItem,
} from '../utils/shopping';
import type { ScannedProductResult } from './BarcodeScannerModal';

interface ProductFormModalProps {
  isOpen: boolean;
  editingItem: ShoppingItem | null;
  prefilledScan: ScannedProductResult | null;
  userStores: string[];
  defaultStore?: string;
  defaultReminderTiming?: ReminderTiming;
  messages?: Messages;
  onClose: () => void;
  onSave: (itemData: Omit<ShoppingItem, 'id' | 'createdAt'>, existingId?: string) => void;
  onOpenScanner: () => void;
}

export const ProductFormModal: React.FC<ProductFormModalProps> = ({
  isOpen,
  editingItem,
  prefilledScan,
  userStores,
  defaultStore,
  defaultReminderTiming = '1_day_before',
  messages: providedMessages,
  onClose,
  onSave,
  onOpenScanner,
}) => {
  const messages = providedMessages || getMessages('es');
  const [name, setName] = useState('');
  const [priceStr, setPriceStr] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [store, setStore] = useState(defaultStore || '');
  const [category, setCategory] = useState('Despensa');
  const [notes, setNotes] = useState('');
  const [barcode, setBarcode] = useState('');
  const [buyDate, setBuyDate] = useState('');
  const [reminderTiming, setReminderTiming] = useState<ReminderTiming>('1_day_before');
  const [customHoursBefore, setCustomHoursBefore] = useState(6);
  const [imageUrl, setImageUrl] = useState<string | undefined>(undefined);
  const [imageSource, setImageSource] = useState<ImageSourceType>('none');
  const [selected, setSelected] = useState(true);

  const [aiLoading, setAiLoading] = useState(false);
  const [formError, setFormError] = useState('');
  const [aiFeedback, setAiFeedback] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setFormError('');
    setAiFeedback('');

    if (editingItem) {
      setName(editingItem.name);
      setPriceStr(editingItem.price > 0 ? String(editingItem.price) : '');
      setQuantity(editingItem.quantity);
      setStore(editingItem.store);
      setCategory(editingItem.category);
      setNotes(editingItem.notes);
      setBarcode(editingItem.barcode || '');
      setBuyDate(editingItem.buyDate || '');
      setReminderTiming(editingItem.reminderTiming);
      setCustomHoursBefore(editingItem.customHoursBefore || 6);
      setImageUrl(editingItem.imageUrl);
      setImageSource(editingItem.imageSource);
      setSelected(editingItem.selected);
    } else if (!prefilledScan) {
      setName('');
      setPriceStr('');
      setQuantity(1);
      setStore(defaultStore || userStores[0] || '');
      setCategory('Despensa');
      setNotes('');
      setBarcode('');
      setBuyDate('');
      setReminderTiming(defaultReminderTiming);
      setCustomHoursBefore(6);
      setImageUrl(undefined);
      setImageSource('none');
      setSelected(true);
    }
  }, [isOpen, editingItem, userStores, defaultStore, defaultReminderTiming]);

  useEffect(() => {
    if (!isOpen || !prefilledScan) return;
    if (prefilledScan.name) setName(prefilledScan.name);
    if (prefilledScan.price > 0) setPriceStr(String(prefilledScan.price));
    if (prefilledScan.store) setStore(prefilledScan.store);
    if (prefilledScan.category) setCategory(prefilledScan.category);
    if (prefilledScan.notes) setNotes(prefilledScan.notes);
    if (prefilledScan.barcode) setBarcode(prefilledScan.barcode);
    if (prefilledScan.imageUrl) {
      setImageUrl(prefilledScan.imageUrl);
      setImageSource('preset');
    }
  }, [isOpen, prefilledScan]);

  if (!isOpen) return null;

  const storeSuggestions = userStores.slice(0, 6);
  const hasImportedImage = imageSource === 'upload' && Boolean(imageUrl);

  const handleUploadImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setAiFeedback('');
    setFormError('');
    try {
      const compressed = await compressUploadedImage(file);
      setImageUrl(compressed);
      setImageSource('upload');
    } catch {
      setFormError('No se pudo importar esa imagen. Prueba con otro archivo JPG o PNG.');
    }
  };

  const handleGenerateAiImage = async () => {
    // Strictly never overwrite a shopper-imported image
    if (hasImportedImage) return;

    const trimmed = name.trim();
    if (!trimmed) {
      setFormError('Escribe primero el nombre del producto para buscar su foto.');
      return;
    }
    setFormError('');
    setAiFeedback('');
    setAiLoading(true);
    try {
      const res = await fetch('/api/ai/illustrate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: trimmed, category }),
      });
      const data = await res.json();
      if (!res.ok || !data.imageUrl) {
        const fallbackUrl = resolveRealisticProductPhotoUrl(trimmed, category);
        setImageUrl(fallbackUrl);
        setImageSource('ai');
        setAiFeedback('Foto realista asignada automáticamente.');
        return;
      }
      setImageUrl(data.imageUrl);
      setImageSource('ai');
      setAiFeedback('Foto real del producto aplicada gratis.');
    } catch {
      const fallbackUrl = resolveRealisticProductPhotoUrl(trimmed, category);
      setImageUrl(fallbackUrl);
      setImageSource('ai');
      setAiFeedback('Foto realista aplicada sin conexión.');
    } finally {
      setAiLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = name.trim();
    if (!trimmedName) {
      setFormError('El nombre del producto es obligatorio.');
      return;
    }
    const parsedPrice = Number(priceStr.replace(',', '.'));
    if (priceStr.trim() !== '' && (Number.isNaN(parsedPrice) || parsedPrice < 0)) {
      setFormError('Introduce un precio válido (0 o mayor).');
      return;
    }

    onSave(
      {
        name: trimmedName,
        price: priceStr.trim() === '' ? 0 : Math.round(parsedPrice * 100) / 100,
        quantity: Math.max(1, quantity),
        store: store.trim() || messages.list.unassignedStore,
        category,
        notes: notes.trim(),
        barcode: barcode.trim() || undefined,
        buyDate: buyDate || undefined,
        reminderTiming: buyDate ? reminderTiming : 'none',
        customHoursBefore: reminderTiming === 'custom_hours' ? customHoursBefore : undefined,
        imageUrl,
        imageSource,
        selected,
        purchased: editingItem?.purchased ?? false,
      },
      editingItem?.id
    );
    onClose();
  };

  const previewPhotoUrl = imageUrl || (name.trim() ? resolveRealisticProductPhotoUrl(name, category) : undefined);

  return (
    <div
      className="fixed inset-0 z-40 flex items-end sm:items-center justify-center bg-stone-950/55 backdrop-blur-sm p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="product-form-title"
    >
      <div className="w-full sm:max-w-lg max-h-[92vh] overflow-y-auto rounded-t-3xl sm:rounded-2xl bg-white dark:bg-stone-900 border border-[#E5E2D9] dark:border-stone-800 shadow-2xl">
        <div className="sticky top-0 z-10 flex items-center justify-between px-5 py-4 bg-white/95 dark:bg-stone-900/95 backdrop-blur-md border-b border-[#E5E2D9] dark:border-stone-800">
          <h2
            id="product-form-title"
            className="text-lg font-bold text-stone-900 dark:text-white font-display"
          >
            {editingItem ? messages.modal.editTitle : messages.modal.addTitle}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-stone-500 hover:bg-stone-100 dark:hover:bg-stone-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-5">
          {formError && (
            <div
              role="alert"
              className="rounded-xl border border-rose-200 bg-rose-50 dark:bg-rose-950/50 dark:border-rose-900 px-4 py-3 text-sm text-rose-700 dark:text-rose-200"
            >
              {formError}
            </div>
          )}

          {/* Easy 1-Tap Photo Upload Card right near top */}
          <div className="rounded-2xl bg-[#F6F5F0] dark:bg-stone-800/80 border border-[#E5E2D9] dark:border-stone-700 p-3.5 flex items-center gap-3.5">
            <label className="relative w-20 h-20 rounded-xl overflow-hidden bg-white dark:bg-stone-900 border border-[#E5E2D9] dark:border-stone-700 shrink-0 flex items-center justify-center cursor-pointer">
              {previewPhotoUrl ? (
                <img
                  src={previewPhotoUrl}
                  alt={name || 'Vista previa del producto'}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              ) : (
                <Camera className="w-6 h-6 text-stone-400" />
              )}
              <input
                type="file"
                accept="image/*"
                onChange={handleUploadImage}
                className="sr-only"
              />
            </label>

            <div className="flex-1 min-w-0 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-stone-900 dark:text-white">
                  {messages.modal.photoLabel}
                </span>
                {hasImportedImage && (
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-900 dark:text-emerald-400">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>{messages.modal.importedByBuyer}</span>
                  </span>
                )}
              </div>

              <p className="text-[11px] text-stone-500 dark:text-stone-400 leading-snug">
                {hasImportedImage ? messages.modal.photoImportedHint : messages.modal.photoAutoAiHint}
              </p>

              <div className="flex flex-wrap items-center gap-2">
                <label className="min-h-[36px] px-3 rounded-lg bg-white dark:bg-stone-900 border border-[#E5E2D9] dark:border-stone-700 text-xs font-semibold text-stone-800 dark:text-stone-100 hover:bg-stone-100 flex items-center gap-1.5 cursor-pointer transition-colors">
                  <ImagePlus className="w-3.5 h-3.5 text-emerald-900 dark:text-emerald-400" />
                  <span>{hasImportedImage ? messages.modal.changePhoto : messages.modal.importPhoto}</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleUploadImage}
                    className="sr-only"
                  />
                </label>

                {!hasImportedImage && (
                  <button
                    type="button"
                    onClick={handleGenerateAiImage}
                    disabled={aiLoading}
                    className="min-h-[36px] px-3 rounded-lg border border-emerald-900/20 dark:border-emerald-700 bg-emerald-950/5 dark:bg-emerald-950/50 text-emerald-900 dark:text-emerald-200 text-xs font-semibold hover:bg-emerald-950/10 flex items-center gap-1.5 transition-colors disabled:opacity-50"
                  >
                    {aiLoading ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Sparkles className="w-3.5 h-3.5" />
                    )}
                    <span>{messages.modal.aiPreviewBtn}</span>
                  </button>
                )}

                {imageUrl && (
                  <button
                    type="button"
                    onClick={() => {
                      setImageUrl(undefined);
                      setImageSource('none');
                      setAiFeedback('');
                    }}
                    aria-label={messages.modal.removePhoto}
                    className="min-h-[36px] px-2.5 rounded-lg text-xs font-semibold text-rose-600 hover:bg-rose-50 flex items-center gap-1"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>{messages.modal.removePhoto}</span>
                  </button>
                )}
              </div>

              {aiFeedback && !hasImportedImage && (
                <p className="text-[11px] text-emerald-900 dark:text-emerald-400">{aiFeedback}</p>
              )}
            </div>
          </div>

          {/* Core Product Fields */}
          <div className="space-y-4">
            <div>
              <label
                htmlFor="product-name-input"
                className="block text-xs font-semibold text-stone-700 dark:text-stone-300 mb-1.5"
              >
                {messages.modal.nameLabel}
              </label>
              <input
                id="product-name-input"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={messages.modal.namePlaceholder}
                className="w-full min-h-[44px] px-3.5 rounded-xl border border-[#E5E2D9] dark:border-stone-700 bg-white dark:bg-stone-800 text-sm text-stone-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-800"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
              <div className="sm:col-span-8">
                <label
                  htmlFor="product-price-input"
                  className="block text-xs font-semibold text-stone-700 dark:text-stone-300 mb-1.5"
                >
                  {messages.modal.priceLabel}
                </label>
                <div className="flex items-center gap-2">
                  <div className="relative flex-1">
                    <input
                      id="product-price-input"
                      type="text"
                      inputMode="decimal"
                      value={priceStr}
                      onChange={(e) => setPriceStr(e.target.value)}
                      placeholder="0,00"
                      className="w-full min-h-[44px] pl-3.5 pr-8 rounded-xl border border-[#E5E2D9] dark:border-stone-700 bg-white dark:bg-stone-800 text-sm font-semibold tabular-nums text-stone-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-800"
                    />
                    <span className="absolute right-3 top-1/2 -translate-y-1/2 text-sm font-semibold text-stone-400">
                      €
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={onOpenScanner}
                    className="min-h-[44px] px-3.5 rounded-xl bg-[#F6F5F0] dark:bg-stone-800 border border-[#E5E2D9] dark:border-stone-700 text-stone-800 dark:text-stone-200 text-xs font-semibold flex items-center gap-1.5 hover:bg-stone-200/70 transition-colors whitespace-nowrap shrink-0"
                  >
                    <ScanBarcode className="w-4 h-4 text-emerald-900 dark:text-emerald-400" />
                    <span>{messages.modal.codeBtn}</span>
                  </button>
                </div>
              </div>

              <div className="sm:col-span-4">
                <span className="block text-xs font-semibold text-stone-700 dark:text-stone-300 mb-1.5">
                  {messages.modal.quantityLabel}
                </span>
                <div className="flex items-center justify-between min-h-[44px] rounded-xl border border-[#E5E2D9] dark:border-stone-700 bg-white dark:bg-stone-800 px-1.5">
                  <button
                    type="button"
                    aria-label="Disminuir cantidad"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-stone-700 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-700 font-bold"
                  >
                    -
                  </button>
                  <span className="text-sm font-bold tabular-nums text-stone-900 dark:text-white">
                    {quantity}
                  </span>
                  <button
                    type="button"
                    aria-label="Aumentar cantidad"
                    onClick={() => setQuantity((q) => q + 1)}
                    className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-stone-700 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-700 font-bold"
                  >
                    +
                  </button>
                </div>
              </div>
            </div>

            {barcode && (
              <p className="text-xs text-stone-500 dark:text-stone-400 tabular-nums">
                Código: <strong className="text-stone-700 dark:text-stone-200">{barcode}</strong>
              </p>
            )}

            <div className="space-y-2">
              <label
                htmlFor="product-store-input"
                className="block text-xs font-semibold text-stone-700 dark:text-stone-300"
              >
                {messages.modal.storeLabel}
              </label>
              <input
                id="product-store-input"
                type="text"
                value={store}
                onChange={(e) => setStore(e.target.value)}
                placeholder={messages.modal.storePlaceholder}
                className="w-full min-h-[44px] px-3.5 rounded-xl border border-[#E5E2D9] dark:border-stone-700 bg-white dark:bg-stone-800 text-sm text-stone-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-800"
              />
              {storeSuggestions.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {storeSuggestions.map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setStore(s)}
                      className={`min-h-[32px] px-3 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                        store.toLowerCase() === s.toLowerCase()
                          ? 'bg-emerald-900 text-white'
                          : 'bg-[#F6F5F0] dark:bg-stone-800 text-stone-600 dark:text-stone-300 hover:bg-stone-200'
                      }`}
                    >
                      {s}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Category, Buy Date & Notes */}
          <div className="pt-4 border-t border-[#E5E2D9] dark:border-stone-800 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="product-category-select"
                  className="block text-xs font-semibold text-stone-700 dark:text-stone-300 mb-1.5"
                >
                  {messages.modal.categoryLabel}
                </label>
                <select
                  id="product-category-select"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full min-h-[44px] px-3 rounded-xl border border-[#E5E2D9] dark:border-stone-700 bg-white dark:bg-stone-800 text-sm text-stone-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-800"
                >
                  {PRODUCT_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="product-date-input"
                  className="block text-xs font-semibold text-stone-700 dark:text-stone-300 mb-1.5"
                >
                  {messages.modal.buyDateLabel}
                </label>
                <input
                  id="product-date-input"
                  type="date"
                  value={buyDate}
                  onChange={(e) => setBuyDate(e.target.value)}
                  className="w-full min-h-[44px] px-3 rounded-xl border border-[#E5E2D9] dark:border-stone-700 bg-white dark:bg-stone-800 text-sm text-stone-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-800"
                />
              </div>
            </div>

            {buyDate && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label
                    htmlFor="product-reminder-select"
                    className="block text-xs font-semibold text-stone-700 dark:text-stone-300 mb-1.5"
                  >
                    {messages.modal.alertLabel}
                  </label>
                  <select
                    id="product-reminder-select"
                    aria-label="Cuándo recibir la alerta"
                    value={reminderTiming}
                    onChange={(e) => setReminderTiming(e.target.value as ReminderTiming)}
                    className="w-full min-h-[44px] px-3 rounded-xl border border-[#E5E2D9] dark:border-stone-700 bg-[#F6F5F0] dark:bg-stone-800 text-sm text-stone-900 dark:text-white"
                  >
                    <option value="1_day_before">1 día antes (recomendado)</option>
                    <option value="same_day">El mismo día (09:00)</option>
                    <option value="2_days_before">2 días antes</option>
                    <option value="1_week_before">1 semana antes</option>
                    <option value="custom_hours">Elegir horas antes</option>
                    <option value="none">Sin alerta</option>
                  </select>
                </div>

                {reminderTiming === 'custom_hours' && (
                  <div className="flex items-end gap-2">
                    <input
                      type="number"
                      min={1}
                      max={168}
                      value={customHoursBefore}
                      onChange={(e) => setCustomHoursBefore(Math.max(1, Number(e.target.value) || 1))}
                      aria-label="Horas de antelación"
                      className="w-24 min-h-[44px] px-3 rounded-xl border border-[#E5E2D9] dark:border-stone-700 bg-white dark:bg-stone-800 text-sm tabular-nums"
                    />
                    <span className="text-xs text-stone-600 dark:text-stone-300 pb-3">horas antes</span>
                  </div>
                )}
              </div>
            )}

            <div>
              <label
                htmlFor="product-notes-input"
                className="block text-xs font-semibold text-stone-700 dark:text-stone-300 mb-1.5"
              >
                {messages.modal.notesLabel}
              </label>
              <textarea
                id="product-notes-input"
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder={messages.modal.notesPlaceholder}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#E5E2D9] dark:border-stone-700 bg-white dark:bg-stone-800 text-sm text-stone-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-800"
              />
            </div>

            <div className="pt-2 flex items-center gap-3">
              <button
                type="button"
                onClick={onClose}
                className="min-h-[46px] px-5 rounded-xl border border-[#E5E2D9] dark:border-stone-700 text-sm font-semibold text-stone-700 dark:text-stone-200 hover:bg-[#F6F5F0] dark:hover:bg-stone-800"
              >
                {messages.modal.cancel}
              </button>
              <button
                type="submit"
                className="flex-1 min-h-[46px] rounded-xl bg-emerald-900 hover:bg-emerald-950 text-white text-sm font-semibold transition-colors"
              >
                {editingItem ? messages.modal.saveChanges : messages.modal.addToList}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
