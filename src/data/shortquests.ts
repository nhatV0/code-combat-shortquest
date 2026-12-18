/**
 * v8.0 — Đấu trường Code: ngân hàng đề theo cấp độ (Tin học 10 KNTT, Bài 16–28).
 *
 * Thuần dữ liệu: không import engine/UI, không có hàm. Dùng lại được cho chế độ PvP (v9).
 * Mỗi đề có: lời giải chuẩn lớp 10 (không dùng set/dict), code Robot, gợi ý 3 tầng.
 */

export type ArenaLevel = 1 | 2 | 3;

/** Loại "gần đúng ±1" cho Khiên: chỉ áp dụng cho đề trả về chỉ số hoặc số đếm (sửa B7). */
export type NearMissKind = 'index' | 'count' | 'none';

export interface ArenaExample {
  input: string;
  output: string;
}

export interface SanityCase {
  args: unknown[];
  expected: unknown;
}

export interface ArenaHints {
  /** Tầng 1 · Gợi mở: một câu hỏi. */
  ask: string;
  /** Tầng 2 · Hướng đi: gọi tên kỹ thuật. */
  direction: string;
  /** Tầng 3 · Khung code có chỗ trống ___ (không bao giờ là lời giải đầy đủ). */
  skeleton: string;
}

export interface ArenaProblem {
  id: string;
  level: ArenaLevel;
  fnName: 'solve';
  params: string[];
  /** Mô tả ngắn (≤ 12 từ). Cấp 1 hiện sẵn, cấp 2–3 ẩn tới lần sai thứ 2. */
  description: string;
  examples: [ArenaExample, ArenaExample, ArenaExample];
  hints: ArenaHints;
  nearMissKind: NearMissKind;
  sanityCases: SanityCase[];
  /** Lời giải chuẩn lớp 10: chỉ dùng kiến thức của cấp đó. */
  referenceSolution: string;
  /** Cấp 3: lời giải đúng nhưng kém hơn (để kiểm AC-03). */
  weakSolution?: string;
  botCode: string;
  botStrategyTag: string;
}

export interface ArenaLevelConfig {
  level: ArenaLevel;
  label: string;
  stars: number;
  roundTimeSec: number;
  roundsPerMatch: number;
  botMaxHp: number;
  /** Thời điểm Robot "nộp bài" giả lập (ms). Nộp đúng trước mốc này được +5 sát thương. */
  botSubmitMs: number;
  maxN: number;
  maxSolutionLines: number;
  showDescription: boolean;
  /** Máu mất khi nộp sai (hiệp vẫn tiếp tục). */
  wrongDamage: number;
  /** Máu mất khi hết giờ (hiệp kết thúc). */
  timeoutDamage: number;
}

export const ARENA_LEVELS: Record<ArenaLevel, ArenaLevelConfig> = {
  1: {
    level: 1,
    label: 'Tân thủ',
    stars: 1,
    roundTimeSec: 120,
    roundsPerMatch: 3,
    botMaxHp: 90,
    botSubmitMs: 100_000,
    maxN: 10,
    maxSolutionLines: 6,
    showDescription: true,
    wrongDamage: 5,
    timeoutDamage: 20,
  },
  2: {
    level: 2,
    label: 'Trung cấp',
    stars: 2,
    roundTimeSec: 100,
    roundsPerMatch: 4,
    botMaxHp: 120,
    botSubmitMs: 75_000,
    maxN: 20,
    maxSolutionLines: 10,
    showDescription: false,
    wrongDamage: 8,
    timeoutDamage: 25,
  },
  3: {
    level: 3,
    label: 'Thử thách',
    stars: 3,
    roundTimeSec: 80,
    roundsPerMatch: 5,
    botMaxHp: 150,
    botSubmitMs: 55_000,
    maxN: 40,
    maxSolutionLines: 15,
    showDescription: false,
    wrongDamage: 10,
    timeoutDamage: 30,
  },
};

export const ALL_LEVELS: ArenaLevel[] = [1, 2, 3];

// ---------------------------------------------------------------------------
// CẤP 1 · TÂN THỦ — biến, if, for ... in range, return, phép toán (≤ 6 dòng, N ≤ 10)
// ---------------------------------------------------------------------------

