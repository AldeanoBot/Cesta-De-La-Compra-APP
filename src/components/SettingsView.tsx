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
  Play,
  Search,
} from 'lucide-react';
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
          <h1 className="text-2xl sm:text-3xl font-bold text-stone-900 dark:text-white tracking-tight font-display">
            {messages.settings.title}
          </h1>
          <p className="text-sm text-stone-600 dark:text-stone-400 mt-1">
            {messages.settings.subtitle}
          </p>
        </div>

        {/* Language Section with Search Bar */}
        <section className="rounded-2xl bg-white dark:bg-stone-900 border border-[#E5E2D9] dark:border-stone-800 p-5 sm:p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-3.5">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-950/10 dark:bg-emerald-900/40 text-emerald-900 dark:text-emerald-300 shrink-0">
                <Globe className="w-5 h-5" />
              </span>
              <div>
                <h2 className="text-base font-bold text-stone-900 dark:text-white font-display">
                  {messages.settings.languageTitle}
                </h2>
                <p className="text-xs text-stone-500 dark:text-stone-400 mt-0.5">
                  {messages.settings.languageSubtitle}
                </p>
              </div>
            </div>

            <div className="text-xs font-semibold text-emerald-900 dark:text-emerald-300 shrink-0">
              {activeLanguageOption.nativeName}
            </div>
          </div>

          <div className="relative">
            <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={langSearch}
              onChange={(e) => setLangSearch(e.target.value)}
              placeholder={messages.settings.searchLanguagePlaceholder}
              aria-label={messages.settings.searchLanguagePlaceholder}
              data-testid="settings-language-search"
              className="w-full min-h-[44px] pl-10 pr-4 rounded-xl border border-[#E5E2D9] dark:border-stone-700 bg-[#F6F5F0] dark:bg-stone-800 text-sm text-stone-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-800"
            />
          </div>

          {filteredLanguages.length === 0 ? (
            <p className="text-xs text-stone-500 dark:text-stone-400 py-2">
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
                        ? 'border-emerald-900 bg-emerald-950/5 dark:bg-emerald-950/50 text-stone-900 dark:text-white'
                        : 'border-[#E5E2D9] dark:border-stone-800 bg-white dark:bg-stone-900 hover:bg-[#F6F5F0] dark:hover:bg-stone-800 text-stone-800 dark:text-stone-200'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="text-sm font-semibold truncate">{lang.nativeName}</div>
                      <div className="text-[11px] text-stone-500 dark:text-stone-400 truncate">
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
            <p role="status" className="text-xs font-medium text-emerald-900 dark:text-emerald-300">
              {messages.settings.languageChangedNote} <strong>{activeLanguageOption.nativeName}</strong>.
            </p>
          )}
        </section>

        {/* Replay Guided Tutorial Section */}
        <section className="rounded-2xl bg-white dark:bg-stone-900 border border-[#E5E2D9] dark:border-stone-800 p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-950/10 dark:bg-emerald-900/40 text-emerald-900 dark:text-emerald-300 shrink-0">
              <Compass className="w-5 h-5" />
            </span>
            <div>
              <h2 className="text-base font-bold text-stone-900 dark:text-white font-display">
                {messages.settings.tutorialTitle}
              </h2>
              <p className="text-xs text-stone-500 dark:text-stone-400 mt-0.5">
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

        {/* Notifications Access Section */}
        <section className="rounded-2xl bg-white dark:bg-stone-900 border border-[#E5E2D9] dark:border-stone-800 p-5 sm:p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3.5">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-950/10 dark:bg-emerald-900/40 text-emerald-900 dark:text-emerald-300 shrink-0">
                {notificationsEnabled && browserPermission === 'granted' ? (
                  <BellRing className="w-5 h-5" />
                ) : (
                  <Bell className="w-5 h-5" />
                )}
              </span>
              <div>
                <h2 className="text-base font-bold text-stone-900 dark:text-white font-display">
                  {messages.settings.notificationsTitle}
                </h2>
                <p className="text-xs text-stone-500 dark:text-stone-400 mt-0.5">
                  {messages.settings.currentStatus}{' '}
                  <strong className="text-stone-800 dark:text-stone-200">{permissionLabel}</strong>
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
                    : 'bg-stone-900 hover:bg-stone-800 dark:bg-emerald-900 dark:hover:bg-emerald-950 text-white'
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
                className="min-h-[44px] px-4 rounded-xl border border-[#E5E2D9] dark:border-stone-700 text-xs font-semibold text-stone-700 dark:text-stone-200 hover:bg-[#F6F5F0] dark:hover:bg-stone-800 whitespace-nowrap shrink-0"
              >
                {messages.settings.sendTestBtn}
              </button>
            </div>
          </div>

          {statusNote && (
            <div
              role="status"
              className="rounded-xl bg-[#F6F5F0] dark:bg-stone-800 px-4 py-3 text-xs font-medium text-emerald-950 dark:text-emerald-200"
            >
              {statusNote}
            </div>
          )}

          {/* Default reminder preference */}
          <div className="pt-4 border-t border-[#E5E2D9]/80 dark:border-stone-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <label
                htmlFor="default-reminder-select"
                className="block text-sm font-semibold text-stone-900 dark:text-white"
              >
                {messages.settings.defaultReminderTitle}
              </label>
              <p className="text-xs text-stone-500 dark:text-stone-400 mt-0.5">
                {messages.settings.defaultReminderSubtitle}
              </p>
            </div>

            <select
              id="default-reminder-select"
              value={defaultReminderTiming}
              onChange={(e) => onChangeDefaultReminderTiming(e.target.value as ReminderTiming)}
              className="min-h-[44px] px-3.5 rounded-xl border border-[#E5E2D9] dark:border-stone-700 bg-white dark:bg-stone-800 text-sm text-stone-900 dark:text-white sm:w-56"
            >
              <option value="1_day_before">{messages.settings.reminder1Day}</option>
              <option value="same_day">{messages.settings.reminderSameDay}</option>
              <option value="2_days_before">{messages.settings.reminder2Days}</option>
              <option value="1_week_before">{messages.settings.reminder1Week}</option>
              <option value="none">{messages.settings.reminderNone}</option>
            </select>
          </div>

          <div className="pt-4 border-t border-[#E5E2D9]/80 dark:border-stone-800 flex items-start gap-2.5 text-xs text-stone-500 dark:text-stone-400 leading-relaxed">
            <Info className="w-4 h-4 text-emerald-900 dark:text-emerald-400 shrink-0 mt-0.5" />
            <span>{messages.settings.mobileTipPrefix}</span>
          </div>
        </section>
      </div>

      {/* Bottom Version & Creator Footer at the very bottom of Ajustes */}
      <footer
        aria-label="Información de versión y creador"
        className="pt-6 border-t border-[#E5E2D9] dark:border-stone-800 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-stone-500 dark:text-stone-400 pb-4"
      >
        <div className="flex items-center gap-2">
          <Info className="w-4 h-4 text-emerald-900 dark:text-emerald-400 shrink-0" />
          <span>
            MiCesta · {messages.settings.versionLabel}{' '}
            <strong className="text-stone-800 dark:text-stone-200 tabular-nums">{APP_VERSION}</strong>
          </span>
        </div>
        <div>
          {messages.settings.creatorLabel}{' '}
          <strong className="text-stone-900 dark:text-stone-200">{APP_CREATOR}</strong>
        </div>
      </footer>
    </div>
  );
};
