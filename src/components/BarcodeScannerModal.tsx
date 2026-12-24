import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Camera,
  CheckCircle2,
  Flashlight,
  Globe,
  Keyboard,
  Loader2,
  Pencil,
  QrCode,
  RefreshCw,
  RotateCcw,
  Store,
  Upload,
  X,
} from 'lucide-react';
import { resolveProductEmoji } from '../utils/emojis';
import {
  canUseNativeCameraCapture,
  captureNativePhotoDataUrl,
  lookupBarcodeDirectlyInBrowser,
  openProgressiveCameraStream,
} from '../utils/nativeBridge';
import {
  BARCODE_CATALOG,
  DEFAULT_PACK_OPTIONS,
  DEFAULT_STORES,
  formatEuro,
  lookupBarcodeCatalog,
  resolveProductPriceForStore,
  resolveRealisticProductPhotoUrl,
  suggestPackOptionsForProduct,
  type BarcodeCatalogEntry,
} from '../utils/shopping';

export interface ScannedProductResult {
  barcode: string;
  name: string;
  price: number;
  packUnit?: string;
  store: string;
  category: string;
  notes: string;
  imageUrl?: string;
  pricesByStore?: Record<string, number>;
}

interface BarcodeScannerModalProps {
  isOpen: boolean;
  defaultStore?: string;
  userStores?: string[];
  onClose: () => void;
  onApplyProduct: (product: ScannedProductResult) => void;
  learnedBarcodes: Record<string, ScannedProductResult>;
}

interface BarcodeDetectorLike {
  detect(source: ImageBitmapSource): Promise<Array<{ rawValue?: string }>>;
}

interface BarcodeDetectorStatic {
  new (opts?: { formats?: string[] }): BarcodeDetectorLike;
  getSupportedFormats?: () => Promise<string[]>;
}

declare global {
  interface Window {
    BarcodeDetector?: BarcodeDetectorStatic;
  }
}

const SUPPORTED_SCAN_FORMATS = [
  'qr_code',
  'ean_13',
  'ean_8',
  'upc_a',
  'upc_e',
  'code_128',
  'code_39',
  'itf',
];

function extractCodeFromScan(rawInput: string): { ean: string | null; qrName: string | null; rawKey: string } {
  const trimmed = (rawInput || '').trim();
  const digitsOnly = trimmed.replace(/\D/g, '');
  if (/^\d{6,14}$/.test(trimmed)) {
    return { ean: trimmed, qrName: null, rawKey: trimmed };
  }
  const embeddedEan = trimmed.match(/\b(\d{8,14})\b/);
  if (embeddedEan) {
    return { ean: embeddedEan[1], qrName: null, rawKey: embeddedEan[1] };
  }
  if (/^\d{6,14}$/.test(digitsOnly) && !/[a-zA-Z]/.test(trimmed)) {
    return { ean: digitsOnly, qrName: null, rawKey: digitsOnly };
  }
  // Extract readable title from QR URL or text
  let derivedName = trimmed;
  try {
    if (/^https?:\/\//i.test(trimmed)) {
      const u = new URL(trimmed);
      const pathParts = u.pathname
        .split('/')
        .map((p) => decodeURIComponent(p))
        .filter((p) => p && !/^(product|producto|p|dp|item|qr|es|en)$/i.test(p));
      const slug = pathParts[pathParts.length - 1] || u.hostname.replace(/^www\./, '');
      derivedName = slug.replace(/[-_]+/g, ' ').replace(/\.(html|php|aspx)$/i, '').trim();
    }
  } catch {
    // Keep original trimmed text
  }
  const cleanName = derivedName.slice(0, 70).trim();
  return {
    ean: null,
    qrName: cleanName ? cleanName.charAt(0).toUpperCase() + cleanName.slice(1) : 'Producto QR',
    rawKey: trimmed,
  };
}

function formatPriceInput(price: number): string {
  if (!Number.isFinite(price) || price <= 0) return '';
  return price.toFixed(2);
}

