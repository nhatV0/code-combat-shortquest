import type { GeneratorKind } from '../data/shortquests';

export type TestProfile = 'BEST' | 'AVG' | 'WORST' | 'SKEWED';

export interface RandomTestPacket {
  seed: number;
  sizeN: number;
  profile: TestProfile;
  badgeLabel: string;
  args: unknown[];
  expected: unknown;
}

function makeRng(seed: number): () => number {
  let s = (seed >>> 0) || 1;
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

function pickProfile(rng: () => number, stage: number): TestProfile {
  const r = rng();
  if (stage <= 2) {
    if (r < 0.42) return 'BEST';
    if (r < 0.78) return 'AVG';
    return 'WORST';
  }
  if (r < 0.30) return 'BEST';
  if (r < 0.58) return 'AVG';
  if (r < 0.80) return 'SKEWED';
  return 'WORST';
}

export function generateRandomTest(kind: GeneratorKind, stage: number, seed = Date.now()): RandomTestPacket {
  const rng = makeRng(seed);
  const profile = pickProfile(rng, stage);

  if (kind === 'find_index') {
    const n = profile === 'BEST' ? randInt(rng, 22, 34) : profile === 'AVG' ? randInt(rng, 26, 38) : randInt(rng, 32, 44);
    const nums: number[] = [];
    const used = new Set<number>();
    while (nums.length < n) {
      const v = randInt(rng, 1, 180);
      if (!used.has(v)) {
        used.add(v);
        nums.push(v);
      }
    }
    if (profile === 'BEST') {
      const idx = randInt(rng, 1, 4);
      return {
        seed,
        sizeN: n,
        profile,
        badgeLabel: `N=${n} · Đích đầu`,
        args: [nums, nums[idx]],
        expected: idx,
      };
    }
    if (profile === 'AVG') {
      const idx = randInt(rng, Math.floor(n * 0.35), Math.floor(n * 0.65));
      return {
        seed,
        sizeN: n,
        profile,
        badgeLabel: `N=${n} · Ngẫu nhiên`,
        args: [nums, nums[idx]],
        expected: idx,
      };
    }
    const missing = rng() < 0.5;
    const target = missing ? 999 : nums[n - 1];
    return {
      seed,
      sizeN: n,
      profile,
      badgeLabel: missing ? `N=${n} · Không đích` : `N=${n} · Đích cuối`,
      args: [nums, target],
      expected: missing ? -1 : n - 1,
    };
  }

  if (kind === 'first_duplicate') {
    const n = profile === 'BEST' ? randInt(rng, 20, 30) : profile === 'AVG' ? randInt(rng, 26, 36) : randInt(rng, 32, 42);
    const base: number[] = [];
    const used = new Set<number>();
    while (base.length < n) {
      const v = randInt(rng, 1, 250);
      if (!used.has(v)) {
        used.add(v);
        base.push(v);
      }
    }
    if (profile === 'BEST') {
      const dupPos = randInt(rng, 3, 6);
      const val = base[randInt(rng, 0, dupPos - 1)];
      base[dupPos] = val;
      return { seed, sizeN: n, profile, badgeLabel: `N=${n} · Trùng sớm`, args: [base], expected: val };
    }
    if (profile === 'AVG' || profile === 'SKEWED') {
      const dupPos = randInt(rng, Math.floor(n * 0.45), Math.floor(n * 0.72));
      const val = base[randInt(rng, 0, Math.floor(dupPos * 0.5))];
      base[dupPos] = val;
      return { seed, sizeN: n, profile, badgeLabel: `N=${n} · Giữa mảng`, args: [base], expected: val };
    }
    const dupPos = n - 2;
    const val = base[randInt(rng, 0, 5)];
    base[dupPos] = val;
    return { seed, sizeN: n, profile, badgeLabel: `N=${n} · Cuối mảng`, args: [base], expected: val };
  }

  if (kind === 'max_profit') {
    const n = profile === 'BEST' ? randInt(rng, 12, 15) : profile === 'AVG' ? randInt(rng, 15, 19) : randInt(rng, 18, 22);
    const prices: number[] = [];
    if (profile === 'SKEWED') {
      let cur = randInt(rng, 70, 95);
      for (let i = 0; i < n; i++) {
        cur = Math.max(1, cur - randInt(rng, 1, 4));
        prices.push(cur);
      }
      if (rng() < 0.65) {
        prices[n - 1] = prices[n - 2] + randInt(rng, 12, 35);
      }
    } else {
      for (let i = 0; i < n; i++) {
        prices.push(randInt(rng, 5, 120));
      }
    }
    let low = prices[0];
    let best = 0;
    for (let i = 1; i < prices.length; i++) {
      if (prices[i] < low) low = prices[i];
      else if (prices[i] - low > best) best = prices[i] - low;
    }
    const tag = profile === 'BEST' ? `N=${n} · Gọn nhẹ` : profile === 'SKEWED' ? `N=${n} · Đáy cuối` : `N=${n} · Biến động`;
    return { seed, sizeN: n, profile, badgeLabel: tag, args: [prices], expected: best };
  }

  if (kind === 'two_sum') {
    const n = profile === 'BEST' ? randInt(rng, 24, 34) : profile === 'AVG' ? randInt(rng, 28, 38) : randInt(rng, 34, 46);
    // Construct strictly distinct values with unique target sum so answer index pair is unambiguous
    const nums: number[] = [];
    for (let i = 0; i < n; i++) {
      nums.push(10 + i * 7 + randInt(rng, 0, 2));
    }
    // Fisher-Yates shuffle
    for (let i = n - 1; i > 0; i--) {
      const j = randInt(rng, 0, i);
      const tmp = nums[i];
      nums[i] = nums[j];
      nums[j] = tmp;
    }
    let idxA = 1;
    let idxB = 4;
    if (profile === 'AVG') {
      idxA = randInt(rng, 2, Math.floor(n * 0.4));
      idxB = randInt(rng, Math.floor(n * 0.45), Math.floor(n * 0.7));
    } else if (profile === 'WORST' || profile === 'SKEWED') {
      idxA = randInt(rng, Math.floor(n * 0.55), n - 5);
      idxB = randInt(rng, idxA + 1, n - 1);
    }
    // Guarantee unique pair matching k by boosting pair cleanly into high range
    const baseBoost = 2000;
    nums[idxA] = baseBoost + 13;
    nums[idxB] = baseBoost + 47;
    const k = nums[idxA] + nums[idxB];
    const expected = idxA < idxB ? [idxA, idxB] : [idxB, idxA];
    const tag = profile === 'BEST' ? `N=${n} · Cặp đầu` : profile === 'SKEWED' ? `N=${n} · Lệch cuối` : `N=${n} · Dữ liệu lớn`;
    return { seed, sizeN: n, profile, badgeLabel: tag, args: [nums, k], expected };
  }

  // Stage 5: majority_element (> N/2)
  const n = profile === 'BEST' ? randInt(rng, 33, 45) : profile === 'SKEWED' ? randInt(rng, 45, 57) : randInt(rng, 41, 53);
  const oddN = n % 2 === 0 ? n + 1 : n;
  const majVal = randInt(rng, 10, 99);
  const majCount = Math.floor(oddN / 2) + randInt(rng, 1, 5);
  const nums: number[] = [];

  if (profile === 'BEST' || profile === 'SKEWED') {
    // Cluster majority values early so early-exit counter beats full-array Boss scan!
    for (let i = 0; i < majCount; i++) nums.push(majVal);
    while (nums.length < oddN) {
      let v = randInt(rng, 1, 99);
      if (v === majVal) v += 1;
      nums.push(v);
    }
    // Light partial swap so it's natural yet front-loaded
    for (let i = 0; i < Math.floor(oddN * 0.25); i++) {
      const a = randInt(rng, 0, Math.floor(oddN * 0.65));
      const b = randInt(rng, 0, Math.floor(oddN * 0.65));
      const tmp = nums[a];
      nums[a] = nums[b];
      nums[b] = tmp;
    }
  } else {
    for (let i = 0; i < majCount; i++) nums.push(majVal);
    while (nums.length < oddN) {
      let v = randInt(rng, 1, 99);
      if (v === majVal) v += 1;
      nums.push(v);
    }
    for (let i = oddN - 1; i > 0; i--) {
      const j = randInt(rng, 0, i);
      const tmp = nums[i];
      nums[i] = nums[j];
      nums[j] = tmp;
    }
  }

  const tag = profile === 'BEST' || profile === 'SKEWED' ? `N=${oddN} · Cụm đầu` : `N=${oddN} · Trộn đều`;
  return {
    seed,
    sizeN: oddN,
    profile,
    badgeLabel: tag,
    args: [nums],
    expected: majVal,
  };
}
