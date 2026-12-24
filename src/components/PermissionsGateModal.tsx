import React, { useEffect, useState } from 'react';
import {
  Bell,
  Camera,
  CheckCircle2,
  Loader2,
  MapPin,
  Mic,
  ShieldCheck,
  Wifi,
  XCircle,
} from 'lucide-react';
import {
  checkAllPermissionsStatus,
  requestCameraPermission,
  requestExactAlarmsIfSupported,
  requestLocationAndFetchNearby,
  requestMicrophonePermission,
  requestNotificationsPermissionNativeOrWeb,
  verifyRealInternetConnection,
  type AppPermissionsSnapshot,
  type PermissionStatusValue,
} from '../utils/nativeBridge';

interface PermissionsGateModalProps {
  isOpen: boolean;
  onComplete: () => void;
}

function StatusChip({ state }: { state: PermissionStatusValue | boolean }) {
  if (state === true || state === 'granted') {
    return (
      <span className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 px-2.5 py-1 text-[11px] font-semibold text-emerald-900 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 shrink-0">
        <CheckCircle2 className="w-3.5 h-3.5" />
        <span>Concedido</span>
      </span>
    );
  }
  if (state === false || state === 'denied') {
    return (
      <span className="inline-flex items-center gap-1 rounded-lg bg-amber-50 dark:bg-amber-950/40 px-2.5 py-1 text-[11px] font-semibold text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800 shrink-0">
        <XCircle className="w-3.5 h-3.5" />
        <span>Pendiente</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center rounded-lg bg-slate-100 dark:bg-slate-800 px-2.5 py-1 text-[11px] font-semibold text-slate-600 dark:text-slate-300 shrink-0">
      Sin pedir
    </span>
  );
}

const pauseMs = (ms: number) => new Promise((resolve) => window.setTimeout(resolve, ms));

export const PermissionsGateModal: React.FC<PermissionsGateModalProps> = ({
  isOpen,
  onComplete,
}) => {
  const [status, setStatus] = useState<AppPermissionsSnapshot>({
    internet: typeof navigator !== 'undefined' ? navigator.onLine !== false : true,
    camera: 'prompt',
    microphone: 'prompt',
    location: 'prompt',
    notifications: 'prompt',
  });
  const [locationLabel, setLocationLabel] = useState('');
  const [busyKey, setBusyKey] = useState<
    'all' | 'internet' | 'location' | 'camera' | 'microphone' | 'notifications' | null
  >(null);
  const [feedbackNote, setFeedbackNote] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    let active = true;
    void (async () => {
      const [snap, realNet] = await Promise.all([
        checkAllPermissionsStatus(),
        verifyRealInternetConnection(),
      ]);
      if (!active) return;
      setStatus({ ...snap, internet: realNet });
    })();
    return () => {
      active = false;
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const handleCheckInternet = async () => {
    setBusyKey('internet');
    setFeedbackNote('');
    const ok = await verifyRealInternetConnection();
    setStatus((prev) => ({ ...prev, internet: ok }));
    setFeedbackNote(
      ok
        ? 'Conexión a internet verificada.'
        : 'No se detecta red activa. Revisa Wi-Fi o datos móviles.'
    );
    setBusyKey(null);
  };

  const handleRequestLocation = async () => {
    setBusyKey('location');
    setFeedbackNote('');
    const res = await requestLocationAndFetchNearby();
    setStatus((prev) => ({ ...prev, location: res.status }));
    if (res.location?.cityLabel) {
      setLocationLabel(res.location.cityLabel);
      setFeedbackNote(`Ubicación activada en ${res.location.cityLabel}.`);
    } else if (res.nearbySupermarkets.length > 0) {
      setLocationLabel(`${res.nearbySupermarkets.length} tiendas cercanas detectadas`);
      setFeedbackNote(`${res.nearbySupermarkets.length} supermercados detectados cerca de ti.`);
    } else if (res.status === 'denied') {
      setFeedbackNote('Permiso de ubicación bloqueado. Puedes activarlo en Ajustes > Aplicaciones > MiCesta.');
    }
    setBusyKey(null);
  };

  const handleRequestCamera = async () => {
    setBusyKey('camera');
    setFeedbackNote('');
    const cam = await requestCameraPermission();
    setStatus((prev) => ({ ...prev, camera: cam }));
    if (cam === 'granted') {
      setFeedbackNote('Cámara activada para escanear códigos y hacer fotos.');
    } else if (cam === 'denied') {
      setFeedbackNote('Permiso de cámara denegado. Actívalo en Ajustes > Aplicaciones > MiCesta.');
    } else {
      setFeedbackNote('No se detectó cámara web activa; en el móvil funcionará al pulsar hacer foto.');
    }
    setBusyKey(null);
  };

  const handleRequestMicrophone = async () => {
    setBusyKey('microphone');
    setFeedbackNote('');
    const mic = await requestMicrophonePermission();
    setStatus((prev) => ({ ...prev, microphone: mic }));
    if (mic === 'granted') {
      setFeedbackNote('Micrófono activado para dictar productos en tu lista.');
    } else if (mic === 'denied') {
      setFeedbackNote('Permiso de micrófono denegado. Actívalo en Ajustes > Aplicaciones > MiCesta.');
    } else {
      setFeedbackNote('No se detectó micrófono disponible en este navegador o dispositivo.');
    }
    setBusyKey(null);
  };

  const handleRequestNotifications = async () => {
    setBusyKey('notifications');
    setFeedbackNote('');
    const notif = await requestNotificationsPermissionNativeOrWeb();
    if (notif === 'granted') {
      await requestExactAlarmsIfSupported();
      setFeedbackNote('¡Notificaciones activadas! Recibirás avisos incluso con la app cerrada.');
    } else if (notif === 'denied') {
      setFeedbackNote(
        'Notificaciones bloqueadas aquí. En tu móvil actívalas en Ajustes > Aplicaciones > MiCesta > Notificaciones.'
      );
    } else if (notif === 'unavailable') {
      setFeedbackNote(
        'Este navegador web no soporta notificaciones nativas; en la app Android instalada (APK) funcionarán aunque la cierres.'
      );
    } else {
      setFeedbackNote('Si no apareció la ventana del sistema, vuelve a pulsar Permitir.');
    }
    setStatus((prev) => ({ ...prev, notifications: notif }));
    setBusyKey(null);
  };

  const handleGrantAllAndContinue = async () => {
    setBusyKey('all');
    setFeedbackNote('');
    try {
      const okNet = await verifyRealInternetConnection();
      const camRes = await requestCameraPermission();
      await pauseMs(220);
      const micRes = await requestMicrophonePermission();
      await pauseMs(220);
      const locRes = await requestLocationAndFetchNearby();
      await pauseMs(220);
      const notifRes = await requestNotificationsPermissionNativeOrWeb();
      if (notifRes === 'granted') {
        await requestExactAlarmsIfSupported();
      }

      setStatus({
        internet: okNet,
        camera: camRes,
        microphone: micRes,
        location: locRes.status,
        notifications: notifRes,
      });
    } finally {
      setBusyKey(null);
      onComplete();
    }
  };

  return (
    <div
      data-testid="permissions-gate-modal"
      className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/80 backdrop-blur-md p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="permissions-gate-title"
    >
      <div className="w-full max-w-lg rounded-3xl bg-white dark:bg-[#171A21] border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden max-h-[92vh] flex flex-col">
        <div className="p-6 pb-4 border-b border-slate-200 dark:border-slate-800 flex items-center gap-3.5">
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-900 text-white shrink-0">
            <ShieldCheck className="w-6 h-6" />
          </span>
          <div>
            <h2
              id="permissions-gate-title"
              className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white font-display"
            >
              Permisos necesarios antes de empezar
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
              Actívalos una sola vez para usar cámara, micrófono, ofertas por ubicación y alertas aunque la app esté cerrada.
            </p>
          </div>
        </div>

        <div className="p-5 sm:p-6 overflow-y-auto space-y-3">
          {/* 1. Internet */}
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60 p-3.5 flex items-center justify-between gap-3">
            <div className="flex items-start gap-3 min-w-0">
              <span className="h-9 w-9 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 flex items-center justify-center text-emerald-900 dark:text-emerald-400 shrink-0">
                <Wifi className="w-4 h-4" />
              </span>
              <div className="min-w-0">
                <div className="text-sm font-bold text-slate-900 dark:text-white">Internet</div>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Buscar productos por código de barras y ofertas actuales.
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <StatusChip state={status.internet} />
              <button
                type="button"
                onClick={() => void handleCheckInternet()}
                disabled={busyKey !== null}
                className="min-h-[34px] px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100"
              >
                {busyKey === 'internet' ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : 'Comprobar'}
              </button>
            </div>
          </div>

          {/* 2. Ubicación */}
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60 p-3.5 flex items-center justify-between gap-3">
            <div className="flex items-start gap-3 min-w-0">
              <span className="h-9 w-9 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 flex items-center justify-center text-emerald-900 dark:text-emerald-400 shrink-0">
                <MapPin className="w-4 h-4" />
              </span>
              <div className="min-w-0">
                <div className="text-sm font-bold text-slate-900 dark:text-white">Ubicación</div>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {locationLabel
                    ? `Zona detectada: ${locationLabel}`
                    : 'Mostrar ofertas de otros supermercados cerca de ti.'}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <StatusChip state={status.location} />
              <button
                type="button"
                data-testid="grant-location-btn"
                onClick={() => void handleRequestLocation()}
                disabled={busyKey !== null}
                className="min-h-[34px] px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100"
              >
                {busyKey === 'location' ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : 'Permitir'}
              </button>
            </div>
          </div>

          {/* 3. Cámara */}
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60 p-3.5 flex items-center justify-between gap-3">
            <div className="flex items-start gap-3 min-w-0">
              <span className="h-9 w-9 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 flex items-center justify-center text-emerald-900 dark:text-emerald-400 shrink-0">
                <Camera className="w-4 h-4" />
              </span>
              <div className="min-w-0">
                <div className="text-sm font-bold text-slate-900 dark:text-white">Cámara</div>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Escanear códigos de barras, QR y hacer fotos a productos.
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <StatusChip state={status.camera} />
              <button
                type="button"
                data-testid="grant-camera-btn"
                onClick={() => void handleRequestCamera()}
                disabled={busyKey !== null}
                className="min-h-[34px] px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100"
              >
                {busyKey === 'camera' ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : 'Permitir'}
              </button>
            </div>
          </div>

          {/* 4. Micrófono */}
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60 p-3.5 flex items-center justify-between gap-3">
            <div className="flex items-start gap-3 min-w-0">
              <span className="h-9 w-9 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 flex items-center justify-center text-emerald-900 dark:text-emerald-400 shrink-0">
                <Mic className="w-4 h-4" />
              </span>
              <div className="min-w-0">
                <div className="text-sm font-bold text-slate-900 dark:text-white">Micrófono</div>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Dictar productos por voz rápidamente en tu lista.
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <StatusChip state={status.microphone} />
              <button
                type="button"
                data-testid="grant-microphone-btn"
                onClick={() => void handleRequestMicrophone()}
                disabled={busyKey !== null}
                className="min-h-[34px] px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100"
              >
                {busyKey === 'microphone' ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : 'Permitir'}
              </button>
            </div>
          </div>

          {/* 5. Notificaciones en segundo plano */}
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60 p-3.5 flex items-center justify-between gap-3">
            <div className="flex items-start gap-3 min-w-0">
              <span className="h-9 w-9 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 flex items-center justify-center text-emerald-900 dark:text-emerald-400 shrink-0">
                <Bell className="w-4 h-4" />
              </span>
              <div className="min-w-0">
                <div className="text-sm font-bold text-slate-900 dark:text-white">
                  Notificaciones (app cerrada)
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Avisos programados en tu móvil aunque cierres MiCesta.
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <StatusChip state={status.notifications} />
              <button
                type="button"
                data-testid="grant-notifications-btn"
                onClick={() => void handleRequestNotifications()}
                disabled={busyKey !== null}
                className="min-h-[34px] px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100"
              >
                {busyKey === 'notifications' ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : 'Permitir'}
              </button>
            </div>
          </div>

          {feedbackNote && (
            <p
              role="status"
              data-testid="permissions-feedback-note"
              className="rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 px-3.5 py-2.5 text-xs font-medium text-emerald-900 dark:text-emerald-200"
            >
              {feedbackNote}
            </p>
          )}
        </div>

        <div className="p-5 sm:p-6 pt-3 border-t border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <button
            type="button"
            data-testid="permissions-skip-btn"
            onClick={onComplete}
            disabled={busyKey !== null}
            className="min-h-[44px] px-4 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            Continuar ahora
          </button>

          <button
            type="button"
            data-testid="permissions-grant-all-btn"
            onClick={() => void handleGrantAllAndContinue()}
            disabled={busyKey !== null}
            className="min-h-[46px] px-6 rounded-xl bg-emerald-900 hover:bg-emerald-950 disabled:opacity-60 text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors"
          >
            {busyKey === 'all' ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Solicitando permisos...</span>
              </>
            ) : (
              <span>Conceder permisos y continuar</span>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
