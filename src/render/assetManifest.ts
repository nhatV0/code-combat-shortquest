export const ASSET_BASE_URL = import.meta.env.BASE_URL || './';
export const ASSET_VERSION = '20261218u';

export const ASSETS = {
  // Fantasy Kingdom Login, City & Tower v3/v4 (16 runtime assets)
  fantasyLoginBg: 'fantasy/login_portal_bg.webp',
  fantasyCityBg: 'fantasy/city_map_bg.webp',
  buildingNoviceTower: 'fantasy/building_novice_tower.png',
  buildingShortQuestCitadel: 'fantasy/building_shortquest_citadel.png',
  fantasyPortalGlow: 'fantasy/vfx_portal_glow.png',
  fantasyCloud: 'fantasy/prop_floating_cloud.png',
  vfxDungeonPortalBlue: 'fantasy/vfx_dungeon_portal_blue.png',
  towerClimbMapBg: 'fantasy/tower_climb_map_bg.webp',
  towerChamberBg: 'fantasy/tower_chamber_bg.webp',
  relicRuneScroll: 'fantasy/relic_rune_scroll.png',
  relicCrystalGear: 'fantasy/relic_crystal_gear.png',
  relicPrismChest: 'fantasy/relic_prism_chest.png',
  relicCrownSigil: 'fantasy/relic_crown_sigil.png',
  iconStarFilled: 'fantasy/icon_star_filled.png',
  iconStarEmpty: 'fantasy/icon_star_empty.png',
  vfxHeroShield: 'vfx/vfx_hero_shield.png',

  // Tower v5.0.0: 3 Zone Backgrounds + 8 Puzzle Props & Rings + 8 Fantasy UI Frames (19 runtime assets)
  zone1VillageBg: 'fantasy/zone1_village_bg.webp',
  zone2BridgeBg: 'fantasy/zone2_bridge_bg.webp',
  zone3GateBg: 'fantasy/zone3_gate_bg.webp',
  propRuneTabletFrame: 'fantasy/prop_rune_tablet_frame.png',
  propRuneBlockTile: 'fantasy/prop_rune_block_tile.png',
  propQuestScroll: 'fantasy/prop_quest_scroll.png',
  propCompassRing: 'fantasy/prop_compass_ring.png',
  propCompassRingGreen: 'fantasy/prop_compass_ring_green.png',
  propCompassRingRed: 'fantasy/prop_compass_ring_red.png',
  propCompassGear: 'fantasy/prop_compass_gear.png',
  propCompassNeedle: 'fantasy/prop_compass_needle.png',
  uiBtnGold: 'fantasy/ui_btn_gold.png',
  uiBtnWood: 'fantasy/ui_btn_wood.png',
  uiHudPlaque: 'fantasy/ui_hud_plaque.png',
  uiVictoryBanner: 'fantasy/ui_victory_banner.png',
  uiBoxPillSm: 'fantasy/ui_box_pill_sm.png',
  uiBoxWideBar: 'fantasy/ui_box_wide_bar.png',
  uiPanelSquareCard: 'fantasy/ui_panel_square_card.png',
  uiPanelModalLg: 'fantasy/ui_panel_modal_lg.png',

  // Tower v6.0.0: 3 New Fantasy UI Buttons + 4-Layer Training Pillar Rig (7 runtime assets)
  uiBtnHintQuestion: 'fantasy/ui_btn_hint_question.png',
  uiTabStageActive: 'fantasy/ui_tab_stage_active.png',
  uiTabStageIdle: 'fantasy/ui_tab_stage_idle.png',
  pillarAuraBack: 'rigs/training_pillar/pillar_aura_back.png',
  pillarBase: 'rigs/training_pillar/pillar_base.png',
  pillarTrunkCore: 'rigs/training_pillar/pillar_trunk_core.png',
  pillarCrestTop: 'rigs/training_pillar/pillar_crest_top.png',

  // Tower v5.0.0: 26 Unique Material-Tiered Relic Icons (Village -> Bridge -> Gate -> Castle)
  relic16Mob: 'fantasy/relics/relic_16_mob.png',
  relic16Boss: 'fantasy/relics/relic_16_boss.png',
  relic17Mob: 'fantasy/relics/relic_17_mob.png',
  relic17Boss: 'fantasy/relics/relic_17_boss.png',
  relic18Mob: 'fantasy/relics/relic_18_mob.png',
  relic18Boss: 'fantasy/relics/relic_18_boss.png',
  relic19Mob: 'fantasy/relics/relic_19_mob.png',
  relic19Boss: 'fantasy/relics/relic_19_boss.png',
  relic20Mob: 'fantasy/relics/relic_20_mob.png',
  relic20Boss: 'fantasy/relics/relic_20_boss.png',
  relic21Mob: 'fantasy/relics/relic_21_mob.png',
  relic21Boss: 'fantasy/relics/relic_21_boss.png',
  relic22Mob: 'fantasy/relics/relic_22_mob.png',
  relic22Boss: 'fantasy/relics/relic_22_boss.png',
  relic23Mob: 'fantasy/relics/relic_23_mob.png',
  relic23Boss: 'fantasy/relics/relic_23_boss.png',
  relic24Mob: 'fantasy/relics/relic_24_mob.png',
  relic24Boss: 'fantasy/relics/relic_24_boss.png',
  relic25Mob: 'fantasy/relics/relic_25_mob.png',
  relic25Boss: 'fantasy/relics/relic_25_boss.png',
  relic26Mob: 'fantasy/relics/relic_26_mob.png',
  relic26Boss: 'fantasy/relics/relic_26_boss.png',
  relic27Mob: 'fantasy/relics/relic_27_mob.png',
  relic27Boss: 'fantasy/relics/relic_27_boss.png',
  relic28Mob: 'fantasy/relics/relic_28_mob.png',
  relic28Boss: 'fantasy/relics/relic_28_boss.png',

  // Tower & ShortQuest v7.0: Pure Fantasy Arena Backdrop + Mage Rigs
  shortquestArenaBg: 'fantasy/shortquest_arena_bg.webp',
  heroMageBody: 'rigs/hero_mage/hero_mage_body.png',
  heroMageAvatar: 'rigs/hero_mage/hero_mage_avatar.png',
  rivalMageBody: 'rigs/shortquest_rival/rival_mage_body.png',

  // Robot Academy v8.0: Gemini (Nano Banana 3) sprites, background keyed & cut by scripts/process-robot-assets.py
  robotAcademyBg: 'robot/robot_academy_bg.webp',
  robotCarriageSide: 'robot/carriage_side.png',
  robotCarriageFront: 'robot/carriage_front.png',
  robotCarriageBack: 'robot/carriage_back.png',
  robotSlime: 'robot/monster_slime.png',
  robotGoblin: 'robot/monster_goblin.png',
  robotSkeleton: 'robot/monster_skeleton.png',
  robotBoulder: 'robot/obstacle_boulder.png',
  robotPillar: 'robot/obstacle_pillar.png',
  robotBush: 'robot/obstacle_bush.png',
  robotManaCrystal: 'robot/prop_mana_crystal.png',
  robotPortalGate: 'robot/prop_portal_gate.png',
  robotTileCobble: 'robot/tile_cobble.png',
  robotCrystalEye: 'robot/icon_crystal_eye.png',
  robotCompass: 'robot/icon_compass.png',
  robotReins: 'robot/icon_reins.png',
  robotMazeScroll: 'robot/icon_maze_scroll.png',
  robotCarriageProfile: 'robot/carriage_profile.png',
  robotBlockGold: 'robot/block_gold.png',
  robotBlockRed: 'robot/block_red.png',
  robotBlockBlue: 'robot/block_blue.png',
  robotBlockGreen: 'robot/block_green.png',
  robotBlockPurple: 'robot/block_purple.png',
  robotBtnBlue: 'robot/btn_round_blue.png',
  robotBtnGreen: 'robot/btn_round_green.png',
  robotBtnRed: 'robot/btn_round_red.png',
  robotBtnPurple: 'robot/btn_round_purple.png',
  robotTabActive: 'robot/tab_active.png',
  robotTabIdle: 'robot/tab_idle.png',

  // Shared Gate, VFX & UI Icons
  outputGateBase: 'props/output_gate_base.png',
  outputGateCore: 'props/output_gate_core.png',
  vfxPlayerBolt: 'vfx/vfx_player_bolt.png',
  vfxBotBolt: 'vfx/vfx_bot_bolt.png',
  iconDice: 'ui/icon_dice.png',
  iconShield: 'ui/icon_shield.png',
  iconCombo: 'ui/icon_combo.png',
  iconHint: 'ui/icon_hint.png',
  iconHp: 'ui/icon_hp.png',
  iconTower: 'ui/icon_tower.png',
  iconBoss: 'ui/icon_boss.png',
  iconTrophy: 'ui/icon_trophy.png',
} as const;

