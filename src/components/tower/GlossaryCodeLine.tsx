import { useEffect, useRef, useState } from 'react';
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
 * Renders Python code where known Python 10 keywords/operators open a concise
 * 1–2 line Fantasy Glossary Popup on mouse hover (desktop) or tap-hold/focus.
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

  const openForElement = (key: string, el: HTMLElement) => {
    const entry = PYTHON_GLOSSARY[key];
    if (!entry) return;
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
    const rect = el.getBoundingClientRect();
    const clampedX = Math.max(150, Math.min(window.innerWidth - 150, rect.left + rect.width / 2));
    const preferAbove = rect.top > 165;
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
          className="pointer-events-none fixed z-[80] w-[284px] -translate-x-1/2 rounded-xl border-2 border-[#C88F2B] bg-[#1E2538]/96 p-3 text-left shadow-[0_14px_34px_rgba(10,16,30,0.68)]"
          style={{
            left: `${popup.x}px`,
            top: `${popup.y}px`,
            transform: popup.preferAbove ? 'translate(-50%, -100%)' : 'translate(-50%, 0)',
          }}
        >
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
          <span className="mt-1.5 block rounded-lg border border-[#334155] bg-[#0F172A] px-2 py-1 font-code text-[11px] text-[#34D399]">
            {popup.entry.example}
          </span>
        </span>
      )}
    </span>
  );
}
