import { useEffect, useRef, useState } from 'react';
import { assetUrl } from '../../render/assetManifest';
import type { TowerRelicSpec } from '../../data/tower/relics';
import { soundFx } from '../../audio/soundFx';

interface FloorLootLayerProps {
  drops: TowerRelicSpec[];
  reducedMotion?: boolean;
  /** Vertical landing band % inside container, defaults to [64, 78] for Arena banner */
  landYRange?: [number, number];
  /** Vertical fly destination % (top-right bag), defaults to 12 */
  flyTargetY?: number;
  onCollect: (relic: TowerRelicSpec) => void;
}

type LootPhase = 'spawn' | 'ground' | 'blink' | 'fly' | 'done';

interface ActiveDropState {
  relic: TowerRelicSpec;
  phase: LootPhase;
  landX: number; // % in arena banner
  landY: number; // % in arena banner
  groundAt: number;
  blinkStart: number;
  flyStart: number;
  remSec: number;
  blinkVisible: boolean;
}

const AUTO_COLLECT_MS = 10000; // 10s wait on floor
const BLINK_TOTAL_MS = 1500; // 5 blinks * 300ms each (150ms on / 150ms off)
const FLY_MS = 520;

/**
 * Renders scattered collectible Relics directly on the arena stone floor using
 * GPU-composited transform: translate3d(...) only (zero left/top layout reflow):
 * - Immediate drop onto stone floor with bounce
 * - Click/tap immediately collects and arcs into top-right Relic Bag
 * - If untouched for 10s, blinks 5 times then automatically flies into Relic Bag
 * - Clearing drops=[] (on Replay) safely flushes uncollected drops and resets state
 */
