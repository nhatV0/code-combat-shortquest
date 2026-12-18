import { forwardRef, useEffect, useImperativeHandle, useMemo, useRef, useState } from 'react';
import type { AssetKey, LoadedAssetMap } from './assetManifest';
import {
  BLINK_SPEC,
  BOSS_ARMOR_T13_RIG_SPEC,
  HERO_MAGE_RIG_SPEC,
  OUTPUT_GATE_SPEC,
  SHORTQUEST_RIVAL_RIG_SPEC,
  TRAINING_PILLAR_RIG_SPEC,
  type CharacterRigSpec,
  type RigPartSpec,
} from './rigConfig';
import { ActRunner, type RigPose } from './actRunner';
import {
  CircuitCrashVfx,
  ComboHealVfx,
  drawAuraBackLayer,
  drawAuraFrontLayer,
  drawNearMissHexShield,
  drawRaceEnergyBeam,
  HitBurstVfx,
  SkillProjectileVfx,
  VFX_PALETTES,
  type TrajectoryKind,
  type VfxInstance,
} from './vfxEngine';

export type ArenaOpponentKind = 'training_pillar' | 'boss_armor_t13' | 'fantasy_rival';

export interface RacePlaybackConfig {
  playerSteps: number;
  botSteps: number;
  playerTrace: number[];
  botTrace: number[];
  winner: 'player' | 'bot' | 'crash';
  isLuckUpset: boolean;
  comboActive: boolean;
  isBossStage: boolean;
  onOvertake: () => void;
  onComplete: () => void;
}

export interface ArenaCanvasHandle {
  setPoses: (playerPose: RigPose, botPose: RigPose) => void;
  triggerBlinkNow: () => void;
  startRace: (cfg: RacePlaybackConfig) => void;
  triggerNearMissFx: () => void;
  triggerTargetHitFx: (opts: { isLuckUpset: boolean; comboUp: boolean; isBoss: boolean }) => void;
  triggerValidSlowFx: () => void;
  triggerCrashFx: () => void;
  resetVisuals: () => void;
}

interface ArenaCanvasProps {
  assets: LoadedAssetMap;
  reducedMotion: boolean;
  playerAuraActive: boolean;
  botBossActive: boolean;
  nearMissShieldActive: boolean;
  telegraphActive: boolean;
  gateHighlight: 'neutral' | 'player' | 'bot' | 'slow';
  bgAssetKey?: AssetKey;
  opponentKind?: ArenaOpponentKind;
}

interface ActiveRace {
  cfg: RacePlaybackConfig;
  elapsed: number;
  duration: number;
  playerFinishT: number;
  botFinishT: number;
  lastLeader: 'none' | 'player' | 'bot';
  done: boolean;
}

function getOpponentRigSpec(kind: ArenaOpponentKind): CharacterRigSpec {
  if (kind === 'boss_armor_t13') return BOSS_ARMOR_T13_RIG_SPEC;
  if (kind === 'fantasy_rival') return SHORTQUEST_RIVAL_RIG_SPEC;
  return TRAINING_PILLAR_RIG_SPEC;
}

/**
 * Draws a crisp Slot-Cutout Graybox Fantasy part when its PNG is not yet supplied
 * (game-2-prototype Vertical Slice -> ready for zero-refactor PNG swap in game-3-art-anim).
 */
