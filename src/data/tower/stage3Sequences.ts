import type { TowerFloorSpec } from './types';

export const STAGE3_FLOORS: TowerFloorSpec[] = [
  // =========================================================================
  // TẦNG 7 — BÀI 22: KIỂU DỮ LIỆU DANH SÁCH (LIST)
  // =========================================================================
  {
    floor: 7,
    lessonNumber: 22,
    lessonTitle: 'Kiểu dữ liệu danh sách',
    stageGroup: 3,
    execMode: 'script',
    boss: {
      bossName: 'Sentinel-22',
      bossTitle: 'Boss Tầng 7 · Danh Sách Ước Thực Sự',
      bossHp: 100,
      roundTimeSec: 70,
      execMode: 'script',
      fnSignature: '1 dòng input: n · In: danh sách ước thực sự tăng dần',
      promptShort: 'Nhập n = int(input()). Tạo danh sách U gồm mọi ước thực sự (1 <= k < n, n % k == 0) tăng dần và print(U). Duyệt tới n // 2 để nhanh gấp đôi Bot!',
      starterCode: 'n = int(input())\nU = []\n# Duyệt tối ưu biên n // 2 + 1 và append vào U\n',
      examples: [
        { inputLabel: '12', outputLabel: '[1, 2, 3, 4, 6]' },
        { inputLabel: '15', outputLabel: '[1, 3, 5]' },
        { inputLabel: '16', outputLabel: '[1, 2, 4, 8]' },
      ],
      hintLine: 'for k in range(1, n // 2 + 1): if n % k == 0: U.append(k); print(U)',
      generator: 'tower_f07_proper_divisors',
      matchMode: 'exact_lines',
      sanityCases: [
        { stdinLines: ['12'], expectedStdout: '[1, 2, 3, 4, 6]' },
        { stdinLines: ['15'], expectedStdout: '[1, 3, 5]' },
      ],
      botStrategyTag: 'Quét thừa từ 1 đến n - 1',
      botCode: `n = int(input())
U = []
for k in range(1, n):
    if n % k == 0:
        U.append(k)
print(U)
`,
      optimalReferenceCode: `n = int(input())
U = []
for k in range(1, n // 2 + 1):
    if n % k == 0:
        U.append(k)
print(U)
`,
    },
  },

  // =========================================================================
  // TẦNG 8 — BÀI 23: MỘT SỐ LỆNH LÀM VIỆC VỚI DỮ LIỆU DANH SÁCH
  // =========================================================================
  {
    floor: 8,
    lessonNumber: 23,
    lessonTitle: 'Một số lệnh làm việc với danh sách',
    stageGroup: 3,
    execMode: 'script',
    boss: {
      // Đã sửa ERR-13: biên chuẩn while i <= len(A) - 3 và so sánh ==
      bossName: 'Sentinel-23',
      bossTitle: 'Boss Chương Danh Sách · Tìm Mẫu [1, 2, 3]',
      bossHp: 100,
      roundTimeSec: 70,
      execMode: 'script',
      fnSignature: '1 dòng input: dãy số nguyên A · In: chỉ số đầu tiên của [1, 2, 3] hoặc -1',
      promptShort: 'Nhập mảng A trên 1 dòng. Tìm chỉ số đầu tiên của mẫu [1, 2, 3] trong A (in -1 nếu không có). Cẩn thận biên cuối len(A) - 3 và dừng sớm bằng break!',
      starterCode: 'A = [int(x) for x in input().split()]\np = [1, 2, 3]\n# Tìm vị trí đầu tiên của mẫu p trong A (nhớ biên <= len(A) - 3 và dừng sớm!)\n',
      examples: [
        { inputLabel: '5 1 2 3 9', outputLabel: '1' },
        { inputLabel: '7 8 1 2 3', outputLabel: '2' },
        { inputLabel: '1 2 4 1 2', outputLabel: '-1' },
      ],
      hintLine: 'pos = -1; i = 0; while i <= len(A) - 3: if A[i] == 1 and A[i:i+3] == p: pos = i; break; i += 1; print(pos)',
      generator: 'tower_f08_pattern_123',
      matchMode: 'tokens',
      sanityCases: [
        { stdinLines: ['5 1 2 3 9'], expectedStdout: '1' },
        { stdinLines: ['7 8 1 2 3'], expectedStdout: '2' },
        { stdinLines: ['1 2 4 1 2'], expectedStdout: '-1' },
      ],
      botStrategyTag: 'Quét hết mảng không dừng sớm',
      botCode: `A = [int(x) for x in input().split()]
ans = -1
i = 0
while i <= len(A) - 3:
    sub = A[i:i+3]
    if sub == [1, 2, 3]:
        if ans == -1:
            ans = i
    i = i + 1
print(ans)
`,
      optimalReferenceCode: `A = [int(x) for x in input().split()]
p = [1, 2, 3]
ans = -1
i = 0
while i <= len(A) - 3:
    if A[i] == 1 and A[i:i+3] == p:
        ans = i
        break
    i += 1
print(ans)
`,
    },
  },

  // =========================================================================
  // TẦNG 9 — BÀI 24: XÂU KÍ TỰ (STR)
  // =========================================================================
  {
    floor: 9,
    lessonNumber: 24,
    lessonTitle: 'Xâu kí tự',
    stageGroup: 3,
    execMode: 'script',
    boss: {
      bossName: 'Sentinel-24',
      bossTitle: 'Boss Tầng 9 · Săn Chữ Số Dừng Sớm',
      bossHp: 100,
      roundTimeSec: 70,
      execMode: 'script',
      fnSignature: '1 dòng input: xâu S · In: YES nếu có chữ số, NO nếu không',
      promptShort: 'Nhập xâu S. Kiểm tra S có chứa ít nhất 1 chữ số (0–9) hay không và in YES / NO. Dừng sớm bằng break ngay chữ số đầu tiên để hạ Bot!',
      starterCode: 'S = input()\n# Duyệt S, gặp chữ số đầu tiên thì dừng sớm bằng break!\n',
      examples: [
        { inputLabel: 'TinHoc10A', outputLabel: 'YES' },
        { inputLabel: 'Python_Code', outputLabel: 'NO' },
        { inputLabel: '9abcxyz', outputLabel: 'YES' },
      ],
      hintLine: 'found = False; for ch in S: if ch in "0123456789": found = True; break; print("YES" if found else "NO")',
      generator: 'tower_f09_has_digit',
      matchMode: 'tokens',
      sanityCases: [
        { stdinLines: ['TinHoc10A'], expectedStdout: 'YES' },
        { stdinLines: ['Python_Code'], expectedStdout: 'NO' },
      ],
      botStrategyTag: 'Đếm hết mọi chữ số toàn xâu',
      botCode: `S = input()
dem = 0
for i in range(len(S)):
    ch = S[i]
    if ch in "0123456789":
        dem = dem + 1
if dem > 0:
    print("YES")
else:
    print("NO")
`,
      optimalReferenceCode: `S = input()
found = False
for ch in S:
    if ch in "0123456789":
        found = True
        break
print("YES" if found else "NO")
`,
    },
  },

  // =========================================================================
  // TẦNG 10 — BÀI 25: MỘT SỐ LỆNH LÀM VIỆC VỚI XÂU KÍ TỰ
  // =========================================================================
  {
    floor: 10,
    lessonNumber: 25,
    lessonTitle: 'Một số lệnh làm việc với xâu kí tự',
    stageGroup: 3,
    execMode: 'script',
    boss: {
      // Bài thêm 2 tr.12 Bài 25 đã sửa ERR-23 (1 lần find/vòng, không dư biến, không lặp vô hạn)
      bossName: 'Sentinel-25',
      bossTitle: 'Boss Chương Xâu · Đếm Xâu Con Chồng Lấp',
      bossHp: 100,
      roundTimeSec: 70,
      execMode: 'script',
      fnSignature: '2 dòng input: xâu S, mẫu sub · In: số lần xuất hiện (có chồng lấp)',
      promptShort: 'Nhập xâu S và xâu mẫu sub (khác rỗng). Đếm tổng số lần xuất hiện (kể cả chồng lấp, vd "121" trong "12121" là 2). Nhảy thẳng bằng S.find(sub, pos) để vượt Bot cắt lát!',
      starterCode: 'S = input()\nsub = input()\n# Dùng pos = S.find(sub, pos) nhảy cóc rồi tăng pos += 1\n',
      examples: [
        { inputLabel: '"12121", "121"', outputLabel: '2' },
        { inputLabel: '"12121332121432121", "121"', outputLabel: '4' },
        { inputLabel: '"abcdef", "xyz"', outputLabel: '0' },
      ],
      hintLine: 'dem = 0; pos = S.find(sub); while pos != -1: dem += 1; pos = S.find(sub, pos + 1); print(dem)',
      generator: 'tower_f10_overlap_find',
      matchMode: 'tokens',
      sanityCases: [
        { stdinLines: ['12121', '121'], expectedStdout: '2' },
        { stdinLines: ['12121332121432121', '121'], expectedStdout: '4' },
        { stdinLines: ['abcdef', 'xyz'], expectedStdout: '0' },
      ],
      botStrategyTag: 'Cắt lát S[i:i+m] từng vị trí',
      botCode: `S = input()
sub = input()
m = len(sub)
dem = 0
for i in range(len(S) - m + 1):
    if S[i:i+m] == sub:
        dem = dem + 1
print(dem)
`,
      optimalReferenceCode: `S = input()
sub = input()
dem = 0
pos = S.find(sub)
while pos != -1:
    dem += 1
    pos = S.find(sub, pos + 1)
print(dem)
`,
    },
  },
];
