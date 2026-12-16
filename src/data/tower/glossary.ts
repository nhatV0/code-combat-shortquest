export type KeywordTier = 'F' | 'E' | 'D' | 'C' | 'B' | 'A' | 'S';

export interface KeywordTierStyle {
  tier: KeywordTier;
  label: string;
  /** WCAG AA >= 4.5:1 on light parchment #FFF8E7 */
  lightColor: string;
  /** WCAG AA >= 4.5:1 on dark royal slate #1E2538 */
  darkColor: string;
  /** WCAG AA >= 4.5:1 badge background with #FFFFFF text */
  badgeBg: string;
}

/** 7-tier difficulty & progression color scale (F -> S), all verified WCAG 2.1 AA (4.74:1 - 10.35:1) */
export const KEYWORD_TIER_META: Record<KeywordTier, KeywordTierStyle> = {
  F: { tier: 'F', label: 'Nhập môn',     lightColor: '#475569', darkColor: '#CBD5E1', badgeBg: '#334155' },
  E: { tier: 'E', label: 'Cơ bản',       lightColor: '#15803D', darkColor: '#4ADE80', badgeBg: '#166534' },
  D: { tier: 'D', label: 'Toán tử',      lightColor: '#0369A1', darkColor: '#38BDF8', badgeBg: '#075985' },
  C: { tier: 'C', label: 'Điều kiện',    lightColor: '#4338CA', darkColor: '#818CF8', badgeBg: '#3730A3' },
  B: { tier: 'B', label: 'Vòng lặp',     lightColor: '#7E22CE', darkColor: '#C084FC', badgeBg: '#6B21A8' },
  A: { tier: 'A', label: 'Xâu & List',   lightColor: '#B45309', darkColor: '#FBBF24', badgeBg: '#92400E' },
  S: { tier: 'S', label: 'Hàm & Global', lightColor: '#BE123C', darkColor: '#FB7185', badgeBg: '#9F1239' },
};

export interface GlossaryEntry {
  term: string;
  title: string;
  summary: string;
  example: string;
  tier: KeywordTier;
  /** ID of one of the 26 Tower Relics that unlocks this keyword's full popup explanation */
  unlockRelicId: string;
}

/**
 * 37 Python 10 Glossary entries classified into 7 RPG difficulty tiers (F -> S)
 * and linked directly to the 26 collectible Tower Relics.
 */