export function FloorLootLayer({
  drops,
  reducedMotion = false,
  landYRange = [64, 78],
  flyTargetY = 12,
  onCollect,
}: FloorLootLayerProps) {
  const [items, setItems] = useState<ActiveDropState[]>([]);
  const collectedIdsRef = useRef<Set<string>>(new Set());
  const onCollectRef = useRef(onCollect);
  onCollectRef.current = onCollect;
  const itemsRef = useRef(items);
  itemsRef.current = items;

  const flushRemaining = () => {
    for (const it of itemsRef.current) {
      if (it.phase !== 'done' && !collectedIdsRef.current.has(it.relic.id)) {
        collectedIdsRef.current.add(it.relic.id);
        onCollectRef.current(it.relic);
      }
    }
  };

  // Spawn newly dropped relics OR cleanly reset when drops=[] (e.g. Replay / Làm lại)
  useEffect(() => {
    if (!drops.length) {
      flushRemaining();
      collectedIdsRef.current.clear();
      setItems([]);
      return;
    }

    const now = performance.now();
    let rafId = 0;

    setItems((prev) => {
      const existingIds = new Set(prev.map((x) => x.relic.id));
      const additions: ActiveDropState[] = [];
      drops.forEach((relic, idx) => {
        if (existingIds.has(relic.id) || collectedIdsRef.current.has(relic.id)) return;
        const spreadX = 34 + ((idx * 19 + relic.floor * 13) % 34); // 34%..68% across stone arena floor
        const ySpan = Math.max(1, Math.round(landYRange[1] - landYRange[0]));
        const spreadY = landYRange[0] + ((idx * 11 + relic.floor * 7) % ySpan);
        additions.push({
          relic,
          phase: reducedMotion ? 'ground' : 'spawn',
          landX: spreadX,
          landY: spreadY,
          groundAt: now,
          blinkStart: 0,
          flyStart: 0,
          remSec: 10,
          blinkVisible: true,
        });
      });
      if (additions.length) {
        soundFx.playRelicDrop();
      }
      return additions.length ? [...prev, ...additions] : prev;
    });

    // Kick off immediate drop animation on the very next paint frame (zero 520ms freeze!)
    if (!reducedMotion) {
      rafId = window.requestAnimationFrame(() => {
        const landNow = performance.now();
        setItems((prev) =>
          prev.map((it) =>
            it.phase === 'spawn' ? { ...it, phase: 'ground', groundAt: landNow } : it
          )
        );
      });
    }

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [drops, reducedMotion, landYRange]);

  // Ensure any uncollected floor drops are auto-saved on unmount so nothing is ever lost
  useEffect(() => {
    return () => {
      flushRemaining();
    };
  }, []);

  // Tick loot timers smoothly (ground 10s -> 5 blinks 1.5s -> fly to bag -> done)
  useEffect(() => {
    if (!items.length) return;
    const flyMs = reducedMotion ? 60 : FLY_MS;

    const timer = window.setInterval(() => {
      const now = performance.now();
      const newlyFinished: TowerRelicSpec[] = [];

      setItems((prev) =>
        prev
          .map((it): ActiveDropState => {
            if (it.phase === 'spawn') return it;
            if (it.phase === 'ground') {
              const elapsed = now - it.groundAt;
              if (elapsed >= AUTO_COLLECT_MS) {
                return { ...it, phase: 'blink', blinkStart: now, remSec: 0, blinkVisible: true };
              }
              const remSec = Math.max(1, Math.ceil((AUTO_COLLECT_MS - elapsed) / 1000));
              return remSec !== it.remSec ? { ...it, remSec } : it;
            }
            if (it.phase === 'blink') {
              const el = now - it.blinkStart;
              if (el >= BLINK_TOTAL_MS) {
                soundFx.playRelicCollect();
                return { ...it, phase: 'fly', flyStart: now, blinkVisible: true };
              }
              const halfCycle = Math.floor(el / 150); // 0..9 => 5 full blinks
              return { ...it, blinkVisible: halfCycle % 2 === 0 };
            }
            if (it.phase === 'fly') {
              if (now - it.flyStart >= flyMs) {
                if (!collectedIdsRef.current.has(it.relic.id)) {
                  collectedIdsRef.current.add(it.relic.id);
                  newlyFinished.push(it.relic);
                }
                return { ...it, phase: 'done' };
              }
              return it;
            }
            return it;
          })
          .filter((it) => it.phase !== 'done')
      );

      for (const r of newlyFinished) {
        onCollectRef.current(r);
      }
    }, 60);

    return () => window.clearInterval(timer);
  }, [items.length, reducedMotion]);

  const handleClickLoot = (relicId: string) => {
    const now = performance.now();
    soundFx.playRelicCollect();
    setItems((prev) =>
      prev.map((it) =>
        it.relic.id === relicId && (it.phase === 'ground' || it.phase === 'blink' || it.phase === 'spawn')
          ? { ...it, phase: 'fly', flyStart: now, blinkVisible: true }
          : it
      )
    );
  };

  if (!items.length) return null;

  return (
    <div className="pointer-events-none absolute inset-0 z-30 overflow-hidden">
      {items.map((it) => {
        const isFlying = it.phase === 'fly';
        const isSpawning = it.phase === 'spawn';
        const tx = isFlying ? 92 : it.landX;
        const ty = isFlying ? flyTargetY : isSpawning ? Math.max(18, it.landY - 22) : it.landY;

        return (
          <div
            key={it.relic.id}
            className="pointer-events-none absolute inset-0"
            style={{
              transform: `translate3d(${tx}%, ${ty}%, 0)`,
              transition: reducedMotion
                ? 'none'
                : isFlying
                ? `transform ${FLY_MS}ms cubic-bezier(0.22, 1, 0.36, 1)`
                : 'transform 460ms cubic-bezier(0.34, 1.56, 0.64, 1)',
              willChange: 'transform',
            }}
          >
            <button
              type="button"
              onClick={() => handleClickLoot(it.relic.id)}
              aria-label={`Nhặt vật phẩm ${it.relic.name}`}
              className="pointer-events-auto absolute top-0 left-0 flex min-h-[56px] min-w-[56px] -translate-x-1/2 -translate-y-1/2 cursor-pointer flex-col items-center justify-center border-0 bg-transparent p-1 focus-visible:outline-2 focus-visible:outline-[#F7C95C]"
              style={{
                transform: isSpawning
                  ? 'translate(-50%, -50%) scale(0.75)'
                  : isFlying
                  ? 'translate(-50%, -50%) scale(0.42)'
                  : 'translate(-50%, -50%) scale(1)',
                opacity: it.phase === 'blink' ? (it.blinkVisible ? 1 : 0.16) : isFlying ? 0.85 : 1,
                transition: reducedMotion
                  ? 'none'
                  : isFlying
                  ? `transform ${FLY_MS}ms ease-in, opacity ${FLY_MS}ms ease-in`
                  : 'transform 460ms cubic-bezier(0.34, 1.56, 0.64, 1)',
              }}
            >
              {!isFlying && (
                <span className="pointer-events-none absolute bottom-1.5 h-3 w-12 rounded-full bg-[#F7C95C]/55 blur-[3px]" />
              )}
              <img
                src={assetUrl(it.relic.iconKey)}
                alt={it.relic.name}
                draggable={false}
                className="relative h-14 w-14 object-contain drop-shadow-[0_4px_14px_rgba(247,201,92,0.88)] transition-transform hover:scale-110 sm:h-16 sm:w-16"
              />
            </button>
          </div>
        );
      })}
    </div>
  );
}
