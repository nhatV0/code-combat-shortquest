import { afterEach, describe, expect, it } from 'vitest';
import {
  ALL_LEVELS,
  ARENA_LEVELS,
  ARENA_PROBLEMS,
  buildStarterCode,
  getProblemsForLevel,
  type ArenaProblem,
} from '../data/shortquests';
import {
  applyArenaWrongAttempt,
  resolveArenaRound,
  suggestLevelChange,
  type ArenaMatchState,
} from './combatRules';
import {
  appendAttempt,
  buildAttemptsCsv,
  createDefaultArenaStore,
  CSV_BOM,
  parseArenaStore,
  recordMatchResult,
  getLevelStats,
} from './arenaLog';
import { coachTip } from './errorCoach';
import { executePythonFunction } from './pythonRunner';
import { isArenaActiveMatch, loadSaveDataV4, SAVE_STORAGE_KEY } from './saveStorage';
import { arenaStepLimit, generateArenaTest, pickMatchProblems } from './testGenerator';
import { evaluateDuel, isNearMissOutput, type ValidationTier } from './validator';

const SEEDS = 200;

function tally(problem: ArenaProblem, code: string, shieldAvailable = false): Record<ValidationTier, number> {
  const c: Record<ValidationTier, number> = { TIER1_WIN: 0, TIER2_VALID_SLOW: 0, TIER3_NEAR_MISS: 0, HARD_FAIL: 0 };
  for (let seed = 1; seed <= SEEDS; seed++) {
    const randomTest = generateArenaTest(problem, seed);
    const r = evaluateDuel({
      problem,
      playerCode: code,
      randomTest,
      shieldAvailable,
      playerElapsedMs: 30000,
      botSimulatedSubmitMs: 20000,
    });
    c[r.tier]++;
  }
  return c;
}

function countLines(code: string): number {
  return code.split('\n').filter((l) => l.trim() !== '').length;
}

