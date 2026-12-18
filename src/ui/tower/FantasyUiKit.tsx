import { useEffect, useRef, useState, type ReactNode } from 'react';
import { assetUrl } from '../../render/assetManifest';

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

interface FantasyStageTabsProps {
  activeStage: 1 | 2 | 3;
  canStage2?: boolean;
  canStage3?: boolean;
  onSwitchStage: (stage: 1 | 2 | 3) => void;
  compact?: boolean;
}

/**
 * Hand-painted 3-stage Fantasy Tab Bar using ui_tab_stage_active.png & ui_tab_stage_idle.png
 * nested cleanly inside ui_hud_plaque.png.
 */
export function FantasyStageTabs({
  activeStage,
  canStage2 = true,
  canStage3 = true,
  onSwitchStage,
  compact = false,
}: FantasyStageTabsProps) {
  const items: Array<{ stage: 1 | 2 | 3; label: string; enabled: boolean }> = [
    { stage: 1, label: compact ? '1. Đá' : '1. Phiến đá', enabled: true },
    { stage: 2, label: '2. La bàn', enabled: canStage2 },
    { stage: 3, label: compact ? '3. Trụ' : '3. Trụ luyện', enabled: canStage3 },
  ];

  return (
    <FantasyHudPlaque className="px-3.5 py-1.5">
      <div className="flex items-center gap-1 sm:gap-1.5">
        {items.map((item) => {
          const isActive = item.stage === activeStage;
          return (
            <button
              key={item.stage}
              type="button"
              disabled={!item.enabled || isActive}
              onClick={() => onSwitchStage(item.stage)}
              className={`relative inline-flex min-h-[38px] items-center justify-center border-0 bg-transparent px-3 py-1 font-sans text-[11px] font-extrabold transition select-none sm:min-h-[40px] sm:px-3.5 sm:text-xs ${
                isActive
                  ? 'cursor-default text-[#2B1B10]'
                  : item.enabled
                  ? 'cursor-pointer text-[#EAE0CE] hover:brightness-115 active:scale-[0.97]'
                  : 'cursor-not-allowed text-[#94A3B8] opacity-45'
              }`}
            >
              <img
                src={assetUrl(isActive ? 'uiTabStageActive' : 'uiTabStageIdle')}
                alt=""
                draggable={false}
                className="pointer-events-none absolute inset-0 h-full w-full object-fill"
              />
              <span
                className={`relative z-10 whitespace-nowrap ${
                  isActive
                    ? 'drop-shadow-[0_1px_0_rgba(255,248,231,0.55)]'
                    : 'drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]'
                }`}
              >
                {item.label}
              </span>
            </button>
          );
        })}
      </div>
    </FantasyHudPlaque>
  );
}

interface FantasySafeFrameProps {
  frameKey: 'propQuestScroll' | 'uiPanelSquareCard' | 'uiPanelModalLg' | 'propRuneTabletFrame';
  children: ReactNode;
  className?: string;
  contentClassName?: string;
  artClassName?: string;
}

/**
 * Decoupled 2-layer Fantasy Safe-Area Container:
 * - Layer 1 (FrameArtLayer): purely renders hand-painted frame artwork (pointer-events-none).
 * - Layer 2 (SafeContentBox): strictly inset inside border/roller safe zones to prevent overflow on 375px Mobile & PC.
 */
export function FantasySafeFrame({
  frameKey,
  children,
  className = '',
  contentClassName = '',
  artClassName = '',
}: FantasySafeFrameProps) {
  // Rune tablet: 9-slice border-image so the ornate rim keeps a fixed thickness no matter how many
  // blocks are stacked (object-fill stretched the rim with the content height and blocks overlapped it).
  if (frameKey === 'propRuneTabletFrame') {
    return (
      <div className={`relative ${className}`}>
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-0 border-solid [border-width:40px] sm:[border-width:52px] ${artClassName}`}
          style={{
            borderImageSource: `url("${assetUrl(frameKey)}")`,
            borderImageSlice: '92 fill',
            borderImageRepeat: 'stretch',
          }}
        />
        <div className={`relative z-10 w-full px-[34px] py-[48px] sm:px-[68px] sm:py-[64px] ${contentClassName}`}>
          {children}
        </div>
      </div>
    );
  }

  const defaultPadding =
    frameKey === 'propQuestScroll'
      ? 'px-[21%] py-6 sm:px-[19%] sm:py-6'
      : frameKey === 'uiPanelSquareCard'
      ? 'px-7 py-6'
      : frameKey === 'uiPanelModalLg'
      ? 'px-7 py-6 sm:px-9 sm:py-7'
      : 'px-7 py-8 sm:px-11 sm:py-10';

  return (
    <div className={`relative ${className}`}>
      <img
        src={assetUrl(frameKey)}
        alt=""
        draggable={false}
        className={`pointer-events-none absolute inset-0 h-full w-full object-fill ${artClassName}`}
      />
      <div className={`relative z-10 w-full ${defaultPadding} ${contentClassName}`}>
        {children}
      </div>
    </div>
  );
}

interface CodeNotePopoverProps {
  title: string;
  body: string;
  sample?: string;
  /** Accessible label override */
  triggerLabel?: string;
}

/**
 * Dual-trigger Tooltip/Popover (Hover on PC + Tap toggle on Mobile) triggered by
 * hand-painted ui_btn_hint_question.png and rendered inside Safe-Area ui_panel_square_card.png.
 */
export function CodeNotePopover({
  title,
  body,
  sample,
}: CodeNotePopoverProps) {
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState<{ x: number; y: number; above: boolean } | null>(null);
  const btnRef = useRef<HTMLButtonElement | null>(null);

  const computePos = () => {
    const el = btnRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const popW = Math.min(308, window.innerWidth - 24);
    const halfW = popW / 2 + 12;
    const x = Math.max(halfW, Math.min(window.innerWidth - halfW, r.left + r.width / 2));
    const above = r.top > 210;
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
    <span className="relative inline-flex shrink-0">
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
        className="flex h-11 w-11 cursor-pointer items-center justify-center border-0 bg-transparent p-0.5 transition-transform hover:scale-105 active:scale-95"
      >
        <img
          src={assetUrl('uiBtnHintQuestion')}
          alt="?"
          draggable={false}
          className="h-full w-full object-contain drop-shadow-[0_3px_8px_rgba(0,0,0,0.55)]"
        />
      </button>

      {open && pos && (
        <div
          role="tooltip"
          className="pointer-events-none fixed z-[85] w-[min(308px,calc(100vw-24px))] text-left"
          style={{
            left: `${pos.x}px`,
            top: `${pos.y}px`,
            transform: pos.above ? 'translate(-50%, -100%)' : 'translate(-50%, 0)',
          }}
        >
          <FantasySafeFrame
            frameKey="uiPanelSquareCard"
            artClassName="drop-shadow-[0_14px_32px_rgba(0,0,0,0.75)]"
            contentClassName="flex flex-col gap-1.5"
          >
            <div className="font-code text-xs font-extrabold text-[#F7C95C]">{title}</div>
            <p className="font-sans text-xs leading-relaxed font-medium text-[#FFF8E7]">{body}</p>
            {sample && (
              <div className="overflow-x-auto rounded-md border border-[#334155] bg-[#0F172A]/90 px-2.5 py-1.5 font-code text-[11px] text-[#34D399]">
                {sample}
              </div>
            )}
          </FantasySafeFrame>
        </div>
      )}
    </span>
  );
}
