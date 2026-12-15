import { useEffect, useRef, useState, type ReactNode } from 'react';
import { assetUrl } from '../../assets/assetManifest';

interface FantasyButtonProps {
  variant?: 'gold' | 'wood';
  onClick?: () => void;
  disabled?: boolean;
  children: ReactNode;
  className?: string;
  title?: string;
  ariaLabel?: string;
  guideTarget?: string;
}

/**
 * Hand-painted Fantasy RPG Button backed by ui_btn_gold.png / ui_btn_wood.png.
 * Guarantees >= 44px touch height and crisp WCAG contrast on gold/wood surfaces.
 */
export function FantasyButton({
  variant = 'gold',
  onClick,
  disabled = false,
  children,
  className = '',
  title,
  ariaLabel,
  guideTarget,
}: FantasyButtonProps) {
  const isGold = variant === 'gold';
  return (
    <button
      type="button"
      data-guide-target={guideTarget}
      disabled={disabled}
      title={title}
      aria-label={ariaLabel}
      onClick={onClick}
      className={`relative inline-flex min-h-[44px] cursor-pointer items-center justify-center overflow-visible border-0 bg-transparent px-4 py-2 font-code text-xs font-black tracking-wide transition-transform select-none active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-45 sm:text-sm ${
        isGold ? 'text-[#2B1B10]' : 'text-[#FFF8E7]'
      } ${className}`}
    >
      <img
        src={assetUrl(isGold ? 'uiBtnGold' : 'uiBtnWood')}
        alt=""
        draggable={false}
        className="pointer-events-none absolute inset-0 h-full w-full object-fill drop-shadow-[0_4px_10px_rgba(0,0,0,0.45)]"
      />
      <span
        className={`relative z-10 inline-flex items-center gap-1.5 whitespace-nowrap ${
          isGold ? 'drop-shadow-[0_1px_0_rgba(255,248,231,0.55)]' : 'drop-shadow-[0_1px_2px_rgba(0,0,0,0.75)]'
        }`}
      >
        {children}
      </span>
    </button>
  );
}

interface FantasyHudPlaqueProps {
  children: ReactNode;
  className?: string;
}

/** Hand-painted royal navy & carved gold HUD frame (ui_hud_plaque.png). */
export function FantasyHudPlaque({ children, className = '' }: FantasyHudPlaqueProps) {
  return (
    <div
      className={`relative inline-flex min-h-[44px] items-center justify-center px-3.5 py-1.5 text-[#FFF8E7] ${className}`}
    >
      <img
        src={assetUrl('uiHudPlaque')}
        alt=""
        draggable={false}
        className="pointer-events-none absolute inset-0 h-full w-full object-fill drop-shadow-[0_4px_12px_rgba(0,0,0,0.5)]"
      />
      <div className="relative z-10 flex items-center gap-1.5">{children}</div>
    </div>
  );
}

interface FantasyPillBoxProps {
  children: ReactNode;
  active?: boolean;
  tone?: 'default' | 'ok' | 'err';
  onClick?: () => void;
  disabled?: boolean;
  className?: string;
  guideTarget?: string;
}

/** Hand-painted small fantasy info pill backed by ui_box_pill_sm.png. */
export function FantasyPillBox({
  children,
  active = false,
  tone = 'default',
  onClick,
  disabled = false,
  className = '',
  guideTarget,
}: FantasyPillBoxProps) {
  const glowStyle =
    tone === 'ok'
      ? 'drop-shadow-[0_0_12px_rgba(52,211,153,0.75)]'
      : tone === 'err'
      ? 'drop-shadow-[0_0_12px_rgba(251,113,133,0.8)]'
      : active
      ? 'drop-shadow-[0_0_12px_rgba(247,201,92,0.7)]'
      : 'drop-shadow-[0_3px_8px_rgba(0,0,0,0.45)]';

  const content = (
    <>
      <img
        src={assetUrl('uiBoxPillSm')}
        alt=""
        draggable={false}
        className={`pointer-events-none absolute inset-0 h-full w-full object-fill transition ${glowStyle} ${
          active || tone !== 'default' ? 'brightness-115' : 'opacity-85'
        }`}
      />
      <span className="relative z-10 flex items-center justify-center gap-1.5 px-3 py-1">
        {children}
      </span>
    </>
  );

  if (onClick) {
    return (
      <button
        type="button"
        data-guide-target={guideTarget}
        disabled={disabled}
        onClick={onClick}
        className={`relative inline-flex min-h-[44px] cursor-pointer items-center justify-center border-0 bg-transparent transition-transform active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-45 ${className}`}
      >
        {content}
      </button>
    );
  }

  return (
    <div
      data-guide-target={guideTarget}
      className={`relative inline-flex min-h-[42px] items-center justify-center ${className}`}
    >
      {content}
    </div>
  );
}