const LEVEL1: ArenaProblem[] = [
  {
    id: 'l1-sum-even',
    level: 1,
    fnName: 'solve',
    params: ['n'],
    description: 'Tổng các số chẵn từ 1 đến n',
    examples: [
      { input: '4', output: '6' },
      { input: '7', output: '12' },
      { input: '1', output: '0' },
    ],
    hints: {
      ask: 'Với n = 4, những số chẵn nào không vượt quá 4?',
      direction: 'Duyệt i từ 1 đến n, cộng i vào tổng khi i chia hết cho 2.',
      skeleton: 'def solve(n):\n    s = 0\n    for i in range(1, ___):\n        if ___:\n            s = s + i\n    return s',
    },
    nearMissKind: 'none',
    sanityCases: [
      { args: [10], expected: 30 },
      { args: [5], expected: 6 },
      { args: [2], expected: 2 },
      { args: [9], expected: 20 },
    ],
    referenceSolution: `def solve(n):
    s = 0
    for i in range(1, n + 1):
        if i % 2 == 0:
            s = s + i
    return s
`,
    botStrategyTag: 'Cộng dồn chậm',
    botCode: `def solve(n):
    s = 0
    i = 0
    while i <= n:
        if i % 2 == 0:
            s = s + i
        i = i + 1
    return s
`,
  },
  {
    id: 'l1-count-div3',
    level: 1,
    fnName: 'solve',
    params: ['n'],
    description: 'Đếm các số từ 1 đến n chia hết cho 3',
    examples: [
      { input: '9', output: '3' },
      { input: '10', output: '3' },
      { input: '2', output: '0' },
    ],
    hints: {
      ask: 'Với n = 9, những số nào chia hết cho 3?',
      direction: 'Duyệt từ 1 đến n, tăng biến đếm khi i % 3 == 0.',
      skeleton: 'def solve(n):\n    dem = 0\n    for i in range(1, n + 1):\n        if ___:\n            dem = ___\n    return dem',
    },
    nearMissKind: 'count',
    sanityCases: [
      { args: [6], expected: 2 },
      { args: [3], expected: 1 },
      { args: [1], expected: 0 },
      { args: [8], expected: 2 },
    ],
    referenceSolution: `def solve(n):
    dem = 0
    for i in range(1, n + 1):
        if i % 3 == 0:
            dem = dem + 1
    return dem
`,
    botStrategyTag: 'Đếm chậm',
    botCode: `def solve(n):
    dem = 0
    for i in range(n + 1):
        if i > 0 and i % 3 == 0:
            dem = dem + 1
    return dem
`,
  },
  {
    id: 'l1-max3',
    level: 1,
    fnName: 'solve',
    params: ['a', 'b', 'c'],
    description: 'Số lớn nhất trong ba số',
    examples: [
      { input: '3, 9, 5', output: '9' },
      { input: '7, 2, 7', output: '7' },
      { input: '1, 4, 8', output: '8' },
    ],
    hints: {
      ask: 'Ở ví dụ 1, số nào lớn hơn cả hai số còn lại?',
      direction: 'Dùng if so a với cả b và c, rồi so b với c.',
      skeleton: 'def solve(a, b, c):\n    if a >= b and a >= ___:\n        return a\n    if ___:\n        return b\n    return c',
    },
    nearMissKind: 'none',
    sanityCases: [
      { args: [10, 1, 2], expected: 10 },
      { args: [2, 10, 1], expected: 10 },
      { args: [5, 5, 5], expected: 5 },
      { args: [1, 2, 3], expected: 3 },
    ],
    referenceSolution: `def solve(a, b, c):
    if a >= b and a >= c:
        return a
    if b >= c:
        return b
    return c
`,
    botStrategyTag: 'Giữ số lớn',
    botCode: `def solve(a, b, c):
    m = a
    if b > m:
        m = b
    if c > m:
        m = c
    return m
`,
  },
  {
    id: 'l1-factorial',
    level: 1,
    fnName: 'solve',
    params: ['n'],
    description: 'Tích 1 × 2 × ... × n',
    examples: [
      { input: '3', output: '6' },
      { input: '5', output: '120' },
      { input: '1', output: '1' },
    ],
    hints: {
      ask: 'Ví dụ 1: 6 bằng tích của những số nào?',
      direction: 'Bắt đầu p = 1, nhân dần p với i chạy từ 1 đến n.',
      skeleton: 'def solve(n):\n    p = ___\n    for i in range(1, n + 1):\n        p = ___\n    return p',
    },
    nearMissKind: 'none',
    sanityCases: [
      { args: [4], expected: 24 },
      { args: [6], expected: 720 },
      { args: [2], expected: 2 },
      { args: [7], expected: 5040 },
    ],
    referenceSolution: `def solve(n):
    p = 1
    for i in range(1, n + 1):
        p = p * i
    return p
`,
    botStrategyTag: 'Nhân chậm',
    botCode: `def solve(n):
    p = 1
    i = n
    while i > 1:
        p = p * i
        i = i - 1
    return p
`,
  },
  {
    id: 'l1-abs-diff',
    level: 1,
    fnName: 'solve',
    params: ['a', 'b'],
    description: 'Số lớn trừ số bé',
    examples: [
      { input: '3, 8', output: '5' },
      { input: '9, 2', output: '7' },
      { input: '4, 4', output: '0' },
    ],
    hints: {
      ask: 'Ví dụ 1 và 2: lấy số nào trừ số nào?',
      direction: 'Dùng if để biết a hay b lớn hơn, rồi lấy lớn trừ bé.',
      skeleton: 'def solve(a, b):\n    if a > b:\n        return ___\n    return ___',
    },
    nearMissKind: 'none',
    sanityCases: [
      { args: [10, 1], expected: 9 },
      { args: [1, 10], expected: 9 },
      { args: [6, 6], expected: 0 },
      { args: [2, 5], expected: 3 },
    ],
    referenceSolution: `def solve(a, b):
    if a > b:
        return a - b
    return b - a
`,
    botStrategyTag: 'Trừ dần',
    botCode: `def solve(a, b):
    d = a - b
    if d < 0:
        d = 0 - d
    return d
`,
  },
  {
    id: 'l1-sum-range',
    level: 1,
    fnName: 'solve',
    params: ['a', 'b'],
    description: 'Tổng các số nguyên từ a đến b',
    examples: [
      { input: '1, 4', output: '10' },
      { input: '3, 5', output: '12' },
      { input: '6, 6', output: '6' },
    ],
    hints: {
      ask: 'Ví dụ 2: 12 là tổng của những số nào?',
      direction: 'Duyệt i từ a đến b (tính cả b), cộng dồn vào tổng.',
      skeleton: 'def solve(a, b):\n    s = 0\n    for i in range(a, ___):\n        s = ___\n    return s',
    },
    nearMissKind: 'none',
    sanityCases: [
      { args: [2, 4], expected: 9 },
      { args: [1, 10], expected: 55 },
      { args: [5, 7], expected: 18 },
      { args: [9, 9], expected: 9 },
    ],
    referenceSolution: `def solve(a, b):
    s = 0
    for i in range(a, b + 1):
        s = s + i
    return s
`,
    botStrategyTag: 'Cộng chậm',
    botCode: `def solve(a, b):
    s = 0
    i = a
    while i <= b:
        s = s + i
        i = i + 1
    return s
`,
  },
];

