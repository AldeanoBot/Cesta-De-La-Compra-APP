import React, { useMemo, useState } from 'react';
import {
  Bell,
  BellOff,
  BellRing,
  Check,
  CheckCircle2,
  Compass,
  Globe,
  Info,
  Palette,
  Play,
  Search,
} from 'lucide-react';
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
import type { ReminderTiming } from '../utils/shopping';

export const APP_VERSION = '1.0.0';
export const APP_CREATOR = 'Walter Hugo Briones Walser';

interface SettingsViewProps {
  language: LanguageCode;
  onChangeLanguage: (code: LanguageCode) => void;
  onReplayTutorial: () => void;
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
    typeof Notification !== 'undefined' ? Notification.permission : 'unsupported'
  );
  const [statusNote, setStatusNote] = useState('');
  const [langSearch, setLangSearch] = useState('');
  const [langUpdatedNotice, setLangUpdatedNotice] = useState(false);

  const filteredLanguages = useMemo(() => filterLanguages(langSearch), [langSearch]);
  const activeLanguageOption = useMemo(() => getLanguageOption(language), [language]);

  const handleRequestOrToggleNotifications = async () => {
    setStatusNote('');

    if (typeof Notification === 'undefined') {
      const next = !notificationsEnabled;
      onToggleNotificationsEnabled(next);
      setStatusNote(
        next ? 'Avisos internos activados en la aplicación.' : 'Avisos internos desactivados.'
      );
      return;
    }

    if (notificationsEnabled && browserPermission === 'granted') {
      onToggleNotificationsEnabled(false);
      setStatusNote('Notificaciones silenciadas en MiCesta.');
      return;
    }

    if (Notification.permission === 'granted') {
      onToggleNotificationsEnabled(true);
      setStatusNote('Acceso a notificaciones activado.');
      return;
    }

    if (Notification.permission === 'denied') {
      setBrowserPermission('denied');
      setStatusNote(
        'Las notificaciones están bloqueadas en el navegador. Actívalas en los permisos del sitio.'
      );
      return;
    }

    try {
      const result = await Notification.requestPermission();
      setBrowserPermission(result);
      if (result === 'granted') {
        onToggleNotificationsEnabled(true);
        setStatusNote('¡Notificaciones activadas! Recibirás avisos el día antes o cuando elijas.');
        try {
          new Notification('Notificaciones activadas en MiCesta', {
            body: 'Ya puedes recibir alertas de tus próximas compras.',
          });
        } catch {
          // Ignore notification constructor restriction
        }
      } else {
        onToggleNotificationsEnabled(false);
        setStatusNote('Permiso no concedido. Puedes volver a intentarlo cuando quieras.');
      }
    } catch {
      setStatusNote('No se pudo solicitar el permiso de notificaciones en este contexto.');
    }
  };

  const handleTestNotification = () => {
    setStatusNote('');
    if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
      try {
        new Notification('Prueba de alerta MiCesta', {
          body: 'Así aparecerá tu recordatorio de compra.',
        });
        setStatusNote('Notificación de prueba enviada.');
        return;
      } catch {
        // Fallback below
      }
    }
    setStatusNote('Concede primero el acceso a notificaciones arriba para enviar una prueba.');
  };

  const permissionLabel =
    browserPermission === 'granted'
      ? notificationsEnabled
        ? messages.settings.statusAllowedActive
        : messages.settings.statusAllowedPaused
      : browserPermission === 'denied'
        ? messages.settings.statusBlocked
        : browserPermission === 'unsupported'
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
                aria-checked={notificationsEnabled && browserPermission !== 'denied'}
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
