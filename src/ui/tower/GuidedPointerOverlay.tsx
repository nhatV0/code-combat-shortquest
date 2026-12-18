import { useEffect, useState } from 'react';

interface GuidedPointerOverlayProps {
  active: boolean;
  targetId: string | null;
  label: string; // <= 5 words ultra-concise action hint
  stepText?: string;
  onSkip: () => void;
  /** Nhãn nút bên phải (mặc định "Bỏ qua"). Đấu trường v8 dùng "Tiếp ›" để đi từng bước. */
  skipLabel?: string;
}

interface TargetRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

/**
 * Interactive Hands-On Pointer Guide (replaces 3-page text onboarding modal).
 * Tracks the real DOM element [data-guide-target="..."], highlights it with a pulsing
 * golden ring + pointer arrow, and leaves it 100% clickable so the student learns by doing.
 */
export function GuidedPointerOverlay({
  active,
  targetId,
  label,
  stepText,
  onSkip,
  skipLabel = 'Bỏ qua',
}: GuidedPointerOverlayProps) {
  const [rect, setRect] = useState<TargetRect | null>(null);

  useEffect(() => {
    if (!active || !targetId) {
      setRect(null);
      return;
    }

    const measure = () => {
      const el = document.querySelector<HTMLElement>(`[data-guide-target="${targetId}"]`);
      if (!el) {
        setRect(null);
        return;
      }
      const r = el.getBoundingClientRect();
      if (r.width === 0 || r.height === 0) {
        setRect(null);
        return;
      }
      setRect({ left: r.left, top: r.top, width: r.width, height: r.height });
    };

    measure();
    const interval = window.setInterval(measure, 180);
    window.addEventListener('resize', measure);
    window.addEventListener('scroll', measure, true);

    return () => {
      window.clearInterval(interval);
      window.removeEventListener('resize', measure);
      window.removeEventListener('scroll', measure, true);
    };
  }, [active, targetId]);

  if (!active || !targetId || !rect) return null;

  const pad = 6;
  const showAbove = rect.top > 92;
  const badgeCenterX = Math.max(120, Math.min(window.innerWidth - 120, rect.left + rect.width / 2));
  const badgeTop = showAbove ? rect.top - pad - 54 : rect.top + rect.height + pad + 14;

  return (
    <div className="pointer-events-none fixed inset-0 z-[65]">
      {/* Pulsing golden highlight frame positioned via GPU transform (zero reflow) */}
      <div
        className="absolute top-0 left-0 rounded-xl border-[3px] border-[#F7C95C] shadow-[0_0_0_4px_rgba(247,201,92,0.28),0_0_24px_rgba(247,201,92,0.75)] transition-transform duration-150"
        style={{
          transform: `translate3d(${rect.left - pad}px, ${rect.top - pad}px, 0)`,
          width: `${rect.width + pad * 2}px`,
          height: `${rect.height + pad * 2}px`,
        }}
      />

      {/* Ultra-short Action Label + Bouncing Pointer */}
      <div
        className="pointer-events-auto absolute flex -translate-x-1/2 items-center gap-2 rounded-xl border-2 border-[#C88F2B] bg-[#1E2538]/96 px-3 py-2 shadow-[0_12px_28px_rgba(0,0,0,0.55)]"
        style={{
          left: `${badgeCenterX}px`,
          top: `${Math.max(12, Math.min(window.innerHeight - 62, badgeTop))}px`,
        }}
      >
        <span className="inline-block animate-bounce font-code text-base font-black text-[#F7C95C]">
          {showAbove ? '↓' : '↑'}
        </span>
        <div className="whitespace-nowrap">
          {stepText && (
            <div className="font-code text-[10px] font-bold text-[#D6CBB8]">{stepText}</div>
          )}
          <div className="text-xs font-extrabold text-[#FFF8E7]">{label}</div>
        </div>
        <button
          type="button"
          onClick={onSkip}
          className="ml-1 min-h-[44px] cursor-pointer rounded-lg border border-[#334155] bg-[#111827] px-3 font-code text-[11px] font-bold text-[#D6CBB8] hover:border-[#F7C95C] hover:text-[#FFF8E7]"
        >
          {skipLabel}
        </button>
      </div>
    </div>
  );
}