export type AssetKey = keyof typeof ASSETS;
export type LoadedAssetMap = Partial<Record<AssetKey, HTMLImageElement>>;

export function assetUrl(key: AssetKey): string {
  const base = ASSET_BASE_URL.endsWith('/') ? ASSET_BASE_URL : `${ASSET_BASE_URL}/`;
  return `${base}assets/${ASSETS[key]}?v=${ASSET_VERSION}`;
}

export interface PreloadResult {
  images: LoadedAssetMap;
  failed: AssetKey[];
}

export async function preloadGameAssets(
  onProgress?: (loaded: number, total: number) => void
): Promise<PreloadResult> {
  const keys = Object.keys(ASSETS) as AssetKey[];
  const total = keys.length;
  let completed = 0;
  const images: LoadedAssetMap = {};
  const failed: AssetKey[] = [];

  await Promise.all(
    keys.map(
      (key) =>
        new Promise<void>((resolve) => {
          const img = new Image();
          img.decoding = 'async';
          img.onload = () => {
            images[key] = img;
            completed++;
            onProgress?.(completed, total);
            resolve();
          };
          img.onerror = () => {
            failed.push(key);
            completed++;
            onProgress?.(completed, total);
            resolve();
          };
          img.src = assetUrl(key);
        })
    )
  );

  return { images, failed };
}
