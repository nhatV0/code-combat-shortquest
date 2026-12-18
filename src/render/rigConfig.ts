import type { AssetKey } from './assetManifest';

export interface GrayboxPartVisual {
  shape: 'capsule' | 'circle' | 'cape' | 'hat' | 'staff' | 'crown' | 'shield';
  aspectRatio: number; // height / width
  fill: string;
  stroke: string;
  accent?: string;
}

export interface RigPartSpec {
  id: string;
  assetKey?: AssetKey;
  graybox?: GrayboxPartVisual;
  left: number;
  top: number;
  width: number;
  pivotX: number;
  pivotY: number;
  z: number;
  rot: number;
  lag: number;
  bossOnly?: boolean;
}

export interface RigSockets {
  rootShadow: { x: number; y: number };
  neck: { x: number; y: number };
  shoulderNear: { x: number; y: number };
  shoulderFar: { x: number; y: number };
  muzzle: { x: number; y: number };
}

export interface CharacterRigSpec {
  id: 'player' | 'bot';
  label: string;
  accent: string;
  facing: 1 | -1;
  idlePeriod: number;
  sockets: RigSockets;
  parts: RigPartSpec[];
}

// Rule L04: Explicit zero-drift Reset Transform for idle/default state
export interface PartTransform {
  x: number;
  y: number;
  rotate: number;
  scale: number;
  scaleX: number;
  scaleY: number;
}

export const IDLE_RESET_TRANSFORM: Readonly<PartTransform> = Object.freeze({
  x: 0,
  y: 0,
  rotate: 0,
  scale: 1,
  scaleX: 1,
  scaleY: 1,
});

// =========================================================================
// v7.0 PURE FANTASY RIGS (Real RGBA PNGs + Slot-Cutout Layering)
// =========================================================================

/** Hero #1: Pháp Sư Cổ Ngữ (Real RGBA Fantasy Mage + Arcane Ground Rune Back Layer) */
export const HERO_MAGE_RIG_SPEC: CharacterRigSpec = {
  id: 'player',
  label: 'Pháp Sư',
  accent: '#38BDF8',
  facing: 1,
  idlePeriod: 2.2,
  sockets: {
    rootShadow: { x: 48.0, y: 92.5 },
    neck: { x: 46.0, y: 38.0 },
    shoulderNear: { x: 38.0, y: 52.0 },
    shoulderFar: { x: 56.0, y: 52.0 },
    muzzle: { x: 84.0, y: 30.0 },
  },
  parts: [
    {
      id: 'hero_aura_back',
      assetKey: 'pillarAuraBack',
      left: 48.0, top: 64.0, width: 64.0, pivotX: 50.0, pivotY: 50.0, z: 18, rot: 0, lag: 0.12,
    },
    {
      id: 'hero_torso_body',
      assetKey: 'heroMageBody',
      left: 52.0, top: 92.0, width: 68.0, pivotX: 48.0, pivotY: 96.0, z: 26, rot: 0, lag: 0.0,
    },
  ],
};

/** Floor 1–12 Training Pillar Rig (4 locked PNG layers) */
export const TRAINING_PILLAR_RIG_SPEC: CharacterRigSpec = {
  id: 'bot',
  label: 'Trụ Luyện',
  accent: '#38BDF8',
  facing: -1,
  idlePeriod: 2.8,
  sockets: {
    rootShadow: { x: 50.0, y: 94.0 },
    neck: { x: 49.5, y: 28.5 },
    shoulderNear: { x: 55.0, y: 45.0 },
    shoulderFar: { x: 42.0, y: 45.0 },
    muzzle: { x: 38.0, y: 49.0 },
  },
  parts: [
    { id: 'pillar_aura_back', assetKey: 'pillarAuraBack', left: 50.0, top: 55.2, width: 59.5, pivotX: 50.0, pivotY: 50.0, z: 20, rot: 0, lag: 0.12 },
    { id: 'pillar_base', assetKey: 'pillarBase', left: 50.0, top: 81.9, width: 38.1, pivotX: 50.0, pivotY: 85.0, z: 22, rot: 0, lag: 0.0 },
    { id: 'pillar_trunk_core', assetKey: 'pillarTrunkCore', left: 48.6, top: 74.7, width: 31.4, pivotX: 50.0, pivotY: 92.0, z: 26, rot: 0, lag: 0.0 },
    { id: 'pillar_crest_top', assetKey: 'pillarCrestTop', left: 49.5, top: 28.5, width: 21.9, pivotX: 50.0, pivotY: 85.0, z: 30, rot: 0, lag: 0.08 },
  ],
};

