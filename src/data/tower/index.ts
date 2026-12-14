import { STAGE1_FLOORS } from './stage1Syntax';
import { STAGE2_FLOORS } from './stage2Control';
import { STAGE3_FLOORS } from './stage3Sequences';
import { STAGE4_FLOORS } from './stage4Functions';
import type { TowerFloorSpec, TowerStageGroup } from './types';

export const TOWER_FLOORS: TowerFloorSpec[] = [
  ...STAGE1_FLOORS,
  ...STAGE2_FLOORS,
  ...STAGE3_FLOORS,
  ...STAGE4_FLOORS,
];

export const TOWER_STAGE_META: Record<
  TowerStageGroup,
  { label: string; subtitle: string; accent: string; floors: number[] }
> = {
  1: {
    label: 'Chặng 1 · Cú pháp & Dữ liệu',
    subtitle: 'Script Mode · Bài 16–18',
    accent: '#22D3EE',
    floors: [1, 2, 3],
  },
  2: {
    label: 'Chặng 2 · Điều khiển Luồng',
    subtitle: 'Bật Đua Steps · Bài 19–21',
    accent: '#FBBF24',
    floors: [4, 5, 6],
  },
  3: {
    label: 'Chặng 3 · Danh sách & Xâu',
    subtitle: 'Dữ liệu Dãy · Bài 22–25',
    accent: '#34D399',
    floors: [7, 8, 9, 10],
  },
  4: {
    label: 'Chặng 4 · Hàm def & Phạm vi',
    subtitle: 'Function Mode · Bài 26–28',
    accent: '#C084FC',
    floors: [11, 12, 13],
  },
};

export function getTowerFloor(floorNumber: number): TowerFloorSpec {
  const clamped = Math.max(1, Math.min(TOWER_FLOORS.length, floorNumber));
  return TOWER_FLOORS[clamped - 1];
}
