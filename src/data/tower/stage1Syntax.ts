import type { TowerFloorSpec } from './types';

export const STAGE1_FLOORS: TowerFloorSpec[] = [
  // =========================================================================
  // TẦNG 1 — BÀI 16: NGÔN NGỮ LẬP TRÌNH BẬC CAO VÀ PYTHON
  // =========================================================================
  {
    floor: 1,
    lessonNumber: 16,
    lessonTitle: 'Ngôn ngữ lập trình bậc cao và Python',
    stageGroup: 1,
    execMode: 'script',
    boss: {
      bossName: 'Sentinel-16',
      bossTitle: 'Boss Tầng 1 · Bảng Nhân Chuẩn',
      bossHp: 70,
      roundTimeSec: 90,
      execMode: 'script',
      fnSignature: 'Script Mode · In bảng nhân 5 (1 → 10)',
      promptShort: 'In đủ 10 dòng bảng nhân 5 từ "5 x 1 = 5" đến "5 x 10 = 50", bắt buộc tính tích bằng phép * trong print().',
      starterCode: '# In đủ 10 dòng bảng nhân 5 bằng biểu thức nhân *\nprint("5 x 1 =", 5 * 1)\nprint("5 x 2 =", 5 * 2)\n',
      examples: [
        { inputLabel: 'Dòng 1', outputLabel: '5 x 1 = 5' },
        { inputLabel: 'Dòng 5', outputLabel: '5 x 5 = 25' },
        { inputLabel: 'Dòng 10', outputLabel: '5 x 10 = 50' },
      ],
      hintLine: 'Viết đủ 10 dòng print("5 x k =", 5 * k) từ k = 1 đến k = 10.',
      generator: 'tower_f01_mul_table',
      matchMode: 'exact_lines',
      requireBinOp: '*',
      sanityCases: [
        {
          expectedStdout:
            '5 x 1 = 5\n5 x 2 = 10\n5 x 3 = 15\n5 x 4 = 20\n5 x 5 = 25\n5 x 6 = 30\n5 x 7 = 35\n5 x 8 = 40\n5 x 9 = 45\n5 x 10 = 50',
        },
      ],
      botStrategyTag: 'Gán rời từng biến trung gian',
      botCode: `a1 = 5 * 1
print("5 x 1 =", a1)
a2 = 5 * 2
print("5 x 2 =", a2)
a3 = 5 * 3
print("5 x 3 =", a3)
a4 = 5 * 4
print("5 x 4 =", a4)
a5 = 5 * 5
print("5 x 5 =", a5)
a6 = 5 * 6
print("5 x 6 =", a6)
a7 = 5 * 7
print("5 x 7 =", a7)
a8 = 5 * 8
print("5 x 8 =", a8)
a9 = 5 * 9
print("5 x 9 =", a9)
a10 = 5 * 10
print("5 x 10 =", a10)
`,
      optimalReferenceCode: `print("5 x 1 =", 5 * 1)
print("5 x 2 =", 5 * 2)
print("5 x 3 =", 5 * 3)
print("5 x 4 =", 5 * 4)
print("5 x 5 =", 5 * 5)
print("5 x 6 =", 5 * 6)
print("5 x 7 =", 5 * 7)
print("5 x 8 =", 5 * 8)
print("5 x 9 =", 5 * 9)
print("5 x 10 =", 5 * 10)
`,
    },
  },

  // =========================================================================
  // TẦNG 2 — BÀI 17: BIẾN VÀ LỆNH GÁN
  // =========================================================================
  {
    floor: 2,
    lessonNumber: 17,
    lessonTitle: 'Biến và lệnh gán',
    stageGroup: 1,
    execMode: 'script',
    boss: {
      bossName: 'Sentinel-17',
      bossTitle: 'Boss Tầng 2 · Bộ Tách Thời Gian',
      bossHp: 70,
      roundTimeSec: 90,
      execMode: 'script',
      fnSignature: 'Biến có sẵn: ss (giây) · In: ngay gio phut giay',
      promptShort: 'Biến ss (tổng số giây) đã được gán sẵn. Dùng //, % và đa gán tách ra ngay, gio, phut, giay (không đặt biến tên min) rồi in trên 1 dòng.',
      starterCode: '# Biến ss (số giây) đã được hệ thống gán sẵn!\n# Tách thành ngay, gio, phut, giay bằng // và %\n',
      examples: [
        { inputLabel: 'ss = 90061', outputLabel: '1 1 1 1' },
        { inputLabel: 'ss = 86400', outputLabel: '1 0 0 0' },
        { inputLabel: 'ss = 3665', outputLabel: '0 1 1 5' },
      ],
      hintLine: 'ngay, ss = ss // 86400, ss % 86400; gio, ss = ss // 3600, ss % 3600; phut, giay = ss // 60, ss % 60',
      generator: 'tower_f02_time_split',
      matchMode: 'tokens',
      sanityCases: [
        { preboundVars: { ss: 90061 }, expectedStdout: '1 1 1 1' },
        { preboundVars: { ss: 3665 }, expectedStdout: '0 1 1 5' },
      ],
      botStrategyTag: 'Tách rời nhiều bước trung gian',
      botCode: `sec_day = 24 * 60 * 60
ngay = ss // sec_day
du1 = ss - ngay * sec_day
sec_hour = 60 * 60
gio = du1 // sec_hour
du2 = du1 - gio * sec_hour
sec_min = 60
phut = du2 // sec_min
giay = du2 - phut * sec_min
out1 = str(ngay)
out2 = str(gio)
out3 = str(phut)
out4 = str(giay)
print(out1, out2, out3, out4)
`,
      optimalReferenceCode: `ngay, du = ss // 86400, ss % 86400
gio, du = du // 3600, du % 3600
phut, giay = du // 60, du % 60
print(ngay, gio, phut, giay)
`,
    },
  },

  // =========================================================================
  // TẦNG 3 — BÀI 18: CÁC LỆNH VÀO RA ĐƠN GIẢN
  // =========================================================================
  {
    floor: 3,
    lessonNumber: 18,
    lessonTitle: 'Các lệnh vào ra đơn giản',
    stageGroup: 1,
    execMode: 'script',
    boss: {
      bossName: 'Sentinel-18',
      bossTitle: 'Boss Chặng 1 · Tam Giác Heron',
      bossHp: 70,
      roundTimeSec: 90,
      execMode: 'script',
      fnSignature: '3 dòng input: a, b, c · In: round(C, 2) round(S, 2)',
      promptShort: 'Nhập 3 cạnh tam giác hợp lệ a, b, c bằng float(input()). Tính Chu vi C và Diện tích Heron S = (p*(p-a)*(p-b)*(p-c))**0.5, in round(C, 2) và round(S, 2).',
      starterCode: 'a = float(input())\nb = float(input())\nc = float(input())\n# Tính chu vi C, nửa chu vi p và diện tích S\n',
      examples: [
        { inputLabel: '3, 4, 5', outputLabel: '12 6' },
        { inputLabel: '6, 8, 10', outputLabel: '24 24' },
        { inputLabel: '7, 8, 9', outputLabel: '24 26.83' },
      ],
      hintLine: 'C = a + b + c; p = C / 2; S = (p*(p-a)*(p-b)*(p-c))**0.5; print(round(C, 2), round(S, 2))',
      generator: 'tower_f03_heron',
      matchMode: 'float_tokens',
      sanityCases: [
        { stdinLines: ['3', '4', '5'], expectedStdout: '12 6' },
        { stdinLines: ['7', '8', '9'], expectedStdout: '24 26.83' },
      ],
      botStrategyTag: 'Tính lặp nửa chu vi nhiều lần',
      botCode: `s1 = input()
s2 = input()
s3 = input()
a = float(s1)
b = float(s2)
c = float(s3)
cv = a + b + c
p1 = (a + b + c) / 2
p2 = (a + b + c) / 2 - a
p3 = (a + b + c) / 2 - b
p4 = (a + b + c) / 2 - c
dt = (p1 * p2 * p3 * p4) ** 0.5
r1 = round(cv, 2)
r2 = round(dt, 2)
print(r1, r2)
`,
      optimalReferenceCode: `a = float(input())
b = float(input())
c = float(input())
C = a + b + c
p = C / 2
S = (p * (p - a) * (p - b) * (p - c)) ** 0.5
print(round(C, 2), round(S, 2))
`,
    },
  },
];