// ---------------------------------------------------------------------------
// CẤP 2 · TRUNG CẤP — + list: duyệt, len, chỉ số, append, xâu cơ bản (≤ 10 dòng, N ≤ 20)
// ---------------------------------------------------------------------------

const LEVEL2: ArenaProblem[] = [
  {
    id: 'l2-find-index',
    level: 2,
    fnName: 'solve',
    params: ['nums', 'x'],
    description: 'Vị trí đầu tiên của x, không có thì -1',
    examples: [
      { input: '[4, 9, 2, 7], 2', output: '2' },
      { input: '[5, 1, 8], 5', output: '0' },
      { input: '[1, 3, 6], 4', output: '-1' },
    ],
    hints: {
      ask: 'Ví dụ 1: số 2 nằm ở ô thứ mấy, đếm từ 0?',
      direction: 'Duyệt i theo chỉ số, gặp nums[i] == x thì trả về i ngay.',
      skeleton: 'def solve(nums, x):\n    for i in range(___):\n        if nums[i] == ___:\n            return i\n    return ___',
    },
    nearMissKind: 'index',
    sanityCases: [
      { args: [[9, 4, 6, 4], 4], expected: 1 },
      { args: [[7, 2, 8], 9], expected: -1 },
      { args: [[3], 3], expected: 0 },
      { args: [[1, 5, 2, 8, 6], 6], expected: 4 },
    ],
    referenceSolution: `def solve(nums, x):
    for i in range(len(nums)):
        if nums[i] == x:
            return i
    return -1
`,
    botStrategyTag: 'Quét hết mảng',
    botCode: `def solve(nums, x):
    ans = -1
    for i in range(len(nums)):
        if nums[i] == x and ans == -1:
            ans = i
    return ans
`,
  },
  {
    id: 'l2-count-greater',
    level: 2,
    fnName: 'solve',
    params: ['nums', 'x'],
    description: 'Đếm số phần tử lớn hơn x',
    examples: [
      { input: '[4, 9, 2, 7], 5', output: '2' },
      { input: '[1, 2, 3], 3', output: '0' },
      { input: '[8, 8, 1], 0', output: '3' },
    ],
    hints: {
      ask: 'Ví dụ 1: những số nào lớn hơn 5?',
      direction: 'Duyệt từng phần tử, tăng biến đếm khi phần tử > x.',
      skeleton: 'def solve(nums, x):\n    dem = 0\n    for v in nums:\n        if ___:\n            dem = dem + 1\n    return ___',
    },
    nearMissKind: 'count',
    sanityCases: [
      { args: [[5, 6, 7], 5], expected: 2 },
      { args: [[1, 1, 1], 1], expected: 0 },
      { args: [[10, 3, 12, 4], 3], expected: 3 },
      { args: [[2], 1], expected: 1 },
    ],
    referenceSolution: `def solve(nums, x):
    dem = 0
    for v in nums:
        if v > x:
            dem = dem + 1
    return dem
`,
    botStrategyTag: 'Quét chỉ số',
    botCode: `def solve(nums, x):
    dem = 0
    for i in range(len(nums)):
        if nums[i] > x:
            dem = dem + 1
    return dem
`,
  },
  {
    id: 'l2-reverse',
    level: 2,
    fnName: 'solve',
    params: ['nums'],
    description: 'Danh sách theo thứ tự ngược lại',
    examples: [
      { input: '[1, 2, 3]', output: '[3, 2, 1]' },
      { input: '[5, 9]', output: '[9, 5]' },
      { input: '[7]', output: '[7]' },
    ],
    hints: {
      ask: 'Ví dụ 1: phần tử cuối của input nằm ở đâu trong output?',
      direction: 'Duyệt chỉ số từ cuối về đầu, append từng phần tử vào list mới.',
      skeleton: 'def solve(nums):\n    kq = []\n    for i in range(len(nums) - 1, ___, -1):\n        kq.append(___)\n    return kq',
    },
    nearMissKind: 'none',
    sanityCases: [
      { args: [[4, 8, 15, 16]], expected: [16, 15, 8, 4] },
      { args: [[2, 2, 3]], expected: [3, 2, 2] },
      { args: [[]], expected: [] },
      { args: [[9, 1]], expected: [1, 9] },
    ],
    referenceSolution: `def solve(nums):
    kq = []
    for i in range(len(nums) - 1, -1, -1):
        kq.append(nums[i])
    return kq
`,
    botStrategyTag: 'Chèn đầu',
    botCode: `def solve(nums):
    kq = []
    for v in nums:
        kq.insert(0, v)
    return kq
`,
  },
  {
    id: 'l2-my-max',
    level: 2,
    fnName: 'solve',
    params: ['nums'],
    description: 'Giá trị lớn nhất trong danh sách',
    examples: [
      { input: '[4, 9, 2]', output: '9' },
      { input: '[3, 3, 1]', output: '3' },
      { input: '[-5, -2, -8]', output: '-2' },
    ],
    hints: {
      ask: 'Ví dụ 3: vì sao kết quả là -2 chứ không phải 0?',
      direction: 'Gán m = nums[0], duyệt tiếp và giữ lại giá trị lớn hơn.',
      skeleton: 'def solve(nums):\n    m = ___\n    for v in nums:\n        if ___:\n            m = v\n    return m',
    },
    nearMissKind: 'none',
    sanityCases: [
      { args: [[1, 7, 3, 7]], expected: 7 },
      { args: [[-9, -4]], expected: -4 },
      { args: [[6]], expected: 6 },
      { args: [[2, 11, 5, 0]], expected: 11 },
    ],
    referenceSolution: `def solve(nums):
    m = nums[0]
    for v in nums:
        if v > m:
            m = v
    return m
`,
    botStrategyTag: 'Quét chỉ số',
    botCode: `def solve(nums):
    m = nums[0]
    for i in range(1, len(nums)):
        if nums[i] > m:
            m = nums[i]
    return m
`,
  },
  {
    id: 'l2-count-char',
    level: 2,
    fnName: 'solve',
    params: ['s', 'c'],
    description: 'Số lần kí tự c xuất hiện trong xâu s',
    examples: [
      { input: '"banana", "a"', output: '3' },
      { input: '"hello", "l"', output: '2' },
      { input: '"abc", "z"', output: '0' },
    ],
    hints: {
      ask: 'Ví dụ 1: đếm từng chữ "a" trong "banana" được mấy?',
      direction: 'Duyệt từng kí tự của xâu, tăng biến đếm khi kí tự == c.',
      skeleton: 'def solve(s, c):\n    dem = 0\n    for ch in ___:\n        if ___:\n            dem = dem + 1\n    return dem',
    },
    nearMissKind: 'count',
    sanityCases: [
      { args: ['mississippi', 's'], expected: 4 },
      { args: ['tin hoc', 'o'], expected: 1 },
      { args: ['aaaa', 'a'], expected: 4 },
      { args: ['python', 'x'], expected: 0 },
    ],
    referenceSolution: `def solve(s, c):
    dem = 0
    for ch in s:
        if ch == c:
            dem = dem + 1
    return dem
`,
    botStrategyTag: 'Quét chỉ số',
    botCode: `def solve(s, c):
    dem = 0
    for i in range(len(s)):
        if s[i] == c:
            dem = dem + 1
    return dem
`,
  },
  {
    id: 'l2-evens',
    level: 2,
    fnName: 'solve',
    params: ['nums'],
    description: 'Lấy các số chẵn, giữ nguyên thứ tự',
    examples: [
      { input: '[3, 4, 8, 1]', output: '[4, 8]' },
      { input: '[1, 5]', output: '[]' },
      { input: '[2, 2, 7]', output: '[2, 2]' },
    ],
    hints: {
      ask: 'Ví dụ 1: vì sao 3 và 1 bị bỏ đi?',
      direction: 'Tạo list rỗng, append phần tử nào chia hết cho 2.',
      skeleton: 'def solve(nums):\n    kq = ___\n    for v in nums:\n        if ___:\n            kq.append(v)\n    return kq',
    },
    nearMissKind: 'none',
    sanityCases: [
      { args: [[10, 3, 6]], expected: [10, 6] },
      { args: [[7, 9]], expected: [] },
      { args: [[0, 1, 2]], expected: [0, 2] },
      { args: [[4]], expected: [4] },
    ],
    referenceSolution: `def solve(nums):
    kq = []
    for v in nums:
        if v % 2 == 0:
            kq.append(v)
    return kq
`,
    botStrategyTag: 'Quét chỉ số',
    botCode: `def solve(nums):
    kq = []
    for i in range(len(nums)):
        if nums[i] % 2 == 0:
            kq.append(nums[i])
    return kq
`,
  },
];

