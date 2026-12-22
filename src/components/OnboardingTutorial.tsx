import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Check,
  ChevronLeft,
  ChevronRight,
  Globe,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import {
  filterLanguages,
  formatTemplate,
  type LanguageCode,
  type Messages,
} from '../utils/i18n';

export type OnboardingMode = 'closed' | 'language' | 'tutorial';

type TourTargetKey =
  | 'list'
  | 'scanner'
  | 'add'
  | 'basket'
  | 'offers'
  | 'settings';

const TOUR_ORDER: TourTargetKey[] = [
  'list',
  'scanner',
  'add',
  'basket',
  'offers',
  'settings',
];

interface OnboardingTutorialProps {
  mode: OnboardingMode;
  language: LanguageCode;
  messages: Messages;
  onSelectLanguage: (code: LanguageCode) => void;
  onStartTutorial: () => void;
  onComplete: () => void;
  onEnsureListVisible: () => void;
}

interface SpotlightRect {
  top: number;
  left: number;
  width: number;
  height: number;
}

function findVisibleTourElement(key: TourTargetKey): HTMLElement | null {
  const candidates = document.querySelectorAll<HTMLElement>(`[data-tour="${key}"]`);
  for (const el of candidates) {
    const r = el.getBoundingClientRect();
    if (r.width > 0 && r.height > 0) {
      return el;
    }
  }
  return null;
}

