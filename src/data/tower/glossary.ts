export interface GlossaryEntry {
  term: string;
  title: string;
  summary: string;
  example: string;
}

/**
 * Compact Hover/Tap Python 10 Glossary (~36 core keywords, operators & errors).
 * Replaces textbook walls-of-text with instant 1–2 line contextual popups.
 */
export const PYTHON_GLOSSARY: Record<string, GlossaryEntry> = {
  print: {
    term: 'print()',
    title: 'Lệnh in ra màn hình',
    summary: 'Xuất giá trị, phép tính hoặc chuỗi ra khung kết quả. Luôn có cặp ngoặc đơn ().',
    example: 'print("Xin chào", 3 + 5)',
  },
  input: {
    term: 'input()',
    title: 'Lệnh nhập dữ liệu',
    summary: 'Đọc 1 dòng dữ liệu người dùng nhập vào; kết quả mặc định luôn là xâu kí tự (str).',
    example: 'ten = input()',
  },
  int: {
    term: 'int()',
    title: 'Kiểu số nguyên',
    summary: 'Số không có phần thập phân; dùng int(...) để ép xâu số như "12" thành số 12.',
    example: 'x = int(input())',
  },
  float: {
    term: 'float()',
    title: 'Kiểu số thực',
    summary: 'Số có phần thập phân (như 2.5); kết quả phép chia / luôn là số thực.',
    example: 'diem = float("8.5")',
  },
  str: {
    term: 'str()',
    title: 'Kiểu xâu kí tự',
    summary: 'Chuỗi văn bản đặt trong nháy đơn hoặc nháy kép; dùng str(...) để đổi số thành chữ.',
    example: 's = "Tin hoc 10"',
  },
  bool: {
    term: 'bool',
    title: 'Kiểu lôgic (Đúng/Sai)',
    summary: 'Chỉ nhận 1 trong 2 giá trị True (Đúng) hoặc False (Sai) từ phép so sánh.',
    example: '5 > 3  # True',
  },
  type: {
    term: 'type()',
    title: 'Kiểm tra kiểu dữ liệu',
    summary: 'Cho biết một biến hoặc giá trị đang thuộc kiểu int, float, str hay list.',
    example: 'print(type(10))',
  },
  if: {
    term: 'if',
    title: 'Rẽ nhánh điều kiện',
    summary: 'Chỉ chạy khối lệnh thụt lề bên dưới khi điều kiện đúng; kết thúc dòng bằng dấu (:).',
    example: 'if n % 2 == 0:\n    print("CHAN")',
  },
  elif: {
    term: 'elif',
    title: 'Ngược lại, nếu...',
    summary: 'Kiểm tra thêm điều kiện kế tiếp khi điều kiện if phía trên sai.',
    example: 'elif diem >= 5:\n    print("DAT")',
  },
  else: {
    term: 'else',
    title: 'Trường hợp còn lại',
    summary: 'Chạy khi toàn bộ điều kiện if/elif phía trên đều sai; nhớ có dấu (:).',
    example: 'else:\n    print("LE")',
  },
  and: {
    term: 'and',
    title: 'Phép VÀ lôgic',
    summary: 'Đúng chỉ khi cả hai điều kiện bên trái và bên phải đều đúng.',
    example: 'if a > 0 and b > 0:',
  },
  or: {
    term: 'or',
    title: 'Phép HOẶC lôgic',
    summary: 'Đúng khi ít nhất một trong hai điều kiện là đúng.',
    example: 'if x == 0 or y == 0:',
  },
  not: {
    term: 'not',
    title: 'Phép PHỦ ĐỊNH',
    summary: 'Đảo ngược Đúng thành Sai và Sai thành Đúng.',
    example: 'if not ok:',
  },
  for: {
    term: 'for',
    title: 'Vòng lặp biết trước số lần',
    summary: 'Duyệt lần lượt từng giá trị trong range(...) hoặc từng phần tử trong dãy.',
    example: 'for i in range(1, 6):\n    print(i)',
  },
  range: {
    term: 'range()',
    title: 'Tạo dãy số nguyên',
    summary: 'range(a, b) tạo dãy số từ a đến b - 1 (không lấy b); range(n) chạy từ 0 đến n - 1.',
    example: 'range(1, 5)  # 1, 2, 3, 4',
  },
  while: {
    term: 'while',
    title: 'Vòng lặp theo điều kiện',
    summary: 'Lặp mãi khi điều kiện còn đúng; nhớ cập nhật biến đếm để tránh lặp vô hạn!',
    example: 'while i <= 5:\n    i = i + 1',
  },
  break: {
    term: 'break',
    title: 'Thoát vòng lặp ngay',
    summary: 'Dừng tức thì vòng lặp for/while đang chạy khi đã tìm thấy kết quả.',
    example: 'if x == k: break',
  },
  in: {
    term: 'in',
    title: 'Kiểm tra thuộc / Duyệt dãy',
    summary: 'Kiểm tra phần tử có nằm trong xâu/danh sách không, hoặc dùng trong vòng lặp for.',
    example: 'if "Py" in s:',
  },
  list: {
    term: 'list []',
    title: 'Danh sách dữ liệu',
    summary: 'Lưu nhiều phần tử có thứ tự trong ngoặc vuông []; phần tử đầu có chỉ số 0.',
    example: 'a = [2, 5, 9]',
  },
  append: {
    term: '.append()',
    title: 'Thêm vào cuối danh sách',
    summary: 'Gắn thêm 1 phần tử mới vào cuối danh sách hiện có.',
    example: 'a.append(10)',
  },
  insert: {
    term: '.insert()',
    title: 'Chèn vào vị trí chỉ định',
    summary: 'Chèn phần tử vào đúng chỉ số mong muốn trong danh sách.',
    example: 'a.insert(0, 99)',
  },
  remove: {
    term: '.remove()',
    title: 'Xóa theo giá trị',
    summary: 'Xóa phần tử đầu tiên có giá trị khớp khỏi danh sách.',
    example: 'a.remove(5)',
  },
  del: {
    term: 'del',
    title: 'Xóa theo chỉ số',
    summary: 'Xóa phần tử tại vị trí chỉ số cho trước trong danh sách.',
    example: 'del a[0]',
  },
  len: {
    term: 'len()',
    title: 'Độ dài xâu / danh sách',
    summary: 'Trả về số kí tự trong xâu hoặc số phần tử trong danh sách.',
    example: 'n = len(a)',
  },
  split: {
    term: '.split()',
    title: 'Tách xâu thành danh sách',
    summary: 'Cắt 1 xâu thành danh sách các từ dựa theo dấu cách hoặc kí tự phân tách.',
    example: '"a b c".split()  # ["a","b","c"]',
  },
  join: {
    term: '.join()',
    title: 'Nối danh sách thành xâu',
    summary: 'Ghép các xâu trong danh sách lại với nhau bằng kí tự nối ở giữa.',
    example: '"-".join(["A", "B"])  # "A-B"',
  },
  find: {
    term: '.find()',
    title: 'Tìm vị trí xâu con',
    summary: 'Trả về chỉ số xuất hiện đầu tiên của xâu con, trả về -1 nếu không tìm thấy.',
    example: '"Python".find("th")  # 2',
  },
  def: {
    term: 'def',
    title: 'Định nghĩa hàm mới',
    summary: 'Đóng gói một đoạn lệnh đặt tên riêng để gọi lại nhiều lần; kết thúc dòng bằng (:).',
    example: 'def tong(a, b):\n    return a + b',
  },
  return: {
    term: 'return',
    title: 'Trả kết quả từ hàm',
    summary: 'Kết thúc hàm và gửi giá trị tính được trở lại nơi gọi hàm.',
    example: 'return kq',
  },
  global: {
    term: 'global',
    title: 'Dùng biến toàn cục',
    summary: 'Cho phép bên trong hàm sửa đổi trực tiếp giá trị của biến khai báo ngoài hàm.',
    example: 'global diem',
  },
  True: {
    term: 'True',
    title: 'Giá trị Đúng',
    summary: 'Hằng số lôgic Đúng (luôn viết hoa chữ T đầu tiên).',
    example: 'ok = True',
  },
  False: {
    term: 'False',
    title: 'Giá trị Sai',
    summary: 'Hằng số lôgic Sai (luôn viết hoa chữ F đầu tiên).',
    example: 'ok = False',
  },
  '==': {
    term: '==',
    title: 'So sánh bằng nhau',
    summary: 'Kiểm tra hai vế có bằng nhau không (khác với dấu = dùng để gán giá trị).',
    example: 'if x == 10:',
  },
  '%': {
    term: '%',
    title: 'Chia lấy phần dư',
    summary: 'Trả về số dư của phép chia nguyên; thường dùng n % 2 == 0 để kiểm tra số chẵn.',
    example: '7 % 2  # 1',
  },
  '//': {
    term: '//',
    title: 'Chia lấy phần nguyên',
    summary: 'Chia hai số và bỏ phần thập phân phía sau.',
    example: '7 // 2  # 3',
  },
  SyntaxError: {
    term: 'SyntaxError',
    title: 'Lỗi cú pháp Python',
    summary: 'Thiếu ngoặc (), dấu nháy, dấu hai chấm (:) hoặc viết sai từ khóa.',
    example: 'print("OK")  # đúng',
  },
  TypeError: {
    term: 'TypeError',
    title: 'Lỗi lệch kiểu dữ liệu',
    summary: 'Ghép phép tính giữa hai kiểu không tương thích (như cộng chữ "12" với số 5).',
    example: 'int("12") + 5  # 17',
  },
};

export interface GlossaryTokenPart {
  text: string;
  glossaryKey?: string;
}

const TOKEN_SPLIT_RE = /(\b[A-Za-z_][A-Za-z0-9_]*\b|==|\/\/|%)/g;

/**
 * Splits a Python line into plain fragments and hoverable/tappable glossary keywords.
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
