export interface QuestExample {
  inputLabel: string;
  outputLabel: string;
}

export interface SanityCase {
  args: unknown[];
  expected: unknown;
}

export type GeneratorKind =
  | 'find_index'
  | 'first_duplicate'
  | 'max_profit'
  | 'two_sum'
  | 'majority_element';

export interface ShortQuest {
  id: string;
  stage: 1 | 2 | 3 | 4 | 5;
  fnName: string;
  fnSignature: string;
  starterCode: string;
  examples: [QuestExample, QuestExample, QuestExample];
  hintLine: string;
  generator: GeneratorKind;
  sanityCases: SanityCase[];
  botCode: string;
  botStrategyTag: string;
}

export const SHORTQUESTS: ShortQuest[] = [
  {
    id: 'sq-01-find-index',
    stage: 1,
    fnName: 'solve',
    fnSignature: 'def solve(nums, target):',
    starterCode: 'def solve(nums, target):\n    # Trả về vị trí đầu tiên hoặc -1\n    \n',
    examples: [
      { inputLabel: '[4,9,2,7], 2', outputLabel: '2' },
      { inputLabel: '[5,1,8], 5', outputLabel: '0' },
      { inputLabel: '[1,3,6], 4', outputLabel: '-1' },
    ],
    hintLine: 'for i, x in enumerate(nums): if x == target: return i',
    generator: 'find_index',
    sanityCases: [
      { args: [[9, 4, 6, 4], 4], expected: 1 },
      { args: [[7, 2, 8], 9], expected: -1 },
    ],
    botStrategyTag: 'Quét hết mảng',
    botCode: `def solve(nums, target):
    ans = -1
    for i in range(len(nums)):
        if nums[i] == target and ans == -1:
            ans = i
    return ans
`,
  },
  {
    id: 'sq-02-first-dup',
    stage: 2,
    fnName: 'solve',
    fnSignature: 'def solve(nums):',
    starterCode: 'def solve(nums):\n    # Giá trị lặp đầu tiên hoặc -1\n    \n',
    examples: [
      { inputLabel: '[2,5,1,5,2]', outputLabel: '5' },
      { inputLabel: '[3,1,4,3]', outputLabel: '3' },
      { inputLabel: '[1,2,3]', outputLabel: '-1' },
    ],
    hintLine: 'seen = set()  # kiểm tra x in seen tốn 1 bước',
    generator: 'first_duplicate',
    sanityCases: [
      { args: [[8, 4, 2, 4, 8]], expected: 4 },
      { args: [[10, 20, 30, 40]], expected: -1 },
    ],
    botStrategyTag: 'Danh sách tuyến tính',
    botCode: `def solve(nums):
    seen = []
    for x in nums:
        if x in seen:
            return x
        seen.append(x)
    return -1
`,
  },
  {
    id: 'sq-03-max-profit',
    stage: 3,
    fnName: 'solve',
    fnSignature: 'def solve(prices):',
    starterCode: 'def solve(prices):\n    # Lãi lớn nhất (mua trước, bán sau)\n    \n',
    examples: [
      { inputLabel: '[7,1,5,3,6]', outputLabel: '5' },
      { inputLabel: '[9,6,3,1]', outputLabel: '0' },
      { inputLabel: '[2,8,1,4]', outputLabel: '6' },
    ],
    hintLine: 'Giữ low = prices[0], cập nhật best = max(best, p - low)',
    generator: 'max_profit',
    sanityCases: [
      { args: [[5, 2, 9, 1, 7]], expected: 7 },
      { args: [[8, 5, 4, 2]], expected: 0 },
    ],
    botStrategyTag: 'Vét cặp O(n²)',
    botCode: `def solve(prices):
    best = 0
    n = len(prices)
    for i in range(n):
        for j in range(i + 1, n):
            diff = prices[j] - prices[i]
            if diff > best:
                best = diff
    return best
`,
  },
  {
    id: 'sq-04-two-sum',
    stage: 4,
    fnName: 'solve',
    fnSignature: 'def solve(nums, k):',
    starterCode: 'def solve(nums, k):\n    # Cặp chỉ số [i, j] có tổng = k hoặc [-1, -1]\n    \n',
    examples: [
      { inputLabel: '[2,7,11,15], 9', outputLabel: '[0,1]' },
      { inputLabel: '[3,2,4], 6', outputLabel: '[1,2]' },
      { inputLabel: '[1,2,3], 9', outputLabel: '[-1,-1]' },
    ],
    hintLine: 'pos = {}  # nếu k - x in pos: return [pos[k - x], i]',
    generator: 'two_sum',
    sanityCases: [
      { args: [[4, 1, 8, 5], 9], expected: [1, 2] },
      { args: [[2, 5, 9], 20], expected: [-1, -1] },
    ],
    botStrategyTag: 'Sắp xếp + 2 con trỏ',
    botCode: `def solve(nums, k):
    pairs = []
    for i, x in enumerate(nums):
        pairs.append([x, i])
    pairs.sort()
    l, r = 0, len(pairs) - 1
    while l < r:
        s = pairs[l][0] + pairs[r][0]
        if s == k:
            a, b = pairs[l][1], pairs[r][1]
            return [a, b] if a < b else [b, a]
        if s < k:
            l += 1
        else:
            r -= 1
    return [-1, -1]
`,
  },
  {
    id: 'sq-05-majority',
    stage: 5,
    fnName: 'solve',
    fnSignature: 'def solve(nums):',
    starterCode: 'def solve(nums):\n    # Phần tử xuất hiện > len(nums)//2\n    \n',
    examples: [
      { inputLabel: '[3,2,3]', outputLabel: '3' },
      { inputLabel: '[2,2,1,1,2]', outputLabel: '2' },
      { inputLabel: '[7,7,7,4]', outputLabel: '7' },
    ],
    hintLine: 'cnt = {}  # dừng sớm ngay khi cnt[x] > len(nums) // 2',
    generator: 'majority_element',
    sanityCases: [
      { args: [[4, 9, 4, 4, 2]], expected: 4 },
      { args: [[1, 5, 5, 5, 2, 5]], expected: 5 },
    ],
    botStrategyTag: 'Boss AI · Sắp xếp O(n log n)',
    botCode: `def solve(nums):
    arr = sorted(nums)
    return arr[len(arr) // 2]
`,
  },
];

export function getQuestForStage(stage: number): ShortQuest {
  const clamped = Math.max(1, Math.min(SHORTQUESTS.length, stage));
  return SHORTQUESTS[clamped - 1];
}
