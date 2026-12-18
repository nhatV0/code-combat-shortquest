import type { TowerFloorSpec } from './types';

export const STAGE2_FLOORS: TowerFloorSpec[] = [
  // =========================================================================
  // TẦNG 4 — BÀI 19: CÂU LỆNH RẼ NHÁNH IF
  // =========================================================================
  {
    floor: 4,
    lessonNumber: 19,
    lessonTitle: 'Câu lệnh rẽ nhánh if',
    stageGroup: 2,
    execMode: 'script',
    boss: {
      bossName: 'Sentinel-19',
      bossTitle: 'Boss Tầng 4 · Tiền Điện Bậc Thang',
      bossHp: 70,
      roundTimeSec: 75,
      execMode: 'script',
      fnSignature: '1 dòng input: k (kWh) · In: tổng tiền',
      promptShort: 'Nhập số điện k = int(input()). Tính tiền theo 3 bậc: 50 số đầu 1678đ; từ số 51–100 giá 1734đ; trên 100 giá 2014đ. Dùng if/elif/else để thắng tốc độ Bot!',
      starterCode: 'k = int(input())\n# Dùng if / elif / else tính tổng tiền điện và in ra\n',
      examples: [
        { inputLabel: '40', outputLabel: '67120' },
        { inputLabel: '80', outputLabel: '135920' },
        { inputLabel: '120', outputLabel: '210880' },
      ],
      hintLine: 'if k <= 50: tien = k * 1678 | elif k <= 100: tien = 50*1678 + (k-50)*1734 | else: ...',
      generator: 'tower_f04_electricity',
      matchMode: 'tokens',
      sanityCases: [
        { stdinLines: ['40'], expectedStdout: '67120' },
        { stdinLines: ['80'], expectedStdout: '135920' },
        { stdinLines: ['120'], expectedStdout: '210880' },
      ],
      botStrategyTag: '3 khối if rời kiểm tra dư thừa',
      botCode: `k = int(input())
tien = 0
if k <= 50:
    tien = k * 1678
if k > 50 and k <= 100:
    b1 = 50 * 1678
    b2 = (k - 50) * 1734
    tien = b1 + b2
if k > 100:
    b1 = 50 * 1678
    b2 = 50 * 1734
    b3 = (k - 100) * 2014
    tien = b1 + b2 + b3
print(tien)
`,
      optimalReferenceCode: `k = int(input())
if k <= 50:
    print(k * 1678)
elif k <= 100:
    print(83900 + (k - 50) * 1734)
else:
    print(170600 + (k - 100) * 2014)
`,
    },
  },

  // =========================================================================
  // TẦNG 5 — BÀI 20: CÂU LỆNH LẶP FOR
  // =========================================================================
  {
    floor: 5,
    lessonNumber: 20,
    lessonTitle: 'Câu lệnh lặp for',
    stageGroup: 2,
    execMode: 'script',
    boss: {
      bossName: 'Sentinel-20',
      bossTitle: 'Boss Tầng 5 · Gà & Chó Tổng Quát',
      bossHp: 70,
      roundTimeSec: 75,
      execMode: 'script',
      fnSignature: '2 dòng input: C (tổng con), L (tổng chân) · In: ga cho',
      promptShort: 'Nhập tổng con C và tổng chân L (gà 2 chân, chó 4 chân). Tìm và in "ga cho". Tối ưu 1 vòng for thay vì 2 vòng lồng nhau của Bot!',
      starterCode: 'C = int(input())\nL = int(input())\n# Tìm số gà và chó (gợi ý: cho = C - ga) rồi in: print(ga, cho)\n',
      examples: [
        { inputLabel: 'C=36, L=100', outputLabel: '22 14' },
        { inputLabel: 'C=10, L=28', outputLabel: '6 4' },
        { inputLabel: 'C=15, L=44', outputLabel: '8 7' },
      ],
      hintLine: 'for ga in range(C + 1): cho = C - ga; if 2*ga + 4*cho == L: print(ga, cho); break',
      generator: 'tower_f05_chicken_dog',
      matchMode: 'tokens',
      sanityCases: [
        { stdinLines: ['10', '28'], expectedStdout: '6 4' },
        { stdinLines: ['15', '44'], expectedStdout: '8 7' },
      ],
      botStrategyTag: '2 vòng for lồng nhau O(C²)',
      botCode: `C = int(input())
L = int(input())
ans_ga = 0
ans_cho = 0
for ga in range(C + 1):
    for cho in range(C + 1):
        if ga + cho == C and 2 * ga + 4 * cho == L:
            ans_ga = ga
            ans_cho = cho
print(ans_ga, ans_cho)
`,
      optimalReferenceCode: `C = int(input())
L = int(input())
for ga in range(C + 1):
    cho = C - ga
    if 2 * ga + 4 * cho == L:
        print(ga, cho)
        break
`,
    },
  },

  // =========================================================================
  // TẦNG 6 — BÀI 21: CÂU LỆNH LẶP WHILE
  // =========================================================================
  {
    floor: 6,
    lessonNumber: 21,
    lessonTitle: 'Câu lệnh lặp while',
    stageGroup: 2,
    execMode: 'script',
    boss: {
      bossName: 'Sentinel-21',
      bossTitle: 'Boss Chặng 2 · Bước Nhảy While',
      bossHp: 70,
      roundTimeSec: 75,
      execMode: 'script',
      fnSignature: '1 dòng input: N · In: tổng 1 + 4 + 7 + ... < N',
      promptShort: 'Nhập N = int(input()). Dùng while tính tổng các số chia 3 dư 1 nhỏ hơn N (1 + 4 + 7 + ... < N). Nhảy thẳng bước +3 để cắt 66% số bước so với Bot!',
      starterCode: 'N = int(input())\n# Khởi tạo k = 1 và nhảy bước +3 bằng while\n',
      examples: [
        { inputLabel: '10', outputLabel: '12' },
        { inputLabel: '15', outputLabel: '35' },
        { inputLabel: '20', outputLabel: '70' },
      ],
      hintLine: 'S = 0; k = 1; while k < N: S += k; k += 3; print(S)',
      generator: 'tower_f06_while_step3',
      matchMode: 'tokens',
      sanityCases: [
        { stdinLines: ['10'], expectedStdout: '12' },
        { stdinLines: ['20'], expectedStdout: '70' },
      ],
      botStrategyTag: 'Tăng +1 từng số rồi lọc % 3 == 1',
      botCode: `N = int(input())
S = 0
k = 1
while k < N:
    if k % 3 == 1:
        S = S + k
    k = k + 1
print(S)
`,
      optimalReferenceCode: `N = int(input())
S = 0
k = 1
while k < N:
    S += k
    k += 3
print(S)
`,
    },
  },
];
