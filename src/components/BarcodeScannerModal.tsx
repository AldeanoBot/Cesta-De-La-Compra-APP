import React, { useEffect, useRef, useState } from 'react';
import { Camera, CheckCircle2, Keyboard, Loader2, ScanBarcode, Upload, X } from 'lucide-react';
import { BARCODE_CATALOG, formatEuro, lookupBarcodeCatalog, type BarcodeCatalogEntry } from '../utils/shopping';

export interface ScannedProductResult {
  barcode: string;
  name: string;
  price: number;
  store: string;
  category: string;
  notes: string;
  imageUrl?: string;
}

interface BarcodeScannerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onApplyProduct: (product: ScannedProductResult) => void;
  learnedBarcodes: Record<string, ScannedProductResult>;
}

interface BarcodeDetectorLike {
  detect(source: ImageBitmapSource): Promise<Array<{ rawValue?: string }>>;
}

declare global {
  interface Window {
    BarcodeDetector?: new (opts?: { formats?: string[] }) => BarcodeDetectorLike;
  }
}

export const BarcodeScannerModal: React.FC<BarcodeScannerModalProps> = ({
  isOpen,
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

  const stopCamera = () => {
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
  };

  const resolveBarcode = async (rawCode: string) => {
    const clean = rawCode.replace(/\D/g, '');
    if (!clean) return;
    setManualCode(clean);
    setIsLookingUp(true);
    setLookupMessage('');

    // 1. Check user's learned barcodes
    if (learnedBarcodes[clean]) {
      setLookupResult(learnedBarcodes[clean]);
      setLookupMessage('Producto encontrado en tu historial de códigos.');
      setIsLookingUp(false);
      return;
    }

    // 2. Check built-in Spanish catalog instantly
    const localHit: BarcodeCatalogEntry | null = lookupBarcodeCatalog(clean);
    if (localHit) {
      setLookupResult({
        barcode: localHit.barcode,
        name: localHit.name,
        price: localHit.price,
        store: localHit.store,
        category: localHit.category,
        notes: localHit.notes,
        imageUrl: localHit.imageUrl,
      });
      setLookupMessage('Producto y precio encontrados al instante.');
      setIsLookingUp(false);
      return;
    }

    // 3. Query backend / Open Food Facts + Gemini price estimation
    try {
      const resp = await fetch(`/api/barcode/${encodeURIComponent(clean)}`);
      const data = await resp.json();
      if (resp.ok && data.found) {
        setLookupResult({
          barcode: clean,
          name: data.name || `Producto ${clean}`,
          price: Number(data.price) || 0,
          store: data.store || '',
          category: data.category || 'Despensa',
          notes: data.notes || '',
          imageUrl: data.imageUrl,
        });
        setLookupMessage('Código reconocido. Revisa o ajusta el precio si lo deseas.');
      } else {
        setLookupResult({
          barcode: clean,
          name: '',
          price: 0,
          store: '',
          category: 'Despensa',
          notes: `Código EAN: ${clean}`,
        });
        setLookupMessage(
          data.message || 'Código leído. No figura en catálogo: pon el precio y nombre para guardarlo.'
        );
      }
    } catch {
      setLookupResult({
        barcode: clean,
        name: '',
        price: 0,
        store: '',
        category: 'Despensa',
        notes: `Código EAN: ${clean}`,
      });
      setLookupMessage('Sin conexión para consultar catálogo. Puedes añadir el precio manualmente.');
    } finally {
      setIsLookingUp(false);
    }
  };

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

    const startScanner = async () => {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        setCameraState('unavailable');
        setCameraError(
          'Tu navegador o vista previa no permite acceso directo a la cámara. Puedes subir una foto del código o escribirlo abajo.'
        );
        return;
      }

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { ideal: 'environment' },
            width: { ideal: 1280 },
            height: { ideal: 720 },
          },
          audio: false,
        });
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
        }
        setCameraState('active');

        // Prefer native BarcodeDetector on Android Chrome / Xiaomi HyperOS
        if (window.BarcodeDetector) {
          const detector = new window.BarcodeDetector({
            formats: ['ean_13', 'ean_8', 'upc_a', 'upc_e', 'code_128', 'qr_code'],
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
              // Ignore frame decode glitches
            }
          }, 320);
        } else {
          // Cross-browser ZXing fallback for older Android WebView / desktop browsers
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
            'No se pudo abrir la cámara automáticamente (permiso denegado o sin cámara). Usa "Subir foto del código" o escribe el número.'
          );
        }
      }
    };

    void startScanner();

    return () => {
      cancelled = true;
      stopCamera();
    };
  }, [isOpen]);

  const handlePhotoScan = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsLookingUp(true);
    setLookupMessage('Analizando código de barras en la foto...');
    try {
      const imgUrl = URL.createObjectURL(file);
      const img = new Image();
      img.src = imgUrl;
      await new Promise<void>((resolve, reject) => {
        img.onload = () => resolve();
        img.onerror = () => reject(new Error('No se pudo leer la imagen'));
      });

      if (window.BarcodeDetector) {
        const detector = new window.BarcodeDetector({
          formats: ['ean_13', 'ean_8', 'upc_a', 'upc_e', 'code_128'],
        });
        const detected = await detector.detect(img);
        const val = detected.find((c) => c.rawValue)?.rawValue;
        URL.revokeObjectURL(imgUrl);
        if (val) {
          await resolveBarcode(val);
          return;
        }
      }

      const { BrowserMultiFormatReader } = await import('@zxing/browser');
      const reader = new BrowserMultiFormatReader();
      const result = await reader.decodeFromImageElement(img);
      URL.revokeObjectURL(imgUrl);
      if (result?.getText()) {
        await resolveBarcode(result.getText());
        return;
      }
      setLookupMessage('No se detectó ningún código legible en la foto. Prueba acercando más la etiqueta.');
    } catch {
      setLookupMessage('No se pudo leer el código de barras de esa imagen. Puedes escribir los dígitos abajo.');
    } finally {
      setIsLookingUp(false);
    }
  };

  if (!isOpen) return null;

  const sampleCodes = Object.values(BARCODE_CATALOG).slice(0, 4);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-stone-950/70 backdrop-blur-sm p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="scanner-modal-title"
    >
      <div className="w-full sm:max-w-lg max-h-[92vh] overflow-y-auto rounded-t-3xl sm:rounded-2xl bg-white dark:bg-stone-900 border border-[#E5E2D9] dark:border-stone-800 shadow-2xl">
        <div className="sticky top-0 z-10 flex items-center justify-between px-5 py-4 bg-white/95 dark:bg-stone-900/95 backdrop-blur-md border-b border-[#E5E2D9] dark:border-stone-800">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-950/10 dark:bg-emerald-900/40 text-emerald-900 dark:text-emerald-300">
              <ScanBarcode className="w-5 h-5" />
            </span>
            <div>
              <h2 id="scanner-modal-title" className="text-base font-bold text-stone-900 dark:text-white font-display">
                Escanear código de barras
              </h2>
              <p className="text-xs text-stone-500 dark:text-stone-400">
                Apunta al código EAN del producto o etiqueta de precio
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar escáner"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-stone-500 hover:bg-stone-100 dark:hover:bg-stone-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-5">
          {/* Camera viewport */}
          <div className="relative overflow-hidden rounded-2xl bg-stone-950 aspect-[16/10] flex items-center justify-center border border-stone-800">
            <video
              ref={videoRef}
              playsInline
              muted
              className={`w-full h-full object-cover ${cameraState === 'active' ? 'opacity-100' : 'opacity-20'}`}
            />
            {cameraState === 'active' && (
              <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                <div className="w-3/4 h-28 rounded-xl border-2 border-emerald-400/90 relative overflow-hidden shadow-[0_0_0_9999px_rgba(12,10,9,0.45)]">
                  <div className="h-0.5 w-full bg-emerald-400 animate-scanline" />
                </div>
              </div>
            )}
            {cameraState === 'starting' && (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-white">
                <Loader2 className="w-6 h-6 animate-spin text-emerald-400" />
                <span className="text-sm font-medium">Abriendo cámara trasera...</span>
              </div>
            )}
            {cameraState === 'unavailable' && (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 p-5 text-center text-stone-200">
                <Camera className="w-8 h-8 text-emerald-400" />
                <p className="text-xs leading-relaxed max-w-xs">{cameraError}</p>
              </div>
            )}
          </div>

          {/* Alternative: photo capture + manual barcode input */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="min-h-[44px] flex items-center justify-center gap-2 rounded-xl border border-[#E5E2D9] dark:border-stone-700 bg-[#F6F5F0] dark:bg-stone-800/70 px-4 py-2.5 text-sm font-medium text-stone-700 dark:text-stone-200 hover:bg-stone-200/70 cursor-pointer transition-colors">
              <Upload className="w-4 h-4 text-emerald-900 dark:text-emerald-400" />
              <span>Subir foto del código</span>
              <input
                type="file"
                accept="image/*"
                capture="environment"
                onChange={handlePhotoScan}
                className="sr-only"
              />
            </label>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                void resolveBarcode(manualCode);
              }}
              className="flex items-center gap-2"
            >
              <div className="relative flex-1">
                <Keyboard className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  inputMode="numeric"
                  value={manualCode}
                  onChange={(e) => setManualCode(e.target.value)}
                  placeholder="Ej. 8480000105011"
                  aria-label="Código de barras manual"
                  className="w-full min-h-[44px] pl-9 pr-3 rounded-xl border border-[#E5E2D9] dark:border-stone-700 bg-white dark:bg-stone-800 text-sm tabular-nums text-stone-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-800"
                />
              </div>
              <button
                type="submit"
                disabled={!manualCode.trim() || isLookingUp}
                className="min-h-[44px] px-4 rounded-xl bg-emerald-900 text-white text-sm font-semibold hover:bg-emerald-950 disabled:opacity-40 whitespace-nowrap shrink-0"
              >
                Buscar
              </button>
            </form>
          </div>

          {/* Quick demo scan buttons for fast testing */}
          <div>
            <p className="text-xs font-medium text-stone-500 dark:text-stone-400 mb-2">
              Prueba rápida de escaneo (códigos reales de supermercado):
            </p>
            <div className="grid grid-cols-2 gap-2">
              {sampleCodes.map((entry) => (
                <button
                  key={entry.barcode}
                  type="button"
                  onClick={() => void resolveBarcode(entry.barcode)}
                  className="min-h-[44px] text-left px-3 py-2 rounded-xl border border-[#E5E2D9] dark:border-stone-800 hover:border-emerald-900 hover:bg-[#F6F5F0] dark:hover:bg-stone-800 transition-colors"
                >
                  <div className="text-xs font-semibold text-stone-800 dark:text-stone-100 truncate">
                    {entry.name}
                  </div>
                  <div className="text-[11px] text-stone-500 tabular-nums mt-0.5">
                    {entry.barcode} · {formatEuro(entry.price)}
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Lookup state */}
          {isLookingUp && (
            <div className="flex items-center gap-2.5 rounded-xl bg-[#F6F5F0] dark:bg-stone-800 p-3.5 text-sm text-emerald-950 dark:text-emerald-200">
              <Loader2 className="w-4 h-4 animate-spin shrink-0" />
              <span>Consultando producto y precio...</span>
            </div>
          )}

          {lookupResult && !isLookingUp && (
            <div className="rounded-2xl border border-[#E5E2D9] dark:border-stone-700 bg-[#F6F5F0] dark:bg-stone-800/80 p-4 space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2 text-emerald-900 dark:text-emerald-300 text-xs font-semibold">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>{lookupMessage}</span>
                </div>
                <span className="text-xs text-stone-500 tabular-nums shrink-0">
                  {lookupResult.barcode}
                </span>
              </div>

              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-bold text-stone-900 dark:text-white truncate">
                    {lookupResult.name || 'Producto sin nombre (complétalo al añadir)'}
                  </p>
                  <p className="text-xs text-stone-600 dark:text-stone-400 mt-0.5">
                    {lookupResult.store} · {lookupResult.category}
                  </p>
                </div>
                <div className="text-right shrink-0">
                  <span className="text-lg font-extrabold text-emerald-950 dark:text-emerald-300 tabular-nums">
                    {formatEuro(lookupResult.price)}
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  onApplyProduct(lookupResult);
                  onClose();
                }}
                className="w-full min-h-[48px] rounded-xl bg-emerald-900 hover:bg-emerald-950 text-white font-semibold text-sm flex items-center justify-center gap-2 shadow-sm transition-colors"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>Poner precio y datos en el producto</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
