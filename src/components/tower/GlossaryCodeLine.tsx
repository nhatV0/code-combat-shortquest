import { useEffect, useRef, useState } from 'react';
import { assetUrl } from '../../assets/assetManifest';
import { PYTHON_GLOSSARY, tokenizeCodeForGlossary, type GlossaryEntry } from '../../data/tower/glossary';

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
  x: number;
  y: number;
  preferAbove: boolean;
}

/**
 * Renders Python code where Python 10 keywords/operators open a complete Fantasy Glossary Popup
 * inside ui_panel_square_card.png on BOTH Hover (PC) and Tap/Focus (Mobile).
 */
export function GlossaryCodeLine({
  code,
  tone = 'dark',
  interactive = true,
  focusable = true,
  className = '',
}: GlossaryCodeLineProps) {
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
    const clampedX = Math.max(152, Math.min(window.innerWidth - 152, rect.left + rect.width / 2));
    const preferAbove = rect.top > 185;
    const y = preferAbove ? rect.top - 10 : rect.bottom + 10;
    setPopup({ entry, x: clampedX, y, preferAbove });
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
        if (!tok.glossaryKey || !interactive) {
          return <span key={idx}>{tok.text}</span>;
        }
        const key = tok.glossaryKey;
        const kwClass =
          tone === 'light'
            ? 'text-[#135D96] decoration-[#C88F2B] hover:bg-[#F4B942]/25'
            : 'text-[#38BDF8] decoration-[#F7C95C]/80 hover:bg-[#F7C95C]/20';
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
                    if (popup?.entry.term === PYTHON_GLOSSARY[key]?.term) {
                      setPopup(null);
                    } else {
                      openForElement(key, e.currentTarget);
                    }
                  }
                : undefined
            }
            tabIndex={focusable ? 0 : undefined}
            className={`cursor-help rounded-xs underline decoration-dotted decoration-2 underline-offset-3 transition-colors ${kwClass}`}
          >
            {tok.text}
          </span>
        );
      })}

      {popup && (
        <span
          role="tooltip"
          className="pointer-events-none fixed z-[85] w-[292px] p-5 text-left"
          style={{
            left: `${popup.x}px`,
            top: `${popup.y}px`,
            transform: popup.preferAbove ? 'translate(-50%, -100%)' : 'translate(-50%, 0)',
          }}
        >
          <img
            src={assetUrl('uiPanelSquareCard')}
            alt=""
            draggable={false}
            className="pointer-events-none absolute inset-0 h-full w-full object-fill drop-shadow-[0_14px_34px_rgba(10,16,30,0.75)]"
          />
          <span className="relative z-10 block">
            <span className="flex items-center justify-between gap-2">
              <span className="font-code text-xs font-extrabold text-[#F7C95C]">
                {popup.entry.term}
              </span>
              <span className="rounded bg-[#135D96] px-1.5 py-0.5 text-[10px] font-bold text-[#FFFFFF]">
                {popup.entry.title}
              </span>
            </span>
            <span className="mt-1.5 block font-sans text-xs leading-relaxed font-medium text-[#FFF8E7]">
              {popup.entry.summary}
            </span>
            <span className="mt-1.5 block rounded-lg border border-[#334155] bg-[#0F172A]/95 px-2 py-1 font-code text-[11px] text-[#34D399]">
              {popup.entry.example}
            </span>
          </span>
        </span>
      )}
    </span>
  );
}
