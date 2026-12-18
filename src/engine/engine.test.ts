import { describe, expect, it } from 'vitest';
import { DEFAULT_HERO_ID, getHeroById } from '../data/fantasyRegistry';
import { SHORTQUESTS } from '../data/shortquests';
import { TOWER_FLOORS } from '../data/tower';
import { getFloorV4Spec } from '../data/tower/towerV4Data';
import { buildStage2CompassGears } from '../data/tower/towerV5Enhancements';
import {
  MAX_PLAYER_HP,
  resolveShortQuestRound,
  resolveTowerStage3Round,
} from './combatRules';
import { executePythonFunction, executePythonScript } from './pythonRunner';
import {
  collectRelicsIntoTower,
  createDefaultTowerSave,
  getFloorStageStars,
  recordFloorStageStars,
} from './saveStorage';
import { generateRandomTest } from './testGenerator';
import { generateTowerRandomTest } from './towerTestGenerator';
import { compareScriptOutput, evaluateDuel, evaluateTowerBossDuel } from './validator';

describe('pythonRunner core safety & semantics', () => {
  it('executes basic script with stdin and captures stdout', () => {
    const res = executePythonScript('a = int(input())\nb = int(input())\nprint(a + b)\n', {
      stdinLines: ['7', '15'],
    });
    expect(res.status).toBe('OK');
    expect(res.stdout.trim()).toBe('22');
  });

  it('halts infinite loops cleanly with STEP_LIMIT', () => {
    const res = executePythonScript('i = 0\nwhile True:\n    i = i + 1\n', { maxSteps: 200 });
    expect(res.status).toBe('STEP_LIMIT');
  });

  it('reports syntax errors with line number', () => {
    const res = executePythonScript('x = 1\nprint(1 + * 2)\n');
    expect(res.status).toBe('SYNTAX_ERROR');
    expect(res.errorLine).toBeGreaterThanOrEqual(1);
  });
});

describe('combatRules — Tower Stage 3 (1-Shot) & ShortQuest', () => {
  it('knocks out Pillar/Boss in 1 round on TIER1_WIN and awards 3 stars at full HP', () => {
    const res = resolveTowerStage3Round(
      {
        playerHp: MAX_PLAYER_HP,
        botHp: 100,
        maxBossHp: 100,
        combo: 0,
        maxCombo: 0,
        lossStreak: 0,
        bestSteps: null,
      },
      { outcome: 'WIN', playerSteps: 14 }
    );
    expect(res.victory).toBe(true);
    expect(res.defeat).toBe(false);
    expect(res.nextState.botHp).toBe(0);
    expect(res.bossDamage).toBe(100);
    expect(res.victoryStars).toBe(3);
  });

  it('deals 50% Boss HP on VALID_SLOW so player sees progress and finishes in 2 slow hits max', () => {
    const r1 = resolveTowerStage3Round(
      {
        playerHp: 100,
        botHp: 70,
        maxBossHp: 70,
        combo: 0,
        maxCombo: 0,
        lossStreak: 0,
        bestSteps: null,
      },
      { outcome: 'VALID_SLOW', playerSteps: 40 }
    );
    expect(r1.victory).toBe(false);
    expect(r1.bossDamage).toBe(35);
    expect(r1.nextState.botHp).toBe(35);
    expect(r1.nextState.playerHp).toBe(85);

    const r2 = resolveTowerStage3Round(r1.nextState, { outcome: 'VALID_SLOW', playerSteps: 38 });
    expect(r2.victory).toBe(true);
    expect(r2.nextState.botHp).toBe(0);
    expect(r2.nextState.playerHp).toBe(70);
    expect(r2.victoryStars).toBe(2);
  });

  it('triggers defeat when player HP hits 0 after repeated FAILs', () => {
    const res = resolveTowerStage3Round(
      {
        playerHp: 25,
        botHp: 70,
        maxBossHp: 70,
        combo: 0,
        maxCombo: 0,
        lossStreak: 2,
        bestSteps: null,
      },
      { outcome: 'FAIL' }
    );
    expect(res.defeat).toBe(true);
    expect(res.nextState.playerHp).toBe(0);
  });

  it('applies ShortQuest combo damage, Luck Upset bonus, and combo x2 heal', () => {
    const r1 = resolveShortQuestRound(
      { stage: 1, totalStages: 5, playerHp: 85, botHp: 100, combo: 1, maxCombo: 1, lossStreak: 0 },
      { outcome: 'WIN', isLuckUpset: true }
    );
    // 35 base + 10 combo + 5 luck = 50 dmg, +10 HP heal at combo === 2
    expect(r1.bossDamage).toBe(50);
    expect(r1.healedHp).toBe(10);
    expect(r1.nextState.playerHp).toBe(95);
    expect(r1.nextState.botHp).toBe(50);
    expect(r1.matchStatus).toBe('CONTINUE');
  });
});