export const BarcodeScannerModal: React.FC<BarcodeScannerModalProps> = ({
  isOpen,
  defaultStore,
  userStores = [],
  onClose,
  onApplyProduct,
  learnedBarcodes,
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const zxingControlsRef = useRef<{ stop: () => void } | null>(null);
  const timerRef = useRef<number | null>(null);

  const [cameraState, setCameraState] = useState<'starting' | 'active' | 'unavailable'>('starting');
  const [cameraError, setCameraError] = useState<string>('');
  const [manualCode, setManualCode] = useState('');
  const [isLookingUp, setIsLookingUp] = useState(false);
  const [lookupResult, setLookupResult] = useState<ScannedProductResult | null>(null);
  const [lookupMessage, setLookupMessage] = useState<string>('');
  const [editedName, setEditedName] = useState('');
  const [editedPrice, setEditedPrice] = useState('');
  const [editedPackUnit, setEditedPackUnit] = useState('Unidad');
  const [activeStore, setActiveStore] = useState(defaultStore || '');
  const [priceSource, setPriceSource] = useState<'learned_store' | 'catalog_store' | 'estimated_store'>('catalog_store');
  const [baseLookupPrice, setBaseLookupPrice] = useState<number>(0);
  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');
  const [torchSupported, setTorchSupported] = useState(false);
  const [torchOn, setTorchOn] = useState(false);
  const [cameraAttempt, setCameraAttempt] = useState(0);

  const storeChoices = useMemo(() => {
    const merged: string[] = [];
    const seen = new Set<string>();
    for (const candidate of [defaultStore, activeStore, ...userStores, ...DEFAULT_STORES]) {
      const clean = (candidate || '').trim();
      if (!clean) continue;
      const key = clean.toLowerCase();
      if (!seen.has(key)) {
        seen.add(key);
        merged.push(clean);
      }
    }
    return merged;
  }, [defaultStore, activeStore, userStores]);

  const applyResultToEditor = useCallback(
    (result: ScannedProductResult, initialBasePrice?: number) => {
      const targetStore = (defaultStore || result.store || userStores[0] || 'Mercadona').trim();
      const baseForCalc =
        typeof initialBasePrice === 'number' && initialBasePrice > 0
          ? initialBasePrice
          : result.price;
      const resolvedPricing = resolveProductPriceForStore({
        barcode: result.barcode,
        name: result.name,
        category: result.category,
        store: targetStore,
        basePrice: baseForCalc > 0 ? baseForCalc : undefined,
        learnedPricesByStore: result.pricesByStore,
      });

      setLookupResult({
        ...result,
        store: targetStore,
        price: resolvedPricing.price,
      });
      setActiveStore(targetStore);
      setBaseLookupPrice(baseForCalc > 0 ? baseForCalc : resolvedPricing.price);
      setPriceSource(resolvedPricing.source);
      setEditedName(result.name || '');
      setEditedPrice(formatPriceInput(resolvedPricing.price));
      setEditedPackUnit(result.packUnit || 'Unidad');
    },
    [defaultStore, userStores]
  );

  const handleStoreChange = (nextStore: string) => {
    setActiveStore(nextStore);
    if (!lookupResult) return;
    const resolvedPricing = resolveProductPriceForStore({
      barcode: lookupResult.barcode,
      name: editedName || lookupResult.name,
      category: lookupResult.category,
      store: nextStore,
      basePrice: baseLookupPrice > 0 ? baseLookupPrice : undefined,
      learnedPricesByStore: lookupResult.pricesByStore,
    });
    setPriceSource(resolvedPricing.source);
    setEditedPrice(formatPriceInput(resolvedPricing.price));
  };

  const stopCamera = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (zxingControlsRef.current) {
      try {
        zxingControlsRef.current.stop();
      } catch {
        // Ignore cleanup errors
      }
      zxingControlsRef.current = null;
    }
    if (streamRef.current) {
      for (const track of streamRef.current.getTracks()) {
        track.stop();
      }
      streamRef.current = null;
    }
    setTorchOn(false);
    setTorchSupported(false);
  }, []);

  const resolveBarcode = useCallback(
    async (rawCode: string) => {
      const { ean, qrName, rawKey } = extractCodeFromScan(rawCode);
      if (!rawKey) return;
      setManualCode(ean || rawKey);
      setIsLookingUp(true);
      setLookupMessage('');
      stopCamera();

      // 1. Check user's learned codes (both EAN & QR strings)
      if (learnedBarcodes[rawKey] || (ean && learnedBarcodes[ean])) {
        const learned = learnedBarcodes[rawKey] || learnedBarcodes[ean!];
        const mergedPrices: Record<string, number> = {
          ...(learned.pricesByStore || {}),
        };
        if (learned.store && learned.price > 0) {
          const storeKey = learned.store.trim().toLowerCase();
          if (mergedPrices[storeKey] === undefined) {
            mergedPrices[storeKey] = learned.price;
          }
        }
        applyResultToEditor(
          {
            ...learned,
            pricesByStore: mergedPrices,
            store: defaultStore || learned.store,
          },
          learned.price
        );
        setLookupMessage('Producto reconocido de tu historial.');
        setIsLookingUp(false);
        return;
      }

      // 2. If QR contains descriptive text/URL without an EAN code, resolve it cleanly
      if (!ean && qrName) {
        const guessedPhoto = resolveRealisticProductPhotoUrl(qrName, 'Despensa');
        applyResultToEditor({
          barcode: rawKey,
          name: qrName,
          price: 0,
          store: defaultStore || '',
          category: 'Despensa',
          notes: rawKey !== qrName ? `QR escaneado: ${rawKey.slice(0, 60)}` : 'Leído mediante QR',
          imageUrl: guessedPhoto,
        });
        setLookupMessage('Producto leído mediante QR.');
        setIsLookingUp(false);
        return;
      }

      const clean = ean!;

      // 3. Check built-in catalog with per-store pricing
      const localHit: BarcodeCatalogEntry | null = lookupBarcodeCatalog(clean);
      if (localHit) {
        applyResultToEditor(
          {
            barcode: localHit.barcode,
            name: localHit.name,
            price: localHit.price,
            store: defaultStore || localHit.store,
            category: localHit.category,
            notes: localHit.notes,
            imageUrl: localHit.imageUrl,
          },
          localHit.price
        );
        setLookupMessage('Producto encontrado con precio adaptado a la tienda.');
        setIsLookingUp(false);
        return;
      }

      // 4. Query real product from OpenFoodFacts / OpenBeautyFacts / OpenProductsFacts directly (APK & Web safe)
      try {
        const data = await lookupBarcodeDirectlyInBrowser(clean);
        if (data.found) {
          applyResultToEditor({
            barcode: clean,
            name: data.name || `Producto ${clean}`,
            price: Number(data.price) || 0,
            store: defaultStore || data.store || '',
            category: data.category || 'Despensa',
            notes: data.notes || 'Encontrado en internet',
            imageUrl: data.imageUrl,
          });
          setLookupMessage('Producto encontrado en internet.');
        } else {
          applyResultToEditor({
            barcode: clean,
            name: '',
            price: 0,
            store: defaultStore || '',
            category: 'Despensa',
            notes: `Código: ${clean}`,
          });
          setLookupMessage(
            data.message || 'Código leído. Escribe el nombre y comprueba el precio.'
          );
        }
      } catch {
        applyResultToEditor({
          barcode: clean,
          name: '',
          price: 0,
          store: defaultStore || '',
          category: 'Despensa',
          notes: `Código: ${clean}`,
        });
        setLookupMessage('Código leído. Escribe el nombre y comprueba el precio.');
      } finally {
        setIsLookingUp(false);
      }
    },
    [applyResultToEditor, defaultStore, learnedBarcodes, stopCamera]
  );

  useEffect(() => {
    if (!isOpen) {
      stopCamera();
      return;
    }

    let cancelled = false;
    setCameraState('starting');
    setCameraError('');
    setLookupResult(null);
    setLookupMessage('');
    setManualCode('');
    setEditedName('');
    setEditedPrice('');
    setEditedPackUnit('Unidad');
    setActiveStore(defaultStore || '');
    setBaseLookupPrice(0);

    const startScanner = async () => {
      try {
        const stream = await openProgressiveCameraStream(facingMode);
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;

        const videoTrack = stream.getVideoTracks()[0];
        if (videoTrack && typeof videoTrack.getCapabilities === 'function') {
          const caps = videoTrack.getCapabilities() as MediaTrackCapabilities & { torch?: boolean };
          setTorchSupported(Boolean(caps.torch));
        }

        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
        }
        setCameraState('active');

        // Verify whether native BarcodeDetector supports QR or EAN/UPC
        let canUseNativeDetector = false;
        if (window.BarcodeDetector) {
          if (typeof window.BarcodeDetector.getSupportedFormats === 'function') {
            try {
              const supported = await window.BarcodeDetector.getSupportedFormats();
              canUseNativeDetector =
                supported.includes('qr_code') ||
                supported.includes('ean_13') ||
                supported.includes('upc_a');
            } catch {
              canUseNativeDetector = false;
            }
          } else {
            canUseNativeDetector = true;
          }
        }

        if (canUseNativeDetector && window.BarcodeDetector) {
          const detector = new window.BarcodeDetector({
            formats: SUPPORTED_SCAN_FORMATS,
          });
          timerRef.current = window.setInterval(async () => {
            if (!videoRef.current || videoRef.current.readyState < 2) return;
            try {
              const codes = await detector.detect(videoRef.current);
              const first = codes.find((c) => c.rawValue)?.rawValue;
              if (first) {
                stopCamera();
                void resolveBarcode(first);
              }
            } catch {
              // Ignore single-frame errors
            }
          }, 260);
        } else {
          // Cross-browser ZXing decoder (handles QR + 1D barcodes on Safari, Firefox, desktop & Android)
          const { BrowserMultiFormatReader } = await import('@zxing/browser');
          if (cancelled || !videoRef.current) return;
          const reader = new BrowserMultiFormatReader();
          const controls = await reader.decodeFromVideoElement(
            videoRef.current,
            (result) => {
              if (result) {
                const text = result.getText();
                if (text) {
                  stopCamera();
                  void resolveBarcode(text);
                }
              }
            }
          );
          zxingControlsRef.current = controls;
        }
      } catch {
        if (!cancelled) {
          setCameraState('unavailable');
          setCameraError(
            'No se pudo abrir el vídeo en directo. Usa "Hacer foto ahora" (cámara nativa) o sube una imagen de la galería.'
          );
        }
      }
    };

    void startScanner();

    return () => {
      cancelled = true;
      stopCamera();
    };
  }, [isOpen, defaultStore, facingMode, cameraAttempt, resolveBarcode, stopCamera]);

  const handleToggleTorch = async () => {
    const track = streamRef.current?.getVideoTracks()?.[0];
    if (!track || typeof track.applyConstraints !== 'function') return;
    const next = !torchOn;
    try {
      await track.applyConstraints({
        advanced: [{ torch: next } as MediaTrackConstraintSet],
      });
      setTorchOn(next);
    } catch {
      // Ignore unsupported torch failure
    }
  };

  const decodeBarcodeFromImageSrc = useCallback(
    async (imgSrc: string, revokeAfter = false) => {
      setIsLookingUp(true);
      setLookupMessage('Leyendo QR o código de barras de la foto...');
      try {
        const img = new Image();
        img.src = imgSrc;
        await new Promise<void>((resolve, reject) => {
          img.onload = () => resolve();
          img.onerror = () => reject(new Error('No se pudo cargar la foto'));
        });

        if (window.BarcodeDetector) {
          try {
            const detector = new window.BarcodeDetector({
              formats: SUPPORTED_SCAN_FORMATS,
            });
            const detected = await detector.detect(img);
            const val = detected.find((c) => c.rawValue)?.rawValue;
            if (val) {
              if (revokeAfter) URL.revokeObjectURL(imgSrc);
              await resolveBarcode(val);
              return;
            }
          } catch {
            // Fall through to ZXing
          }
        }

        const { BrowserMultiFormatReader } = await import('@zxing/browser');
        const reader = new BrowserMultiFormatReader();
        const result = await reader.decodeFromImageElement(img);
        if (revokeAfter) URL.revokeObjectURL(imgSrc);
        if (result?.getText()) {
          await resolveBarcode(result.getText());
          return;
        }
        setLookupMessage('No se detectó QR ni código legible en esa foto. Acerca más la imagen.');
      } catch {
        setLookupMessage('No se pudo leer el código de la imagen. Prueba escribiéndolo abajo.');
      } finally {
        setIsLookingUp(false);
      }
    },
    [resolveBarcode]
  );

  const handlePhotoScan = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const imgUrl = URL.createObjectURL(file);
    await decodeBarcodeFromImageSrc(imgUrl, true);
  };

  const handleNativeCameraScan = async () => {
    const dataUrl = await captureNativePhotoDataUrl('CAMERA');
    if (dataUrl) {
      await decodeBarcodeFromImageSrc(dataUrl, false);
    }
  };

  const handleScanAnother = () => {
    setLookupResult(null);
    setLookupMessage('');
    setManualCode('');
    setEditedName('');
    setEditedPrice('');
    setEditedPackUnit('Unidad');
    setCameraState('starting');
    setCameraAttempt((n) => n + 1);
  };

  if (!isOpen) return null;

  const sampleCodes = Object.values(BARCODE_CATALOG).slice(0, 4);
  const packOptions = Array.from(
    new Set([
      ...suggestPackOptionsForProduct(editedName || lookupResult?.name || ''),
      ...DEFAULT_PACK_OPTIONS,
    ])
  );

  const handleConfirmAdd = () => {
    if (!lookupResult) return;
    const parsedPrice = Number(editedPrice.replace(',', '.'));
    const safePrice =
      editedPrice.trim() !== '' && Number.isFinite(parsedPrice) && parsedPrice >= 0
        ? Math.round(parsedPrice * 100) / 100
        : 0;
    const finalName = editedName.trim() || lookupResult.name;
    const finalStore = activeStore.trim() || defaultStore || lookupResult.store || 'Mercadona';
    const nextPricesByStore = { ...(lookupResult.pricesByStore || {}) };
    if (safePrice > 0 && finalStore) {
      nextPricesByStore[finalStore.toLowerCase()] = safePrice;
    }

    onApplyProduct({
      ...lookupResult,
      name: finalName,
      price: safePrice,
      store: finalStore,
      packUnit: editedPackUnit && editedPackUnit !== 'Unidad' ? editedPackUnit : undefined,
      pricesByStore: nextPricesByStore,
      imageUrl:
        lookupResult.imageUrl ||
        resolveRealisticProductPhotoUrl(finalName || 'Producto', lookupResult.category),
    });
    onClose();
  };

  const resolvedDisplayStore = activeStore || defaultStore || lookupResult?.store || 'Mercadona';
  const priceSourceDescription =
    priceSource === 'learned_store'
      ? `Precio que guardaste en ${resolvedDisplayStore}`
      : priceSource === 'catalog_store'
        ? `Precio habitual en ${resolvedDisplayStore}`
        : `Precio estimado para ${resolvedDisplayStore}`;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/65 backdrop-blur-sm p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="scanner-modal-title"
    >
      <div className="w-full sm:max-w-lg max-h-[92vh] overflow-y-auto rounded-t-3xl sm:rounded-2xl bg-white dark:bg-[#171A21] border border-slate-200 dark:border-slate-800 shadow-2xl">
        <div className="sticky top-0 z-10 flex items-center justify-between px-5 py-4 bg-white/95 dark:bg-[#171A21]/95 backdrop-blur-md border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 dark:bg-slate-800 text-emerald-900 dark:text-emerald-400 shrink-0">
              <QrCode className="w-5 h-5" />
            </span>
            <div className="min-w-0">
              <h2
                id="scanner-modal-title"
                className="text-base font-bold text-slate-900 dark:text-white font-display truncate"
              >
                {lookupResult && !isLookingUp
                  ? 'Producto escaneado'
                  : 'Añadir mediante escaneo'}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                {lookupResult && !isLookingUp
                  ? `Precio ajustado para ${resolvedDisplayStore} — cámbialo si está mal`
                  : defaultStore
                    ? `Escanea QR o código para ${defaultStore}; pondremos su precio`
                    : 'Apunta al QR o código de barras para ver el producto'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar escáner"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-5">
          {/* Show camera, photo buttons & manual search ONLY when no scanned product is being shown */}
          {!lookupResult && (
            <>
              <div className="relative overflow-hidden rounded-2xl bg-slate-950 flex items-center justify-center border border-slate-800 aspect-[16/10]">
                <video
                  ref={videoRef}
                  playsInline
                  muted
                  className={`w-full h-full object-cover ${cameraState === 'active' ? 'opacity-100' : 'opacity-20'}`}
                />

                {cameraState === 'active' && (
                  <>
                    <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                      <div className="w-3/4 h-28 rounded-xl border-2 border-emerald-400/90 relative overflow-hidden shadow-[0_0_0_9999px_rgba(10,12,18,0.45)]">
                        <div className="h-0.5 w-full bg-emerald-400 animate-scanline" />
                      </div>
                    </div>

                    <div className="absolute top-3 right-3 flex items-center gap-2">
                      {torchSupported && (
                        <button
                          type="button"
                          onClick={() => void handleToggleTorch()}
                          aria-label={torchOn ? 'Apagar linterna' : 'Encender linterna'}
                          className={`min-h-[38px] min-w-[38px] rounded-xl flex items-center justify-center backdrop-blur-md transition-colors ${
                            torchOn
                              ? 'bg-amber-400 text-slate-950'
                              : 'bg-slate-900/70 text-white hover:bg-slate-900'
                          }`}
                        >
                          <Flashlight className="w-4 h-4" />
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => setFacingMode((prev) => (prev === 'environment' ? 'user' : 'environment'))}
                        aria-label="Cambiar cámara"
                        className="min-h-[38px] min-w-[38px] rounded-xl bg-slate-900/70 text-white hover:bg-slate-900 flex items-center justify-center backdrop-blur-md transition-colors"
                      >
                        <RefreshCw className="w-4 h-4" />
                      </button>
                    </div>
                  </>
                )}

                {cameraState === 'starting' && (
                  <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-white">
                    <Loader2 className="w-6 h-6 animate-spin text-emerald-400" />
                    <span className="text-sm font-medium">Activando cámara para QR y códigos...</span>
                  </div>
                )}

                {cameraState === 'unavailable' && (
                  <div className="absolute inset-0 flex flex-col items-center justify-center gap-2.5 p-5 text-center text-slate-200">
                    <Camera className="w-8 h-8 text-emerald-400" />
                    <p className="text-xs leading-relaxed max-w-xs">{cameraError}</p>
                    <button
                      type="button"
                      data-testid="retry-camera-btn"
                      onClick={() => {
                        setCameraState('starting');
                        setCameraAttempt((n) => n + 1);
                      }}
                      className="min-h-[36px] px-3.5 rounded-xl bg-emerald-900 hover:bg-emerald-800 text-white text-xs font-semibold flex items-center gap-1.5"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      <span>Reintentar cámara</span>
                    </button>
                  </div>
                )}
              </div>

              {/* Native camera capture + Gallery photo upload */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {canUseNativeCameraCapture() ? (
                  <button
                    type="button"
                    data-testid="scanner-take-photo-btn"
                    onClick={() => void handleNativeCameraScan()}
                    className="min-h-[44px] flex items-center justify-center gap-2 rounded-xl bg-emerald-900 hover:bg-emerald-950 text-white px-4 py-2.5 text-sm font-semibold transition-colors"
                  >
                    <Camera className="w-4 h-4" />
                    <span>Hacer foto ahora</span>
                  </button>
                ) : (
                  <label className="min-h-[44px] flex items-center justify-center gap-2 rounded-xl bg-emerald-900 hover:bg-emerald-950 text-white px-4 py-2.5 text-sm font-semibold cursor-pointer transition-colors">
                    <Camera className="w-4 h-4" />
                    <span>Hacer foto ahora</span>
                    <input
                      type="file"
                      accept="image/*"
                      capture="environment"
                      onChange={handlePhotoScan}
                      className="sr-only"
                    />
                  </label>
                )}

                <label className="min-h-[44px] flex items-center justify-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 px-4 py-2.5 text-sm font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 cursor-pointer transition-colors">
                  <Upload className="w-4 h-4 text-emerald-900 dark:text-emerald-400" />
                  <span>Subir foto de galería</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handlePhotoScan}
                    className="sr-only"
                  />
                </label>
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void resolveBarcode(manualCode);
                }}
                className="flex items-center gap-2"
              >
                <div className="relative flex-1">
                  <Keyboard className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={manualCode}
                    onChange={(e) => setManualCode(e.target.value)}
                    placeholder="Código o texto QR..."
                    aria-label="Código QR o de barras manual"
                    data-testid="scanner-manual-input"
                    className="w-full min-h-[44px] pl-9 pr-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-900"
                  />
                </div>
                <button
                  type="submit"
                  disabled={!manualCode.trim() || isLookingUp}
                  data-testid="scanner-lookup-btn"
                  className="min-h-[44px] px-4 rounded-xl bg-emerald-900 text-white text-sm font-semibold hover:bg-emerald-950 disabled:opacity-40 whitespace-nowrap shrink-0"
                >
                  Buscar
                </button>
              </form>
            </>
          )}

          {isLookingUp && (
            <div className="flex items-center gap-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 p-3.5 text-sm text-emerald-950 dark:text-emerald-200">
              <Loader2 className="w-4 h-4 animate-spin shrink-0" />
              <span>Buscando imagen e información en internet...</span>
            </div>
          )}

          {/* SINGLE-PRODUCT VIEW: Shows ONLY the scanned product card with photo, store & editable price */}
          {lookupResult && !isLookingUp && (
            <div
              data-testid="scanner-result-card"
              className="space-y-4"
            >
              {/* Prominent product photo banner */}
              <div className="relative w-full h-48 rounded-2xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 overflow-hidden flex items-center justify-center">
                <span className="text-6xl leading-none select-none" aria-hidden="true">
                  {resolveProductEmoji(editedName || lookupResult.name || 'producto', lookupResult.category)}
                </span>
                {lookupResult.imageUrl && (
                  <img
                    src={lookupResult.imageUrl}
                    alt={editedName || lookupResult.name || 'Producto escaneado'}
                    referrerPolicy="no-referrer"
                    onError={(e) => {
                      e.currentTarget.style.display = 'none';
                    }}
                    className="absolute inset-0 w-full h-full object-cover"
                  />
                )}
                <div className="absolute top-3 left-3 inline-flex items-center gap-1.5 rounded-lg bg-slate-950/75 backdrop-blur-sm px-2.5 py-1 text-[11px] font-semibold text-white">
                  <Globe className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                  <span>{lookupMessage}</span>
                </div>
                <span className="absolute bottom-3 right-3 rounded-lg bg-white/90 dark:bg-slate-950/85 px-2.5 py-1 text-[11px] font-bold text-slate-800 dark:text-slate-200 tabular-nums shadow-xs max-w-[160px] truncate">
                  {lookupResult.barcode}
                </span>
              </div>

              {/* Product Name + Category */}
              <div className="space-y-1.5">
                <label
                  htmlFor="scanned-name-input"
                  className="block text-xs font-semibold text-slate-600 dark:text-slate-300"
                >
                  Nombre del producto
                </label>
                <input
                  id="scanned-name-input"
                  type="text"
                  value={editedName}
                  onChange={(e) => setEditedName(e.target.value)}
                  placeholder="Nombre del producto..."
                  aria-label="Nombre del producto escaneado"
                  data-testid="scanned-name-input"
                  className="w-full min-h-[42px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm font-bold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-900"
                />
                {(lookupResult.category || lookupResult.notes) && (
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {[lookupResult.category, lookupResult.notes].filter(Boolean).join(' · ')}
                  </p>
                )}
              </div>

              {/* Lugar de compra (Tienda) + Editable Store Price */}
              <div className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 p-4 space-y-3">
                <div className="space-y-1.5">
                  <label
                    htmlFor="scanned-store-select"
                    className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200"
                  >
                    <Store className="w-3.5 h-3.5 text-emerald-900 dark:text-emerald-400" />
                    <span>Lugar de compra (cambia el precio según la tienda)</span>
                  </label>
                  <select
                    id="scanned-store-select"
                    data-testid="scanned-store-select"
                    value={resolvedDisplayStore}
                    onChange={(e) => handleStoreChange(e.target.value)}
                    className="w-full min-h-[42px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm font-semibold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-900"
                  >
                    {storeChoices.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  <div>
                    <label
                      htmlFor="scanned-price-input"
                      className="flex items-center gap-1 text-xs font-semibold text-slate-800 dark:text-slate-200 mb-1"
                    >
                      <Pencil className="w-3 h-3 text-emerald-800 dark:text-emerald-400" />
                      <span>Precio en {resolvedDisplayStore} (€)</span>
                    </label>
                    <div className="relative">
                      <input
                        id="scanned-price-input"
                        data-testid="scanned-price-input"
                        type="text"
                        inputMode="decimal"
                        value={editedPrice}
                        onChange={(e) => setEditedPrice(e.target.value)}
                        placeholder="0,00"
                        className="w-full min-h-[44px] pl-3.5 pr-8 rounded-xl border-2 border-emerald-900/35 dark:border-emerald-500/40 bg-white dark:bg-slate-900 text-base font-extrabold tabular-nums text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-900"
                      />
                      <span className="absolute right-3 top-1/2 -translate-y-1/2 text-sm font-bold text-slate-500">
                        €
                      </span>
                    </div>
                    <p
                      data-testid="scanned-price-source"
                      className="text-[11px] text-emerald-900 dark:text-emerald-400 font-medium mt-1"
                    >
                      {priceSourceDescription} · ¿Está mal? Cámbialo arriba
                    </p>
                  </div>

                  <div>
                    <label
                      htmlFor="scanned-pack-select"
                      className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                    >
                      Formato / Grupo
                    </label>
                    <select
                      id="scanned-pack-select"
                      data-testid="scanned-pack-select"
                      value={editedPackUnit}
                      onChange={(e) => setEditedPackUnit(e.target.value)}
                      className="w-full min-h-[44px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-900"
                    >
                      {packOptions.map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              <div className="flex flex-col-reverse sm:flex-row gap-2.5 pt-1">
                <button
                  type="button"
                  data-testid="scan-another-btn"
                  onClick={handleScanAnother}
                  className="sm:w-44 min-h-[48px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-semibold text-sm flex items-center justify-center gap-2 transition-colors"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>Escanear otro</span>
                </button>

                <button
                  type="button"
                  data-testid="apply-scanned-product-btn"
                  onClick={handleConfirmAdd}
                  className="flex-1 min-h-[48px] rounded-xl bg-emerald-900 hover:bg-emerald-950 text-white font-semibold text-sm flex items-center justify-center gap-2 shadow-sm transition-colors"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>
                    {resolvedDisplayStore
                      ? `Añadir a ${resolvedDisplayStore}`
                      : 'Añadir producto'}
                  </span>
                </button>
              </div>
            </div>
          )}

          {/* Quick sample codes shown ONLY before scanning a product */}
          {!lookupResult && !isLookingUp && (
            <div>
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-2">
                Prueba rápida con productos reales:
              </p>
              <div className="grid grid-cols-2 gap-2">
                {sampleCodes.map((entry) => {
                  const previewPrice = defaultStore
                    ? resolveProductPriceForStore({
                        barcode: entry.barcode,
                        name: entry.name,
                        category: entry.category,
                        store: defaultStore,
                        basePrice: entry.price,
                        learnedPricesByStore: entry.storePrices,
                      }).price
                    : entry.price;

                  return (
                    <button
                      key={entry.barcode}
                      type="button"
                      onClick={() => void resolveBarcode(entry.barcode)}
                      className="min-h-[44px] text-left px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 hover:border-emerald-900 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
                    >
                      <div className="text-xs font-semibold text-slate-800 dark:text-slate-100 truncate">
                        {resolveProductEmoji(entry.name, entry.category)} {entry.name}
                      </div>
                      <div className="text-[11px] text-slate-500 tabular-nums mt-0.5">
                        {entry.barcode} · {formatEuro(previewPrice)}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
