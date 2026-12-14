import type { TowerGeneratorKind } from '../data/tower/types';
import type { TestProfile } from './testGenerator';

export interface TowerRandomTestPacket {
  seed: number;
  sizeN: number;
  profile: TestProfile;
  badgeLabel: string;
  stdinLines?: string[];
  preboundVars?: Record<string, unknown>;
  args?: unknown[];
  expectedStdout?: string;
  expectedReturn?: unknown;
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

function pickProfile(rng: () => number, floor: number): TestProfile {
  const r = rng();
  if (floor <= 3) {
    if (r < 0.45) return 'BEST';
    if (r < 0.8) return 'AVG';
    return 'WORST';
  }
  if (r < 0.34) return 'BEST';
  if (r < 0.64) return 'AVG';
  if (r < 0.84) return 'SKEWED';
  return 'WORST';
}

function isPrimeJs(n: number): boolean {
  if (n < 2) return false;
  for (let k = 2; k * k <= n; k++) {
    if (n % k === 0) return false;
  }
  return true;
}

function gcdJs(a: number, b: number): number {
  let x = Math.abs(a);
  let y = Math.abs(b);
  while (y !== 0) {
    const t = x % y;
    x = y;
    y = t;
  }
  return x;
}

function isLeapJs(y: number): boolean {
  return y % 400 === 0 || (y % 4 === 0 && y % 100 !== 0);
}

function isValidDateJs(y: number, m: number, d: number): boolean {
  if (y < 1 || m < 1 || m > 12 || d < 1) return false;
  const days = [31, isLeapJs(y) ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  return d <= days[m - 1];
}

export function generateTowerRandomTest(
  kind: TowerGeneratorKind,
  floor: number,
  seed = Date.now()
): TowerRandomTestPacket {
  const rng = makeRng(seed);
  const profile = pickProfile(rng, floor);

  // Floor 1 (Bài 16): Bảng nhân 5 đủ 1..10 (không dùng biến, bắt buộc biểu thức *)
  if (kind === 'tower_f01_mul_table') {
    const lines: string[] = [];
    for (let i = 1; i <= 10; i++) {
      lines.push(`5 x ${i} = ${5 * i}`);
    }
    return {
      seed,
      sizeN: 10,
      profile: 'BEST',
      badgeLabel: 'Bảng nhân 5 (1→10)',
      expectedStdout: lines.join('\n'),
    };
  }

  // Floor 2 (Bài 17): Đổi số giây ss (tiêm biến sẵn preboundVars)
  if (kind === 'tower_f02_time_split') {
    const ss =
      profile === 'BEST'
        ? randInt(rng, 90061, 180000)
        : profile === 'AVG'
        ? randInt(rng, 200000, 500000)
        : randInt(rng, 500001, 999999);
    const ngay = Math.floor(ss / 86400);
    let rem = ss % 86400;
    const gio = Math.floor(rem / 3600);
    rem %= 3600;
    const phut = Math.floor(rem / 60);
    const giay = rem % 60;
    return {
      seed,
      sizeN: ngay,
      profile,
      badgeLabel: `ss=${ss}`,
      preboundVars: { ss },
      expectedStdout: `${ngay} ${gio} ${phut} ${giay}`,
    };
  }

  // Floor 3 (Bài 18): Chu vi & Diện tích tam giác theo công thức Heron
  if (kind === 'tower_f03_heron') {
    const triples: Array<[number, number, number]> = [
      [3, 4, 5],
      [5, 12, 13],
      [6, 8, 10],
      [7, 8, 9],
      [8, 15, 17],
      [10, 11, 12],
      [9, 10, 11],
      [7, 24, 25],
      [13, 14, 15],
      [5.5, 6.5, 7.5],
    ];
    const [a, b, c] = triples[randInt(rng, 0, triples.length - 1)];
    const C = a + b + c;
    const p = C / 2;
    const S = Math.sqrt(p * (p - a) * (p - b) * (p - c));
    const rC = Math.round(C * 100) / 100;
    const rS = Math.round(S * 100) / 100;
    return {
      seed,
      sizeN: Math.round(C),
      profile,
      badgeLabel: `(${a}, ${b}, ${c})`,
      stdinLines: [String(a), String(b), String(c)],
      expectedStdout: `${rC} ${rS}`,
    };
  }

  // Floor 4 (Bài 19): Tiền điện bậc thang 3 bậc (<=50: 1678, 51..100: 1734, >100: 2014)
  if (kind === 'tower_f04_electricity') {
    const k =
      profile === 'BEST'
        ? randInt(rng, 12, 50)
        : profile === 'AVG'
        ? randInt(rng, 51, 100)
        : randInt(rng, 101, 320);
    let cost = 0;
    if (k <= 50) cost = k * 1678;
    else if (k <= 100) cost = 50 * 1678 + (k - 50) * 1734;
    else cost = 50 * 1678 + 50 * 1734 + (k - 100) * 2014;
    const tag = k <= 50 ? `k=${k} · Bậc 1` : k <= 100 ? `k=${k} · Bậc 2` : `k=${k} · Bậc 3`;
    return {
      seed,
      sizeN: k,
      profile,
      badgeLabel: tag,
      stdinLines: [String(k)],
      expectedStdout: String(cost),
    };
  }

  // Floor 5 (Bài 20): Gà & Chó tổng quát (C con, L chân) — C trong 12..19 để Bot O(C^2) không vượt 2000 bước
  if (kind === 'tower_f05_chicken_dog') {
    const total = profile === 'BEST' ? randInt(rng, 12, 15) : profile === 'AVG' ? randInt(rng, 15, 17) : randInt(rng, 17, 19);
    const ga =
      profile === 'BEST'
        ? randInt(rng, 2, Math.max(3, Math.floor(total * 0.3)))
        : randInt(rng, Math.floor(total * 0.35), total - 2);
    const cho = total - ga;
    const legs = 2 * ga + 4 * cho;
    return {
      seed,
      sizeN: total,
      profile,
      badgeLabel: `C=${total}, L=${legs}`,
      stdinLines: [String(total), String(legs)],
      expectedStdout: `${ga} ${cho}`,
    };
  }

  // Floor 6 (Bài 21): Tổng dãy bước nhảy 3: 1 + 4 + 7 + ... < N
  if (kind === 'tower_f06_while_step3') {
    const N =
      profile === 'BEST'
        ? randInt(rng, 120, 180)
        : profile === 'AVG'
        ? randInt(rng, 180, 240)
        : randInt(rng, 240, 300);
    let sum = 0;
    for (let k = 1; k < N; k += 3) sum += k;
    return {
      seed,
      sizeN: N,
      profile,
      badgeLabel: `N=${N} · Bước +3`,
      stdinLines: [String(N)],
      expectedStdout: String(sum),
    };
  }

  // Floor 7 (Bài 22): Danh sách các ước thực sự của n (tối ưu biên n//2)
  if (kind === 'tower_f07_proper_divisors') {
    const candidates = [120, 144, 168, 180, 192, 210, 224, 240, 252, 270, 288, 300, 320, 336];
    const n = candidates[randInt(rng, 0, candidates.length - 1)];
    const divs: number[] = [];
    for (let k = 1; k <= Math.floor(n / 2); k++) {
      if (n % k === 0) divs.push(k);
    }
    return {
      seed,
      sizeN: n,
      profile,
      badgeLabel: `n=${n} · Ước thực sự`,
      stdinLines: [String(n)],
      expectedStdout: `[${divs.join(', ')}]`,
    };
  }

  // Floor 8 (Bài 23): Tìm vị trí đầu tiên của mẫu [1, 2, 3] trong mảng A (có test đặt đúng biên len(A)-3!)
  if (kind === 'tower_f08_pattern_123') {
    const n = profile === 'BEST' ? randInt(rng, 24, 34) : randInt(rng, 30, 44);
    const arr: number[] = [];
    for (let i = 0; i < n; i++) {
      arr.push(randInt(rng, 4, 9));
    }
    let ans = -1;
    let tag = `N=${n} · Không mẫu`;
    if (profile === 'BEST') {
      ans = randInt(rng, 1, 4);
      arr[ans] = 1;
      arr[ans + 1] = 2;
      arr[ans + 2] = 3;
      tag = `N=${n} · Mẫu đầu`;
    } else if (profile === 'AVG') {
      ans = randInt(rng, Math.floor(n * 0.35), Math.floor(n * 0.6));
      arr[ans] = 1;
      arr[ans + 1] = 2;
      arr[ans + 2] = 3;
      tag = `N=${n} · Giữa mảng`;
    } else if (profile === 'SKEWED') {
      // Exact final boundary len(A) - 3 to catch ERR-13 off-by-one!
      ans = n - 3;
      arr[ans] = 1;
      arr[ans + 1] = 2;
      arr[ans + 2] = 3;
      tag = `N=${n} · Sát biên cuối`;
    } else {
      ans = -1;
    }
    return {
      seed,
      sizeN: n,
      profile,
      badgeLabel: tag,
      stdinLines: [arr.join(' ')],
      expectedStdout: String(ans),
    };
  }

  // Floor 9 (Bài 24): Kiểm tra xâu S có chứa chữ số hay không (YES / NO)
  if (kind === 'tower_f09_has_digit') {
    const letters = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ_-@#';
    const n = profile === 'BEST' ? randInt(rng, 28, 38) : randInt(rng, 34, 48);
    const chars: string[] = [];
    for (let i = 0; i < n; i++) {
      chars.push(letters[randInt(rng, 0, letters.length - 1)]);
    }
    let hasDigit = true;
    let tag = `L=${n} · Số đầu`;
    if (profile === 'BEST') {
      chars[randInt(rng, 1, 4)] = String(randInt(rng, 0, 9));
      tag = `L=${n} · Số đầu`;
    } else if (profile === 'AVG' || profile === 'SKEWED') {
      chars[randInt(rng, Math.floor(n * 0.4), Math.floor(n * 0.7))] = String(randInt(rng, 0, 9));
      tag = `L=${n} · Giữa xâu`;
    } else {
      hasDigit = rng() < 0.45;
      if (hasDigit) {
        chars[n - 1] = String(randInt(rng, 0, 9));
        tag = `L=${n} · Số cuối`;
      } else {
        tag = `L=${n} · Toàn chữ`;
      }
    }
    return {
      seed,
      sizeN: n,
      profile,
      badgeLabel: tag,
      stdinLines: [chars.join('')],
      expectedStdout: hasDigit ? 'YES' : 'NO',
    };
  }

  // Floor 10 (Bài 25): Đếm số lần xuất hiện chồng lấp của sub trong S bằng find(sub, pos)
  if (kind === 'tower_f10_overlap_find') {
    const subs = ['121', 'aba', '010', 'xyx'];
    const sub = subs[randInt(rng, 0, subs.length - 1)];
    const filler = sub[0] === 'a' ? 'cdemnp' : sub[0] === 'x' ? 'zkwq' : '456789';
    let s = '';
    const blocks = profile === 'BEST' ? 5 : 7;
    for (let b = 0; b < blocks; b++) {
      const fLen = randInt(rng, 4, 8);
      for (let i = 0; i < fLen; i++) s += filler[randInt(rng, 0, filler.length - 1)];
      if (b % 2 === 0) {
        // Overlapping motif e.g. '12121'
        s += sub + sub.slice(1);
      } else if (rng() < 0.65) {
        s += sub;
      }
    }
    let count = 0;
    let pos = 0;
    while ((pos = s.indexOf(sub, pos)) !== -1) {
      count++;
      pos += 1;
    }
    return {
      seed,
      sizeN: s.length,
      profile,
      badgeLabel: `L=${s.length} · '${sub}'`,
      stdinLines: [s, sub],
      expectedStdout: String(count),
    };
  }

  // Floor 11 (Bài 26): def prime(n) (Function Mode)
  if (kind === 'tower_f11_prime_fn') {
    let n = 97;
    let tag = 'Số nguyên tố';
    if (profile === 'BEST') {
      // Composite with small factor -> huge early-return advantage!
      const smallFactor = rng() < 0.5 ? 2 : rng() < 0.5 ? 3 : 5;
      n = smallFactor * randInt(rng, 45, 95);
      tag = `n=${n} · Hợp số nhỏ`;
    } else if (profile === 'SKEWED') {
      const primes = [131, 149, 173, 197, 223, 251, 277, 307, 331, 359];
      n = primes[randInt(rng, 0, primes.length - 1)];
      tag = `n=${n} · Nguyên tố lớn`;
    } else {
      n = randInt(rng, 120, 320);
      tag = isPrimeJs(n) ? `n=${n} · Nguyên tố` : `n=${n} · Hợp số`;
    }
    return {
      seed,
      sizeN: n,
      profile,
      badgeLabel: tag,
      args: [n],
      expectedReturn: isPrimeJs(n),
    };
  }

  // Floor 12 (Bài 27): def ucln(m, n) (Function Mode — % vs subtraction Euclid)
  if (kind === 'tower_f12_ucln_fn') {
    let m: number;
    let n: number;
    if (profile === 'BEST' || profile === 'SKEWED') {
      const g = randInt(rng, 1, 9);
      m = g * randInt(rng, 90, 180);
      n = g * randInt(rng, 1, 3);
    } else {
      const g = randInt(rng, 2, 14);
      m = g * randInt(rng, 35, 90);
      n = g * randInt(rng, 4, 15);
    }
    return {
      seed,
      sizeN: m,
      profile,
      badgeLabel: `(${m}, ${n})`,
      args: [m, n],
      expectedReturn: gcdJs(m, n),
    };
  }

  // Floor 13 (Bài 28): def nhuan(year) + def hople(year, month, day) (Grand Boss)
  const datePool: Array<[number, number, number, string]> = [
    [2024, 2, 29, '29/02/2024 · Nhuận'],
    [2023, 2, 29, '29/02/2023 · Không nhuận'],
    [2000, 2, 29, '29/02/2000 · Thế kỉ nhuận'],
    [1900, 2, 29, '29/02/1900 · Thế kỉ thường'],
    [2026, 4, 31, '31/04/2026 · Tháng 30 ngày'],
    [2026, 11, 30, '30/11/2026 · Hợp lệ'],
    [2026, 13, 10, '10/13/2026 · Tháng > 12'],
    [2026, 0, 15, '15/00/2026 · Tháng 0'],
    [2025, 12, 31, '31/12/2025 · Cuối năm'],
    [2025, 9, 31, '31/09/2025 · Sai ngày'],
  ];
  const pickIdx =
    profile === 'BEST'
      ? randInt(rng, 6, 7) // invalid month -> instant early exit!
      : profile === 'SKEWED'
      ? randInt(rng, 0, 3) // Feb 29 leap year traps!
      : randInt(rng, 0, datePool.length - 1);
  const [y, m, d, label] = datePool[pickIdx];
  return {
    seed,
    sizeN: m,
    profile,
    badgeLabel: label,
    args: [y, m, d],
    expectedReturn: isValidDateJs(y, m, d),
  };
}
