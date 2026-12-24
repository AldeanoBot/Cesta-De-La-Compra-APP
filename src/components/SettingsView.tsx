import React, { useEffect, useMemo, useState } from 'react';
import {
  Bell,
  BellOff,
  BellRing,
  Check,
  CheckCircle2,
  Compass,
  Download,
  Eye,
  EyeOff,
  FolderArchive,
  Globe,
  Info,
  Lock,
  LogOut,
  Palette,
  Play,
  Search,
  ShieldCheck,
  Smartphone,
} from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import {
  ACCENT_COLORS,
  FONT_STYLES,
  type AccentColorName,
  type AppearancePreferences,
  type FontSizeName,
  type FontStyleName,
  type ProductSortOrder,
  type ThemeMode,
} from '../utils/appearance';
import {
  filterLanguages,
  getLanguageOption,
  getMessages,
  type LanguageCode,
  type Messages,
} from '../utils/i18n';
import {
  checkAllPermissionsStatus,
  hasBackendServerLikely,
  isCapacitorNative,
  requestExactAlarmsIfSupported,
  requestNotificationsPermissionNativeOrWeb,
  sendImmediateNotificationCrossPlatform,
  type PermissionStatusValue,
} from '../utils/nativeBridge';
import type { ReminderTiming } from '../utils/shopping';

export const APP_VERSION = '1.0.0';
export const APP_CREATOR = 'Walter Hugo Briones Walser';