describe('validator 3-tier fairness (Near-Miss Shield & Step Limit)', () => {
  it('activates TIER3_NEAR_MISS shield on syntax error when shield is available', () => {
    const quest = SHORTQUESTS[0];
    const randomTest = generateRandomTest(quest.generator, 1, 12345);
    const shielded = evaluateDuel({
      quest,
      playerCode: 'def solve(nums, target):\n    return 1 + * 2\n',
      randomTest,
      shieldAvailable: true,
      playerElapsedMs: 2000,
      botSimulatedSubmitMs: 20000,
    });
    expect(shielded.tier).toBe('TIER3_NEAR_MISS');

    const unshielded = evaluateDuel({
      quest,
      playerCode: 'def solve(nums, target):\n    return 1 + * 2\n',
      randomTest,
      shieldAvailable: false,
      playerElapsedMs: 2000,
      botSimulatedSubmitMs: 20000,
    });
    expect(unshielded.tier).toBe('HARD_FAIL');
  });
});

describe('13/13 Tower Floors curriculum & Stage 1/2/3 integrity', () => {
  it('validates all 13 Floors Stage 3 optimalReferenceCode against random tests & sanity cases', () => {
    expect(TOWER_FLOORS).toHaveLength(13);
    for (const floor of TOWER_FLOORS) {
      const randomTest = generateTowerRandomTest(floor.boss.generator, floor.floor, 9001 + floor.floor);
      const res = evaluateTowerBossDuel({
        boss: floor.boss,
        playerCode: floor.boss.optimalReferenceCode,
        randomTest,
        shieldAvailable: true,
        playerElapsedMs: 1200,
        botSimulatedSubmitMs: 24000,
      });
      expect(
        res.tier,
        `Floor ${floor.floor} optimalReferenceCode failed: ${res.reasonShort}`
      ).toBe('TIER1_WIN');
    }
  });

  it('validates all 13 Floors Stage 1 non-trap blocks execute cleanly', () => {
    for (const floor of TOWER_FLOORS) {
      const spec = getFloorV4Spec(floor.floor);
      const goodBlocks = spec.stage1.blocks.filter((b) => b.category !== 'trap');
      expect(goodBlocks.length).toBeGreaterThan(0);

      let indent = 0;
      const lines: string[] = [];
      for (const blk of goodBlocks) {
        if (blk.dedentBefore) indent = Math.max(0, indent - 1);
        const pad = '    '.repeat(indent);
        for (const ln of blk.code.split('\n')) lines.push(`${pad}${ln}`);
        if (blk.indentAfterBlock) indent += 1;
      }
      const run = executePythonScript(lines.join('\n'), {
        stdinLines: spec.stage1.stdinLines,
        maxSteps: 600,
      });
      expect(run.status, `Floor ${floor.floor} Stage 1 status`).toBe('OK');
      expect(
        compareScriptOutput(run.stdout, spec.stage1.expectedStdout, 'exact_lines'),
        `Floor ${floor.floor} Stage 1 stdout mismatch: got "${run.stdout}" vs "${spec.stage1.expectedStdout}"`
      ).toBe(true);
    }
  });

  it('validates all 13 Floors Stage 2 compass gears assemble valid Python scripts', () => {
    for (const floor of TOWER_FLOORS) {
      const spec = getFloorV4Spec(floor.floor);
      const gears = buildStage2CompassGears(floor.floor);
      expect(gears.length).toBeGreaterThanOrEqual(1);
      const fixMap = new Map<number, string>();
      for (const g of gears) {
        fixMap.set(g.lineNo, g.options[g.correctDir]);
      }
      const fixedCode = spec.stage2.lines.map((ln) => fixMap.get(ln.lineNo) ?? ln.text).join('\n');
      const run = executePythonScript(fixedCode, {
        stdinLines: spec.stage2.stdinLines,
        maxSteps: 600,
      });
      expect(run.status, `Floor ${floor.floor} Stage 2 status`).toBe('OK');
    }
  });
});

describe('5/5 ShortQuest stages integrity', () => {
  it('validates all 5 ShortQuest botCode against sanity cases and random generator', () => {
    expect(SHORTQUESTS).toHaveLength(5);
    for (const q of SHORTQUESTS) {
      for (const sc of q.sanityCases) {
        const r = executePythonFunction(q.botCode, q.fnName, sc.args);
        expect(r.status, `${q.id} sanity status`).toBe('OK');
        expect(r.output, `${q.id} sanity output`).toEqual(sc.expected);
      }
      const rand = generateRandomTest(q.generator, q.stage, 555 + q.stage);
      const rRand = executePythonFunction(q.botCode, q.fnName, rand.args);
      expect(rRand.status).toBe('OK');
      expect(rRand.output).toEqual(rand.expected);
    }
  });
});

describe('saveStorage & legacy hero compatibility', () => {
  it('maps legacy cyber-drone-01 hero ID seamlessly to Fantasy Mage #1', () => {
    const hero = getHeroById('cyber-drone-01');
    expect(hero.id).toBe(DEFAULT_HERO_ID);
    expect(hero.rigId).toBe('fantasy_mage');
  });

  it('records stars monotonically and deduplicates collected relics', () => {
    let tower = createDefaultTowerSave();
    tower = recordFloorStageStars(tower, 1, 1, 3);
    tower = recordFloorStageStars(tower, 1, 1, 2); // must not downgrade from 3 -> 2
    expect(getFloorStageStars(tower, 1)).toEqual([3, 0, 0]);

    tower = collectRelicsIntoTower(tower, ['relic-16-mob', 'relic-16-mob', 'relic-16-boss']);
    expect(tower.collectedRelicIds).toEqual(['relic-16-mob', 'relic-16-boss']);
  });
});