export const PYTHON_GLOSSARY: Record<string, GlossaryEntry> = {
  print: {
    term: 'print()',
    title: 'Lệnh in ra màn hình',
    summary: 'Xuất giá trị, phép tính hoặc chuỗi ra khung output. Luôn có cặp ngoặc đơn ().',
    example: 'print("Xin chao", 3 + 5)',
    tier: 'F',
    unlockRelicId: 'relic-16-mob',
  },
  input: {
    term: 'input()',
    title: 'Lệnh nhập dữ liệu',
    summary: 'Đọc 1 dòng dữ liệu input; kết quả mặc định luôn là xâu kí tự (str).',
    example: 'ten = input()',
    tier: 'E',
    unlockRelicId: 'relic-18-mob',
  },
  int: {
    term: 'int()',
    title: 'Kiểu số nguyên',
    summary: 'Số không có phần thập phân; dùng int(...) để ép xâu số như "12" thành số 12.',
    example: 'x = int(input())',
    tier: 'E',
    unlockRelicId: 'relic-18-boss',
  },
  float: {
    term: 'float()',
    title: 'Kiểu số thực',
    summary: 'Số có phần thập phân (như 2.5); kết quả phép chia / luôn là số thực.',
    example: 'diem = float("8.5")',
    tier: 'E',
    unlockRelicId: 'relic-18-boss',
  },
  str: {
    term: 'str()',
    title: 'Kiểu xâu kí tự',
    summary: 'Chuỗi văn bản đặt trong nháy đơn hoặc nháy kép; dùng str(...) để đổi số thành chữ.',
    example: 's = "Tin hoc 10"',
    tier: 'E',
    unlockRelicId: 'relic-22-mob',
  },
  bool: {
    term: 'bool',
    title: 'Kiểu lôgic (True/False)',
    summary: 'Chỉ nhận 1 trong 2 giá trị True hoặc False từ phép so sánh.',
    example: '5 > 3  # True',
    tier: 'D',
    unlockRelicId: 'relic-19-boss',
  },
  type: {
    term: 'type()',
    title: 'Kiểm tra kiểu dữ liệu',
    summary: 'Cho biết một biến hoặc giá trị đang thuộc kiểu int, float, str hay list.',
    example: 'print(type(10))',
    tier: 'D',
    unlockRelicId: 'relic-17-mob',
  },
  if: {
    term: 'if',
    title: 'Rẽ nhánh điều kiện',
    summary: 'Chỉ chạy khối lệnh thụt lề bên dưới khi điều kiện đúng; kết thúc dòng bằng dấu (:).',
    example: 'if n % 2 == 0:\n    print("CHAN")',
    tier: 'C',
    unlockRelicId: 'relic-19-mob',
  },
  elif: {
    term: 'elif',
    title: 'Ngược lại, nếu...',
    summary: 'Kiểm tra thêm điều kiện kế tiếp khi điều kiện if phía trên sai.',
    example: 'elif diem >= 5:\n    print("DAT")',
    tier: 'C',
    unlockRelicId: 'relic-19-mob',
  },
  else: {
    term: 'else',
    title: 'Trường hợp còn lại',
    summary: 'Chạy khi toàn bộ điều kiện if/elif phía trên đều sai; nhớ có dấu (:).',
    example: 'else:\n    print("LE")',
    tier: 'C',
    unlockRelicId: 'relic-19-mob',
  },
  and: {
    term: 'and',
    title: 'Phép VÀ lôgic',
    summary: 'Trả về True chỉ khi cả hai điều kiện bên trái và bên phải đều đúng.',
    example: 'if a > 0 and b > 0:',
    tier: 'C',
    unlockRelicId: 'relic-19-boss',
  },
  or: {
    term: 'or',
    title: 'Phép HOẶC lôgic',
    summary: 'Trả về True khi ít nhất một trong hai điều kiện là đúng.',
    example: 'if x == 0 or y == 0:',
    tier: 'C',
    unlockRelicId: 'relic-19-boss',
  },
  not: {
    term: 'not',
    title: 'Phép PHỦ ĐỊNH',
    summary: 'Đảo ngược True thành False và False thành True.',
    example: 'if not ok:',
    tier: 'C',
    unlockRelicId: 'relic-19-boss',
  },
  for: {
    term: 'for',
    title: 'Vòng lặp biết trước số lần',
    summary: 'Duyệt lần lượt từng giá trị trong range(...) hoặc từng phần tử trong dãy.',
    example: 'for i in range(1, 6):\n    print(i)',
    tier: 'B',
    unlockRelicId: 'relic-20-mob',
  },
  range: {
    term: 'range()',
    title: 'Tạo dãy số nguyên',
    summary: 'range(a, b) tạo dãy số từ a đến b - 1 (không lấy b); range(n) chạy từ 0 đến n - 1.',
    example: 'range(1, 5)  # 1, 2, 3, 4',
    tier: 'B',
    unlockRelicId: 'relic-20-boss',
  },
  while: {
    term: 'while',
    title: 'Vòng lặp theo điều kiện',
    summary: 'Lặp mãi khi điều kiện còn đúng; nhớ cập nhật biến đếm để tránh lặp vô hạn.',
    example: 'while i <= 5:\n    i = i + 1',
    tier: 'B',
    unlockRelicId: 'relic-21-mob',
  },
  break: {
    term: 'break',
    title: 'Thoát vòng lặp ngay',
    summary: 'Dừng tức thì vòng lặp for/while đang chạy khi đã tìm thấy kết quả.',
    example: 'if x == k: break',
    tier: 'B',
    unlockRelicId: 'relic-21-boss',
  },
  in: {
    term: 'in',
    title: 'Kiểm tra thuộc / Duyệt dãy',
    summary: 'Kiểm tra phần tử có nằm trong xâu/list không, hoặc dùng trong vòng lặp for.',
    example: 'if "Py" in s:',
    tier: 'B',
    unlockRelicId: 'relic-20-mob',
  },
  list: {
    term: 'list []',
    title: 'Danh sách dữ liệu',
    summary: 'Lưu nhiều phần tử có thứ tự trong ngoặc vuông []; phần tử đầu có chỉ số 0.',
    example: 'a = [2, 5, 9]',
    tier: 'A',
    unlockRelicId: 'relic-23-mob',
  },
  append: {
    term: '.append()',
    title: 'Thêm vào cuối list',
    summary: 'Gắn thêm 1 phần tử mới vào cuối list hiện có.',
    example: 'a.append(10)',
    tier: 'A',
    unlockRelicId: 'relic-23-boss',
  },
  insert: {
    term: '.insert()',
    title: 'Chèn vào vị trí chỉ định',
    summary: 'Chèn phần tử vào đúng chỉ số mong muốn trong list.',
    example: 'a.insert(0, 99)',
    tier: 'A',
    unlockRelicId: 'relic-23-boss',
  },
  remove: {
    term: '.remove()',
    title: 'Xóa theo giá trị',
    summary: 'Xóa phần tử đầu tiên có giá trị khớp khỏi list.',
    example: 'a.remove(5)',
    tier: 'A',
    unlockRelicId: 'relic-23-boss',
  },
  del: {
    term: 'del',
    title: 'Xóa theo chỉ số',
    summary: 'Xóa phần tử tại vị trí chỉ số cho trước trong list.',
    example: 'del a[0]',
    tier: 'A',
    unlockRelicId: 'relic-23-boss',
  },
  len: {
    term: 'len()',
    title: 'Độ dài xâu / list',
    summary: 'Trả về số kí tự trong xâu hoặc số phần tử trong list.',
    example: 'n = len(a)',
    tier: 'A',
    unlockRelicId: 'relic-22-mob',
  },
  split: {
    term: '.split()',
    title: 'Tách xâu thành list',
    summary: 'Cắt 1 xâu thành list các từ dựa theo dấu cách hoặc kí tự phân tách.',
    example: '"a b c".split()  # ["a","b","c"]',
    tier: 'A',
    unlockRelicId: 'relic-24-mob',
  },
  join: {
    term: '.join()',
    title: 'Nối list thành xâu',
    summary: 'Ghép các xâu trong list lại với nhau bằng kí tự nối ở giữa.',
    example: '"-".join(["A", "B"])  # "A-B"',
    tier: 'A',
    unlockRelicId: 'relic-24-mob',
  },
  find: {
    term: '.find()',
    title: 'Tìm vị trí xâu con',
    summary: 'Trả về chỉ số xuất hiện đầu tiên của xâu con, trả về -1 nếu không tìm thấy.',
    example: '"Python".find("th")  # 2',
    tier: 'A',
    unlockRelicId: 'relic-24-boss',
  },
  def: {
    term: 'def',
    title: 'Định nghĩa hàm mới',
    summary: 'Đóng gói một đoạn lệnh đặt tên riêng để gọi lại nhiều lần; kết thúc dòng bằng (:).',
    example: 'def tong(a, b):\n    return a + b',
    tier: 'S',
    unlockRelicId: 'relic-26-mob',
  },
  return: {
    term: 'return',
    title: 'Trả kết quả từ hàm',
    summary: 'Kết thúc hàm và gửi giá trị tính được trở lại nơi gọi hàm.',
    example: 'return kq',
    tier: 'S',
    unlockRelicId: 'relic-26-boss',
  },
  global: {
    term: 'global',
    title: 'Dùng biến toàn cục',
    summary: 'Cho phép bên trong hàm sửa đổi trực tiếp giá trị của biến khai báo ngoài hàm.',
    example: 'global diem',
    tier: 'S',
    unlockRelicId: 'relic-28-boss',
  },
  True: {
    term: 'True',
    title: 'Giá trị Đúng',
    summary: 'Hằng số lôgic Đúng (luôn viết hoa chữ T đầu tiên).',
    example: 'ok = True',
    tier: 'F',
    unlockRelicId: 'relic-19-boss',
  },
  False: {
    term: 'False',
    title: 'Giá trị Sai',
    summary: 'Hằng số lôgic Sai (luôn viết hoa chữ F đầu tiên).',
    example: 'ok = False',
    tier: 'F',
    unlockRelicId: 'relic-19-boss',
  },
  '==': {
    term: '==',
    title: 'So sánh bằng nhau',
    summary: 'Kiểm tra hai vế có bằng nhau không (khác với dấu = dùng để gán giá trị).',
    example: 'if x == 10:',
    tier: 'D',
    unlockRelicId: 'relic-19-boss',
  },
  '%': {
    term: '%',
    title: 'Chia lấy phần dư',
    summary: 'Trả về số dư của phép chia nguyên; thường dùng n % 2 == 0 để kiểm tra số chẵn.',
    example: '7 % 2  # 1',
    tier: 'D',
    unlockRelicId: 'relic-17-boss',
  },
  '//': {
    term: '//',
    title: 'Chia lấy phần nguyên',
    summary: 'Chia hai số và bỏ phần thập phân phía sau.',
    example: '7 // 2  # 3',
    tier: 'D',
    unlockRelicId: 'relic-17-boss',
  },
  SyntaxError: {
    term: 'SyntaxError',
    title: 'Lỗi cú pháp Python',
    summary: 'Thiếu ngoặc (), dấu nháy, dấu hai chấm (:) hoặc viết sai từ khóa.',
    example: 'print("OK")  # đúng',
    tier: 'E',
    unlockRelicId: 'relic-16-boss',
  },
  TypeError: {
    term: 'TypeError',
    title: 'Lỗi lệch kiểu dữ liệu',
    summary: 'Ghép phép tính giữa hai kiểu không tương thích (như cộng chữ "12" với số 5).',
    example: 'int("12") + 5  # 17',
    tier: 'E',
    unlockRelicId: 'relic-27-boss',
  },
};

export interface GlossaryTokenPart {
  text: string;
  glossaryKey?: string;
}

const TOKEN_SPLIT_RE = /(\b[A-Za-z_][A-Za-z0-9_]*\b|==|\/\/|%)/g;

/**
 * Splits a Python line into plain fragments and hoverable/tappable Tier F->S glossary keywords.
 */
export function tokenizeCodeForGlossary(code: string): GlossaryTokenPart[] {
  const parts: GlossaryTokenPart[] = [];
  let lastIdx = 0;
  let match: RegExpExecArray | null;
  TOKEN_SPLIT_RE.lastIndex = 0;

  while ((match = TOKEN_SPLIT_RE.exec(code)) !== null) {
    if (match.index > lastIdx) {
      parts.push({ text: code.slice(lastIdx, match.index) });
    }
    const raw = match[0];
    if (Object.prototype.hasOwnProperty.call(PYTHON_GLOSSARY, raw)) {
      parts.push({ text: raw, glossaryKey: raw });
    } else {
      parts.push({ text: raw });
    }
    lastIdx = match.index + raw.length;
  }

  if (lastIdx < code.length) {
    parts.push({ text: code.slice(lastIdx) });
  }
  return parts;
}
