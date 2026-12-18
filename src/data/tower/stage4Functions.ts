import type { TowerFloorSpec } from './types';

export const STAGE4_FLOORS: TowerFloorSpec[] = [
  // =========================================================================
  // TẦNG 11 — BÀI 26: HÀM TRONG PYTHON (BƯỚC NGOẶT CHUYỂN SANG FUNCTION MODE def!)
  // =========================================================================
  {
    floor: 11,
    lessonNumber: 26,
    lessonTitle: 'Hàm trong Python',
    stageGroup: 4,
    execMode: 'function',
    boss: {
      bossName: 'Sentinel-26',
      bossTitle: 'Boss Tầng 11 · Số Nguyên Tố Thoát Sớm',
      bossHp: 100,
      roundTimeSec: 60,
      execMode: 'function',
      fnName: 'prime',
      fnSignature: 'def prime(n):',
      promptShort: 'Viết hàm def prime(n): trả về True nếu n là số nguyên tố, ngược lại False. Dùng nhiều lệnh return thoát sớm và duyệt tới k*k <= n (hoặc n//2) để thắng Bot đếm toàn bộ ước!',
      starterCode: 'def prime(n):\n    # Trả về True nếu n là số nguyên tố, ngược lại False\n    \n',
      examples: [
        { inputLabel: 'prime(17)', outputLabel: 'True' },
        { inputLabel: 'prime(12)', outputLabel: 'False' },
        { inputLabel: 'prime(1)', outputLabel: 'False' },
      ],
      hintLine: 'if n < 2: return False; k = 2; while k * k <= n: if n % k == 0: return False; k += 1; return True',
      generator: 'tower_f11_prime_fn',
      sanityCases: [
        { args: [1], expectedReturn: false },
        { args: [2], expectedReturn: true },
        { args: [17], expectedReturn: true },
        { args: [25], expectedReturn: false },
      ],
      botStrategyTag: 'Đếm hết ước 1..n-1 không thoát sớm',
      botCode: `def prime(n):
    if n < 2:
        return False
    c = 0
    for k in range(1, n):
        if n % k == 0:
            c += 1
    return c == 1
`,
      optimalReferenceCode: `def prime(n):
    if n < 2:
        return False
    k = 2
    while k * k <= n:
        if n % k == 0:
            return False
        k += 1
    return True
`,
    },
  },

  // =========================================================================
  // TẦNG 12 — BÀI 27: THAM SỐ CỦA HÀM
  // =========================================================================
  {
    floor: 12,
    lessonNumber: 27,
    lessonTitle: 'Tham số của hàm',
    stageGroup: 4,
    execMode: 'function',
    boss: {
      bossName: 'Sentinel-27',
      bossTitle: 'Boss Tầng 12 · Thuật Toán Euclid %',
      bossHp: 100,
      roundTimeSec: 60,
      execMode: 'function',
      fnName: 'ucln',
      fnSignature: 'def ucln(m, n):',
      promptShort: 'Viết hàm def ucln(m, n): trả về Ước chung lớn nhất của 2 số nguyên dương m, n. Dùng phép chia dư % (m, n = n, m % n) để đánh bại Bot dùng phép trừ liên tiếp!',
      starterCode: 'def ucln(m, n):\n    # Dùng Euclid chia lấy dư % để tốc độ vượt trội Bot!\n    \n',
      examples: [
        { inputLabel: 'ucln(48, 18)', outputLabel: '6' },
        { inputLabel: 'ucln(100, 25)', outputLabel: '25' },
        { inputLabel: 'ucln(17, 5)', outputLabel: '1' },
      ],
      hintLine: 'while n != 0: m, n = n, m % n; return m',
      generator: 'tower_f12_ucln_fn',
      sanityCases: [
        { args: [48, 18], expectedReturn: 6 },
        { args: [100, 25], expectedReturn: 25 },
        { args: [17, 5], expectedReturn: 1 },
      ],
      botStrategyTag: 'Euclid trừ liên tiếp while m != n',
      botCode: `def ucln(m, n):
    while m != n:
        if m > n:
            m = m - n
        else:
            n = n - m
    return m
`,
      optimalReferenceCode: `def ucln(m, n):
    while n != 0:
        m, n = n, m % n
    return m
`,
    },
  },

  // =========================================================================
  // TẦNG 13 — BÀI 28: PHẠM VI CỦA BIẾN (TRÙM CUỐI THÁP TÂN THỦ!)
  // =========================================================================
  {
    floor: 13,
    lessonNumber: 28,
    lessonTitle: 'Phạm vi của biến',
    stageGroup: 4,
    execMode: 'function',
    boss: {
      bossName: 'Grand Sentinel-28',
      bossTitle: 'Trùm Cuối Tháp Tân Thủ · Kiến Trúc Đa Hàm Ngày Hợp Lệ',
      bossHp: 100,
      roundTimeSec: 60,
      execMode: 'function',
      fnName: 'hople',
      fnSignature: 'def nhuan(year):  +  def hople(year, month, day):',
      promptShort: 'Thiết kế hệ 2 hàm sạch phạm vi biến: def nhuan(year) kiểm tra năm nhuận và def hople(year, month, day) kiểm tra ngày hợp lệ (trả True/False). Chặn biên sớm + bảng số ngày 12 tháng để hạ Trùm Cuối!',
      starterCode: `def nhuan(year):
    # Trả về True nếu là năm nhuận
    return year % 400 == 0 or (year % 4 == 0 and year % 100 != 0)

def hople(year, month, day):
    # Chặn biên sớm & dùng bảng số ngày 12 tháng gọi nhuan(year)
    
`,
      examples: [
        { inputLabel: 'hople(2024, 2, 29)', outputLabel: 'True' },
        { inputLabel: 'hople(1900, 2, 29)', outputLabel: 'False' },
        { inputLabel: 'hople(2026, 4, 31)', outputLabel: 'False' },
      ],
      hintLine: 'if year < 1 or month < 1 or month > 12 or day < 1: return False; days = [31, 29 if nhuan(year) else 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31]; return day <= days[month - 1]',
      generator: 'tower_f13_valid_date_fn',
      requireDefFns: ['nhuan', 'hople'],
      sanityCases: [
        { args: [2024, 2, 29], expectedReturn: true },
        { args: [1900, 2, 29], expectedReturn: false },
        { args: [2000, 2, 29], expectedReturn: true },
        { args: [2026, 4, 31], expectedReturn: false },
        { args: [2026, 13, 1], expectedReturn: false },
      ],
      botStrategyTag: 'Trùm AI · Kiểm tra từng tháng dài dòng',
      botCode: `def nhuan(year):
    if year % 400 == 0:
        return True
    if year % 4 == 0 and year % 100 != 0:
        return True
    return False

def hople(year, month, day):
    ok_year = year >= 1
    ok_month = month >= 1 and month <= 12
    ok_day = day >= 1
    max_d = 0
    if month == 1:
        max_d = 31
    if month == 2:
        if nhuan(year):
            max_d = 29
        else:
            max_d = 28
    if month == 3:
        max_d = 31
    if month == 4:
        max_d = 30
    if month == 5:
        max_d = 31
    if month == 6:
        max_d = 30
    if month == 7:
        max_d = 31
    if month == 8:
        max_d = 31
    if month == 9:
        max_d = 30
    if month == 10:
        max_d = 31
    if month == 11:
        max_d = 30
    if month == 12:
        max_d = 31
    return ok_year and ok_month and ok_day and day <= max_d
`,
      optimalReferenceCode: `def nhuan(year):
    return year % 400 == 0 or (year % 4 == 0 and year % 100 != 0)

def hople(year, month, day):
    if year < 1 or month < 1 or month > 12 or day < 1:
        return False
    days = [31, 29 if nhuan(year) else 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31]
    return day <= days[month - 1]
`,
    },
  },
];