interface SettingsViewProps {
  language: LanguageCode;
  onChangeLanguage: (code: LanguageCode) => void;
  onReplayTutorial: () => void;
  onOpenPermissionsModal?: () => void;
  notificationsEnabled: boolean;
  onToggleNotificationsEnabled: (enabled: boolean) => void;
  defaultReminderTiming: ReminderTiming;
  onChangeDefaultReminderTiming: (timing: ReminderTiming) => void;
  appearance: AppearancePreferences;
  onChangeAppearance: (next: AppearancePreferences) => void;
  messages?: Messages;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  language,
  onChangeLanguage,
  onReplayTutorial,
  onOpenPermissionsModal,
  notificationsEnabled,
  onToggleNotificationsEnabled,
  defaultReminderTiming,
  onChangeDefaultReminderTiming,
  appearance,
  onChangeAppearance,
  messages: providedMessages,
}) => {
  const messages = providedMessages || getMessages(language);
  const [browserPermission, setBrowserPermission] = useState<string>(() =>
    typeof Notification !== 'undefined' ? Notification.permission : 'prompt'
  );
  const [statusNote, setStatusNote] = useState('');
  const [langSearch, setLangSearch] = useState('');
  const [langUpdatedNotice, setLangUpdatedNotice] = useState(false);

  // Install PWA state
  const { isInstallable, isInstalled, isIOS, isAndroid, install } = usePWAInstall();
  const [installNotice, setInstallNotice] = useState('');

  // Admin mode state (token stored in memory only, never localStorage)
  const [adminConfigured, setAdminConfigured] = useState<boolean>(false);
  const [adminStatusLoading, setAdminStatusLoading] = useState<boolean>(true);
  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [adminPasscode, setAdminPasscode] = useState('');
  const [showPasscode, setShowPasscode] = useState(false);
  const [adminSubmitting, setAdminSubmitting] = useState(false);
  const [adminError, setAdminError] = useState('');
  const [adminSuccessNote, setAdminSuccessNote] = useState('');
  const [downloadingZip, setDownloadingZip] = useState(false);

  useEffect(() => {
    let active = true;
    void checkAllPermissionsStatus().then((snap) => {
      if (!active) return;
      if (snap.notifications !== 'unavailable') {
        setBrowserPermission(snap.notifications);
      }
    });

    if (!hasBackendServerLikely()) {
      setAdminStatusLoading(false);
      return () => {
        active = false;
      };
    }

    fetch('/api/admin/status', { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { configured?: boolean } | null) => {
        if (!active || !data) return;
        setAdminConfigured(Boolean(data.configured));
      })
      .catch(() => {
        // Keep safe default
      })
      .finally(() => {
        if (active) setAdminStatusLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const filteredLanguages = useMemo(() => filterLanguages(langSearch), [langSearch]);
  const activeLanguageOption = useMemo(() => getLanguageOption(language), [language]);

  const handleInstallApp = async () => {
    setInstallNotice('');
    try {
      const accepted = await install();
      if (accepted) {
        setInstallNotice('¡MiCesta instalada en tu dispositivo!');
      } else {
        setInstallNotice(
          isIOS
            ? messages.settings.installIosTip
            : isAndroid
              ? messages.settings.installAndroidTip
              : messages.settings.installDesktopTip
        );
      }
    } catch {
      setInstallNotice(
        isIOS
          ? messages.settings.installIosTip
          : isAndroid
            ? messages.settings.installAndroidTip
            : messages.settings.installDesktopTip
      );
    }
  };

  const handleAdminSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAdminError('');
    setAdminSuccessNote('');

    const trimmed = adminPasscode.trim();
    if (trimmed.length < 4) {
      setAdminError('Introduce una contraseña de al menos 4 caracteres.');
      return;
    }

    setAdminSubmitting(true);
    try {
      const endpoint = adminConfigured ? '/api/admin/login' : '/api/admin/claim';
      let res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ passcode: trimmed }),
      });

      // If another session claimed right before us, fall back cleanly to login
      if (res.status === 409 && endpoint === '/api/admin/claim') {
        setAdminConfigured(true);
        res = await fetch('/api/admin/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ passcode: trimmed }),
        });
      }

      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        token?: string;
        error?: string;
      };

      if (!res.ok || !data.token) {
        setAdminError(data.error || 'No se pudo verificar la contraseña.');
        return;
      }

      setAdminConfigured(true);
      setAdminToken(data.token);
      setAdminPasscode('');
      setShowPasscode(false);
      setAdminSuccessNote('Modo administrador activado correctamente.');
    } catch {
      setAdminError('No se pudo conectar con el servidor para validar la contraseña.');
    } finally {
      setAdminSubmitting(false);
    }
  };

  const handleAdminLogout = async () => {
    const token = adminToken;
    setAdminToken(null);
    setAdminSuccessNote('');
    setAdminError('');
    if (token) {
      try {
        await fetch('/api/admin/logout', {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}` },
        });
      } catch {
        // Token already cleared locally
      }
    }
  };

  const handleDownloadProjectZip = async () => {
    if (!adminToken) return;
    setAdminError('');
    setAdminSuccessNote('');
    setDownloadingZip(true);
    try {
      const res = await fetch('/api/download-android-project', {
        headers: { Authorization: `Bearer ${adminToken}` },
        cache: 'no-store',
      });
      if (res.status === 401) {
        setAdminToken(null);
        setAdminError('Tu sesión de administrador caducó. Vuelve a introducir la contraseña.');
        return;
      }
      if (!res.ok) {
        const errData = (await res.json().catch(() => ({}))) as { error?: string };
        setAdminError(errData.error || 'No se pudo generar el archivo ZIP del proyecto.');
        return;
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'MiCesta-Android-APK-Project.zip';
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 4000);
      setAdminSuccessNote('Proyecto completo descargado: MiCesta-Android-APK-Project.zip');
    } catch {
      setAdminError('Error descargando el archivo ZIP del proyecto.');
    } finally {
      setDownloadingZip(false);
    }
  };

  const handleRequestOrToggleNotifications = async () => {
    setStatusNote('');

    const result: PermissionStatusValue = await requestNotificationsPermissionNativeOrWeb();
    setBrowserPermission(result);

    if (result === 'granted') {
      if (notificationsEnabled) {
        onToggleNotificationsEnabled(false);
        setStatusNote('Notificaciones silenciadas en MiCesta.');
      } else {
        await requestExactAlarmsIfSupported();
        onToggleNotificationsEnabled(true);
        setStatusNote(
          '¡Notificaciones activadas! Recibirás avisos programados incluso con la app cerrada.'
        );
        await sendImmediateNotificationCrossPlatform(
          'Notificaciones activadas en MiCesta',
          'Ya puedes recibir alertas de tus próximas compras aunque cierres la app.',
          1200
        );
      }
      return;
    }

    const next = !notificationsEnabled;
    onToggleNotificationsEnabled(next);
    if (result === 'denied') {
      setStatusNote(
        next
          ? 'Recordatorios activados en MiCesta. Si estás en el móvil y no aparecen arriba, activa Notificaciones en Ajustes > Aplicaciones > MiCesta (en vista previa web el navegador bloquea ventanas emergentes).'
          : 'Avisos silenciados en MiCesta.'
      );
    } else {
      setStatusNote(
        next
          ? 'Avisos activados en MiCesta. En la app Android instalada se enviarán aunque cierres la app.'
          : 'Avisos desactivados en MiCesta.'
      );
    }
  };

  const handleTestNotification = async () => {
    setStatusNote('');
    if (!notificationsEnabled) {
      onToggleNotificationsEnabled(true);
    }
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      try {
        navigator.vibrate([120, 60, 120]);
      } catch {
        // Ignore unsupported vibration
      }
    }
    const native = isCapacitorNative();
    const sent = await sendImmediateNotificationCrossPlatform(
      'Prueba de alerta MiCesta',
      'Así aparecerá tu recordatorio de compra incluso con la app cerrada.',
      native ? 5000 : 1200
    );
    if (sent) {
      setStatusNote(
        native
          ? '¡Prueba programada en 5 segundos! Cierra o minimiza MiCesta ahora para ver la notificación llegar.'
          : 'Notificación de prueba enviada (revisa la bandeja de avisos de tu dispositivo).'
      );
    } else {
      setStatusNote(
        'Este navegador web/vista previa bloquea las ventanas emergentes del sistema. En el APK de Android las alertas programadas sí llegan en 5s aunque la cierres.'
      );
    }
  };

  const permissionLabel =
    browserPermission === 'granted'
      ? notificationsEnabled
        ? messages.settings.statusAllowedActive
        : messages.settings.statusAllowedPaused
      : browserPermission === 'denied'
        ? notificationsEnabled
          ? 'Activos en MiCesta (bloqueados en navegador)'
          : messages.settings.statusBlocked
        : browserPermission === 'unsupported' || browserPermission === 'unavailable'
          ? messages.settings.statusInApp
          : messages.settings.statusPending;

  return (
    <div className="min-h-[70vh] flex flex-col justify-between gap-10">
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white tracking-tight font-display">
            {messages.settings.title}
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            {messages.settings.subtitle}
          </p>
        </div>

        {/* Language Section with Search Bar */}
        <section className="rounded-2xl bg-white dark:bg-[#171A21] border border-slate-200 dark:border-slate-800 p-5 sm:p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-3.5">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 dark:bg-slate-800 text-emerald-900 dark:text-emerald-400 shrink-0">
                <Globe className="w-5 h-5" />
              </span>
              <div>
                <h2 className="text-base font-bold text-slate-900 dark:text-white font-display">
                  {messages.settings.languageTitle}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  {messages.settings.languageSubtitle}
                </p>
              </div>
            </div>

            <div className="text-xs font-semibold text-emerald-900 dark:text-emerald-400 shrink-0">
              {activeLanguageOption.nativeName}
            </div>
          </div>

          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={langSearch}
              onChange={(e) => setLangSearch(e.target.value)}
              placeholder={messages.settings.searchLanguagePlaceholder}
              aria-label={messages.settings.searchLanguagePlaceholder}
              data-testid="settings-language-search"
              className="w-full min-h-[44px] pl-10 pr-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-900"
            />
          </div>

          {filteredLanguages.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-slate-400 py-2">
              {messages.settings.noLanguageMatch}
            </p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
              {filteredLanguages.map((lang) => {
                const isSelected = lang.code === language;
                return (
                  <button
                    key={lang.code}
                    type="button"
                    data-testid={`settings-lang-${lang.code}`}
                    onClick={() => {
                      onChangeLanguage(lang.code);
                      setLangUpdatedNotice(true);
                    }}
                    className={`min-h-[48px] px-3.5 py-2 rounded-xl border text-left flex items-center justify-between gap-2 transition-colors ${
                      isSelected
                        ? 'border-emerald-900 bg-emerald-50 dark:bg-slate-800 text-slate-900 dark:text-white'
                        : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-[#171A21] hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-200'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="text-sm font-semibold truncate">{lang.nativeName}</div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                        {lang.spanishName !== lang.nativeName
                          ? `${lang.spanishName} · ${lang.englishName}`
                          : lang.regionHint}
                      </div>
                    </div>
                    {isSelected && (
                      <Check
                        className="w-4 h-4 text-emerald-900 dark:text-emerald-400 shrink-0"
                        strokeWidth={2.5}
                      />
                    )}
                  </button>
                );
              })}
            </div>
          )}

          {langUpdatedNotice && (
            <p role="status" className="text-xs font-medium text-emerald-900 dark:text-emerald-400">
              {messages.settings.languageChangedNote} <strong>{activeLanguageOption.nativeName}</strong>.
            </p>
          )}
        </section>

        {/* Replay Guided Tutorial Section */}
        <section className="rounded-2xl bg-white dark:bg-[#171A21] border border-slate-200 dark:border-slate-800 p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 dark:bg-slate-800 text-emerald-900 dark:text-emerald-400 shrink-0">
              <Compass className="w-5 h-5" />
            </span>
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white font-display">
                {messages.settings.tutorialTitle}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {messages.settings.tutorialSubtitle}
              </p>
            </div>
          </div>

          <button
            type="button"
            data-testid="replay-tutorial-btn"
            onClick={onReplayTutorial}
            className="min-h-[44px] px-4 rounded-xl bg-emerald-900 hover:bg-emerald-950 text-white text-xs font-semibold flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0"
          >
            <Play className="w-4 h-4" />
            <span>{messages.settings.replayTutorial}</span>
          </button>
        </section>

        {/* Device Permissions Check Card (Internet, Location, Camera, Background Alerts) */}
        {onOpenPermissionsModal && (
          <section className="rounded-2xl bg-white dark:bg-[#171A21] border border-slate-200 dark:border-slate-800 p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3.5">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 dark:bg-slate-800 text-emerald-900 dark:text-emerald-400 shrink-0">
                <ShieldCheck className="w-5 h-5" />
              </span>
              <div>
                <h2 className="text-base font-bold text-slate-900 dark:text-white font-display">
                  Permisos de Internet, Ubicación, Cámara y Micrófono
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Revisa o concede en un paso el acceso a internet, GPS, cámara, micrófono y alertas.
                </p>
              </div>
            </div>

            <button
              type="button"
              data-testid="settings-open-permissions-btn"
              onClick={onOpenPermissionsModal}
              className="min-h-[44px] px-4 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-emerald-900 dark:hover:bg-emerald-950 text-white text-xs font-semibold flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0"
            >
              <ShieldCheck className="w-4 h-4" />
              <span>Revisar permisos</span>
            </button>
          </section>
        )}

        {/* Appearance & Sorting Section */}
        <section className="rounded-2xl bg-white dark:bg-[#171A21] border border-slate-200 dark:border-slate-800 p-5 sm:p-6 space-y-5">
          <div className="flex items-start gap-3.5">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 dark:bg-slate-800 text-emerald-900 dark:text-emerald-400 shrink-0">
              <Palette className="w-5 h-5" />
            </span>
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white font-display">
                {messages.settings.appearanceTitle}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {messages.settings.appearanceSubtitle}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {(Object.keys(ACCENT_COLORS) as AccentColorName[]).map((colorName) => {
              const swatch = ACCENT_COLORS[colorName];
              const isSelected = appearance.color === colorName;
              return (
                <button
                  key={colorName}
                  type="button"
                  onClick={() => onChangeAppearance({ ...appearance, color: colorName })}
                  aria-pressed={isSelected}
                  className={`min-h-[40px] px-3.5 rounded-xl border text-xs font-semibold flex items-center gap-2 transition-colors ${
                    isSelected
                      ? 'border-slate-900 dark:border-white bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white'
                      : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-[#171A21] text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                  }`}
                >
                  <span
                    className="w-3.5 h-3.5 rounded-full shrink-0"
                    style={{ backgroundColor: swatch.main }}
                  />
                  <span>{colorName}</span>
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div className="space-y-1.5">
              <label
                htmlFor="appearance-color"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                {messages.settings.accentColorLabel}
              </label>
              <select
                id="appearance-color"
                data-testid="appearance-color-select"
                value={appearance.color}
                onChange={(e) =>
                  onChangeAppearance({ ...appearance, color: e.target.value as AccentColorName })
                }
                className="w-full min-h-[44px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-slate-900 dark:text-white"
              >
                {(Object.keys(ACCENT_COLORS) as AccentColorName[]).map((colorName) => (
                  <option key={colorName} value={colorName}>
                    {colorName}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="appearance-theme"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                {messages.settings.themeModeLabel}
              </label>
              <select
                id="appearance-theme"
                data-testid="appearance-theme-select"
                value={appearance.theme}
                onChange={(e) =>
                  onChangeAppearance({ ...appearance, theme: e.target.value as ThemeMode })
                }
                className="w-full min-h-[44px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-slate-900 dark:text-white"
              >
                <option value="Claro">{messages.settings.themeLight}</option>
                <option value="Oscuro">{messages.settings.themeDark}</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="appearance-font"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                {messages.settings.fontStyleLabel}
              </label>
              <select
                id="appearance-font"
                data-testid="appearance-font-select"
                value={appearance.font}
                onChange={(e) =>
                  onChangeAppearance({ ...appearance, font: e.target.value as FontStyleName })
                }
                className="w-full min-h-[44px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-slate-900 dark:text-white"
              >
                {(Object.keys(FONT_STYLES) as FontStyleName[]).map((fontName) => (
                  <option key={fontName} value={fontName}>
                    {fontName}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="appearance-size"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                {messages.settings.fontSizeLabel}
              </label>
              <select
                id="appearance-size"
                data-testid="appearance-size-select"
                value={appearance.size}
                onChange={(e) =>
                  onChangeAppearance({ ...appearance, size: e.target.value as FontSizeName })
                }
                className="w-full min-h-[44px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-slate-900 dark:text-white"
              >
                <option value="Pequeña">Pequeña</option>
                <option value="Mediana">Mediana</option>
                <option value="Grande">Grande</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="appearance-sort"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                {messages.settings.defaultSortLabel}
              </label>
              <select
                id="appearance-sort"
                data-testid="appearance-sort-select"
                value={appearance.sort}
                onChange={(e) =>
                  onChangeAppearance({ ...appearance, sort: e.target.value as ProductSortOrder })
                }
                className="w-full min-h-[44px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-slate-900 dark:text-white"
              >
                <option value="added">{messages.list.sortAdded}</option>
                <option value="name">{messages.list.sortName}</option>
                <option value="price">{messages.list.sortPrice}</option>
              </select>
            </div>
          </div>
        </section>

        {/* Notifications Access Section */}
        <section className="rounded-2xl bg-white dark:bg-[#171A21] border border-slate-200 dark:border-slate-800 p-5 sm:p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3.5">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 dark:bg-slate-800 text-emerald-900 dark:text-emerald-400 shrink-0">
                {notificationsEnabled && browserPermission === 'granted' ? (
                  <BellRing className="w-5 h-5" />
                ) : (
                  <Bell className="w-5 h-5" />
                )}
              </span>
              <div>
                <h2 className="text-base font-bold text-slate-900 dark:text-white font-display">
                  {messages.settings.notificationsTitle}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  {messages.settings.currentStatus}{' '}
                  <strong className="text-slate-800 dark:text-slate-200">{permissionLabel}</strong>
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                role="switch"
                data-testid="settings-toggle-notifications-btn"
                aria-checked={notificationsEnabled}
                onClick={handleRequestOrToggleNotifications}
                className={`min-h-[44px] px-4 rounded-xl text-xs font-semibold flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 ${
                  notificationsEnabled && browserPermission === 'granted'
                    ? 'bg-emerald-900 hover:bg-emerald-950 text-white'
                    : 'bg-slate-900 hover:bg-slate-800 dark:bg-emerald-900 dark:hover:bg-emerald-950 text-white'
                }`}
              >
                {notificationsEnabled && browserPermission === 'granted' ? (
                  <>
                    <CheckCircle2 className="w-4 h-4" />
                    <span>{messages.settings.notificationsActiveBtn}</span>
                  </>
                ) : (
                  <>
                    <BellOff className="w-4 h-4" />
                    <span>{messages.settings.allowNotificationsBtn}</span>
                  </>
                )}
              </button>

              <button
                type="button"
                data-testid="settings-test-notification-btn"
                onClick={handleTestNotification}
                className="min-h-[44px] px-4 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
              >
                {messages.settings.sendTestBtn}
              </button>
            </div>
          </div>

          {statusNote && (
            <div
              role="status"
              data-testid="settings-notifications-status-note"
              className="rounded-xl bg-slate-50 dark:bg-slate-800 px-4 py-3 text-xs font-medium text-emerald-900 dark:text-emerald-300"
            >
              {statusNote}
            </div>
          )}

          {/* Default reminder preference */}
          <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <label
                htmlFor="default-reminder-select"
                className="block text-sm font-semibold text-slate-900 dark:text-white"
              >
                {messages.settings.defaultReminderTitle}
              </label>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {messages.settings.defaultReminderSubtitle}
              </p>
            </div>

            <select
              id="default-reminder-select"
              value={defaultReminderTiming}
              onChange={(e) => onChangeDefaultReminderTiming(e.target.value as ReminderTiming)}
              className="min-h-[44px] px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-slate-900 dark:text-white sm:w-56"
            >
              <option value="1_day_before">{messages.settings.reminder1Day}</option>
              <option value="same_day">{messages.settings.reminderSameDay}</option>
              <option value="2_days_before">{messages.settings.reminder2Days}</option>
              <option value="1_week_before">{messages.settings.reminder1Week}</option>
              <option value="none">{messages.settings.reminderNone}</option>
            </select>
          </div>

          <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex items-start gap-2.5 text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
            <Info className="w-4 h-4 text-emerald-900 dark:text-emerald-400 shrink-0 mt-0.5" />
            <span>{messages.settings.mobileTipPrefix}</span>
          </div>
        </section>

        {/* Install App Section */}
        <section
          data-testid="install-app-section"
          className="rounded-2xl bg-white dark:bg-[#171A21] border border-slate-200 dark:border-slate-800 p-5 sm:p-6 space-y-4"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3.5">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 dark:bg-slate-800 text-emerald-900 dark:text-emerald-400 shrink-0">
                <Smartphone className="w-5 h-5" />
              </span>
              <div>
                <h2 className="text-base font-bold text-slate-900 dark:text-white font-display">
                  {messages.settings.installTitle}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  {messages.settings.installSubtitle}
                </p>
              </div>
            </div>

            {isInstalled ? (
              <span className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-900 dark:text-emerald-300 text-xs font-semibold border border-emerald-200 dark:border-emerald-800 shrink-0">
                <CheckCircle2 className="w-4 h-4" />
                <span>{messages.settings.installedBadge}</span>
              </span>
            ) : isInstallable ? (
              <button
                type="button"
                data-testid="settings-install-app-btn"
                onClick={handleInstallApp}
                className="min-h-[44px] px-4 rounded-xl bg-emerald-900 hover:bg-emerald-950 text-white text-xs font-semibold flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0"
              >
                <Download className="w-4 h-4" />
                <span>{messages.settings.installBtn}</span>
              </button>
            ) : null}
          </div>

          <div className="rounded-xl bg-slate-50 dark:bg-slate-800/80 px-4 py-3 text-xs text-slate-600 dark:text-slate-300 leading-relaxed flex items-start gap-2.5">
            <Info className="w-4 h-4 text-emerald-900 dark:text-emerald-400 shrink-0 mt-0.5" />
            <span>
              {isIOS
                ? messages.settings.installIosTip
                : isAndroid
                  ? messages.settings.installAndroidTip
                  : messages.settings.installDesktopTip}
            </span>
          </div>

          {installNotice && (
            <p role="status" className="text-xs font-medium text-emerald-900 dark:text-emerald-400">
              {installNotice}
            </p>
          )}
        </section>

        {/* Admin Mode Section (Protected Project ZIP Download & APK Guide) */}
        <section
          data-testid="admin-mode-section"
          className="rounded-2xl bg-white dark:bg-[#171A21] border border-slate-200 dark:border-slate-800 p-5 sm:p-6 space-y-4"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-3.5">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 shrink-0">
                {adminToken ? <ShieldCheck className="w-5 h-5 text-emerald-700 dark:text-emerald-400" /> : <Lock className="w-5 h-5" />}
              </span>
              <div>
                <h2 className="text-base font-bold text-slate-900 dark:text-white font-display">
                  {messages.settings.adminTitle}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  {messages.settings.adminSubtitle}
                </p>
              </div>
            </div>

            {adminToken && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 text-emerald-900 dark:text-emerald-300 text-xs font-semibold border border-emerald-200 dark:border-emerald-800 shrink-0">
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>{messages.settings.adminActiveBadge}</span>
              </span>
            )}
          </div>

          {!adminToken ? (
            <form onSubmit={handleAdminSubmit} className="space-y-3">
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                {adminStatusLoading
                  ? messages.settings.adminLoginHint
                  : adminConfigured
                    ? messages.settings.adminLoginHint
                    : messages.settings.adminSetupHint}
              </p>

              <div className="flex flex-col sm:flex-row gap-2.5 sm:items-end">
                <div className="flex-1 space-y-1.5">
                  <label
                    htmlFor="admin-passcode-input"
                    className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                  >
                    {messages.settings.adminPasswordLabel}
                  </label>
                  <div className="relative">
                    <input
                      id="admin-passcode-input"
                      data-testid="admin-password-input"
                      type={showPasscode ? 'text' : 'password'}
                      value={adminPasscode}
                      onChange={(e) => setAdminPasscode(e.target.value)}
                      placeholder={messages.settings.adminPasswordPlaceholder}
                      autoComplete="current-password"
                      className="w-full min-h-[44px] pl-3.5 pr-11 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-900"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPasscode((prev) => !prev)}
                      aria-label={showPasscode ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                      className="absolute right-2 top-1/2 -translate-y-1/2 h-8 w-8 flex items-center justify-center rounded-lg text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white"
                    >
                      {showPasscode ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  data-testid="admin-unlock-btn"
                  disabled={adminSubmitting}
                  className="min-h-[44px] px-5 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-emerald-900 dark:hover:bg-emerald-950 disabled:opacity-60 text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
                >
                  {adminConfigured
                    ? messages.settings.adminUnlockBtn
                    : messages.settings.adminActivateBtn}
                </button>
              </div>

              {adminError && (
                <p
                  role="alert"
                  data-testid="admin-error-message"
                  className="rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 px-3.5 py-2.5 text-xs font-medium text-rose-800 dark:text-rose-200"
                >
                  {adminError}
                </p>
              )}
            </form>
          ) : (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  data-testid="admin-download-zip-btn"
                  onClick={handleDownloadProjectZip}
                  disabled={downloadingZip}
                  className="min-h-[44px] px-4 rounded-xl bg-emerald-900 hover:bg-emerald-950 disabled:opacity-60 text-white text-xs font-semibold flex items-center gap-2 transition-colors whitespace-nowrap"
                >
                  <FolderArchive className="w-4 h-4" />
                  <span>
                    {downloadingZip
                      ? messages.settings.adminDownloadingBtn
                      : messages.settings.adminDownloadBtn}
                  </span>
                </button>

                <button
                  type="button"
                  data-testid="admin-logout-btn"
                  onClick={handleAdminLogout}
                  className="min-h-[44px] px-4 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center gap-2 transition-colors whitespace-nowrap"
                >
                  <LogOut className="w-4 h-4" />
                  <span>{messages.settings.adminLockBtn}</span>
                </button>
              </div>

              {adminError && (
                <p
                  role="alert"
                  className="rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 px-3.5 py-2.5 text-xs font-medium text-rose-800 dark:text-rose-200"
                >
                  {adminError}
                </p>
              )}

              {adminSuccessNote && (
                <p
                  role="status"
                  data-testid="admin-success-message"
                  className="rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900 px-3.5 py-2.5 text-xs font-medium text-emerald-900 dark:text-emerald-200"
                >
                  {adminSuccessNote}
                </p>
              )}

              <div className="rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 p-4 space-y-2">
                <h3 className="text-xs font-bold text-slate-900 dark:text-white">
                  {messages.settings.adminWhereToPutTitle}
                </h3>
                <ol className="space-y-1.5 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  <li>{messages.settings.adminWhereToPutStep1}</li>
                  <li>{messages.settings.adminWhereToPutStep2}</li>
                  <li>{messages.settings.adminWhereToPutStep3}</li>
                </ol>
              </div>
            </div>
          )}
        </section>
      </div>

      {/* Bottom Version & Creator Footer at the very bottom of Ajustes */}
      <footer
        aria-label="Información de versión y creador"
        className="pt-6 border-t border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400 pb-4"
      >
        <div className="flex items-center gap-2">
          <Info className="w-4 h-4 text-emerald-900 dark:text-emerald-400 shrink-0" />
          <span>
            MiCesta · {messages.settings.versionLabel}{' '}
            <strong className="text-slate-800 dark:text-slate-200 tabular-nums">{APP_VERSION}</strong>
          </span>
        </div>
        <div>
          {messages.settings.creatorLabel}{' '}
          <strong className="text-slate-900 dark:text-slate-200">{APP_CREATOR}</strong>
        </div>
      </footer>
    </div>
  );
};