// ---------------------------------------------------------------------------
// CẤP 3 · THỬ THÁCH — + vòng lặp lồng, dừng sớm, hàm tự viết (≤ 15 dòng, N ≤ 40)
// ---------------------------------------------------------------------------

const LEVEL3: ArenaProblem[] = [
  {
    id: 'l3-max-profit',
    level: 3,
    fnName: 'solve',
    params: ['prices'],
    description: 'Lãi lớn nhất khi mua trước, bán sau',
    examples: [
      { input: '[7, 1, 5, 3, 6]', output: '5' },
      { input: '[9, 6, 3, 1]', output: '0' },
      { input: '[2, 8, 1, 4]', output: '6' },
    ],
    hints: {
      ask: 'Ví dụ 1: mua ngày giá 1, bán ngày nào lãi nhất?',
      direction: 'Đi một lượt: giữ giá thấp nhất đã gặp và lãi tốt nhất.',
      skeleton: 'def solve(prices):\n    low = prices[0]\n    best = 0\n    for p in prices:\n        if p < low:\n            low = ___\n        if ___ > best:\n            best = p - low\n    return best',
    },
    nearMissKind: 'none',
    sanityCases: [
      { args: [[5, 2, 9, 1, 7]], expected: 7 },
      { args: [[8, 5, 4, 2]], expected: 0 },
      { args: [[3, 3]], expected: 0 },
      { args: [[1, 10]], expected: 9 },
    ],
    referenceSolution: `def solve(prices):
    low = prices[0]
    best = 0
    for p in prices:
        if p < low:
            low = p
        if p - low > best:
            best = p - low
    return best
`,
    weakSolution: `def solve(prices):
    best = 0
    n = len(prices)
    for i in range(n):
        for j in range(i + 1, n):
            if prices[j] - prices[i] > best:
                best = prices[j] - prices[i]
    return best
`,
    botStrategyTag: 'Hai lượt quét',
    botCode: `def solve(prices):
    lows = []
    low = prices[0]
    for p in prices:
        if p < low:
            low = p
        lows.append(low)
    best = 0
    for i in range(len(prices)):
        if prices[i] - lows[i] > best:
            best = prices[i] - lows[i]
    return best
`,
  },
  {
    id: 'l3-first-dup',
    level: 3,
    fnName: 'solve',
    params: ['nums'],
    description: 'Giá trị đầu tiên bị lặp lại, không có thì -1',
    examples: [
      { input: '[2, 5, 1, 5, 2]', output: '5' },
      { input: '[3, 1, 4, 3]', output: '3' },
      { input: '[1, 2, 3]', output: '-1' },
    ],
    hints: {
      ask: 'Ví dụ 1: đọc từ trái sang, số nào gặp lại sớm nhất?',
      direction: 'Ghi các số đã gặp vào list, gặp lại thì trả về ngay.',
      skeleton: 'def solve(nums):\n    da_gap = []\n    for v in nums:\n        if v in ___:\n            return v\n        da_gap.___(v)\n    return -1',
    },
    nearMissKind: 'none',
    sanityCases: [
      { args: [[8, 4, 2, 4, 8]], expected: 4 },
      { args: [[10, 20, 30, 40]], expected: -1 },
      { args: [[6, 6]], expected: 6 },
      { args: [[1, 2, 3, 2, 1]], expected: 2 },
    ],
    referenceSolution: `def solve(nums):
    da_gap = []
    for v in nums:
        if v in da_gap:
            return v
        da_gap.append(v)
    return -1
`,
    weakSolution: `def solve(nums):
    kq = -1
    vt = len(nums)
    for i in range(len(nums)):
        for j in range(i + 1, len(nums)):
            if nums[i] == nums[j] and j < vt:
                vt = j
                kq = nums[i]
    return kq
`,
    botStrategyTag: 'So từng cặp',
    botCode: `def solve(nums):
    for j in range(1, len(nums)):
        for i in range(j):
            if nums[i] == nums[j]:
                return nums[j]
    return -1
`,
  },
  {
    id: 'l3-pair-sum',
    level: 3,
    fnName: 'solve',
    params: ['nums', 'k'],
    description: 'Cặp vị trí [i, j] đầu tiên có tổng bằng k',
    examples: [
      { input: '[2, 7, 11, 15], 9', output: '[0, 1]' },
      { input: '[3, 2, 4], 6', output: '[1, 2]' },
      { input: '[1, 2, 3], 9', output: '[-1, -1]' },
    ],
    hints: {
      ask: 'Ví dụ 2: hai số nào cộng lại bằng 6?',
      direction: 'Hai vòng for lồng nhau (j chạy sau i), tìm thấy thì return ngay.',
      skeleton: 'def solve(nums, k):\n    n = len(nums)\n    for i in range(n):\n        for j in range(___, n):\n            if ___ == k:\n                return [i, j]\n    return [-1, -1]',
    },
    nearMissKind: 'index',
    sanityCases: [
      { args: [[4, 1, 8, 5], 9], expected: [0, 3] },
      { args: [[2, 5, 9], 20], expected: [-1, -1] },
      { args: [[5, 5], 10], expected: [0, 1] },
      { args: [[1, 6, 3, 4], 7], expected: [0, 1] },
    ],
    referenceSolution: `def solve(nums, k):
    n = len(nums)
    for i in range(n):
        for j in range(i + 1, n):
            if nums[i] + nums[j] == k:
                return [i, j]
    return [-1, -1]
`,
    weakSolution: `def solve(nums, k):
    kq = [-1, -1]
    n = len(nums)
    for i in range(n):
        for j in range(n):
            if i < j and nums[i] + nums[j] == k and kq[0] == -1:
                kq = [i, j]
    return kq
`,
    botStrategyTag: 'Vét cặp đầy đủ',
    botCode: `def solve(nums, k):
    n = len(nums)
    for i in range(n):
        for j in range(n):
            if i < j and nums[i] + nums[j] == k:
                return [i, j]
    return [-1, -1]
`,
  },
  {
    id: 'l3-majority',
    level: 3,
    fnName: 'solve',
    params: ['nums'],
    description: 'Phần tử xuất hiện nhiều hơn nửa danh sách',
    examples: [
      { input: '[3, 2, 3]', output: '3' },
      { input: '[2, 2, 1, 1, 2]', output: '2' },
      { input: '[7, 7, 7, 4]', output: '7' },
    ],
    hints: {
      ask: 'Ví dụ 2: số 2 xuất hiện mấy lần trên tổng 5 phần tử?',
      direction: 'Với từng số, đếm số lần xuất hiện; vượt nửa thì return ngay.',
      skeleton: 'def solve(nums):\n    n = len(nums)\n    for x in nums:\n        dem = 0\n        for y in nums:\n            if ___:\n                dem = dem + 1\n        if dem > ___:\n            return x\n    return -1',
    },
    nearMissKind: 'none',
    sanityCases: [
      { args: [[4, 9, 4, 4, 2]], expected: 4 },
      { args: [[1, 5, 5, 5, 2, 5]], expected: 5 },
      { args: [[8]], expected: 8 },
      { args: [[6, 1, 6]], expected: 6 },
    ],
    referenceSolution: `def solve(nums):
    n = len(nums)
    for x in nums:
        dem = 0
        for y in nums:
            if y == x:
                dem = dem + 1
        if dem > n // 2:
            return x
    return -1
`,
    weakSolution: `def solve(nums):
    n = len(nums)
    kq = -1
    for x in nums:
        dem = 0
        for y in nums:
            if y == x:
                dem = dem + 1
        if dem > n // 2:
            kq = x
    return kq
`,
    botStrategyTag: 'Đếm từng số',
    botCode: `def solve(nums):
    n = len(nums)
    for i in range(n):
        dem = 0
        for j in range(n):
            if nums[j] == nums[i]:
                dem = dem + 1
        if dem * 2 > n:
            return nums[i]
    return -1
`,
  },
  {
    id: 'l3-count-primes',
    level: 3,
    fnName: 'solve',
    params: ['n'],
    description: 'Đếm số nguyên tố từ 2 đến n',
    examples: [
      { input: '10', output: '4' },
      { input: '2', output: '1' },
      { input: '20', output: '8' },
    ],
    hints: {
      ask: 'Ví dụ 1: những số nào ≤ 10 chỉ chia hết cho 1 và chính nó?',
      direction: 'Viết hàm la_nguyen_to(x); gặp ước đầu tiên thì return False ngay.',
      skeleton: 'def la_nguyen_to(x):\n    for d in range(2, x):\n        if x % d == 0:\n            return ___\n    return ___\n\ndef solve(n):\n    dem = 0\n    for x in range(2, n + 1):\n        if ___:\n            dem = dem + 1\n    return dem',
    },
    nearMissKind: 'count',
    sanityCases: [
      { args: [13], expected: 6 },
      { args: [1], expected: 0 },
      { args: [30], expected: 10 },
      { args: [5], expected: 3 },
    ],
    referenceSolution: `def la_nguyen_to(x):
    for d in range(2, x):
        if x % d == 0:
            return False
    return True

def solve(n):
    dem = 0
    for x in range(2, n + 1):
        if la_nguyen_to(x):
            dem = dem + 1
    return dem
`,
    weakSolution: `def so_uoc(x):
    dem = 0
    for d in range(1, x + 1):
        if x % d == 0:
            dem = dem + 1
    return dem

def solve(n):
    kq = 0
    for x in range(2, n + 1):
        if so_uoc(x) == 2:
            kq = kq + 1
    return kq
`,
    botStrategyTag: 'Thử ước tới x',
    botCode: `def solve(n):
    dem = 0
    for x in range(2, n + 1):
        ok = True
        for d in range(2, x):
            if x % d == 0:
                ok = False
        if ok:
            dem = dem + 1
    return dem
`,
  },
  {
    id: 'l3-longest-run',
    level: 3,
    fnName: 'solve',
    params: ['nums'],
    description: 'Độ dài đoạn tăng liên tiếp dài nhất',
    examples: [
      { input: '[1, 2, 0, 3, 4, 5]', output: '4' },
      { input: '[5, 4, 3]', output: '1' },
      { input: '[2, 2, 3]', output: '2' },
    ],
    hints: {
      ask: 'Ví dụ 1: đoạn 0, 3, 4, 5 dài mấy phần tử?',
      direction: 'Đi một lượt: số sau lớn hơn thì cur tăng, ngược lại cur về 1.',
      skeleton: 'def solve(nums):\n    best = 1\n    cur = 1\n    for i in range(1, len(nums)):\n        if nums[i] > ___:\n            cur = cur + 1\n        else:\n            cur = ___\n        if cur > best:\n            best = cur\n    return best',
    },
    nearMissKind: 'count',
    sanityCases: [
      { args: [[1, 2, 3, 1, 2]], expected: 3 },
      { args: [[9]], expected: 1 },
      { args: [[3, 1, 2, 3, 4]], expected: 4 },
      { args: [[4, 4, 4]], expected: 1 },
    ],
    referenceSolution: `def solve(nums):
    best = 1
    cur = 1
    for i in range(1, len(nums)):
        if nums[i] > nums[i - 1]:
            cur = cur + 1
        else:
            cur = 1
        if cur > best:
            best = cur
    return best
`,
    weakSolution: `def solve(nums):
    best = 1
    n = len(nums)
    for i in range(n):
        dai = 1
        con_tang = True
        for j in range(i + 1, n):
            if con_tang and nums[j] > nums[j - 1]:
                dai = dai + 1
            else:
                con_tang = False
        if dai > best:
            best = dai
    return best
`,
    botStrategyTag: 'Đếm từ mỗi điểm đầu',
    botCode: `def solve(nums):
    best = 1
    n = len(nums)
    for i in range(n):
        dai = 1
        for j in range(i + 1, n):
            if nums[j] > nums[j - 1]:
                dai = dai + 1
            else:
                break
        if dai > best:
            best = dai
    return best
`,
  },
];

export const ARENA_PROBLEMS: ArenaProblem[] = [...LEVEL1, ...LEVEL2, ...LEVEL3];

export function getProblemsForLevel(level: ArenaLevel): ArenaProblem[] {
  return ARENA_PROBLEMS.filter((p) => p.level === level);
}

export function getProblemById(id: string): ArenaProblem | undefined {
  return ARENA_PROBLEMS.find((p) => p.id === id);
}

/** Code mẫu: chỉ có dòng def, không có comment lộ đáp án (sửa B6). */
export function buildStarterCode(problem: ArenaProblem): string {
  return `def ${problem.fnName}(${problem.params.join(', ')}):\n    `;
}
