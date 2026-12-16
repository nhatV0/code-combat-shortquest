import type { AssetKey } from '../assets/assetManifest';

export interface RigPartSpec {
  id: string;
  assetKey: AssetKey;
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

// Exact locked coordinates approved in step-game-3 (rig_tuner_demo.html)
export const PLAYER_RIG_SPEC: CharacterRigSpec = {
  id: 'player',
  accent: '#22D3EE',
  facing: 1,
  idlePeriod: 2.1,
  sockets: {
    rootShadow: { x: 51.5, y: 89.0 },
    neck: { x: 52.5, y: 45.0 },
    shoulderNear: { x: 39.5, y: 57.5 },
    shoulderFar: { x: 63.5, y: 57.5 },
    muzzle: { x: 78.0, y: 60.0 },
  },
  parts: [
    { id: 'aura_ring_back', assetKey: 'playerAuraRingBack', left: 50.0, top: 49.0, width: 50.0, pivotX: 50.0, pivotY: 50.0, z: 20, rot: 0, lag: 0.11 },
    { id: 'wing_fin_far', assetKey: 'playerWingFinFar', left: 63.5, top: 57.5, width: 31.0, pivotX: 18.0, pivotY: 26.0, z: 22, rot: 2, lag: 0.06 },
    { id: 'body_core', assetKey: 'playerBodyCore', left: 51.5, top: 62.5, width: 34.5, pivotX: 50.0, pivotY: 50.0, z: 24, rot: 0, lag: 0.0 },
    { id: 'wing_fin_near', assetKey: 'playerWingFinNear', left: 39.5, top: 57.5, width: 36.0, pivotX: 81.0, pivotY: 24.0, z: 26, rot: 0, lag: 0.04 },
    { id: 'collar_ring_front', assetKey: 'playerCollarRingFront', left: 51.5, top: 54.0, width: 49.5, pivotX: 50.0, pivotY: 50.0, z: 28, rot: 0, lag: 0.09 },
    { id: 'visor_head', assetKey: 'playerVisorHead', left: 52.5, top: 45.0, width: 37.5, pivotX: 50.0, pivotY: 84.0, z: 30, rot: 0, lag: 0.05 },
  ],
};

export const BOT_RIG_SPEC: CharacterRigSpec = {
  id: 'bot',
  accent: '#FB7185',
  facing: -1,
  idlePeriod: 2.8,
  sockets: {
    rootShadow: { x: 49.0, y: 89.0 },
    neck: { x: 47.5, y: 45.2 },
    shoulderNear: { x: 60.5, y: 57.5 },
    shoulderFar: { x: 36.0, y: 57.0 },
    muzzle: { x: 22.0, y: 60.0 },
  },
  parts: [
    { id: 'aura_ring_back', assetKey: 'botAuraRingBack', left: 49.5, top: 49.5, width: 50.5, pivotX: 50.0, pivotY: 50.0, z: 20, rot: -2, lag: 0.12 },
    { id: 'shield_fin_far', assetKey: 'botShieldFinFar', left: 36.0, top: 57.0, width: 32.0, pivotX: 82.0, pivotY: 24.0, z: 22, rot: -2, lag: 0.06 },
    { id: 'body_core', assetKey: 'botBodyCore', left: 49.0, top: 62.0, width: 35.5, pivotX: 50.0, pivotY: 50.0, z: 24, rot: 0, lag: 0.0 },
    { id: 'shield_fin_near', assetKey: 'botShieldFinNear', left: 60.5, top: 57.5, width: 36.0, pivotX: 18.0, pivotY: 24.0, z: 26, rot: 0, lag: 0.04 },
    { id: 'collar_guard_front', assetKey: 'botCollarGuardFront', left: 48.5, top: 54.0, width: 51.0, pivotX: 50.0, pivotY: 50.0, z: 28, rot: 0, lag: 0.09 },
    { id: 'optic_head', assetKey: 'botOpticHead', left: 47.5, top: 45.2, width: 36.5, pivotX: 50.0, pivotY: 84.0, z: 30, rot: 0, lag: 0.05 },
    { id: 'boss_crown_fx', assetKey: 'botBossCrownFx', left: 47.5, top: 18.5, width: 28.0, pivotX: 50.0, pivotY: 80.0, z: 32, rot: 0, lag: 0.13, bossOnly: true },
  ],
};

// Exact locked coordinates approved in step-game-3 (v6_rig_tuner_demo.html)
export const TRAINING_PILLAR_RIG_SPEC: CharacterRigSpec = {
  id: 'bot',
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