/** Floor 13 Final Boss: Đại Pháp Sư Hoàng Gia T13 (3-layer Slot-Cutout: Aura + Body + Royal Crown) */
export const BOSS_ARMOR_T13_RIG_SPEC: CharacterRigSpec = {
  id: 'bot',
  label: 'Boss T13',
  accent: '#F43F5E',
  facing: -1,
  idlePeriod: 2.7,
  sockets: {
    rootShadow: { x: 52.0, y: 93.0 },
    neck: { x: 54.0, y: 36.0 },
    shoulderNear: { x: 64.0, y: 50.0 },
    shoulderFar: { x: 40.0, y: 50.0 },
    muzzle: { x: 14.0, y: 34.0 },
  },
  parts: [
    {
      id: 'boss_aura_back',
      assetKey: 'pillarAuraBack',
      left: 52.0, top: 62.0, width: 72.0, pivotX: 50.0, pivotY: 50.0, z: 18, rot: 0, lag: 0.12,
    },
    {
      id: 'boss_armor_torso',
      assetKey: 'rivalMageBody',
      left: 50.0, top: 93.0, width: 84.0, pivotX: 52.0, pivotY: 96.0, z: 26, rot: 0, lag: 0.0,
    },
    {
      id: 'boss_crown_fx',
      assetKey: 'relicCrownSigil',
      left: 57.0, top: 13.0, width: 28.0, pivotX: 50.0, pivotY: 82.0, z: 32, rot: 5, lag: 0.11, bossOnly: true,
    },
  ],
};

/** ShortQuest 1v1 Opponent: Pháp Sư Đối Thủ Fantasy (Real RGBA + Boss Crown on Stage 5) */
export const SHORTQUEST_RIVAL_RIG_SPEC: CharacterRigSpec = {
  id: 'bot',
  label: 'Pháp Sư Địch',
  accent: '#C084FC',
  facing: -1,
  idlePeriod: 2.5,
  sockets: {
    rootShadow: { x: 52.0, y: 92.5 },
    neck: { x: 54.0, y: 38.0 },
    shoulderNear: { x: 62.0, y: 52.0 },
    shoulderFar: { x: 42.0, y: 52.0 },
    muzzle: { x: 14.0, y: 36.0 },
  },
  parts: [
    {
      id: 'rival_aura_back',
      assetKey: 'pillarAuraBack',
      left: 52.0, top: 64.0, width: 64.0, pivotX: 50.0, pivotY: 50.0, z: 18, rot: 0, lag: 0.12,
    },
    {
      id: 'rival_torso_body',
      assetKey: 'rivalMageBody',
      left: 50.0, top: 92.0, width: 80.0, pivotX: 52.0, pivotY: 96.0, z: 26, rot: 0, lag: 0.0,
    },
    {
      id: 'boss_crown_fx',
      assetKey: 'relicCrownSigil',
      left: 57.0, top: 14.0, width: 25.0, pivotX: 50.0, pivotY: 82.0, z: 32, rot: 5, lag: 0.11, bossOnly: true,
    },
  ],
};

export const OUTPUT_GATE_SPEC = {
  centerX: 50.0,
  centerY: 52.0,
  coreWidthPct: 9.2,
  baseWidthPct: 14.4,
};

export const BLINK_SPEC = {
  minIntervalMs: 2500,
  maxIntervalMs: 6000,
  doubleChance: 0.15,
  doubleGapMs: 250,
  durationMs: 140,
};