describe('v8 ngân hàng đề — cấu trúc', () => {
  it('có đủ 3 cấp × tối thiểu 6 đề, id không trùng', () => {
    for (const lv of ALL_LEVELS) expect(getProblemsForLevel(lv).length).toBeGreaterThanOrEqual(6);
    const ids = ARENA_PROBLEMS.map((p) => p.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('lời giải chuẩn đúng độ dài cấp và không dùng set/dict/enumerate', () => {
    for (const p of ARENA_PROBLEMS) {
      const ref = p.referenceSolution;
      expect(countLines(ref), `${p.id} quá dài`).toBeLessThanOrEqual(ARENA_LEVELS[p.level].maxSolutionLines);
      expect(ref, `${p.id} dùng set/dict`).not.toMatch(/\bset\(|\bdict\(|\{\s*\}|\benumerate\(/);
      if (p.level === 1) expect(ref, `${p.id} cấp 1 không dùng list`).not.toMatch(/\[|\bappend\b/);
      if (p.level < 3) expect(ref, `${p.id} chỉ cấp 3 mới lồng vòng lặp`).not.toMatch(/for[\s\S]*\n\s{8,}for /);
    }
  });

  it('code mẫu chỉ có dòng def, không có comment lộ đáp án (B6)', () => {
    for (const p of ARENA_PROBLEMS) {
      const starter = buildStarterCode(p);
      expect(starter).not.toContain('#');
      expect(starter.trim()).toBe(`def solve(${p.params.join(', ')}):`);
    }
  });

  it('mỗi đề có 3 ví dụ khớp sanity/generator; Robot luôn đúng trên 200 seed', () => {
    for (const p of ARENA_PROBLEMS) {
      expect(p.examples).toHaveLength(3);
      for (const sc of p.sanityCases) {
        const r = executePythonFunction(p.referenceSolution, p.fnName, sc.args);
        expect(r.output, `${p.id} sanity`).toEqual(sc.expected);
      }
      for (let seed = 1; seed <= SEEDS; seed++) {
        const t = generateArenaTest(p, seed);
        expect(t.sizeN, `${p.id} N vượt cấp`).toBeLessThanOrEqual(ARENA_LEVELS[p.level].maxN);
        const bot = executePythonFunction(p.botCode, p.fnName, t.args, { maxSteps: arenaStepLimit(t.sizeN) });
        expect(bot.status, `${p.id} bot seed ${seed}`).toBe('OK');
        expect(bot.output, `${p.id} bot seed ${seed}`).toEqual(t.expected);
      }
    }
  });

  it('bốc đề không lặp trong cùng trận', () => {
    for (const lv of ALL_LEVELS) {
      const picked = pickMatchProblems(getProblemsForLevel(lv), ARENA_LEVELS[lv].roundsPerMatch, 77);
      expect(new Set(picked.map((p) => p.id)).size).toBe(picked.length);
      expect(picked.every((p) => p.level === lv)).toBe(true);
    }
  });
});

describe('AC-01 · lời giải chuẩn lớp 10 không bao giờ HARD_FAIL', () => {
  for (const p of ARENA_PROBLEMS) {
    it(`${p.id}`, () => {
      const c = tally(p, p.referenceSolution);
      expect(c.HARD_FAIL).toBe(0);
      if (p.level <= 2) expect(c.TIER1_WIN / SEEDS).toBeGreaterThanOrEqual(0.95);
    });
  }

  it('B1 · cặp có tổng k, 2 vòng for lồng nhau (lời giải lớp 10 cũ) không còn "Quá tải"', () => {
    const p = ARENA_PROBLEMS.find((x) => x.id === 'l3-pair-sum')!;
    const code = `def solve(nums, k):
    n = len(nums)
    for i in range(n):
        for j in range(i + 1, n):
            if nums[i] + nums[j] == k:
                return [i, j]
    return [-1, -1]
`;
    expect(tally(p, code).HARD_FAIL).toBe(0);
  });

  it('B2 · giá trị lặp đầu tiên viết bằng list (không set) thắng được Robot', () => {
    const p = ARENA_PROBLEMS.find((x) => x.id === 'l3-first-dup')!;
    expect(tally(p, p.referenceSolution).TIER1_WIN).toBe(SEEDS);
  });

  it('B2 · hoà số bước thì ưu tiên người chơi', () => {
    const p = ARENA_PROBLEMS.find((x) => x.id === 'l3-majority')!;
    const c = tally(p, p.botCode);
    expect(c.TIER1_WIN).toBe(SEEDS);
  });
});

describe('AC-02 · code mẫu, lỗi cú pháp, lỗi chạy luôn HARD_FAIL (B5)', () => {
  for (const p of ARENA_PROBLEMS) {
    it(`${p.id}`, () => {
      const starter = buildStarterCode(p);
      const sig = `def solve(${p.params.join(', ')}):`;
      const variants = [
        starter,
        `${starter}pass\n`,
        `${sig}\n    # TODO\n    pass\n`,
        `${sig.slice(0, -1)}\n    return 0\n`, // thiếu dấu :
        `${sig}\n    return chua_co_bien\n`, // NameError
        `${sig}\n    x = 1 + * 2\n`,
      ];
      for (const code of variants) {
        const c = tally(p, code, true);
        expect(c.TIER3_NEAR_MISS, `${p.id}: ${JSON.stringify(code)}`).toBe(0);
        expect(c.HARD_FAIL).toBe(SEEDS);
      }
    });
  }
});

describe('AC-03 · cấp 3: lời giải tốt thắng không ít hơn lời giải kém', () => {
  for (const p of getProblemsForLevel(3).filter((x) => x.weakSolution)) {
    it(`${p.id}`, () => {
      const good = tally(p, p.referenceSolution);
      const weak = tally(p, p.weakSolution!);
      expect(weak.HARD_FAIL, 'lời giải kém nhưng đúng cũng không bị Quá tải').toBe(0);
      expect(good.TIER1_WIN).toBeGreaterThanOrEqual(weak.TIER1_WIN);
    });
  }
});

describe('AC-04 · gợi ý tầng 3 là khung có chỗ trống, không trùng lời giải', () => {
  const norm = (s: string) => s.replace(/\s+/g, '');
  for (const p of ARENA_PROBLEMS) {
    it(`${p.id}`, () => {
      expect(p.hints.skeleton).toContain('___');
      expect(norm(p.hints.skeleton)).not.toBe(norm(p.referenceSolution));
      // Khung code giữ nguyên chỗ trống thì không chạy đúng được.
      const r = executePythonFunction(p.hints.skeleton, 'solve', p.sanityCases[0].args);
      expect(r.status === 'OK' && JSON.stringify(r.output) === JSON.stringify(p.sanityCases[0].expected)).toBe(false);
      // Gợi ý chữ ngắn gọn (≤ ~15 từ).
      expect(p.hints.ask.split(/\s+/).length).toBeLessThanOrEqual(16);
      expect(p.hints.direction.split(/\s+/).length).toBeLessThanOrEqual(16);
      expect(p.description.split(/\s+/).length).toBeLessThanOrEqual(12);
    });
  }
});

describe('B4 · bộ sinh đề không thiên vị cách làm kém', () => {
  it('đa số (majority): phần tử đa số không bị dồn lên đầu mảng', () => {
    const p = ARENA_PROBLEMS.find((x) => x.id === 'l3-majority')!;
    let firstIsMaj = 0;
    for (let seed = 1; seed <= SEEDS; seed++) {
      const t = generateArenaTest(p, seed);
      const nums = t.args[0] as number[];
      if (nums[0] === t.expected) firstIsMaj++;
    }
    // Trộn đều: xác suất ô đầu là phần tử đa số ≈ tỉ lệ đa số (~55–75%), không phải ~100%.
    expect(firstIsMaj / SEEDS).toBeLessThan(0.85);
  });

  it('cách "ngây thơ" nums.count(x) không thắng nhiều hơn lời giải gợi ý', () => {
    const p = ARENA_PROBLEMS.find((x) => x.id === 'l3-majority')!;
    const naive = `def solve(nums):
    for x in nums:
        if nums.count(x) > len(nums) // 2:
            return x
    return -1
`;
    expect(tally(p, p.referenceSolution).TIER1_WIN).toBeGreaterThanOrEqual(tally(p, naive).TIER1_WIN);
  });
});

describe('B7 · gần đúng ±1 chỉ cho đề chỉ số / số đếm', () => {
  it('isNearMissOutput theo nearMissKind', () => {
    expect(isNearMissOutput(4, 5, 'none')).toBe(false);
    expect(isNearMissOutput(4, 5, 'count')).toBe(true);
    expect(isNearMissOutput([1, 2], [0, 1], 'index')).toBe(true);
    expect(isNearMissOutput([1, 2], [0, 1], 'count')).toBe(false);
    expect(isNearMissOutput('5', 5, 'none')).toBe(true);
  });

  it('đề trả về giá trị: lệch 1 không được Khiên', () => {
    const p = ARENA_PROBLEMS.find((x) => x.id === 'l2-my-max')!;
    const offByOne = `def solve(nums):
    m = nums[0]
    for v in nums:
        if v > m:
            m = v
    return m + 1
`;
    expect(tally(p, offByOne, true).TIER3_NEAR_MISS).toBe(0);
  });

  it('đề đếm: lệch 1 do range thiếu được Khiên', () => {
    const p = ARENA_PROBLEMS.find((x) => x.id === 'l1-count-div3')!;
    const ge = `def solve(n):
    dem = 0
    for i in range(1, n):
        if i % 3 == 0:
            dem = dem + 1
    return dem
`;
    const c = tally(p, ge, true);
    expect(c.TIER3_NEAR_MISS).toBeGreaterThan(0);
  });
});

describe('v8 luật trận đấu', () => {
  const cfg = { ...ARENA_LEVELS[1] };
  const start: ArenaMatchState = {
    roundIndex: 1,
    totalRounds: 3,
    playerHp: 100,
    botHp: 90,
    botMaxHp: 90,
    combo: 0,
    maxCombo: 0,
  };

  it('đúng = gây sát thương; xem mô tả thì mất thưởng', () => {
    const r = resolveArenaRound(start, cfg, { outcome: 'WIN', fastBonus: true });
    expect(r.bossDamage).toBe(40);
    const r2 = resolveArenaRound(start, cfg, { outcome: 'WIN', fastBonus: true, descriptionViewed: true });
    expect(r2.bossDamage).toBe(35);
  });

  it('cấp 3: đúng nhưng chậm (VALID_SLOW) vẫn gây sát thương, không mất máu', () => {
    const r = resolveArenaRound(start, ARENA_LEVELS[3], { outcome: 'VALID_SLOW' });
    expect(r.bossDamage).toBe(35);
    expect(r.playerDamage).toBe(0);
  });

  it('3 hiệp đúng ở cấp 1 là đủ hạ Robot', () => {
    let s = start;
    for (let i = 1; i <= 3; i++) {
      const r = resolveArenaRound({ ...s, roundIndex: i }, cfg, { outcome: 'WIN' });
      s = r.nextState;
      if (i === 3) expect(r.matchStatus).toBe('MATCH_VICTORY');
    }
  });

  it('nộp sai trừ máu nhỏ, hết giờ trừ máu lớn', () => {
    expect(applyArenaWrongAttempt(start, ARENA_LEVELS[2]).playerDamage).toBe(8);
    expect(resolveArenaRound(start, ARENA_LEVELS[3], { outcome: 'TIMEOUT' }).playerDamage).toBe(30);
  });

  it('gợi ý lên/xuống cấp sau 3 trận liền', () => {
    expect(suggestLevelChange([true, true, true], 1)).toBe('up');
    expect(suggestLevelChange([true, true, true], 3)).toBe(null);
    expect(suggestLevelChange([false, false, false], 2)).toBe('down');
    expect(suggestLevelChange([false, false, false], 1)).toBe(null);
    expect(suggestLevelChange([true, false, true], 2)).toBe(null);
  });
});

describe('gợi ý theo lỗi (không tốn API)', () => {
  it('nhận ra thiếu dấu :, thụt lề, quên return', () => {
    const p = ARENA_PROBLEMS[0];
    const t = generateArenaTest(p, 3);
    const noColon = evaluateDuel({
      problem: p,
      playerCode: 'def solve(n)\n    return n\n',
      randomTest: t,
      shieldAvailable: true,
      playerElapsedMs: 1000,
      botSimulatedSubmitMs: 9000,
    });
    expect(noColon.errorLine).toBe(1);
    expect(noColon.coachTip).toContain(':');
    const noReturn = evaluateDuel({
      problem: p,
      playerCode: 'def solve(n):\n    s = n\n',
      randomTest: t,
      shieldAvailable: true,
      playerElapsedMs: 1000,
      botSimulatedSubmitMs: 9000,
    });
    expect(noReturn.tier).toBe('HARD_FAIL');
    expect(noReturn.coachTip).toContain('return');
    const wrongParams = evaluateDuel({
      problem: p,
      playerCode: 'def solve(nums, x):\n    return 0\n',
      randomTest: t,
      shieldAvailable: true,
      playerElapsedMs: 1000,
      botSimulatedSubmitMs: 9000,
    });
    expect(wrongParams.tier).toBe('HARD_FAIL');
    expect(wrongParams.coachTip).toContain('def solve(n):');
    expect(coachTip({ kind: 'SYNTAX', errorMessage: 'Lỗi thụt lề không khớp (IndentationError)', code: '' })).toContain(
      'Thụt lề'
    );
  });
});

describe('AC-05 · save cũ và CSV', () => {
  const originalWindow = (globalThis as { window?: unknown }).window;
  afterEach(() => {
    (globalThis as { window?: unknown }).window = originalWindow;
  });

  it('mở save codecombat_save_v4 của v7 không mất tiến trình', () => {
    const store = new Map<string, string>();
    (globalThis as { window?: unknown }).window = {
      localStorage: {
        getItem: (k: string) => store.get(k) ?? null,
        setItem: (k: string, v: string) => void store.set(k, v),
        removeItem: (k: string) => void store.delete(k),
      },
    };
    const v7Save = {
      version: 4,
      muted: true,
      auth: {
        mode: 'local_demo',
        activeProfileId: 'p1',
        profiles: [{ id: 'p1', displayName: 'An', className: '10A1', selectedHeroId: 'x', updatedAt: 1 }],
      },
      shortQuest: {
        activeMatch: {
          stage: 3,
          playerHp: 70,
          botHp: 30,
          combo: 1,
          maxCombo: 2,
          lossStreak: 0,
          usedQuestIds: ['sq-01-find-index', 'sq-02-first-dup'],
          roundHistory: [],
          bonusHintUnlocked: false,
        },
        records: { wins: 4, losses: 2, bestCombo: 3, bestAvgSteps: 41, totalMatches: 6 },
      },
      tower: {
        unlockedFloor: 5,
        teacherUnlockAll: false,
        tutorialLabDone: true,
        tutorialBossDone: true,
        guidedOnboardingDone: true,
        graduated: false,
        floors: { 1: { labDone: true, mobDone: true, bossDone: true, bestBossSteps: 12 } },
        stageStars: { 1: [3, 2, 3] },
        collectedRelicIds: ['relic-16-mob'],
      },
    };
    store.set(SAVE_STORAGE_KEY, JSON.stringify(v7Save));
    const loaded = loadSaveDataV4();
    expect(loaded.muted).toBe(true);
    expect(loaded.auth.activeProfileId).toBe('p1');
    expect(loaded.shortQuest.records).toEqual(v7Save.shortQuest.records);
    expect(loaded.tower.unlockedFloor).toBe(5);
    expect(loaded.tower.stageStars[1]).toEqual([3, 2, 3]);
    expect(loaded.tower.collectedRelicIds).toEqual(['relic-16-mob']);
    // Trận 5 ải cũ không phải trận v8 → không resume, nhưng không làm hỏng save.
    expect(isArenaActiveMatch(loaded.shortQuest.activeMatch)).toBe(false);
  });

  it('CSV có BOM UTF-8, CRLF, tiếng Việt giữ nguyên, ô có dấu phẩy được bọc nháy', () => {
    let store = createDefaultArenaStore();
    store = appendAttempt(store, {
      ts: new Date(2026, 11, 18, 9, 5, 7).getTime(),
      profileId: 'p1',
      level: 2,
      problemId: 'l2-find-index',
      matchId: 'm1',
      round: 1,
      attempt: 2,
      tier: 'TIER1_WIN',
      result: 'DUNG',
      elapsedSec: 41.6,
      hintsOpened: 1,
      descriptionViewed: true,
    });
    const csv = buildAttemptsCsv(store.attempts, 'HS07, 10A1', () => 'Nguyễn Văn Ánh');
    expect(csv.startsWith(CSV_BOM)).toBe(true);
    const lines = csv.slice(1).split('\r\n');
    expect(lines[0]).toContain('Thời điểm');
    expect(lines[1]).toContain('2026-12-18 09:05:07');
    expect(lines[1]).toContain('"HS07, 10A1"');
    expect(lines[1]).toContain('Nguyễn Văn Ánh');
    expect(lines[1]).toContain('2 - Trung cấp');
    expect(lines[1]).toContain(',42,1,Có');
    const bytes = new TextEncoder().encode(csv);
    expect([bytes[0], bytes[1], bytes[2]]).toEqual([0xef, 0xbb, 0xbf]);
  });

  it('kho Đấu trường: bảng thành tích tách theo cấp, parse an toàn', () => {
    let s = createDefaultArenaStore();
    s = recordMatchResult(s, 'p1', 1, true, 3);
    s = recordMatchResult(s, 'p1', 3, false, 0);
    expect(getLevelStats(s, 'p1', 1).wins).toBe(1);
    expect(getLevelStats(s, 'p1', 3).losses).toBe(1);
    expect(getLevelStats(s, 'p1', 2).wins).toBe(0);
    const round = parseArenaStore(JSON.stringify(s));
    expect(getLevelStats(round, 'p1', 1)).toEqual(getLevelStats(s, 'p1', 1));
    expect(parseArenaStore('{bad json').version).toBe(8);
  });
});