export const OnboardingTutorial: React.FC<OnboardingTutorialProps> = ({
  mode,
  language,
  messages,
  onSelectLanguage,
  onStartTutorial,
  onComplete,
  onEnsureListVisible,
}) => {
  const [langSearch, setLangSearch] = useState('');
  const [stepIndex, setStepIndex] = useState(0);
  const [targetRect, setTargetRect] = useState<SpotlightRect | null>(null);
  const [viewport, setViewport] = useState(() => ({
    width: typeof window !== 'undefined' ? window.innerWidth : 1024,
    height: typeof window !== 'undefined' ? window.innerHeight : 768,
  }));

  const filteredLanguages = useMemo(() => filterLanguages(langSearch), [langSearch]);
  const currentKey = TOUR_ORDER[stepIndex] || 'list';

  useEffect(() => {
    if (mode === 'tutorial') {
      setStepIndex(0);
      onEnsureListVisible();
    } else if (mode === 'language') {
      setLangSearch('');
    }
  }, [mode, onEnsureListVisible]);

  useEffect(() => {
    if (mode === 'tutorial' && (currentKey === 'list' || currentKey === 'scanner')) {
      onEnsureListVisible();
    }
  }, [mode, currentKey, onEnsureListVisible]);

  const measureTarget = useCallback(() => {
    if (mode !== 'tutorial') return;
    setViewport({ width: window.innerWidth, height: window.innerHeight });
    const el = findVisibleTourElement(currentKey);
    if (!el) {
      setTargetRect(null);
      return;
    }
    const r = el.getBoundingClientRect();
    const pad = 6;
    setTargetRect({
      top: Math.max(4, r.top - pad),
      left: Math.max(4, r.left - pad),
      width: r.width + pad * 2,
      height: r.height + pad * 2,
    });
  }, [mode, currentKey]);

  useEffect(() => {
    if (mode !== 'tutorial') return;
    const raf1 = window.requestAnimationFrame(() => {
      const el = findVisibleTourElement(currentKey);
      if (el) {
        const r = el.getBoundingClientRect();
        if (r.top < 0 || r.bottom > window.innerHeight) {
          el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
      }
      measureTarget();
    });
    const timer = window.setTimeout(measureTarget, 120);

    window.addEventListener('resize', measureTarget);
    window.addEventListener('scroll', measureTarget, true);
    return () => {
      window.cancelAnimationFrame(raf1);
      window.clearTimeout(timer);
      window.removeEventListener('resize', measureTarget);
      window.removeEventListener('scroll', measureTarget, true);
    };
  }, [mode, currentKey, measureTarget]);

  useEffect(() => {
    if (mode === 'closed') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onComplete();
      } else if (mode === 'tutorial') {
        if (e.key === 'ArrowRight') {
          if (stepIndex < TOUR_ORDER.length - 1) {
            setStepIndex((s) => s + 1);
          } else {
            onComplete();
          }
        } else if (e.key === 'ArrowLeft' && stepIndex > 0) {
          setStepIndex((s) => s - 1);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mode, stepIndex, onComplete]);

  if (mode === 'closed') return null;

  // Step A: Language Selector + Search Bar FIRST
  if (mode === 'language') {
    return (
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="onboarding-lang-title"
        data-testid="language-onboarding-modal"
        className="fixed inset-0 z-50 flex items-center justify-center bg-stone-950/65 backdrop-blur-sm p-4"
      >
        <div className="w-full max-w-lg rounded-2xl bg-white dark:bg-stone-900 border border-[#E5E2D9] dark:border-stone-800 shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
          <div className="px-5 pt-5 pb-4 border-b border-[#E5E2D9] dark:border-stone-800 flex items-start justify-between gap-3">
            <div className="flex items-start gap-3">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-950/10 dark:bg-emerald-900/40 text-emerald-900 dark:text-emerald-300 shrink-0">
                <Globe className="w-5 h-5" />
              </span>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-emerald-900 dark:text-emerald-400">
                  MiCesta
                </p>
                <h2
                  id="onboarding-lang-title"
                  className="text-xl font-bold text-stone-900 dark:text-white tracking-tight font-display"
                >
                  {messages.onboarding.languageTitle}
                </h2>
                <p className="text-xs text-stone-500 dark:text-stone-400 mt-0.5">
                  {messages.onboarding.languageSubtitle}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onComplete}
              aria-label={messages.onboarding.skipAll}
              className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-stone-400 hover:bg-stone-100 dark:hover:bg-stone-800"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="px-5 pt-4 pb-2">
            <div className="relative">
              <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={langSearch}
                onChange={(e) => setLangSearch(e.target.value)}
                placeholder={messages.onboarding.searchPlaceholder}
                aria-label={messages.onboarding.searchPlaceholder}
                data-testid="onboarding-language-search"
                autoFocus
                className="w-full min-h-[46px] pl-10 pr-4 rounded-xl border border-[#E5E2D9] dark:border-stone-700 bg-[#F6F5F0] dark:bg-stone-800 text-sm text-stone-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-800"
              />
            </div>
          </div>

          <div className="px-5 py-2 overflow-y-auto flex-1 space-y-2">
            {filteredLanguages.length === 0 ? (
              <p className="text-sm text-stone-500 dark:text-stone-400 text-center py-6">
                {messages.onboarding.noLanguageResults}
              </p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {filteredLanguages.map((lang) => {
                  const active = lang.code === language;
                  return (
                    <button
                      key={lang.code}
                      type="button"
                      data-testid={`onboarding-lang-${lang.code}`}
                      onClick={() => onSelectLanguage(lang.code)}
                      className={`min-h-[52px] px-3.5 py-2.5 rounded-xl border text-left flex items-center justify-between gap-2 transition-colors ${
                        active
                          ? 'border-emerald-900 bg-emerald-950/5 dark:bg-emerald-950/50 text-stone-900 dark:text-white'
                          : 'border-[#E5E2D9] dark:border-stone-800 bg-white dark:bg-stone-900 hover:bg-[#F6F5F0] dark:hover:bg-stone-800 text-stone-800 dark:text-stone-100'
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
                      {active && (
                        <span className="h-6 w-6 rounded-full bg-emerald-900 text-white flex items-center justify-center shrink-0">
                          <Check className="w-3.5 h-3.5" strokeWidth={2.5} />
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <div className="px-5 py-4 border-t border-[#E5E2D9] dark:border-stone-800 flex items-center justify-between gap-3 bg-[#F6F5F0]/80 dark:bg-stone-900">
            <button
              type="button"
              onClick={onComplete}
              className="min-h-[44px] px-4 rounded-xl text-xs font-semibold text-stone-600 dark:text-stone-300 hover:bg-stone-200/70 dark:hover:bg-stone-800 whitespace-nowrap"
            >
              {messages.onboarding.skipAll}
            </button>
            <button
              type="button"
              data-testid="start-tutorial-btn"
              onClick={onStartTutorial}
              className="min-h-[46px] px-5 rounded-xl bg-emerald-900 hover:bg-emerald-950 text-white text-sm font-semibold flex items-center gap-2 transition-colors whitespace-nowrap"
            >
              <Sparkles className="w-4 h-4" />
              <span>{messages.onboarding.continueToTutorial}</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Step B: 6-step Interactive Spotlight Tutorial
  const stepCopy = messages.onboarding.tourSteps[currentKey];
  const cardWidth = Math.min(352, viewport.width - 24);

  const placeBelow = targetRect
    ? targetRect.top + targetRect.height / 2 < viewport.height * 0.52
    : true;

  const targetCenterX = targetRect
    ? targetRect.left + targetRect.width / 2
    : viewport.width / 2;

  const rawLeft = targetCenterX - cardWidth / 2;
  const clampedLeft = Math.max(12, Math.min(viewport.width - cardWidth - 12, rawLeft));
  const arrowOffset = Math.max(20, Math.min(cardWidth - 20, targetCenterX - clampedLeft));

  const cardTop = targetRect
    ? placeBelow
      ? Math.min(viewport.height - 230, targetRect.top + targetRect.height + 14)
      : undefined
    : Math.max(40, viewport.height / 2 - 110);

  const cardBottom =
    targetRect && !placeBelow
      ? Math.min(viewport.height - 190, Math.max(16, viewport.height - targetRect.top + 14))
      : undefined;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="tutorial-step-title"
      data-testid="spotlight-tutorial-overlay"
      className="fixed inset-0 z-50"
    >
      {!targetRect && (
        <div
          className="fixed inset-0 bg-stone-950/65 backdrop-blur-[1px]"
          onClick={onComplete}
        />
      )}

      {targetRect && (
        <div
          aria-hidden="true"
          className="fixed rounded-xl border-2 border-emerald-400 pointer-events-none transition-all duration-200"
          style={{
            top: targetRect.top,
            left: targetRect.left,
            width: targetRect.width,
            height: targetRect.height,
            boxShadow: '0 0 0 9999px rgba(12, 10, 9, 0.65)',
          }}
        />
      )}

      <div
        className="fixed rounded-2xl bg-white dark:bg-stone-900 border border-[#E5E2D9] dark:border-stone-700 shadow-2xl p-4 sm:p-5 space-y-3 transition-all duration-200"
        style={{
          width: cardWidth,
          left: clampedLeft,
          top: cardTop,
          bottom: cardBottom,
        }}
      >
        {targetRect && placeBelow && (
          <div
            aria-hidden="true"
            className="absolute -top-3.5 -translate-x-1/2 flex h-7 w-7 items-center justify-center rounded-full bg-emerald-900 text-white shadow-md"
            style={{ left: arrowOffset }}
          >
            <ArrowUp className="w-4 h-4" />
          </div>
        )}

        {targetRect && !placeBelow && (
          <div
            aria-hidden="true"
            className="absolute -bottom-3.5 -translate-x-1/2 flex h-7 w-7 items-center justify-center rounded-full bg-emerald-900 text-white shadow-md"
            style={{ left: arrowOffset }}
          >
            <ArrowDown className="w-4 h-4" />
          </div>
        )}

        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-semibold text-emerald-900 dark:text-emerald-400 tabular-nums">
            {formatTemplate(messages.onboarding.stepOf, {
              current: stepIndex + 1,
              total: TOUR_ORDER.length,
            })}
          </span>
          <button
            type="button"
            onClick={onComplete}
            className="min-h-[32px] px-2 rounded-lg text-xs font-semibold text-stone-500 hover:text-stone-900 dark:text-stone-400 dark:hover:text-white"
          >
            {messages.onboarding.skipTutorial}
          </button>
        </div>

        <div className="space-y-1">
          <h3
            id="tutorial-step-title"
            className="text-base font-bold text-stone-900 dark:text-white leading-snug font-display"
          >
            {stepCopy.title}
          </h3>
          <p className="text-xs sm:text-sm text-stone-600 dark:text-stone-300 leading-relaxed">
            {stepCopy.body}
          </p>
        </div>

        <div className="flex items-center gap-1.5 pt-0.5" aria-hidden="true">
          {TOUR_ORDER.map((key, idx) => (
            <span
              key={key}
              className={`h-1.5 rounded-full transition-all ${
                idx === stepIndex
                  ? 'w-5 bg-emerald-900 dark:bg-emerald-400'
                  : idx < stepIndex
                    ? 'w-2 bg-emerald-700/40 dark:bg-emerald-800'
                    : 'w-2 bg-stone-200 dark:bg-stone-700'
              }`}
            />
          ))}
        </div>

        <div className="pt-1 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setStepIndex((s) => Math.max(0, s - 1))}
            disabled={stepIndex === 0}
            className="min-h-[42px] px-3.5 rounded-xl border border-[#E5E2D9] dark:border-stone-700 text-xs font-semibold text-stone-700 dark:text-stone-200 disabled:opacity-35 flex items-center gap-1"
          >
            <ChevronLeft className="w-4 h-4" />
            <span>{messages.onboarding.back}</span>
          </button>

          {stepIndex < TOUR_ORDER.length - 1 ? (
            <button
              type="button"
              data-testid="tutorial-next-btn"
              onClick={() => setStepIndex((s) => s + 1)}
              className="min-h-[42px] px-4 rounded-xl bg-emerald-900 hover:bg-emerald-950 text-white text-xs font-semibold flex items-center gap-1"
            >
              <span>{messages.onboarding.next}</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="button"
              data-testid="tutorial-finish-btn"
              onClick={onComplete}
              className="min-h-[42px] px-4 rounded-xl bg-emerald-900 hover:bg-emerald-950 text-white text-xs font-semibold flex items-center gap-1.5"
            >
              <Check className="w-4 h-4" />
              <span>{messages.onboarding.finish}</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
