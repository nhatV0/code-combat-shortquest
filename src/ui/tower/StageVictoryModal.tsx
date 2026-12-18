import { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { assetUrl } from '../../render/assetManifest';
import { TOWER_RELICS, type TowerRelicSpec } from '../../data/tower/relics';
import { soundFx } from '../../audio/soundFx';
import { FantasyButton } from './FantasyUiKit';

interface StageVictoryModalProps {
  open: boolean;
  title: string;
  subtitle?: string;
  stars: number; // 1..3
  earnedRelic?: TowerRelicSpec | null;
  collectedRelicCount: number;
  nextLabel: string;
  reducedMotion: boolean;
  /** When true, sits docked cleanly without covering top arena floor loot drops */
  inlineMode?: boolean;
  onReplay: () => void;
  onNext: () => void;
  onOpenBag?: () => void;
}

/**
 * End-of-stage Fantasy Celebration Card (ui_panel_modal_lg + ui_victory_banner):
 * - Sequentially lights up stars 1 -> 2 -> 3 with spring pop + pitch-ascending SFX
 * - Displays item statistics (earned zone-tiered relic + bag total X/26)
 * - Features Fantasy Wood Replay + Fantasy Gold Next buttons
 */
export function StageVictoryModal({
  open,
  title,
  subtitle,
  stars,
  earnedRelic,
  collectedRelicCount,
  nextLabel,
  reducedMotion,
  inlineMode = false,
  onReplay,
  onNext,
  onOpenBag,
}: StageVictoryModalProps) {
  const [litCount, setLitCount] = useState(0);

  useEffect(() => {
    if (!open) {
      setLitCount(0);
      return;
    }
    const target = Math.max(1, Math.min(3, stars));
    if (reducedMotion) {
      setLitCount(target);
      soundFx.playStarPop(target - 1);
      return;
    }

    setLitCount(0);
    const timers: number[] = [];
    for (let i = 1; i <= target; i++) {
      const id = window.setTimeout(() => {
        setLitCount(i);
        soundFx.playStarPop(i - 1);
      }, 240 + (i - 1) * 360);
      timers.push(id);
    }
    return () => {
      timers.forEach((id) => window.clearTimeout(id));
    };
  }, [open, stars, reducedMotion]);

  if (!open) return null;

  const card = (
    <motion.div
      initial={reducedMotion ? false : { opacity: 0, scale: 0.92, y: 12 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      transition={reducedMotion ? { duration: 0.01 } : { type: 'spring', stiffness: 240, damping: 22 }}
      className="relative mx-auto w-full max-w-[500px] px-8 pt-13 pb-7 text-center text-[#FFF8E7] sm:px-10 sm:pt-14 sm:pb-8"
    >
      {/* Hand-Painted Ornate Modal Frame */}
      <img
        src={assetUrl('uiPanelModalLg')}
        alt=""
        draggable={false}
        className="pointer-events-none absolute inset-0 h-full w-full object-fill drop-shadow-[0_22px_50px_rgba(0,0,0,0.75)]"
      />

      {/* Top Heraldic Victory Ribbon Banner */}
      <div className="pointer-events-none absolute top-0 left-1/2 z-20 flex w-[82%] max-w-[380px] -translate-x-1/2 -translate-y-[36%] items-center justify-center">
        <img
          src={assetUrl('uiVictoryBanner')}
          alt=""
          draggable={false}
          className="h-auto w-full object-contain drop-shadow-[0_6px_14px_rgba(0,0,0,0.65)]"
        />
        <span className="font-fantasy absolute top-[38%] left-1/2 -translate-x-1/2 -translate-y-1/2 whitespace-nowrap text-xs font-extrabold tracking-wider text-[#FFF8E7] drop-shadow-[0_2px_3px_rgba(0,0,0,0.8)] sm:text-sm">
          {title}
        </span>
      </div>

      <div className="relative z-10 flex flex-col items-center gap-3.5">
        {subtitle && (
          <p className="text-xs font-semibold text-[#D6CBB8]">{subtitle}</p>
        )}

        {/* Sequential Star Light-Up (1 -> 2 -> 3) */}
        <div className="flex items-center justify-center gap-3 py-1" aria-label={`Đạt ${stars} trên 3 sao`}>
          {[1, 2, 3].map((idx) => {
            const lit = idx <= litCount;
            return (
              <motion.div
                key={idx}
                initial={false}
                animate={
                  lit
                    ? { scale: reducedMotion ? 1 : [0.55, 1.26, 1], rotate: 0 }
                    : { scale: 0.88, rotate: 0 }
                }
                transition={{ duration: 0.34, ease: 'easeOut' }}
                className="relative flex h-14 w-14 items-center justify-center sm:h-16 sm:w-16"
              >
                {lit && !reducedMotion && (
                  <span className="pointer-events-none absolute inset-0 rounded-full bg-[#F7C95C]/30 blur-md" />
                )}
                <img
                  src={assetUrl(lit ? 'iconStarFilled' : 'iconStarEmpty')}
                  alt=""
                  draggable={false}
                  className={`relative h-full w-full object-contain ${
                    lit ? 'drop-shadow-[0_0_14px_rgba(247,201,92,0.85)]' : 'opacity-65'
                  }`}
                />
              </motion.div>
            );
          })}
        </div>

        {/* Item Statistics Box (ui_box_wide_bar) */}
        <div className="relative w-full px-5 py-3.5 text-left">
          <img
            src={assetUrl('uiBoxWideBar')}
            alt=""
            draggable={false}
            className="pointer-events-none absolute inset-0 h-full w-full object-fill"
          />
          <div className="relative z-10 flex items-center justify-between gap-3">
            {earnedRelic ? (
              <div className="flex min-w-0 items-center gap-2.5">
                <img
                  src={assetUrl(earnedRelic.iconKey)}
                  alt={earnedRelic.name}
                  draggable={false}
                  className="h-12 w-12 shrink-0 object-contain drop-shadow-[0_2px_10px_rgba(247,201,92,0.65)]"
                />
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span
                      className="rounded px-1.5 py-0.5 font-code text-[10px] font-bold"
                      style={{ backgroundColor: earnedRelic.tierBg, color: earnedRelic.tierText }}
                    >
                      {earnedRelic.tierLabel}
                    </span>
                    <span className="font-code text-[10px] font-bold text-[#F7C95C]">
                      +1 Vật phẩm
                    </span>
                  </div>
                  <div className="truncate font-fantasy text-xs font-bold text-[#FFF8E7] sm:text-sm">
                    {earnedRelic.name}
                  </div>
                </div>
              </div>
            ) : (
              <div className="flex items-center gap-2.5">
                <img
                  src={assetUrl('relicPrismChest')}
                  alt=""
                  draggable={false}
                  className="h-10 w-10 shrink-0 object-contain"
                />
                <div>
                  <div className="font-code text-[10px] font-bold text-[#F7C95C]">
                    KHO CỔ NGỮ HIỆN TẠI
                  </div>
                  <div className="text-xs font-bold text-[#FFF8E7]">
                    Đã mở {collectedRelicCount}/{TOWER_RELICS.length} vật phẩm
                  </div>
                </div>
              </div>
            )}

            {onOpenBag && (
              <button
                type="button"
                onClick={onOpenBag}
                className="min-h-[44px] shrink-0 cursor-pointer rounded-lg border border-[#C88F2B] bg-[#1E2538]/90 px-3 font-code text-[11px] font-bold text-[#F7C95C] hover:border-[#F7C95C]"
              >
                Túi ({collectedRelicCount}/{TOWER_RELICS.length})
              </button>
            )}
          </div>
        </div>

        {/* Bottom Action Buttons (Chơi lại + Qua phần tiếp) */}
        <div className="flex w-full flex-wrap items-center justify-center gap-3 pt-1">
          <FantasyButton variant="wood" onClick={onReplay} className="min-w-[126px]">
            CHƠI LẠI
          </FantasyButton>
          <FantasyButton variant="gold" onClick={onNext} className="min-w-[172px]">
            {nextLabel}
          </FantasyButton>
        </div>
      </div>
    </motion.div>
  );

  if (inlineMode) {
    return <div className="w-full px-2 py-2">{card}</div>;
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      className="fixed inset-0 z-[55] flex items-center justify-center bg-[#0B0F17]/65 p-4 backdrop-blur-[2px]"
    >
      {card}
    </div>
  );
}
