import React, { useEffect, useState } from 'react';
import {
  Camera,
  CheckCircle2,
  ImagePlus,
  ScanBarcode,
  Smile,
  Store,
  Trash2,
  X,
} from 'lucide-react';
import {
  POPULAR_PRODUCT_EMOJIS,
  resolveProductEmoji,
} from '../utils/emojis';
import { compressUploadedImage } from '../utils/imageUtils';
import { getMessages, type Messages } from '../utils/i18n';
import { canUseNativeCameraCapture, captureNativePhotoDataUrl } from '../utils/nativeBridge';
import {
  DEFAULT_PACK_OPTIONS,
  PRODUCT_CATEGORIES,
  suggestPackOptionsForProduct,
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
  lockedStore?: string;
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
  lockedStore,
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
  const [packUnit, setPackUnit] = useState('Unidad');
  const [store, setStore] = useState(lockedStore || defaultStore || '');
  const [category, setCategory] = useState('Despensa');
  const [notes, setNotes] = useState('');
  const [barcode, setBarcode] = useState('');
  const [buyDate, setBuyDate] = useState('');
  const [reminderTiming, setReminderTiming] = useState<ReminderTiming>('1_day_before');
  const [customHoursBefore, setCustomHoursBefore] = useState(6);
  const [imageUrl, setImageUrl] = useState<string | undefined>(undefined);
  const [imageSource, setImageSource] = useState<ImageSourceType>('none');
  const [customEmoji, setCustomEmoji] = useState<string | undefined>(undefined);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [selected, setSelected] = useState(true);
  const [formError, setFormError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setFormError('');
    setShowEmojiPicker(false);

    if (editingItem) {
      setName(editingItem.name);
      setPriceStr(editingItem.price > 0 ? String(editingItem.price) : '');
      setQuantity(editingItem.quantity);
      setPackUnit(editingItem.packUnit || 'Unidad');
      setStore(lockedStore || editingItem.store);
      setCategory(editingItem.category);
      setNotes(editingItem.notes);
      setBarcode(editingItem.barcode || '');
      setBuyDate(editingItem.buyDate || '');
      setReminderTiming(editingItem.reminderTiming);
      setCustomHoursBefore(editingItem.customHoursBefore || 6);
      setImageUrl(editingItem.imageUrl);
      setImageSource(editingItem.imageSource);
      setCustomEmoji(editingItem.emoji);
      setSelected(editingItem.selected);
    } else if (!prefilledScan) {
      setName('');
      setPriceStr('');
      setQuantity(1);
      setPackUnit('Unidad');
      setStore(lockedStore || defaultStore || userStores[0] || '');
      setCategory('Despensa');
      setNotes('');
      setBarcode('');
      setBuyDate('');
      setReminderTiming(defaultReminderTiming);
      setCustomHoursBefore(6);
      setImageUrl(undefined);
      setImageSource('none');
      setCustomEmoji(undefined);
      setSelected(true);
    }
  }, [isOpen, editingItem, userStores, defaultStore, lockedStore, defaultReminderTiming]);

  useEffect(() => {
    if (!isOpen || !prefilledScan) return;
    if (prefilledScan.name) setName(prefilledScan.name);
    if (prefilledScan.price > 0) setPriceStr(String(prefilledScan.price));
    if (prefilledScan.packUnit) setPackUnit(prefilledScan.packUnit);
    if (lockedStore) {
      setStore(lockedStore);
    } else if (prefilledScan.store) {
      setStore(prefilledScan.store);
    }
    if (prefilledScan.category) setCategory(prefilledScan.category);
    if (prefilledScan.notes) setNotes(prefilledScan.notes);
    if (prefilledScan.barcode) setBarcode(prefilledScan.barcode);
    if (prefilledScan.imageUrl) {
      setImageUrl(prefilledScan.imageUrl);
      setImageSource('preset');
    }
  }, [isOpen, prefilledScan, lockedStore]);

  if (!isOpen) return null;

  const effectiveStore = lockedStore || store;
  const resolvedEmoji = customEmoji || resolveProductEmoji(name, category);
  const hasPhoto = Boolean(imageUrl) && (imageSource === 'upload' || imageSource === 'preset');
  const packChoices = Array.from(
    new Set([
      ...suggestPackOptionsForProduct(name),
      ...DEFAULT_PACK_OPTIONS,
      ...(packUnit ? [packUnit] : []),
    ])
  );

  const handleUploadImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setFormError('');
    try {
      const compressed = await compressUploadedImage(file);
      setImageUrl(compressed);
      setImageSource('upload');
    } catch {
      setFormError('No se pudo importar esa imagen. Prueba con otro archivo JPG o PNG.');
    }
  };

  const handleNativeCameraPhoto = async () => {
    setFormError('');
    const dataUrl = await captureNativePhotoDataUrl('CAMERA');
    if (dataUrl) {
      setImageUrl(dataUrl);
      setImageSource('upload');
    } else {
      setFormError('No se pudo abrir la cámara del dispositivo.');
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = name.trim();
    if (!trimmedName) {
      setFormError('El nombre del producto es obligatorio.');
      return;
    }
    const finalStore = effectiveStore.trim();
    if (!finalStore) {
      setFormError('Selecciona primero el sitio donde vas a comprar.');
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
        packUnit: packUnit && packUnit !== 'Unidad' ? packUnit : undefined,
        store: finalStore,
        category,
        notes: notes.trim(),
        barcode: barcode.trim() || undefined,
        buyDate: buyDate || undefined,
        reminderTiming: buyDate ? reminderTiming : 'none',
        customHoursBefore: reminderTiming === 'custom_hours' ? customHoursBefore : undefined,
        imageUrl: hasPhoto ? imageUrl : undefined,
        imageSource: hasPhoto ? imageSource : 'none',
        emoji: customEmoji || resolveProductEmoji(trimmedName, category),
        selected,
        purchased: editingItem?.purchased ?? false,
      },
      editingItem?.id
    );
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-40 flex items-end sm:items-center justify-center bg-slate-950/55 backdrop-blur-sm p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="product-form-title"
    >
      <div className="w-full sm:max-w-lg max-h-[92vh] overflow-y-auto rounded-t-3xl sm:rounded-2xl bg-white dark:bg-[#171A21] border border-slate-200 dark:border-slate-800 shadow-2xl">
        <div className="sticky top-0 z-10 flex items-center justify-between px-5 py-4 bg-white/95 dark:bg-[#171A21]/95 backdrop-blur-md border-b border-slate-200 dark:border-slate-800">
          <div>
            <h2
              id="product-form-title"
              className="text-lg font-bold text-slate-900 dark:text-white font-display"
            >
              {editingItem ? messages.modal.editTitle : messages.modal.addTitle}
            </h2>
            {effectiveStore && (
              <p className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1 mt-0.5">
                <Store className="w-3.5 h-3.5 text-emerald-900 dark:text-emerald-400" />
                <span>{effectiveStore}</span>
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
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

          {/* Emoji Auto-Matcher + Optional Photo Upload */}
          <div className="rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 p-3.5 space-y-3">
            <div className="flex items-center gap-3.5">
              <button
                type="button"
                onClick={() => setShowEmojiPicker((v) => !v)}
                className="relative w-16 h-16 rounded-2xl overflow-hidden bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shrink-0 flex items-center justify-center cursor-pointer hover:border-emerald-900 transition-colors"
                title="Elegir emoji"
              >
                {hasPhoto && imageUrl ? (
                  <img
                    src={imageUrl}
                    alt={name || 'Producto'}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <span className="text-3xl leading-none" role="img" aria-label={name || 'Emoji'}>
                    {resolvedEmoji}
                  </span>
                )}
              </button>

              <div className="flex-1 min-w-0 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-slate-900 dark:text-white">
                    Emoji y foto
                  </span>
                  {imageSource === 'upload' && (
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-900 dark:text-emerald-400">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Foto subida</span>
                    </span>
                  )}
                </div>

                <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-snug">
                  El emoji cambia solo según el nombre (o escribe un emoji normal directamente).
                </p>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setShowEmojiPicker((v) => !v)}
                    className="min-h-[36px] px-3 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-100 hover:bg-slate-100 flex items-center gap-1.5 transition-colors"
                  >
                    <Smile className="w-3.5 h-3.5 text-emerald-900 dark:text-emerald-400" />
                    <span>{showEmojiPicker ? 'Ocultar emojis' : 'Elegir emoji'}</span>
                  </button>

                  {canUseNativeCameraCapture() ? (
                    <button
                      type="button"
                      data-testid="modal-take-photo-btn"
                      onClick={() => void handleNativeCameraPhoto()}
                      className="min-h-[36px] px-3 rounded-lg bg-emerald-900 hover:bg-emerald-950 text-white text-xs font-semibold flex items-center gap-1.5 transition-colors"
                    >
                      <Camera className="w-3.5 h-3.5" />
                      <span>Hacer foto</span>
                    </button>
                  ) : (
                    <label
                      data-testid="modal-take-photo-label"
                      className="min-h-[36px] px-3 rounded-lg bg-emerald-900 hover:bg-emerald-950 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-colors"
                    >
                      <Camera className="w-3.5 h-3.5" />
                      <span>Hacer foto</span>
                      <input
                        type="file"
                        accept="image/*"
                        capture="environment"
                        onChange={handleUploadImage}
                        className="sr-only"
                      />
                    </label>
                  )}

                  <label className="min-h-[36px] px-3 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-100 hover:bg-slate-100 flex items-center gap-1.5 cursor-pointer transition-colors">
                    <ImagePlus className="w-3.5 h-3.5 text-emerald-900 dark:text-emerald-400" />
                    <span>{imageUrl ? messages.modal.changePhoto : messages.modal.importPhoto}</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleUploadImage}
                      className="sr-only"
                    />
                  </label>

                  {hasPhoto && (
                    <button
                      type="button"
                      onClick={() => {
                        setImageUrl(undefined);
                        setImageSource('none');
                      }}
                      className="min-h-[36px] px-2.5 rounded-lg text-xs font-semibold text-rose-600 hover:bg-rose-50 flex items-center gap-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Quitar foto</span>
                    </button>
                  )}
                </div>
              </div>
            </div>

            {showEmojiPicker && (
              <div className="pt-2 border-t border-slate-200 dark:border-slate-700 space-y-2.5 max-h-48 overflow-y-auto">
                {customEmoji && (
                  <button
                    type="button"
                    onClick={() => setCustomEmoji(undefined)}
                    className="text-[11px] font-semibold text-emerald-900 dark:text-emerald-400 underline underline-offset-2"
                  >
                    Usar emoji automático según el nombre
                  </button>
                )}
                {POPULAR_PRODUCT_EMOJIS.map((group) => (
                  <div key={group.label} className="space-y-1">
                    <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                      {group.label}
                    </div>
                    <div className="flex flex-wrap gap-1">
                      {group.emojis.map((em) => (
                        <button
                          key={em}
                          type="button"
                          onClick={() => {
                            setCustomEmoji(em);
                            setImageUrl(undefined);
                            setImageSource('none');
                            setShowEmojiPicker(false);
                          }}
                          className={`w-9 h-9 rounded-lg text-lg flex items-center justify-center transition-colors ${
                            resolvedEmoji === em
                              ? 'bg-emerald-900 text-white'
                              : 'bg-white dark:bg-slate-900 hover:bg-slate-200/70 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700'
                          }`}
                        >
                          {em}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Core Product Fields */}
          <div className="space-y-4">
            <div>
              <label
                htmlFor="product-name-input"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
              >
                {messages.modal.nameLabel}
              </label>
              <input
                id="product-name-input"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ej. Patatas, Huevos, Leche, Pesas 5kg..."
                className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-900"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
              <div className="sm:col-span-8">
                <label
                  htmlFor="product-price-input"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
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
                      className="w-full min-h-[44px] pl-3.5 pr-8 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm font-semibold tabular-nums text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-900"
                    />
                    <span className="absolute right-3 top-1/2 -translate-y-1/2 text-sm font-semibold text-slate-400">
                      €
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={onOpenScanner}
                    className="min-h-[44px] px-3.5 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 text-xs font-semibold flex items-center gap-1.5 hover:bg-slate-200 transition-colors whitespace-nowrap shrink-0"
                  >
                    <ScanBarcode className="w-4 h-4 text-emerald-900 dark:text-emerald-400" />
                    <span>{messages.modal.codeBtn}</span>
                  </button>
                </div>
              </div>

              <div className="sm:col-span-4">
                <span className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  {messages.modal.quantityLabel}
                </span>
                <div className="flex items-center justify-between min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-1.5">
                  <button
                    type="button"
                    aria-label="Disminuir cantidad"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 font-bold"
                  >
                    -
                  </button>
                  <span className="text-sm font-bold tabular-nums text-slate-900 dark:text-white">
                    {quantity}
                  </span>
                  <button
                    type="button"
                    aria-label="Aumentar cantidad"
                    onClick={() => setQuantity((q) => q + 1)}
                    className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 font-bold"
                  >
                    +
                  </button>
                </div>
              </div>
            </div>

            <div>
              <label
                htmlFor="product-pack-select"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
              >
                Formato / Grupo
              </label>
              <select
                id="product-pack-select"
                data-testid="modal-pack-select"
                value={packUnit}
                onChange={(e) => setPackUnit(e.target.value)}
                className="w-full min-h-[44px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-900"
              >
                {packChoices.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>

            {barcode && (
              <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                Código: <strong className="text-slate-700 dark:text-slate-200">{barcode}</strong>
              </p>
            )}
          </div>

          {/* Category, Buy Date & Notes */}
          <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="product-category-select"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
                >
                  {messages.modal.categoryLabel}
                </label>
                <select
                  id="product-category-select"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full min-h-[44px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-900"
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
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
                >
                  {messages.modal.buyDateLabel}
                </label>
                <input
                  id="product-date-input"
                  type="date"
                  value={buyDate}
                  onChange={(e) => setBuyDate(e.target.value)}
                  className="w-full min-h-[44px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-900"
                />
              </div>
            </div>

            {buyDate && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label
                    htmlFor="product-reminder-select"
                    className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
                  >
                    {messages.modal.alertLabel}
                  </label>
                  <select
                    id="product-reminder-select"
                    aria-label="Cuándo recibir la alerta"
                    value={reminderTiming}
                    onChange={(e) => setReminderTiming(e.target.value as ReminderTiming)}
                    className="w-full min-h-[44px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm text-slate-900 dark:text-white"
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
                      className="w-24 min-h-[44px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm tabular-nums"
                    />
                    <span className="text-xs text-slate-600 dark:text-slate-300 pb-3">horas antes</span>
                  </div>
                )}
              </div>
            )}

            <div>
              <label
                htmlFor="product-notes-input"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
              >
                {messages.modal.notesLabel}
              </label>
              <textarea
                id="product-notes-input"
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder={messages.modal.notesPlaceholder}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-900"
              />
            </div>

            <div className="pt-2 flex items-center gap-3">
              <button
                type="button"
                onClick={onClose}
                className="min-h-[46px] px-5 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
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
