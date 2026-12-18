import { describe, expect, it } from 'vitest';
import { ROBOT_LEVELS } from '../../data/robot/robotLevels';
import { runRobotLevel, runRobotWorld, shortestPathLength } from './robotSim';
import { runPidLab } from './pidSim';
import type { RobotGridLevel, RobotPidLevel } from './robotTypes';

const grid = ROBOT_LEVELS.filter((l): l is RobotGridLevel => l.kind === 'grid');
const pid = ROBOT_LEVELS.filter((l): l is RobotPidLevel => l.kind === 'pid');

describe('Robot Academy — grid levels', () => {
  it('has 17 grid levels and 4 PID labs with unique ids', () => {
    expect(grid).toHaveLength(17);
    expect(pid).toHaveLength(4);
    expect(new Set(ROBOT_LEVELS.map((l) => l.id)).size).toBe(ROBOT_LEVELS.length);
  });

  for (const level of grid) {
    it(`${level.id} reference solution wins on every world variant`, () => {
      const res = runRobotLevel(level, level.solution);
      expect(res.run.message).toBeTruthy();
      expect(res.status, `${level.id}: ${res.run.message}`).toBe('WIN');
      expect(res.worldsPassed).toBe(level.worlds.length);
      expect(res.stars).toBe(3);
    });

    it(`${level.id} starter code does not already win`, () => {
      expect(runRobotLevel(level, level.starterCode).status).not.toBe('WIN');
    });

    it(`${level.id} maps are rectangular with a valid start`, () => {
      for (const w of level.worlds) {
        const width = w.rows[0].length;
        for (const row of w.rows) expect(row.length).toBe(width);
        const [r, c] = w.start;
        expect('.-'.includes(w.rows[r][c]) || w.rows[r][c] === '*').toBe(true);
        if (level.win.reachGoal) expect(shortestPathLength(w, false)).not.toBeNull();
      }
    });
  }

  it('a hard-coded answer fails on another world variant', () => {
    const level = grid.find((l) => l.id === 'r3-1')!;
    const res = runRobotLevel(level, 'move(5)\n');
    expect(res.status).toBe('FAIL');
    expect(res.worldIndex).toBe(1);
  });

  it('crashing into a wall halts with FAIL and a crash frame', () => {
    const level = grid[0];
    const run = runRobotWorld(level.worlds[0], 'move(9)\n', level.win);
    expect(run.status).toBe('FAIL');
    expect(run.frames.at(-1)!.kind).toBe('crash');
    expect(run.message).toContain('cột đá');
  });

  it('walking into a monster tells the student to attack first', () => {
    const level = grid.find((l) => l.id === 'r1-3')!;
    const run = runRobotWorld(level.worlds[0], 'move(3)\n', level.win);
    expect(run.status).toBe('FAIL');
    expect(run.message).toContain('attack');
  });

  it('infinite loop runs out of mana instead of hanging', () => {
    const level = grid[0];
    const run = runRobotWorld(level.worlds[0], 'while True:\n    turn_left()\n', level.win);
    expect(run.status).toBe('FAIL');
    expect(run.message).toContain('mana');
  });

  it('syntax errors are reported with a line number', () => {
    const run = runRobotWorld(grid[0].worlds[0], 'move(\n', grid[0].win);
    expect(run.status).toBe('ERROR');
    expect(run.errorLine).toBeGreaterThan(0);
  });

  it('leaving the rune line fails the line-following level', () => {
    const level = grid.find((l) => l.id === 'r4-1')!;
    const res = runRobotLevel(level, 'move(5)\nmove()\n');
    expect(res.status).toBe('FAIL');
    expect(res.run.message).toContain('Đường Rune');
  });

  it('wall follower is not accepted where shortest path is required', () => {
    const level = grid.find((l) => l.id === 'r5-2')!;
    const wall = grid.find((l) => l.id === 'r5-1')!.solution;
    const res = runRobotLevel(level, wall);
    expect(res.status).not.toBe('WIN');
  });

  it('stars: fewer stars when code is long or misses the concept', () => {
    const level = grid.find((l) => l.id === 'r2-1')!;
    const longCode = 'move()\n'.repeat(11);
    const res = runRobotLevel(level, longCode);
    expect(res.status).toBe('WIN');
    expect(res.stars).toBe(1);
  });
});

describe('Robot Academy — PID lab', () => {
  for (const level of pid) {
    it(`${level.id} reference gains win`, () => {
      const res = runPidLab(level.lab, level.solution);
      expect(res.status, `${level.id}: ${res.message}`).toBe('WIN');
      expect(res.stars).toBeGreaterThanOrEqual(2);
      expect(res.samples.length).toBeGreaterThan(50);
    });
    it(`${level.id} starter gains do not win`, () => {
      expect(runPidLab(level.lab, level.starterCode).status).not.toBe('WIN');
    });
  }

  it('non-numeric controller output is an error', () => {
    const res = runPidLab('stop-p', 'def dieu_khien(a, b, c):\n    return "nhanh"\n');
    expect(res.status).toBe('ERROR');
  });

  it('missing controller function is an error', () => {
    const res = runPidLab('stop-p', 'KP = 1\n');
    expect(res.status).toBe('ERROR');
    expect(res.message).toContain('dieu_khien');
  });
});
