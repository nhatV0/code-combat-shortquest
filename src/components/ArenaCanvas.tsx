import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';
import type { AssetKey, LoadedAssetMap } from '../assets/assetManifest';
import {
  BLINK_SPEC,
  BOT_RIG_SPEC,
  OUTPUT_GATE_SPEC,
  PLAYER_RIG_SPEC,
  TRAINING_PILLAR_RIG_SPEC,
  type CharacterRigSpec,
} from '../game/rigConfig';
import { ActRunner, type RigPose } from '../vfx/actRunner';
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
} from '../vfx/vfxEngine';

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
  triggerLabPulseFx: (tone: 'ok' | 'err') => void;
  triggerQuizShotFx: (correct: boolean) => void;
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
  opponentKind?: 'bot' | 'training_pillar';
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

export const ArenaCanvas = forwardRef<ArenaCanvasHandle, ArenaCanvasProps>(function ArenaCanvas(
  {
    assets,
    reducedMotion,
    playerAuraActive,
    botBossActive,
    nearMissShieldActive,
    telegraphActive,
    gateHighlight,
    bgAssetKey = 'arenaStripBg',
    opponentKind = 'bot',
  },
  ref
) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const actRef = useRef<ActRunner>(new ActRunner());
  const vfxListRef = useRef<VfxInstance[]>([]);
  const activeRaceRef = useRef<ActiveRace | null>(null);
  const seedCounterRef = useRef(101);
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
    const rigSize = Math.min(H * 0.9, W * 0.165);
    const pOx = W * 0.045;
    const pOy = (H - rigSize) * 0.52;
    const bOx = W * 0.955 - rigSize;
    const bOy = (H - rigSize) * 0.52;
    const gateX = W * (OUTPUT_GATE_SPEC.centerX / 100);
    const gateY = H * (OUTPUT_GATE_SPEC.centerY / 100);
    const oppSpec =
      propsRef.current.opponentKind === 'training_pillar' ? TRAINING_PILLAR_RIG_SPEC : BOT_RIG_SPEC;
    const pMuzzleX = pOx + (PLAYER_RIG_SPEC.sockets.muzzle.x / 100) * rigSize;
    const pMuzzleY = pOy + (PLAYER_RIG_SPEC.sockets.muzzle.y / 100) * rigSize;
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
      // Natural blink on idle -> focus transition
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
        // Under prefers-reduced-motion: finish cleanly without rapid playback jitter
        activeRaceRef.current = null;
        cfg.onComplete();
        return;
      }

      // Compute dramatic 2.0-2.6s proportional race timing driven strictly by real Operation Steps!
      const pSteps = Math.max(1, cfg.playerSteps);
      const bSteps = Math.max(1, cfg.botSteps);
      const maxSteps = Math.max(pSteps, bSteps);
      const duration = 2.15;

      let playerFinishT = Math.max(0.42, (pSteps / maxSteps) * 0.92);
      let botFinishT = Math.max(0.42, (bSteps / maxSteps) * 0.92);

      // Ensure clear photo-finish gap matching actual winner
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

      // Choose distinct trajectory per event!
      const kind: TrajectoryKind = isLuckUpset ? 'parabolic' : comboUp ? 'homing' : isBoss ? 'beam' : 'linear';
      const palette = isLuckUpset ? VFX_PALETTES.EMERALD : VFX_PALETTES.CYAN;

      vfxListRef.current.push(
        new HitBurstVfx(g.gateX, g.gateY, VFX_PALETTES.CYAN, nextSeed(), 22, 74),
        new SkillProjectileVfx({
          kind,
          sx: g.pMuzzleX,
          sy: g.pMuzzleY,
          tx: g.bOx + g.rigSize * 0.48,
          ty: g.bOy + g.rigSize * 0.56,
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
      // Calm blue pulse at gate + gentle coral counter bolt (not harsh crash)
      vfxListRef.current.push(
        new HitBurstVfx(g.gateX, g.gateY, VFX_PALETTES.SLOW_BLUE, nextSeed(), 14, 56),
        new SkillProjectileVfx({
          kind: 'linear',
          sx: g.bMuzzleX,
          sy: g.bMuzzleY,
          tx: g.pOx + g.rigSize * 0.52,
          ty: g.pOy + g.rigSize * 0.56,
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
          ty: g.pOy + g.rigSize * 0.56,
          palette: VFX_PALETTES.CORAL,
          boltImg: propsRef.current.assets.vfxBotBolt,
          duration: 0.44,
          onImpact: (ix, iy) => {
            vfxListRef.current.push(new HitBurstVfx(ix, iy, VFX_PALETTES.CORAL, nextSeed(), 20, 70));
          },
        })
      );
    },

    triggerLabPulseFx(tone) {
      const nowSec = performance.now() / 1000;
      actRef.current.setPose('player', tone === 'ok' ? 'focus' : 'nearmiss', nowSec);
      if (propsRef.current.reducedMotion) return;
      const g = getGeometry();
      if (tone === 'ok') {
        vfxListRef.current.push(
          new SkillProjectileVfx({
            kind: 'homing',
            sx: g.pMuzzleX,
            sy: g.pMuzzleY,
            tx: g.gateX,
            ty: g.gateY,
            palette: VFX_PALETTES.EMERALD,
            boltImg: propsRef.current.assets.vfxPlayerBolt,
            duration: 0.36,
            curveSign: -1,
            onImpact: (ix, iy) => {
              vfxListRef.current.push(new HitBurstVfx(ix, iy, VFX_PALETTES.EMERALD, nextSeed(), 14, 58));
            },
          })
        );
      } else {
        actRef.current.triggerImpact('player', 3, 0.03);
        vfxListRef.current.push(
          new HitBurstVfx(g.pOx + g.rigSize * 0.5, g.pOy + g.rigSize * 0.54, VFX_PALETTES.AMBER, nextSeed(), 12, 52)
        );
      }
    },

    triggerQuizShotFx(correct) {
      const nowSec = performance.now() / 1000;
      if (correct) {
        actRef.current.setPose('player', 'strike', nowSec);
        actRef.current.setPose('bot', 'slow', nowSec);
        if (propsRef.current.reducedMotion) return;
        const g = getGeometry();
        vfxListRef.current.push(
          new SkillProjectileVfx({
            kind: 'linear',
            sx: g.pMuzzleX,
            sy: g.pMuzzleY,
            tx: g.bOx + g.rigSize * 0.48,
            ty: g.bOy + g.rigSize * 0.56,
            palette: VFX_PALETTES.CYAN,
            boltImg: propsRef.current.assets.vfxPlayerBolt,
            duration: 0.36,
            onImpact: (ix, iy) => {
              actRef.current.triggerImpact('bot', 5, 0.06);
              vfxListRef.current.push(new HitBurstVfx(ix, iy, VFX_PALETTES.CYAN, nextSeed(), 18, 66));
            },
          })
        );
      } else {
        actRef.current.setPose('bot', 'strike', nowSec);
        actRef.current.setPose('player', 'slow', nowSec);
        if (propsRef.current.reducedMotion) return;
        const g = getGeometry();
        vfxListRef.current.push(
          new SkillProjectileVfx({
            kind: 'linear',
            sx: g.bMuzzleX,
            sy: g.bMuzzleY,
            tx: g.pOx + g.rigSize * 0.52,
            ty: g.pOy + g.rigSize * 0.56,
            palette: VFX_PALETTES.CORAL,
            boltImg: propsRef.current.assets.vfxBotBolt,
            duration: 0.36,
            onImpact: (ix, iy) => {
              actRef.current.triggerImpact('player', 4, 0.05);
              vfxListRef.current.push(new HitBurstVfx(ix, iy, VFX_PALETTES.CORAL, nextSeed(), 14, 54));
            },
          })
        );
      }
    },

    resetVisuals() {
      activeRaceRef.current = null;
      vfxListRef.current = [];
      actRef.current.resetAll();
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
      const { assets: loaded, reducedMotion: rm } = propsRef.current;
      const act = actRef.current;
      const palette = spec.id === 'player' ? VFX_PALETTES.CYAN : VFX_PALETTES.CORAL;
      const shadowX = ox + (spec.sockets.rootShadow.x / 100) * rigSize;
      const shadowY = oy + (spec.sockets.rootShadow.y / 100) * rigSize;

      // Ground shadow (inverse phase to hover lift; disabled under L05 reduced motion)
      const hoverLift = rm ? 0 : Math.sin((nowSec / spec.idlePeriod) * Math.PI * 2);
      const shadowScale = 1 - hoverLift * 0.08;
      const shadowAlpha = rm ? 0.35 : 0.46 - hoverLift * 0.08;

      ctx.save();
      ctx.fillStyle = `rgba(0, 0, 0, ${shadowAlpha.toFixed(2)})`;
      ctx.beginPath();
      ctx.ellipse(shadowX, shadowY, rigSize * 0.16 * shadowScale, rigSize * 0.032 * shadowScale, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // 1. FX-BACK Aura (disabled when L05 reduced motion is active)
      if (showAura && !rm) {
        drawAuraBackLayer(ctx, ox + rigSize * 0.5, oy + rigSize * 0.56, shadowY, rigSize, palette, nowSec);
      }

      // Telegraph warning ring behind Bot when <= 15s left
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

      // 2. Modular Rig Parts sorted strictly by step-game-3 z-index
      const sortedParts = [...spec.parts].sort((a, b) => a.z - b.z);
      const isBlinking =
        !rm && (spec.id === 'player' ? nowMs < blinkRef.current.playerUntilMs : nowMs < blinkRef.current.botUntilMs);
      const hitFlash =
        !rm && (spec.id === 'player' ? act.playerHitFlashFrames > 0 : act.botHitFlashFrames > 0);

      for (const part of sortedParts) {
        if (part.bossOnly && !showBossCrown) continue;
        const img = loaded[part.assetKey];
        if (!img) continue;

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
        const drawH = drawW * (img.height / img.width);
        const scaleRatio = rigSize / 400;
        const px = ox + (part.left / 100) * rigSize + tf.x * scaleRatio;
        const py = oy + (part.top / 100) * rigSize + tf.y * scaleRatio;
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
          (part.id === 'optic_head' || part.id === 'pillar_trunk_core') &&
          !rm
        ) {
          ctx.filter = `brightness(${(1.15 + 0.35 * Math.sin(nowSec * 18)).toFixed(2)})`;
        }

        ctx.drawImage(img, -pivX, -pivY, drawW, drawH);

        // Visor blink shutter
        if (isBlinking && (part.id === 'visor_head' || part.id === 'optic_head')) {
          ctx.filter = 'none';
          ctx.fillStyle = 'rgba(11, 15, 23, 0.88)';
          ctx.beginPath();
          if (part.id === 'visor_head') {
            ctx.roundRect(-pivX + drawW * 0.44, -pivY + drawH * 0.45, drawW * 0.44, drawH * 0.15, 5);
          } else {
            ctx.roundRect(-pivX + drawW * 0.12, -pivY + drawH * 0.44, drawW * 0.44, drawH * 0.14, 5);
          }
          ctx.fill();
        }
        ctx.restore();
      }

      // 3. FX-FRONT Aura & Shield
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
      const dt = Math.min(0.05, (nowMs - lastNow) / 1000);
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

      // Natural randomized blink timers (L05: completely halted under reduced motion)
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

      // Update VFX instances & prune finished ones
      if (!frozen) {
        for (let i = vfxListRef.current.length - 1; i >= 0; i--) {
          const inst = vfxListRef.current[i];
          inst.update(dt);
          if (inst.isDone()) {
            vfxListRef.current.splice(i, 1);
          }
        }
      }

      // Update Step-by-Step Race Playback
      const race = activeRaceRef.current;
      let playerProgress = 0;
      let botProgress = 0;
      if (race && !race.done && !frozen) {
        race.elapsed += dt;
        const normT = Math.min(1, race.elapsed / race.duration);

        // Smooth nonlinear step curve from tracePoints so algorithms feel distinctly paced
        const easeStep = (u: number) => 1 - Math.pow(1 - Math.min(1, u), 1.35);
        playerProgress = easeStep(normT / race.playerFinishT);
        botProgress = easeStep(normT / race.botFinishT);

        // If player crashed/wrong output on test, halt player bolt mid-track at 72% with sparks!
        if (race.cfg.winner === 'crash') {
          playerProgress = Math.min(0.72, playerProgress);
        }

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

      // ================================================================
      // RENDER PASS
      // ================================================================
      const g = getGeometry();
      ctx.save();
      ctx.clearRect(0, 0, g.W, g.H);
      ctx.translate(actRef.current.shakeX, actRef.current.shakeY);

      // 1. Clean Background WebP (cover-fit centered)
      const bgKey = propsRef.current.bgAssetKey;
      const bg = loaded[bgKey] ?? loaded.arenaStripBg;
      if (bg) {
        const bgAspect = bg.width / bg.height;
        const canAspect = g.W / g.H;
        let dw = g.W;
        let dh = g.H;
        let dx = 0;
        let dy = 0;
        if (canAspect > bgAspect) {
          dh = g.W / bgAspect;
          dy = (g.H - dh) / 2;
        } else {
          dw = g.H * bgAspect;
          dx = (g.W - dw) / 2;
        }
        ctx.drawImage(bg, dx, dy, dw, dh);
        if (bgKey !== 'arenaStripBg') {
          ctx.fillStyle = 'rgba(15, 23, 42, 0.18)';
          ctx.fillRect(0, 0, g.W, g.H);
        }
      } else {
        ctx.fillStyle = '#0B0F17';
        ctx.fillRect(0, 0, g.W, g.H);
      }

      // 2. VFX Back Layer
      for (const inst of vfxListRef.current) {
        inst.drawBack(ctx);
      }

      // 3. Central OUTPUT Gate (Core z:10 + Base Ring z:12)
      const gateCore = loaded.outputGateCore;
      const gateBase = loaded.outputGateBase;
      const gateBaseW = Math.min(g.H * 0.68, g.W * (OUTPUT_GATE_SPEC.baseWidthPct / 100));
      const gateCoreW = gateBaseW * (OUTPUT_GATE_SPEC.coreWidthPct / OUTPUT_GATE_SPEC.baseWidthPct);

      // Subtle gate glow tint matching outcome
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
        const gh = gateCoreW * (gateCore.height / gateCore.width);
        ctx.save();
        ctx.translate(g.gateX, g.gateY);
        if (!rm) ctx.rotate((nowSec * 0.42) % (Math.PI * 2));
        const pulse = rm ? 1 : 0.96 + 0.05 * Math.sin(nowSec * 3.2);
        ctx.scale(pulse, pulse);
        ctx.drawImage(gateCore, -gateCoreW / 2, -gh / 2, gateCoreW, gh);
        ctx.restore();
      }
      if (gateBase) {
        const bh = gateBaseW * (gateBase.height / gateBase.width);
        ctx.drawImage(gateBase, g.gateX - gateBaseW / 2, g.gateY - bh / 2, gateBaseW, bh);
      }

      // 4. Active Racing Data Streams (onStepProgress)
      if (race && !race.done) {
        const pHeadX = g.pMuzzleX + (g.gateX - gateBaseW * 0.35 - g.pMuzzleX) * playerProgress;
        const bHeadX = g.bMuzzleX + (g.gateX + gateBaseW * 0.35 - g.bMuzzleX) * botProgress;

        drawRaceEnergyBeam(ctx, g.pMuzzleX, pHeadX, g.gateY, VFX_PALETTES.CYAN, loaded.vfxPlayerBolt, 1);
        drawRaceEnergyBeam(ctx, g.bMuzzleX, bHeadX, g.gateY, VFX_PALETTES.CORAL, loaded.vfxBotBolt, -1);

        // Minimal live step counters floating subtly beside racing bolts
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

      // 5. Modular 2D PNG Rigs (Player Left + Training Pillar / Bot Right)
      const oppSpec =
        propsRef.current.opponentKind === 'training_pillar' ? TRAINING_PILLAR_RIG_SPEC : BOT_RIG_SPEC;
      drawCharacterRig(ctx, PLAYER_RIG_SPEC, g.pOx, g.pOy, g.rigSize, nowSec, nowMs, pAura, false, shieldOn, false);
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
    <canvas
      ref={canvasRef}
      className="block h-full w-full select-none"
      aria-label="Đấu trường đua thuật toán ShortQuest"
    />
  );
});