interface FantasyWideBarProps {
  children: ReactNode;
  className?: string;
}

/** Hand-painted wide fantasy horizontal info strip backed by ui_box_wide_bar.png. */
export function FantasyWideBar({ children, className = '' }: FantasyWideBarProps) {
  return (
    <div className={`relative flex items-center px-5 py-2.5 text-[#FFF8E7] ${className}`}>
      <img
        src={assetUrl('uiBoxWideBar')}
        alt=""
        draggable={false}
        className="pointer-events-none absolute inset-0 h-full w-full object-fill drop-shadow-[0_6px_14px_rgba(0,0,0,0.5)]"
      />
      <div className="relative z-10 flex w-full flex-wrap items-center justify-between gap-2">
        {children}
      </div>
    </div>
  );
}

interface CodeNotePopoverProps {
  title: string;
  body: string;
  sample?: string;
  /** Compact trigger label, default '?' */
  triggerLabel?: string;
}

/**
 * Dual-trigger Tooltip/Popover (Hover on PC + Tap toggle on Mobile) rendered inside
 * hand-painted ui_panel_square_card.png so 100% full knowledge stays accessible without cluttering the screen.
 */
export function CodeNotePopover({
  title,
  body,
  sample,
  triggerLabel = '?',
}: CodeNotePopoverProps) {
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState<{ x: number; y: number; above: boolean } | null>(null);
  const btnRef = useRef<HTMLButtonElement | null>(null);

  const computePos = () => {
    const el = btnRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const x = Math.max(152, Math.min(window.innerWidth - 152, r.left + r.width / 2));
    const above = r.top > 190;
    const y = above ? r.top - 10 : r.bottom + 10;
    setPos({ x, y, above });
  };

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (btnRef.current && !btnRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    window.addEventListener('mousedown', onDown);
    return () => window.removeEventListener('mousedown', onDown);
  }, [open]);

  return (
    <span className="relative inline-flex">
      <button
        ref={btnRef}
        type="button"
        aria-label={`Xem chú thích: ${title}`}
        onMouseEnter={() => {
          computePos();
          setOpen(true);
        }}
        onMouseLeave={() => setOpen(false)}
        onClick={(e) => {
          e.stopPropagation();
          computePos();
          setOpen((v) => !v);
        }}
        className="flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border border-[#F7C95C]/80 bg-[#1E2538]/95 font-code text-xs font-black text-[#F7C95C] shadow hover:bg-[#F4B942] hover:text-[#2B1B10]"
      >
        {triggerLabel}
      </button>

      {open && pos && (
        <div
          role="tooltip"
          className="pointer-events-none fixed z-[85] w-[290px] p-5 text-left"
          style={{
            left: `${pos.x}px`,
            top: `${pos.y}px`,
            transform: pos.above ? 'translate(-50%, -100%)' : 'translate(-50%, 0)',
          }}
        >
          <img
            src={assetUrl('uiPanelSquareCard')}
            alt=""
            draggable={false}
            className="pointer-events-none absolute inset-0 h-full w-full object-fill drop-shadow-[0_14px_32px_rgba(0,0,0,0.72)]"
          />
          <div className="relative z-10 flex flex-col gap-1.5">
            <div className="font-code text-xs font-extrabold text-[#F7C95C]">{title}</div>
            <p className="font-sans text-xs leading-relaxed font-medium text-[#FFF8E7]">{body}</p>
            {sample && (
              <div className="rounded-md border border-[#334155] bg-[#0F172A]/90 px-2 py-1 font-code text-[11px] text-[#34D399]">
                {sample}
              </div>
            )}
          </div>
        </div>
      )}
    </span>
  );
}
