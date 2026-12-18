import type { AssetKey } from '../render/assetManifest';

export interface HeroRegistryEntry {
  id: string;
  name: string;
  title: string;
  avatarAssetKey: AssetKey;
  rigId: 'fantasy_mage';
  unlocked: boolean;
}

/**
 * Hero Registry — Fantasy Mage #1 (Slot-Cutout).
 * Backward-compatible: legacy saved ID 'cyber-drone-01' seamlessly resolves to Hero #1.
 */
export const HERO_REGISTRY: readonly HeroRegistryEntry[] = [
  {
    id: 'fantasy-mage-01',
    name: 'Pháp Sư Cổ Ngữ',
    title: 'Học Đồ Vương Quốc #1',
    avatarAssetKey: 'heroMageAvatar',
    rigId: 'fantasy_mage',
    unlocked: true,
  },
] as const;

export const DEFAULT_HERO_ID = HERO_REGISTRY[0].id;

export function getHeroById(heroId: string | undefined): HeroRegistryEntry {
  if (!heroId || heroId === 'cyber-drone-01') return HERO_REGISTRY[0];
  return HERO_REGISTRY.find((h) => h.id === heroId) ?? HERO_REGISTRY[0];
}

export interface SceneCloudSpec {
  id: string;
  left: number; // % of 16:9 stage width
  top: number; // % of 16:9 stage height
  width: number; // % of 16:9 stage width
  z: number;
  variant: 'a' | 'b';
}

export interface CityBuildingSpec {
  id: 'novice_tower' | 'shortquest_citadel';
  targetMode: 'TOWER' | 'SHORTQUEST';
  title: string;
  subtitle: string;
  accentHex: string;
  badgeIconKey: AssetKey;
  assetKey: AssetKey;
  left: number; // % anchor X on 16:9 city stage
  top: number; // % anchor Y on 16:9 city stage
  width: number; // % width on 16:9 city stage
  pivotX: number; // % transform/anchor pivot X
  pivotY: number; // % transform/anchor pivot Y
  z: number;
  labelOffsetYPct: number; // % below anchor for Royal plaque badge
}

export interface CityDungeonSlotSpec {
  id: string;
  name: string;
  hint: string;
  left: number;
  top: number;
  width: number;
  scaleY: number;
  z: number;
  spinDir: 'cw' | 'ccw';
  /** When set, the portal is open and leads to this mode. */
  activeMode?: 'ROBOT';
}

/** Locked step-game-3 coordinates for LOGIN_GATE (16:9 stage) */
export const LOGIN_SCENE_SPEC = {
  clouds: [
    { id: 'login_cloud_left', left: 18.0, top: 12.0, width: 16.0, z: 10, variant: 'a' },
    { id: 'login_cloud_right', left: 80.5, top: 14.5, width: 14.0, z: 10, variant: 'b' },
  ] as readonly SceneCloudSpec[],
  portalGlow: {
    left: 50.0,
    top: 50.5,
    width: 25.0,
    z: 15,
  },
} as const;

/** Locked step-game-3 coordinates for CITY_LANDING clouds (16:9 stage) */
export const CITY_CLOUDS: readonly SceneCloudSpec[] = [
  { id: 'cloud_left', left: 14.5, top: 13.5, width: 16.0, z: 10, variant: 'a' },
  { id: 'cloud_right', left: 63.0, top: 10.5, width: 14.5, z: 10, variant: 'b' },
] as const;

/**
 * Locked step-game-3 coordinates for the 2 ACTIVE STATIC buildings on CITY_LANDING.
 * Strictly static stone landmarks: NO ground aura and NO idle floating/bobbing.
 */
export const CITY_BUILDINGS: readonly CityBuildingSpec[] = [
  {
    id: 'novice_tower',
    targetMode: 'TOWER',
    title: 'THÁP TÂN THỦ',
    subtitle: 'Chiến dịch 13 Tầng · Tin học 10',
    accentHex: '#135D96',
    badgeIconKey: 'iconTower',
    assetKey: 'buildingNoviceTower',
    left: 31.5,
    top: 75.0,
    width: 20.8,
    pivotX: 50,
    pivotY: 96,
    z: 20,
    labelOffsetYPct: 4.5,
  },
  {
    id: 'shortquest_citadel',
    targetMode: 'SHORTQUEST',
    title: 'ĐẤU TRƯỜNG SHORTQUEST',
    subtitle: 'Đua Thuật Toán 1v1 · 5 Ải',
    accentHex: '#B53024',
    badgeIconKey: 'iconBoss',
    assetKey: 'buildingShortQuestCitadel',
    left: 77.5,
    top: 71.0,
    width: 37.5,
    pivotX: 52,
    pivotY: 95,
    z: 20,
    labelOffsetYPct: 5.5,
  },
] as const;

/**
 * Locked step-game-3 coordinates for 5 Spinning Blue Dungeon Portals (unopened future towers/modes).
 */
export const CITY_DUNGEON_SLOTS: readonly CityDungeonSlotSpec[] = [
  {
    id: 'dungeon_1',
    name: 'Đảo Bay Tây Bắc',
    hint: 'Tháp chưa khai mở · Sắp ra mắt',
    left: 22.0,
    top: 22.5,
    width: 6.8,
    scaleY: 0.72,
    z: 16,
    spinDir: 'cw',
  },
  {
    id: 'dungeon_2',
    name: 'Học Viện Cỗ Xe Ma Thuật',
    hint: 'Lập trình robot · 21 màn · Đã mở',
    activeMode: 'ROBOT',
    left: 43.0,
    top: 41.5,
    width: 8.8,
    scaleY: 0.62,
    z: 16,
    spinDir: 'ccw',
  },
  {
    id: 'dungeon_3',
    name: 'Đảo Tinh Tú',
    hint: 'Khu Giải Đấu chưa khai mở · Sắp ra mắt',
    left: 65.5,
    top: 19.5,
    width: 8.0,
    scaleY: 0.72,
    z: 16,
    spinDir: 'cw',
  },
  {
    id: 'dungeon_4',
    name: 'Đỉnh Thác Viễn Chinh',
    hint: 'Pháo Đài chưa khai mở · Sắp ra mắt',
    left: 89.8,
    top: 17.5,
    width: 7.8,
    scaleY: 0.72,
    z: 16,
    spinDir: 'ccw',
  },
  {
    id: 'dungeon_5',
    name: 'Đồng Cỏ Nam-Đông',
    hint: 'Khu Thi Đấu chưa khai mở · Sắp ra mắt',
    left: 70.5,
    top: 83.5,
    width: 11.2,
    scaleY: 0.58,
    z: 22,
    spinDir: 'cw',
  },
] as const;