function drawGrayboxPart(
  ctx: CanvasRenderingContext2D,
  part: RigPartSpec,
  drawW: number,
  drawH: number,
  pivX: number,
  pivY: number,
  facing: 1 | -1,
  isBlinking: boolean
): void {
  const gb = part.graybox;
  if (!gb || !Number.isFinite(drawW) || !Number.isFinite(drawH) || drawW <= 0 || drawH <= 0) return;

  const x = -pivX;
  const y = -pivY;
  ctx.fillStyle = gb.fill;
  ctx.strokeStyle = gb.stroke;
  ctx.lineWidth = Math.max(1.5, drawW * 0.045);
  ctx.lineJoin = 'round';

  ctx.beginPath();
  if (gb.shape === 'circle') {
    ctx.arc(x + drawW / 2, y + drawH / 2, Math.min(drawW, drawH) * 0.48, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Eyes facing opponent (blinks cleanly on blink timer)
    const eyeX = x + drawW * (facing === 1 ? 0.64 : 0.36);
    const eyeY = y + drawH * 0.48;
    ctx.fillStyle = gb.accent ?? '#1E2538';
    if (isBlinking) {
      ctx.fillRect(eyeX - drawW * 0.1, eyeY, drawW * 0.2, Math.max(1.5, drawH * 0.045));
    } else {
      ctx.beginPath();
      ctx.arc(eyeX - drawW * 0.07, eyeY, drawW * 0.06, 0, Math.PI * 2);
      ctx.arc(eyeX + drawW * 0.08, eyeY, drawW * 0.06, 0, Math.PI * 2);
      ctx.fill();
    }
    return;
  }

  if (gb.shape === 'cape') {
    ctx.moveTo(x + drawW * 0.5, y + drawH * 0.05);
    ctx.lineTo(x + drawW * 0.94, y + drawH * 0.92);
    ctx.quadraticCurveTo(x + drawW * 0.5, y + drawH * 1.02, x + drawW * 0.06, y + drawH * 0.92);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    return;
  }

  if (gb.shape === 'hat') {
    // Pointed wizard hat / hood
    ctx.moveTo(x + drawW * 0.5, y + drawH * 0.04);
    ctx.lineTo(x + drawW * 0.92, y + drawH * 0.82);
    ctx.quadraticCurveTo(x + drawW * 0.5, y + drawH * 0.96, x + drawW * 0.08, y + drawH * 0.82);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    if (gb.accent) {
      ctx.fillStyle = gb.accent;
      ctx.beginPath();
      ctx.arc(x + drawW * (facing === 1 ? 0.58 : 0.42), y + drawH * 0.55, drawW * 0.1, 0, Math.PI * 2);
      ctx.fill();
    }
    return;
  }

  if (gb.shape === 'crown') {
    // Armored helm + 3-spike royal crown
    ctx.roundRect(x + drawW * 0.14, y + drawH * 0.34, drawW * 0.72, drawH * 0.62, drawW * 0.18);
    ctx.fill();
    ctx.stroke();
    // Crown spikes
    ctx.fillStyle = gb.stroke;
    ctx.beginPath();
    ctx.moveTo(x + drawW * 0.16, y + drawH * 0.38);
    ctx.lineTo(x + drawW * 0.24, y + drawH * 0.08);
    ctx.lineTo(x + drawW * 0.42, y + drawH * 0.3);
    ctx.lineTo(x + drawW * 0.5, y + drawH * 0.02);
    ctx.lineTo(x + drawW * 0.58, y + drawH * 0.3);
    ctx.lineTo(x + drawW * 0.76, y + drawH * 0.08);
    ctx.lineTo(x + drawW * 0.84, y + drawH * 0.38);
    ctx.closePath();
    ctx.fill();
    // Visor glow
    if (!isBlinking) {
      ctx.fillStyle = gb.accent ?? '#F43F5E';
      ctx.fillRect(x + drawW * 0.24, y + drawH * 0.56, drawW * 0.42, drawH * 0.1);
    }
    return;
  }

  if (gb.shape === 'staff') {
    // Staff shaft + glowing crystal orb at top
    const shaftW = Math.max(3, drawW * 0.26);
    ctx.roundRect(x + (drawW - shaftW) / 2, y + drawH * 0.2, shaftW, drawH * 0.78, shaftW * 0.4);
    ctx.fill();
    ctx.stroke();
    // Crystal orb
    ctx.fillStyle = gb.accent ?? '#38BDF8';
    ctx.beginPath();
    ctx.arc(x + drawW / 2, y + drawH * 0.14, drawW * 0.38, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    return;
  }

  if (gb.shape === 'shield') {
    ctx.moveTo(x + drawW * 0.12, y + drawH * 0.12);
    ctx.lineTo(x + drawW * 0.88, y + drawH * 0.12);
    ctx.lineTo(x + drawW * 0.84, y + drawH * 0.68);
    ctx.lineTo(x + drawW * 0.5, y + drawH * 0.96);
    ctx.lineTo(x + drawW * 0.16, y + drawH * 0.68);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    return;
  }

  // Default capsule (robe torso / arm)
  ctx.roundRect(x + drawW * 0.08, y + drawH * 0.04, drawW * 0.84, drawH * 0.92, drawW * 0.32);
  ctx.fill();
  ctx.stroke();
  if (gb.accent) {
    ctx.fillStyle = gb.accent;
    ctx.fillRect(x + drawW * 0.42, y + drawH * 0.14, drawW * 0.16, drawH * 0.66);
  }
}

export const ArenaCanvas = forwardRef<ArenaCanvasHandle, ArenaCanvasProps>(function ArenaCanvas(
  {
    assets,
    reducedMotion,
    playerAuraActive,
    botBossActive,
    nearMissShieldActive,
    telegraphActive,
    gateHighlight,
    bgAssetKey = 'towerChamberBg',
    opponentKind = 'training_pillar',
  },
  ref
) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const actRef = useRef<ActRunner>(new ActRunner());
  const vfxListRef = useRef<VfxInstance[]>([]);
  const activeRaceRef = useRef<ActiveRace | null>(null);
  const seedCounterRef = useRef(101);
  const parallaxOffsetRef = useRef(0);

  // Optional live ?debug=rig tuner (in-game, zero standalone demo HTML!)
  const debugRigEnabled = useMemo(() => {
    if (typeof window === 'undefined') return false;
    return new URLSearchParams(window.location.search).get('debug') === 'rig';
  }, []);
  const [debugOffsets, setDebugOffsets] = useState({ playerDx: 0, playerDy: 0, oppDx: 0, oppDy: 0, scalePct: 100 });
  const [copiedJson, setCopiedJson] = useState(false);
  const debugOffsetsRef = useRef(debugOffsets);
  debugOffsetsRef.current = debugOffsets;
  const propsRef = useRef({
    assets,
    reducedMotion,
    playerAuraActive,
    botBossActive,
    nearMissShieldActive,
    telegraphActive,
    gateHighlight,
    bgAssetKey,
    opponentKind,
  });
  propsRef.current = {
    assets,
    reducedMotion,
    playerAuraActive,
    botBossActive,
    nearMissShieldActive,
    telegraphActive,
    gateHighlight,
    bgAssetKey,
    opponentKind,
  };

  // Blink scheduler state (2.5-6.0s random, 15% double blink 250ms apart, 140ms duration)
  const blinkRef = useRef({
    nextPlayerMs: performance.now() + 3100,
    playerUntilMs: 0,
    playerDouble: false,
    nextBotMs: performance.now() + 4400,
    botUntilMs: 0,
    botDouble: false,
  });

  const nextSeed = () => {
    seedCounterRef.current += 7919;
    return seedCounterRef.current;
  };

  const getGeometry = () => {
    const canvas = canvasRef.current;
    const W = canvas?.width || 1280;
    const H = canvas?.height || 240;
    const dbg = debugOffsetsRef.current;
    const rigSize = Math.min(H * 0.78, W * 0.16) * (dbg.scalePct / 100);
    const pOx = W * 0.065 + dbg.playerDx;
    const pOy = (H - rigSize) * 0.8 + dbg.playerDy;
    const bOx = W * 0.935 - rigSize + dbg.oppDx;
    const bOy = (H - rigSize) * 0.8 + dbg.oppDy;
    const gateX = W * (OUTPUT_GATE_SPEC.centerX / 100);
    const gateY = H * (OUTPUT_GATE_SPEC.centerY / 100);
    const oppSpec = getOpponentRigSpec(propsRef.current.opponentKind);
    const pMuzzleX = pOx + (HERO_MAGE_RIG_SPEC.sockets.muzzle.x / 100) * rigSize;
    const pMuzzleY = pOy + (HERO_MAGE_RIG_SPEC.sockets.muzzle.y / 100) * rigSize;
    const bMuzzleX = bOx + (oppSpec.sockets.muzzle.x / 100) * rigSize;
    const bMuzzleY = bOy + (oppSpec.sockets.muzzle.y / 100) * rigSize;
    return { W, H, rigSize, pOx, pOy, bOx, bOy, gateX, gateY, pMuzzleX, pMuzzleY, bMuzzleX, bMuzzleY };
  };

  useImperativeHandle(ref, () => ({
    setPoses(playerPose, botPose) {
      const nowSec = performance.now() / 1000;
      const prevPlayer = actRef.current.playerPose;
      actRef.current.setPose('player', playerPose, nowSec);
      actRef.current.setPose('bot', botPose, nowSec);
      if (prevPlayer === 'idle' && playerPose === 'focus' && !propsRef.current.reducedMotion) {
        blinkRef.current.playerUntilMs = performance.now() + BLINK_SPEC.durationMs;
      }
    },

    triggerBlinkNow() {
      if (propsRef.current.reducedMotion) return;
      blinkRef.current.playerUntilMs = performance.now() + BLINK_SPEC.durationMs;
    },

    startRace(cfg) {
      const nowSec = performance.now() / 1000;
      actRef.current.setPose('player', 'focus', nowSec);
      actRef.current.setPose('bot', 'focus', nowSec);

      if (propsRef.current.reducedMotion) {
        activeRaceRef.current = null;
        cfg.onComplete();
        return;
      }

      const pSteps = Math.max(1, cfg.playerSteps);
      const bSteps = Math.max(1, cfg.botSteps);
      const maxSteps = Math.max(pSteps, bSteps);
      const duration = 2.15;

      let playerFinishT = Math.max(0.42, (pSteps / maxSteps) * 0.92);
      let botFinishT = Math.max(0.42, (bSteps / maxSteps) * 0.92);

      if (cfg.winner === 'player' && playerFinishT >= botFinishT) {
        playerFinishT = Math.max(0.35, botFinishT - 0.08);
      } else if (cfg.winner === 'bot' && botFinishT >= playerFinishT) {
        botFinishT = Math.max(0.35, playerFinishT - 0.08);
      } else if (cfg.winner === 'crash') {
        playerFinishT = 0.62;
        botFinishT = 0.85;
      }

      activeRaceRef.current = {
        cfg,
        elapsed: 0,
        duration,
        playerFinishT,
        botFinishT,
        lastLeader: 'none',
        done: false,
      };
    },

    triggerNearMissFx() {
      const nowSec = performance.now() / 1000;
      actRef.current.setPose('player', 'nearmiss', nowSec);
      actRef.current.triggerImpact('player', 4, 0.04);
      if (propsRef.current.reducedMotion) return;
      const g = getGeometry();
      vfxListRef.current.push(
        new HitBurstVfx(g.pOx + g.rigSize * 0.5, g.pOy + g.rigSize * 0.54, VFX_PALETTES.AMBER, nextSeed(), 14, 58)
      );
    },

    triggerTargetHitFx({ isLuckUpset, comboUp, isBoss }) {
      const nowSec = performance.now() / 1000;
      actRef.current.setPose('player', 'strike', nowSec);
      actRef.current.setPose('bot', 'slow', nowSec);
      if (propsRef.current.reducedMotion) return;
      const g = getGeometry();

      const kind: TrajectoryKind = isLuckUpset ? 'parabolic' : comboUp ? 'homing' : isBoss ? 'beam' : 'linear';
      const palette = isLuckUpset ? VFX_PALETTES.EMERALD : VFX_PALETTES.CYAN;

      vfxListRef.current.push(
        new HitBurstVfx(g.gateX, g.gateY, VFX_PALETTES.AMBER, nextSeed(), 22, 74),
        new SkillProjectileVfx({
          kind,
          sx: g.pMuzzleX,
          sy: g.pMuzzleY,
          tx: g.bOx + g.rigSize * 0.48,
          ty: g.bOy + g.rigSize * 0.54,
          palette,
          boltImg: propsRef.current.assets.vfxPlayerBolt,
          duration: kind === 'beam' ? 0.45 : 0.42,
          curveSign: -1,
          onImpact: (ix, iy) => {
            actRef.current.triggerImpact('bot', isLuckUpset ? 9 : 6.5, 0.085);
            vfxListRef.current.push(new HitBurstVfx(ix, iy, palette, nextSeed(), 24, 82));
          },
        })
      );

      if (comboUp) {
        vfxListRef.current.push(new ComboHealVfx(g.pOx + g.rigSize * 0.5, g.pOy + g.rigSize * 0.5, nextSeed()));
      }
    },

    triggerValidSlowFx() {
      const nowSec = performance.now() / 1000;
      actRef.current.setPose('bot', 'strike', nowSec);
      actRef.current.setPose('player', 'slow', nowSec);
      if (propsRef.current.reducedMotion) return;
      const g = getGeometry();
      vfxListRef.current.push(
        new HitBurstVfx(g.gateX, g.gateY, VFX_PALETTES.SLOW_BLUE, nextSeed(), 14, 56),
        new SkillProjectileVfx({
          kind: 'linear',
          sx: g.bMuzzleX,
          sy: g.bMuzzleY,
          tx: g.pOx + g.rigSize * 0.52,
          ty: g.pOy + g.rigSize * 0.54,
          palette: VFX_PALETTES.SLOW_BLUE,
          boltImg: propsRef.current.assets.vfxBotBolt,
          duration: 0.42,
          onImpact: (ix, iy) => {
            actRef.current.triggerImpact('player', 3.5, 0.05);
            vfxListRef.current.push(new HitBurstVfx(ix, iy, VFX_PALETTES.SLOW_BLUE, nextSeed(), 14, 54));
          },
        })
      );
    },

    triggerCrashFx() {
      const nowSec = performance.now() / 1000;
      actRef.current.setPose('player', 'crash', nowSec);
      actRef.current.setPose('bot', 'strike', nowSec);
      if (propsRef.current.reducedMotion) return;
      const g = getGeometry();
      actRef.current.triggerImpact('player', 7.5, 0.09);
      vfxListRef.current.push(
        new CircuitCrashVfx(g.pOx + g.rigSize * 0.52, g.pOy + g.rigSize * 0.52, nextSeed()),
        new SkillProjectileVfx({
          kind: propsRef.current.botBossActive ? 'beam' : 'linear',
          sx: g.bMuzzleX,
          sy: g.bMuzzleY,
          tx: g.pOx + g.rigSize * 0.52,
          ty: g.pOy + g.rigSize * 0.54,
          palette: VFX_PALETTES.CORAL,
          boltImg: propsRef.current.assets.vfxBotBolt,
          duration: 0.44,
          onImpact: (ix, iy) => {
            vfxListRef.current.push(new HitBurstVfx(ix, iy, VFX_PALETTES.CORAL, nextSeed(), 20, 70));
          },
        })
      );
    },

    resetVisuals() {
      activeRaceRef.current = null;
      vfxListRef.current = [];
      actRef.current.resetAll();
      parallaxOffsetRef.current = 0;
    },
  }));

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(rect.width * dpr);
      canvas.height = Math.round(rect.height * dpr);
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    let rafId = 0;
    let lastNow = performance.now();

    const scheduleNextBlink = (now: number, isDouble: boolean) => {
      if (isDouble) return now + BLINK_SPEC.durationMs + BLINK_SPEC.doubleGapMs;
      return (
        now +
        BLINK_SPEC.minIntervalMs +
        Math.random() * (BLINK_SPEC.maxIntervalMs - BLINK_SPEC.minIntervalMs)
      );
    };

    const drawCharacterRig = (
      ctx: CanvasRenderingContext2D,
      spec: CharacterRigSpec,
      ox: number,
      oy: number,
      rigSize: number,
      nowSec: number,
      nowMs: number,
      showAura: boolean,
      showBossCrown: boolean,
      showShield: boolean,
      isTelegraph: boolean
    ) => {
      if (!Number.isFinite(ox) || !Number.isFinite(oy) || !Number.isFinite(rigSize) || rigSize <= 0) return;

      const { assets: loaded, reducedMotion: rm } = propsRef.current;
      const act = actRef.current;
      const palette = spec.id === 'player' ? VFX_PALETTES.CYAN : VFX_PALETTES.CORAL;
      const shadowX = ox + (spec.sockets.rootShadow.x / 100) * rigSize;
      const shadowY = oy + (spec.sockets.rootShadow.y / 100) * rigSize;

      const hoverLift = rm ? 0 : Math.sin((nowSec / spec.idlePeriod) * Math.PI * 2);
      const shadowScale = 1 - hoverLift * 0.08;
      const shadowAlpha = rm ? 0.35 : 0.46 - hoverLift * 0.08;

      ctx.save();
      ctx.fillStyle = `rgba(0, 0, 0, ${shadowAlpha.toFixed(2)})`;
      ctx.beginPath();
      ctx.ellipse(shadowX, shadowY, rigSize * 0.18 * shadowScale, rigSize * 0.036 * shadowScale, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      if (showAura && !rm) {
        drawAuraBackLayer(ctx, ox + rigSize * 0.5, oy + rigSize * 0.56, shadowY, rigSize, palette, nowSec);
      }

      if (isTelegraph && !rm) {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        const pulse = 0.5 + 0.5 * Math.sin(nowSec * 12);
        ctx.strokeStyle = VFX_PALETTES.CORAL.main;
        ctx.globalAlpha = 0.25 + pulse * 0.45;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(ox + rigSize * 0.5, oy + rigSize * 0.54, rigSize * (0.36 + pulse * 0.05), 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      const sortedParts = [...spec.parts].sort((a, b) => a.z - b.z);
      const isBlinking =
        !rm && (spec.id === 'player' ? nowMs < blinkRef.current.playerUntilMs : nowMs < blinkRef.current.botUntilMs);
      const hitFlash =
        !rm && (spec.id === 'player' ? act.playerHitFlashFrames > 0 : act.botHitFlashFrames > 0);

      for (const part of sortedParts) {
        if (part.bossOnly && !showBossCrown) continue;
        const img = part.assetKey ? loaded[part.assetKey] : undefined;
        if (!img && !part.graybox) continue;

        const tf = act.evaluatePartTransform(
          spec.id,
          part.id,
          spec.facing,
          spec.idlePeriod,
          part.lag,
          nowSec,
          rm
        );

        const drawW = (part.width / 100) * rigSize;
        const aspect = img ? img.height / Math.max(1, img.width) : part.graybox!.aspectRatio;
        const drawH = drawW * aspect;
        const scaleRatio = rigSize / 400;
        const px = ox + (part.left / 100) * rigSize + tf.x * scaleRatio;
        const py = oy + (part.top / 100) * rigSize + tf.y * scaleRatio;
        if (!Number.isFinite(px) || !Number.isFinite(py)) continue;

        const pivX = (part.pivotX / 100) * drawW;
        const pivY = (part.pivotY / 100) * drawH;

        ctx.save();
        ctx.translate(px, py);
        ctx.rotate(((part.rot + tf.rotate) * Math.PI) / 180);
        ctx.scale(tf.scaleX, tf.scaleY);

        if (hitFlash) {
          ctx.filter = 'brightness(2.2)';
        } else if (spec.id === 'player' && act.playerPose === 'crash') {
          ctx.filter = 'brightness(0.68) saturate(0.45)';
        } else if (
          isTelegraph &&
          (part.id.includes('head') || part.id.includes('helm') || part.id === 'pillar_trunk_core') &&
          !rm
        ) {
          ctx.filter = `brightness(${(1.15 + 0.35 * Math.sin(nowSec * 18)).toFixed(2)})`;
        }

        if (img) {
          ctx.drawImage(img, -pivX, -pivY, drawW, drawH);
        } else {
          drawGrayboxPart(ctx, part, drawW, drawH, pivX, pivY, spec.facing, isBlinking);
        }
        ctx.restore();
      }

      if (showAura && !rm) {
        drawAuraFrontLayer(ctx, ox + rigSize * 0.5, oy + rigSize * 0.56, rigSize, palette, nowSec);
      }
      if (showShield) {
        drawNearMissHexShield(
          ctx,
          ox + rigSize * 0.515,
          oy + rigSize * 0.56,
          rigSize,
          nowSec,
          rm,
          loaded.vfxHeroShield
        );
      }
    };

    const loop = (nowMs: number) => {
      rafId = requestAnimationFrame(loop);
      const dt = Math.min(0.05, Math.max(0, (nowMs - lastNow) / 1000));
      lastNow = nowMs;

      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const {
        assets: loaded,
        reducedMotion: rm,
        playerAuraActive: pAura,
        botBossActive: bBoss,
        nearMissShieldActive: shieldOn,
        telegraphActive: teleOn,
        gateHighlight: gHi,
      } = propsRef.current;

      if (!rm) {
        const b = blinkRef.current;
        if (nowMs >= b.nextPlayerMs) {
          b.playerUntilMs = nowMs + BLINK_SPEC.durationMs;
          const doDouble = !b.playerDouble && Math.random() < BLINK_SPEC.doubleChance;
          b.playerDouble = doDouble;
          b.nextPlayerMs = scheduleNextBlink(nowMs, doDouble);
        }
        if (nowMs >= b.nextBotMs) {
          b.botUntilMs = nowMs + BLINK_SPEC.durationMs;
          const doDouble = !b.botDouble && Math.random() < BLINK_SPEC.doubleChance;
          b.botDouble = doDouble;
          b.nextBotMs = scheduleNextBlink(nowMs, doDouble);
        }
      }

      const frozen = actRef.current.step(dt, rm);
      const nowSec = nowMs / 1000;

      if (!frozen) {
        for (let i = vfxListRef.current.length - 1; i >= 0; i--) {
          const inst = vfxListRef.current[i];
          inst.update(dt);
          if (inst.isDone()) {
            vfxListRef.current.splice(i, 1);
          }
        }
      }

      // Race playback update
      const race = activeRaceRef.current;
      let playerProgress = 0;
      let botProgress = 0;
      let targetParallax = 0;
      if (race && !race.done && !frozen) {
        race.elapsed += dt;
        const normT = Math.min(1, race.elapsed / race.duration);
        const easeStep = (u: number) => 1 - Math.pow(1 - Math.min(1, u), 1.35);
        playerProgress = easeStep(normT / race.playerFinishT);
        botProgress = easeStep(normT / race.botFinishT);

        if (race.cfg.winner === 'crash') {
          playerProgress = Math.min(0.72, playerProgress);
        }

        // Micro-Parallax shifts backdrop subtly opposite to the leading spell momentum
        targetParallax = (botProgress - playerProgress) * 18;

        const leader: 'player' | 'bot' = playerProgress >= botProgress ? 'player' : 'bot';
        if (race.lastLeader !== 'none' && leader !== race.lastLeader && normT > 0.12 && normT < 0.82) {
          race.cfg.onOvertake();
          const g = getGeometry();
          const sparkX =
            leader === 'player'
              ? g.pMuzzleX + (g.gateX - g.pMuzzleX) * playerProgress
              : g.bMuzzleX + (g.gateX - g.bMuzzleX) * botProgress;
          vfxListRef.current.push(
            new HitBurstVfx(
              sparkX,
              g.gateY,
              leader === 'player' ? VFX_PALETTES.CYAN : VFX_PALETTES.CORAL,
              nextSeed(),
              10,
              34
            )
          );
        }
        race.lastLeader = leader;

        const targetReached =
          (race.cfg.winner === 'player' && playerProgress >= 1) ||
          (race.cfg.winner === 'bot' && botProgress >= 1) ||
          (race.cfg.winner === 'crash' && botProgress >= 1) ||
          normT >= 1;

        if (targetReached) {
          race.done = true;
          activeRaceRef.current = null;
          race.cfg.onComplete();
        }
      }

      if (!rm) {
        parallaxOffsetRef.current += (targetParallax - parallaxOffsetRef.current) * Math.min(1, dt * 6);
      } else {
        parallaxOffsetRef.current = 0;
      }

      // ================================================================
      // RENDER PASS (Overscan 1.10x cover + Micro-Parallax + isFinite guards)
      // ================================================================
      const g = getGeometry();
      if (!Number.isFinite(g.W) || !Number.isFinite(g.H) || g.W <= 0 || g.H <= 0) return;

      ctx.save();
      ctx.clearRect(0, 0, g.W, g.H);
      const shakeX = Number.isFinite(actRef.current.shakeX) ? actRef.current.shakeX : 0;
      const shakeY = Number.isFinite(actRef.current.shakeY) ? actRef.current.shakeY : 0;

      // 1. Overscan Background WebP (1.10x cover so shake + micro-parallax never expose black edges)
      const bgKey = propsRef.current.bgAssetKey;
      const bg = loaded[bgKey] ?? loaded.towerChamberBg ?? loaded.shortquestArenaBg;
      if (bg && bg.width > 0 && bg.height > 0) {
        const overscan = 1.1;
        const targetW = g.W * overscan;
        const targetH = g.H * overscan;
        const bgAspect = bg.width / bg.height;
        const canAspect = targetW / targetH;
        let dw = targetW;
        let dh = targetH;
        if (canAspect > bgAspect) {
          dh = targetW / bgAspect;
        } else {
          dw = targetH * bgAspect;
        }
        const dx = (g.W - dw) / 2 + parallaxOffsetRef.current + shakeX * 0.45;
        const dy = (g.H - dh) / 2 + shakeY * 0.45;
        ctx.drawImage(bg, dx, dy, dw, dh);
        ctx.fillStyle = 'rgba(15, 23, 42, 0.20)';
        ctx.fillRect(0, 0, g.W, g.H);
      } else {
        ctx.fillStyle = '#141A29';
        ctx.fillRect(0, 0, g.W, g.H);
      }

      // Apply full camera shake to foreground arena entities
      ctx.translate(shakeX, shakeY);

      // 2. Ambient Sunlit Mana Motes (Ambient Budget: 24 desktop / 12 mobile, 0 shadowBlur, OFF under L05 reduced motion)
      if (!rm) {
        const cssW = canvas.clientWidth || g.W;
        const moteCount = cssW < 768 ? 12 : 24;
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        for (let i = 0; i < moteCount; i++) {
          const seed = (i + 1) * 1.6180339;
          const mx = ((seed * 317.3 + nowSec * (8 + (i % 5) * 3)) % g.W + g.W) % g.W;
          const my = ((seed * 191.7 - nowSec * (6 + (i % 4) * 2.5)) % g.H + g.H) % g.H;
          if (!Number.isFinite(mx) || !Number.isFinite(my)) continue;
          const r = 1.6 + (i % 3) * 0.9;
          const alpha = 0.16 + 0.22 * (0.5 + 0.5 * Math.sin(nowSec * 1.8 + seed * 4));
          ctx.globalAlpha = alpha;
          ctx.fillStyle = i % 3 === 0 ? '#A5F3FC' : '#FDE68A';
          ctx.beginPath();
          ctx.arc(mx, my, r, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // 3. VFX Back Layer
      for (const inst of vfxListRef.current) {
        inst.drawBack(ctx);
      }

      // 3. Central OUTPUT Gate
      const gateCore = loaded.outputGateCore;
      const gateBase = loaded.outputGateBase;
      const gateBaseW = Math.min(g.H * 0.68, g.W * (OUTPUT_GATE_SPEC.baseWidthPct / 100));
      const gateCoreW = gateBaseW * (OUTPUT_GATE_SPEC.coreWidthPct / OUTPUT_GATE_SPEC.baseWidthPct);

      if (gHi !== 'neutral') {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        const pal =
          gHi === 'player' ? VFX_PALETTES.CYAN : gHi === 'bot' ? VFX_PALETTES.CORAL : VFX_PALETTES.SLOW_BLUE;
        const gr = ctx.createRadialGradient(g.gateX, g.gateY, 4, g.gateX, g.gateY, gateBaseW * 0.72);
        gr.addColorStop(0, pal.main);
        gr.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.globalAlpha = 0.35;
        ctx.fillStyle = gr;
        ctx.beginPath();
        ctx.arc(g.gateX, g.gateY, gateBaseW * 0.72, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      if (gateCore) {
        const gh = gateCoreW * (gateCore.height / Math.max(1, gateCore.width));
        ctx.save();
        ctx.translate(g.gateX, g.gateY);
        if (!rm) ctx.rotate((nowSec * 0.42) % (Math.PI * 2));
        const pulse = rm ? 1 : 0.96 + 0.05 * Math.sin(nowSec * 3.2);
        ctx.scale(pulse, pulse);
        ctx.drawImage(gateCore, -gateCoreW / 2, -gh / 2, gateCoreW, gh);
        ctx.restore();
      }
      if (gateBase) {
        const bh = gateBaseW * (gateBase.height / Math.max(1, gateBase.width));
        ctx.drawImage(gateBase, g.gateX - gateBaseW / 2, g.gateY - bh / 2, gateBaseW, bh);
      }

      // 4. Active Racing Magic Beams
      if (race && !race.done) {
        const pHeadX = g.pMuzzleX + (g.gateX - gateBaseW * 0.35 - g.pMuzzleX) * playerProgress;
        const bHeadX = g.bMuzzleX + (g.gateX + gateBaseW * 0.35 - g.bMuzzleX) * botProgress;

        if (Number.isFinite(pHeadX) && Number.isFinite(bHeadX)) {
          drawRaceEnergyBeam(ctx, g.pMuzzleX, pHeadX, g.gateY, VFX_PALETTES.CYAN, loaded.vfxPlayerBolt, 1);
          drawRaceEnergyBeam(ctx, g.bMuzzleX, bHeadX, g.gateY, VFX_PALETTES.CORAL, loaded.vfxBotBolt, -1);

          const pCurStep = Math.max(1, Math.round(race.cfg.playerSteps * playerProgress));
          const bCurStep = Math.max(1, Math.round(race.cfg.botSteps * botProgress));
          ctx.save();
          ctx.font = '700 12px "JetBrains Mono", monospace';
          ctx.textAlign = 'center';
          ctx.fillStyle = '#A5F3FC';
          ctx.fillText(`${pCurStep}`, pHeadX, g.gateY - 22);
          ctx.fillStyle = '#FECDD3';
          ctx.fillText(`${bCurStep}`, bHeadX, g.gateY - 22);
          ctx.restore();
        }
      }

      // 5. Slot-Cutout Rigs (Fantasy Mage Left + Pillar / Boss T13 / Rival Mage Right)
      const oppSpec = getOpponentRigSpec(propsRef.current.opponentKind);
      drawCharacterRig(ctx, HERO_MAGE_RIG_SPEC, g.pOx, g.pOy, g.rigSize, nowSec, nowMs, pAura, false, shieldOn, false);
      drawCharacterRig(
        ctx,
        oppSpec,
        g.bOx,
        g.bOy,
        g.rigSize,
        nowSec,
        nowMs,
        propsRef.current.opponentKind === 'training_pillar' ? false : bBoss,
        bBoss,
        false,
        teleOn
      );

      // 6. VFX Front Layer
      for (const inst of vfxListRef.current) {
        inst.drawFront(ctx);
      }

      ctx.restore();
    };

    rafId = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, []);

  return (
    <div className="relative h-full w-full">
      <canvas
        ref={canvasRef}
        className="block h-full w-full select-none"
        aria-label="Đấu trường Ma Pháp Code Combat"
      />
      {debugRigEnabled && (
        <div className="absolute bottom-2 left-2 z-40 flex max-w-[calc(100%-16px)] flex-wrap items-center gap-2 rounded-xl border-2 border-[#F7C95C] bg-[#141A29]/95 px-3 py-1.5 font-code text-[11px] text-[#FFF8E7] shadow-lg">
          <span className="font-bold text-[#F7C95C]">RIG TUNER</span>
          <label className="flex items-center gap-1">
            <span>P.X</span>
            <input
              type="range"
              min={-60}
              max={60}
              value={debugOffsets.playerDx}
              onChange={(e) => setDebugOffsets((d) => ({ ...d, playerDx: Number(e.target.value) }))}
              className="w-14"
            />
          </label>
          <label className="flex items-center gap-1">
            <span>P.Y</span>
            <input
              type="range"
              min={-40}
              max={40}
              value={debugOffsets.playerDy}
              onChange={(e) => setDebugOffsets((d) => ({ ...d, playerDy: Number(e.target.value) }))}
              className="w-14"
            />
          </label>
          <label className="flex items-center gap-1">
            <span>O.X</span>
            <input
              type="range"
              min={-60}
              max={60}
              value={debugOffsets.oppDx}
              onChange={(e) => setDebugOffsets((d) => ({ ...d, oppDx: Number(e.target.value) }))}
              className="w-14"
            />
          </label>
          <label className="flex items-center gap-1">
            <span>Scale</span>
            <input
              type="range"
              min={75}
              max={130}
              value={debugOffsets.scalePct}
              onChange={(e) => setDebugOffsets((d) => ({ ...d, scalePct: Number(e.target.value) }))}
              className="w-14"
            />
          </label>
          <button
            type="button"
            onClick={() => {
              navigator.clipboard?.writeText(JSON.stringify(debugOffsets)).catch(() => {});
              setCopiedJson(true);
              window.setTimeout(() => setCopiedJson(false), 1500);
            }}
            className="cursor-pointer rounded bg-[#F4B942] px-2 py-0.5 font-bold text-[#2B1B10]"
          >
            {copiedJson ? 'Đã chép!' : 'Copy JSON'}
          </button>
        </div>
      )}
    </div>
  );
});
