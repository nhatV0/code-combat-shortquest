import { describe, expect, it } from 'vitest';
import { ROBOT_LEVELS } from '../../data/robot/robotLevels';
import { blocksSupported, blocksToPython, moveBlock, pythonToBlocks, removeBlock, structuralKinds } from './blocks';
import { runRobotLevel } from './robotSim';

const gridLevels = ROBOT_LEVELS.filter((l) => l.kind === 'grid');

describe('block coding', () => {
  it('supports blocks for every grid level except BFS', () => {
    const unsupported = gridLevels.filter((l) => !blocksSupported(l.solution)).map((l) => l.id);
    expect(unsupported).toEqual(['r5-2', 'r5-3']);
  });

  for (const level of gridLevels) {
    if (!blocksSupported(level.solution)) continue;
    it(`${level.id}: solution survives Python -> blocks -> Python and still wins`, () => {
      const blocks = pythonToBlocks(level.solution)!;
      const { code } = blocksToPython(blocks);
      expect(pythonToBlocks(code)).not.toBeNull();
      if (level.kind !== 'grid') return;
      const run = runRobotLevel(level, code);
      expect(run.status).toBe('WIN');
    });
    it(`${level.id}: starter code converts to blocks`, () => {
      expect(pythonToBlocks(level.starterCode)).not.toBeNull();
    });
  }

  it('rejects code outside the block subset', () => {
    expect(pythonToBlocks('x = 3\nmove()\n')).toBeNull();
    expect(pythonToBlocks('while x < 3:\n    move()\n')).toBeNull();
    expect(pythonToBlocks('attack(2)\n')).toBeNull();
  });

  it('writes pass for empty bodies and maps lines to blocks', () => {
    const blocks = pythonToBlocks('while not at_goal():\n    pass\n')!;
    const out = blocksToPython(blocks);
    expect(out.code).toBe('while not at_goal():\n    pass\n');
    expect(out.lineBlocks).toEqual([blocks[0].id, blocks[0].id]);
  });

  it('keeps elif chains and else', () => {
    const src = 'while not at_goal():\n    if right_is_clear():\n        turn_right()\n    elif front_is_clear():\n        move()\n    else:\n        turn_left()\n';
    expect(blocksToPython(pythonToBlocks(src)!).code).toBe(src);
  });

  it('moves and removes nested blocks', () => {
    const b = pythonToBlocks('for i in range(2):\n    move()\n    attack()\n')!;
    const loop = b[0] as Extract<(typeof b)[0], { kind: 'repeat' }>;
    const moved = moveBlock(b, loop.body[1].id, -1);
    expect(blocksToPython(moved).code).toBe('for i in range(2):\n    attack()\n    move()\n');
    expect(blocksToPython(removeBlock(moved, loop.body[0].id)).code).toBe('for i in range(2):\n    attack()\n');
  });

  it('lists structural kinds from the solution', () => {
    expect(structuralKinds('def a():\n    move()\nfor i in range(2):\n    a()\n')).toEqual(['repeat', 'def']);
  });
});
