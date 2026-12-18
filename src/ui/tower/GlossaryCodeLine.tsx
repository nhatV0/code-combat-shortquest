import { createContext, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { assetUrl } from '../../render/assetManifest';
import {
  KEYWORD_TIER_META,
  PYTHON_GLOSSARY,
  tokenizeCodeForGlossary,
  type GlossaryEntry,
} from '../../data/tower/glossary';
import { TOWER_RELICS, type TowerRelicSpec } from '../../data/tower/relics';
import { FantasySafeFrame } from './FantasyUiKit';

interface GlossaryUnlockContextValue {
  collectedSet: ReadonlySet<string>;
  unlockAll: boolean;
}

const DEFAULT_UNLOCK_CTX: GlossaryUnlockContextValue = {
  collectedSet: new Set<string>(),
  unlockAll: false,
};

const GlossaryUnlockContext = createContext<GlossaryUnlockContextValue>(DEFAULT_UNLOCK_CTX);

export function GlossaryUnlockProvider({
  collectedRelicIds,
  unlockAll = false,
  children,
}: {
  collectedRelicIds: readonly string[];
  unlockAll?: boolean;
  children: ReactNode;
}) {
  const value = useMemo<GlossaryUnlockContextValue>(
    () => ({
      collectedSet: new Set(collectedRelicIds),
      unlockAll,
    }),
    [collectedRelicIds, unlockAll]
  );
  return <GlossaryUnlockContext.Provider value={value}>{children}</GlossaryUnlockContext.Provider>;
}

const RELIC_BY_ID = new Map<string, TowerRelicSpec>(TOWER_RELICS.map((r) => [r.id, r]));

interface GlossaryCodeLineProps {
  code: string;
  tone?: 'light' | 'dark';
  interactive?: boolean;
  /** Set false when rendered inside a <button> to preserve valid HTML5 nesting */
  focusable?: boolean;
  className?: string;
}

interface ActivePopupState {
  entry: GlossaryEntry;
  unlocked: boolean;
  relic: TowerRelicSpec | undefined;
  x: number;
  y: number;
  preferAbove: boolean;
}

/**
 * Renders Python code where every Python 10 keyword is BOLD & colored by RPG difficulty Tier (F -> S).
 * Hovering (PC) or tapping/focusing (Mobile) opens a Safe-Area Fantasy Popup:
 * - Unlocked (player collected linked Relic, or Teacher mode): shows Tier badge + explanation + code sample.
 * - Locked: shows "Vật phẩm chưa được mở khóa" + dark silhouette ? relic preview & floor location.
 */
export function GlossaryCodeLine({
  code,
  tone = 'dark',
  interactive = true,
  focusable = true,
  className = '',
}: GlossaryCodeLineProps) {
  const { collectedSet, unlockAll } = useContext(GlossaryUnlockContext);
  const [popup, setPopup] = useState<ActivePopupState | null>(null);
  const closeTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (closeTimerRef.current !== null) window.clearTimeout(closeTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (!popup) return;
    const dismiss = () => setPopup(null);
    window.addEventListener('scroll', dismiss, true);
    return () => window.removeEventListener('scroll', dismiss, true);
  }, [popup]);

  const openForElement = (key: string, el: HTMLElement) => {
    const entry = PYTHON_GLOSSARY[key];
    if (!entry) return;
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
    const rect = el.getBoundingClientRect();
    const popW = Math.min(312, window.innerWidth - 24);
    const halfW = popW / 2 + 12;
    const clampedX = Math.max(halfW, Math.min(window.innerWidth - halfW, rect.left + rect.width / 2));
    const preferAbove = rect.top > 215;
    const y = preferAbove ? rect.top - 10 : rect.bottom + 10;
    const unlocked = unlockAll || collectedSet.has(entry.unlockRelicId);
    const relic = RELIC_BY_ID.get(entry.unlockRelicId);
    setPopup({ entry, unlocked, relic, x: clampedX, y, preferAbove });
  };

  const scheduleClose = () => {
    if (closeTimerRef.current !== null) window.clearTimeout(closeTimerRef.current);
    closeTimerRef.current = window.setTimeout(() => {
      setPopup(null);
    }, 120);
  };

  const tokens = tokenizeCodeForGlossary(code);

  return (
    <span className={`font-code inline whitespace-pre-wrap ${className}`}>
      {tokens.map((tok, idx) => {
        if (!tok.glossaryKey) {
          return <span key={idx}>{tok.text}</span>;
        }
        const key = tok.glossaryKey;
        const entry = PYTHON_GLOSSARY[key];
        const tierMeta = KEYWORD_TIER_META[entry.tier];
        const kwColor = tone === 'light' ? tierMeta.lightColor : tierMeta.darkColor;

        if (!interactive) {
          return (
            <span key={idx} className="font-extrabold" style={{ color: kwColor }}>
              {tok.text}
            </span>
          );
        }

        return (
          <span
            key={idx}
            onMouseEnter={(e) => openForElement(key, e.currentTarget)}
            onMouseLeave={scheduleClose}
            onFocus={focusable ? (e) => openForElement(key, e.currentTarget) : undefined}
            onBlur={focusable ? scheduleClose : undefined}
            onClick={
              focusable
                ? (e) => {
                    e.stopPropagation();
                    if (popup?.entry.term === entry.term) {
                      setPopup(null);
                    } else {
                      openForElement(key, e.currentTarget);
                    }
                  }
                : undefined
            }
            tabIndex={focusable ? 0 : undefined}
            style={{ color: kwColor, textDecorationColor: kwColor }}
            className="cursor-help rounded-xs font-extrabold underline decoration-dotted decoration-2 underline-offset-3 transition-opacity hover:opacity-85"
          >
            {tok.text}
          </span>
        );
      })}

      {popup && (
        <span
          role="tooltip"
          className="pointer-events-none fixed z-[85] w-[min(312px,calc(100vw-24px))] text-left"
          style={{
            left: `${popup.x}px`,
            top: `${popup.y}px`,
            transform: popup.preferAbove ? 'translate(-50%, -100%)' : 'translate(-50%, 0)',
          }}
        >
          <FantasySafeFrame
            frameKey="uiPanelSquareCard"
            artClassName="drop-shadow-[0_16px_34px_rgba(0,0,0,0.78)]"
            contentClassName="flex flex-col gap-1.5"
          >
            <span className="flex items-center justify-between gap-2">
              <span
                className="font-code text-sm font-extrabold"
                style={{ color: KEYWORD_TIER_META[popup.entry.tier].darkColor }}
              >
                {popup.entry.term}
              </span>
              <span
                className="rounded-full px-2 py-0.5 font-sans text-[10px] font-extrabold text-[#FFFFFF]"
                style={{ backgroundColor: KEYWORD_TIER_META[popup.entry.tier].badgeBg }}
              >
                TIER {popup.entry.tier} · {popup.unlocked ? KEYWORD_TIER_META[popup.entry.tier].label : 'KHÓA'}
              </span>
            </span>

            {popup.unlocked ? (
              <>
                <span className="font-sans text-[11px] font-bold text-[#F7C95C]">
                  {popup.entry.title}
                </span>
                <span className="font-sans text-xs leading-relaxed font-medium text-[#FFF8E7]">
                  {popup.entry.summary}
                </span>
                <span className="mt-0.5 block overflow-x-auto rounded-md border border-[#334155] bg-[#0B1120]/95 px-2.5 py-1.5 font-code text-[11px] whitespace-pre text-[#34D399]">
                  {popup.entry.example}
                </span>
              </>
            ) : (
              <span className="mt-1 flex items-center gap-2.5">
                {popup.relic && (
                  <span className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-[#C88F2B]/70 bg-[#0B1120]/90">
                    <img
                      src={assetUrl(popup.relic.iconKey)}
                      alt=""
                      draggable={false}
                      className="h-8 w-8 object-contain brightness-0 opacity-45"
                    />
                    <span className="font-fantasy absolute inset-0 flex items-center justify-center text-base font-black text-[#F7C95C] drop-shadow-[0_2px_4px_rgba(0,0,0,0.95)]">
                      ?
                    </span>
                  </span>
                )}
                <span className="flex flex-col gap-0.5 font-sans">
                  <span className="text-xs font-extrabold text-[#FDE68A]">
                    Vật phẩm chưa được mở khóa
                  </span>
                  <span className="text-[11px] leading-snug text-[#CBD5E1]">
                    {popup.relic
                      ? `Nhặt vật phẩm ở Tầng ${popup.relic.floor} · ${
                          popup.relic.source === 'mob' ? 'Chặng 2' : 'Chặng 3'
                        } để mở khóa bí kíp.`
                      : 'Thu thập vật phẩm tương ứng để mở khóa bí kíp.'}
                  </span>
                </span>
              </span>
            )}
          </FantasySafeFrame>
        </span>
      )}
    </span>
  );
}
