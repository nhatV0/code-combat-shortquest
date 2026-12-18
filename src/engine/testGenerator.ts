/**
 * v8.0 — Bộ sinh đề ngẫu nhiên cho Đấu trường (thuần hàm, có seed).
 *
 * Nguyên tắc (sửa B4): dữ liệu sinh đều, không dồn đáp án về đầu/cuối mảng để
 * ưu ái một cách làm. Đáp án (`expected`) được tính bằng JS độc lập với code Robot.
 */
import { ARENA_LEVELS, type ArenaProblem } from '../data/shortquests';

/** Giữ lại cho Tháp Tân Thủ (towerTestGenerator import kiểu này). */
export type TestProfile = 'BEST' | 'AVG' | 'WORST' | 'SKEWED';

export interface ArenaTestPacket {
  seed: number;
  /** Kích thước dữ liệu N (độ dài list/xâu, hoặc giá trị n với đề số). */
  sizeN: number;
  badgeLabel: string;
  args: unknown[];
  expected: unknown;
}

/** @deprecated v7 name, kept so older imports still type-check. */
export type RandomTestPacket = ArenaTestPacket;

export function makeRng(seed: number): () => number {
  let s = seed >>> 0 || 1;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function randInt(rng: () => number, min: number, max: number): number {
  return min + Math.floor(rng() * (max - min + 1));
}

function shuffle<T>(rng: () => number, arr: T[]): T[] {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = randInt(rng, 0, i);
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
  return arr;
}

function randList(rng: () => number, n: number, lo: number, hi: number): number[] {
  const out: number[] = [];
  for (let i = 0; i < n; i++) out.push(randInt(rng, lo, hi));
  return out;
}

function distinctList(rng: () => number, n: number, lo: number, hi: number): number[] {
  const pool: number[] = [];
  for (let v = lo; v <= hi; v++) pool.push(v);
  return shuffle(rng, pool).slice(0, n);
}

/**
 * Giới hạn bước theo N (sửa B1): code đúng O(n²) với N nhỏ không bao giờ "Quá tải",
 * kể cả cách viết lồng đủ n × n không dừng sớm (~7 bước mỗi lượt lặp trong).
 * Vòng lặp vô hạn hay O(n³) vẫn bị chặn.
 */
export function arenaStepLimit(sizeN: number): number {
  return Math.max(2000, 10 * sizeN * sizeN);
}

type Gen = (rng: () => number, maxN: number) => { sizeN: number; args: unknown[]; expected: unknown };

const GENERATORS: Record<string, Gen> = {
  // ---------------- Cấp 1 ----------------
  'l1-sum-even': (rng, maxN) => {
    const n = randInt(rng, 1, maxN);
    let s = 0;
    for (let i = 2; i <= n; i += 2) s += i;
    return { sizeN: n, args: [n], expected: s };
  },
  'l1-count-div3': (rng, maxN) => {
    const n = randInt(rng, 1, maxN);
    return { sizeN: n, args: [n], expected: Math.floor(n / 3) };
  },
  'l1-max3': (rng, maxN) => {
    const v = randList(rng, 3, 1, maxN);
    return { sizeN: 3, args: v, expected: Math.max(...v) };
  },
  'l1-factorial': (rng, maxN) => {
    const n = randInt(rng, 1, maxN);
    let p = 1;
    for (let i = 2; i <= n; i++) p *= i;
    return { sizeN: n, args: [n], expected: p };
  },
  'l1-abs-diff': (rng, maxN) => {
    const a = randInt(rng, 0, maxN);
    const b = randInt(rng, 0, maxN);
    return { sizeN: 2, args: [a, b], expected: Math.abs(a - b) };
  },
  'l1-sum-range': (rng, maxN) => {
    const a = randInt(rng, 1, maxN);
    const b = randInt(rng, a, maxN);
    let s = 0;
    for (let i = a; i <= b; i++) s += i;
    return { sizeN: b - a + 1, args: [a, b], expected: s };
  },

  // ---------------- Cấp 2 ----------------
  'l2-find-index': (rng, maxN) => {
    const n = randInt(rng, 3, maxN);
    const nums = distinctList(rng, n, 1, 60);
    const present = rng() < 0.75;
    const x = present ? nums[randInt(rng, 0, n - 1)] : 61 + randInt(rng, 0, 30);
    return { sizeN: n, args: [nums, x], expected: nums.indexOf(x) };
  },
  'l2-count-greater': (rng, maxN) => {
    const n = randInt(rng, 3, maxN);
    const nums = randList(rng, n, 0, 30);
    const x = randInt(rng, 0, 30);
    return { sizeN: n, args: [nums, x], expected: nums.filter((v) => v > x).length };
  },
  'l2-reverse': (rng, maxN) => {
    const n = randInt(rng, 1, maxN);
    const nums = randList(rng, n, 0, 50);
    return { sizeN: n, args: [nums], expected: [...nums].reverse() };
  },
  'l2-my-max': (rng, maxN) => {
    const n = randInt(rng, 1, maxN);
    const nums = randList(rng, n, -40, 40);
    return { sizeN: n, args: [nums], expected: Math.max(...nums) };
  },
  'l2-count-char': (rng, maxN) => {
    const n = randInt(rng, 3, maxN);
    const alphabet = 'abcdeno';
    let s = '';
    for (let i = 0; i < n; i++) s += alphabet[randInt(rng, 0, alphabet.length - 1)];
    const c = rng() < 0.85 ? alphabet[randInt(rng, 0, alphabet.length - 1)] : 'z';
    return { sizeN: n, args: [s, c], expected: s.split('').filter((ch) => ch === c).length };
  },
  'l2-evens': (rng, maxN) => {
    const n = randInt(rng, 1, maxN);
    const nums = randList(rng, n, 0, 50);
    return { sizeN: n, args: [nums], expected: nums.filter((v) => v % 2 === 0) };
  },

  // ---------------- Cấp 3 ----------------
  'l3-max-profit': (rng, maxN) => {
    const n = randInt(rng, 8, maxN);
    const prices = randList(rng, n, 1, 99);
    let best = 0;
    let low = prices[0];
    for (const p of prices) {
      if (p < low) low = p;
      if (p - low > best) best = p - low;
    }
    return { sizeN: n, args: [prices], expected: best };
  },
  'l3-first-dup': (rng, maxN) => {
    const n = randInt(rng, 8, maxN);
    // Giá trị trong khoảng rộng vừa phải: có lúc trùng sớm, có lúc muộn, có lúc không trùng.
    const nums = randList(rng, n, 1, n * 3);
    const seen: number[] = [];
    let expected = -1;
    for (const v of nums) {
      if (seen.includes(v)) {
        expected = v;
        break;
      }
      seen.push(v);
    }
    return { sizeN: n, args: [nums], expected };
  },
  'l3-pair-sum': (rng, maxN) => {
    const n = randInt(rng, 8, maxN);
    const nums = randList(rng, n, 1, 60);
    const hasPair = rng() < 0.85;
    let k: number;
    if (hasPair) {
      const i = randInt(rng, 0, n - 2);
      const j = randInt(rng, i + 1, n - 1);
      k = nums[i] + nums[j];
    } else {
      k = 200 + randInt(rng, 0, 50);
    }
    let expected: number[] = [-1, -1];
    outer: for (let i = 0; i < n; i++) {
      for (let j = i + 1; j < n; j++) {
        if (nums[i] + nums[j] === k) {
          expected = [i, j];
          break outer;
        }
      }
    }
    return { sizeN: n, args: [nums, k], expected };
  },
  'l3-majority': (rng, maxN) => {
    const n = randInt(rng, 7, maxN);
    const maj = randInt(rng, 1, 30);
    const majCount = Math.floor(n / 2) + randInt(rng, 1, Math.max(1, Math.floor(n / 4)));
    const nums: number[] = [];
    for (let i = 0; i < majCount; i++) nums.push(maj);
    while (nums.length < n) {
      const v = randInt(rng, 1, 30);
      if (v !== maj) nums.push(v);
    }
    // Trộn đều toàn bộ (Fisher-Yates) — không dồn phần tử đa số lên đầu (sửa B4).
    shuffle(rng, nums);
    return { sizeN: n, args: [nums], expected: maj };
  },
  'l3-count-primes': (rng, maxN) => {
    const n = randInt(rng, 2, maxN);
    let dem = 0;
    for (let x = 2; x <= n; x++) {
      let ok = true;
      for (let d = 2; d * d <= x; d++) if (x % d === 0) ok = false;
      if (ok) dem++;
    }
    return { sizeN: n, args: [n], expected: dem };
  },
  'l3-longest-run': (rng, maxN) => {
    const n = randInt(rng, 6, maxN);
    const nums = randList(rng, n, 0, 30);
    let best = 1;
    let cur = 1;
    for (let i = 1; i < n; i++) {
      cur = nums[i] > nums[i - 1] ? cur + 1 : 1;
      if (cur > best) best = cur;
    }
    return { sizeN: n, args: [nums], expected: best };
  },
};

export function hasArenaGenerator(problemId: string): boolean {
  return problemId in GENERATORS;
}

export function generateArenaTest(problem: ArenaProblem, seed: number): ArenaTestPacket {
  const gen = GENERATORS[problem.id];
  if (!gen) throw new Error(`Thiếu bộ sinh đề cho ${problem.id}`);
  const rng = makeRng(seed);
  const { sizeN, args, expected } = gen(rng, ARENA_LEVELS[problem.level].maxN);
  return { seed, sizeN, badgeLabel: `N=${sizeN}`, args, expected };
}

/** Bốc ngẫu nhiên `count` đề trong cấp, không lặp trong cùng trận. */
export function pickMatchProblems(pool: ArenaProblem[], count: number, seed: number): ArenaProblem[] {
  const rng = makeRng(seed);
  return shuffle(rng, [...pool]).slice(0, Math.min(count, pool.length));
}
