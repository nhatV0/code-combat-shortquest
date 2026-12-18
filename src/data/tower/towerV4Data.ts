import type { AssetKey } from '../../render/assetManifest';
import type { TowerStageGroup } from './types';

export interface TowerMapWaypoint {
  floor: number;
  lesson: number;
  zone: TowerStageGroup;
  left: number; // % on 16:9 tower_climb_map_bg.webp
  top: number; // % on 16:9 tower_climb_map_bg.webp
  shortName: string;
}

export interface ZoneVisualMeta {
  zone: TowerStageGroup;
  name: string;
  subtitle: string;
  badgeBg: string;
  badgeText: string;
  relicIconKey: AssetKey;
}

export interface Stage1BlockItem {
  id: string;
  code: string;
  category: 'init' | 'io' | 'cond' | 'loop' | 'list' | 'func' | 'body' | 'trap';
  indentAfterBlock?: boolean;
  dedentBefore?: boolean;
}

export interface Stage2DebugLine {
  lineNo: number;
  text: string;
  editable?: boolean;
  correct?: string;
  options?: string[];
  fixTip?: string;
}

export interface FloorV4ActionSpec {
  floor: number;
  goalShort: string; // <= 14 words, zero wall-of-text
  ioPreview: { input?: string; output: string };
  stage1: {
    mission: string;
    hint: string;
    stdinLines?: string[];
    expectedStdout: string;
    blocks: Stage1BlockItem[];
    supportsInfiniteLoop?: boolean;
  };
  stage2: {
    mission: string;
    hint: string;
    stdinLines?: string[];
    expectedStdout: string;
    lines: Stage2DebugLine[];
  };
  stage3QuickKeys: string[];
}

export const ZONE_META_V4: Record<TowerStageGroup, ZoneVisualMeta> = {
  1: {
    zone: 1,
    name: 'Vùng 1 · Rừng Cổ Ngữ',
    subtitle: 'Bài 16–18 · Cú pháp & Dữ liệu',
    badgeBg: '#135D96',
    badgeText: '#FFFFFF',
    relicIconKey: 'relicRuneScroll',
  },
  2: {
    zone: 2,
    name: 'Vùng 2 · Lò Luyện Hổ Phách',
    subtitle: 'Bài 19–21 · Rẽ nhánh & Vòng lặp',
    badgeBg: '#F4B942',
    badgeText: '#2B1B10',
    relicIconKey: 'relicCrystalGear',
  },
  3: {
    zone: 3,
    name: 'Vùng 3 · Vườn Pha Lê',
    subtitle: 'Bài 22–25 · Xâu & Danh sách',
    badgeBg: '#147249',
    badgeText: '#FFFFFF',
    relicIconKey: 'relicPrismChest',
  },
  4: {
    zone: 4,
    name: 'Vùng 4 · Đỉnh Tinh Tú',
    subtitle: 'Bài 26–28 · Hàm def & Phạm vi',
    badgeBg: '#6D28D9',
    badgeText: '#FFFFFF',
    relicIconKey: 'relicCrownSigil',
  },
};

/** Exact locked step-game-3 coordinates on 16:9 tower_climb_map_bg.webp */
export const TOWER_MAP_WAYPOINTS: readonly TowerMapWaypoint[] = [
  { floor: 1, lesson: 16, zone: 1, left: 16.5, top: 78.5, shortName: 'print()' },
  { floor: 2, lesson: 17, zone: 1, left: 33.0, top: 86.0, shortName: 'Biến & Gán' },
  { floor: 3, lesson: 18, zone: 1, left: 57.0, top: 81.5, shortName: 'Vào–Ra' },
  { floor: 4, lesson: 19, zone: 2, left: 45.0, top: 67.5, shortName: 'if / else' },
  { floor: 5, lesson: 20, zone: 2, left: 40.5, top: 56.5, shortName: 'Vòng for' },
  { floor: 6, lesson: 21, zone: 2, left: 47.5, top: 44.5, shortName: 'Vòng while' },
  { floor: 7, lesson: 22, zone: 3, left: 56.5, top: 54.0, shortName: 'Xâu str' },
  { floor: 8, lesson: 23, zone: 3, left: 69.5, top: 60.5, shortName: 'Danh sách' },
  { floor: 9, lesson: 24, zone: 3, left: 83.0, top: 62.5, shortName: 'Xử lý Xâu' },
  { floor: 10, lesson: 25, zone: 3, left: 87.5, top: 49.5, shortName: 'Duyệt List' },
  { floor: 11, lesson: 26, zone: 4, left: 71.5, top: 43.0, shortName: 'Hàm def' },
  { floor: 12, lesson: 27, zone: 4, left: 78.0, top: 33.5, shortName: 'Tham số' },
  { floor: 13, lesson: 28, zone: 4, left: 82.5, top: 25.5, shortName: 'Trùm Cuối' },
] as const;

export const TOWER_V4_SPECS: Record<number, FloorV4ActionSpec> = {
  1: {
    floor: 1,
    goalShort: 'In lời chào và tính phép nhân bằng print()',
    ioPreview: { output: 'Xin chao!\n15' },
    stage1: {
      mission: 'Lắp 2 khối in "Xin chao!" và kết quả 3 * 5',
      hint: 'Chọn print("Xin chao!") và print(3 * 5), tránh 2 khối lỗi cú pháp.',
      expectedStdout: 'Xin chao!\n15',
      blocks: [
        { id: 'f1-b1', code: 'print("Xin chao!")', category: 'io' },
        { id: 'f1-b2', code: 'print(3 * 5)', category: 'io' },
        { id: 'f1-t1', code: 'print "Xin chao!"', category: 'trap' },
        { id: 'f1-t2', code: 'print(3 + * 5)', category: 'trap' },
      ],
    },
    stage2: {
      mission: 'Chạm sửa 2 dòng đỏ để tung phép hạ Syntax Drone',
      hint: 'Python 3 cần ngoặc () ở print và không đặt 2 dấu + * liền nhau.',
      expectedStdout: '15\nHoc Python vui!',
      lines: [
        {
          lineNo: 1,
          text: 'print(3 + * 5)',
          editable: true,
          correct: 'print(3 * 5)',
          options: ['print(3 + * 5)', 'print(3 * 5)', 'print(3 + 5)'],
          fixTip: 'Bỏ dấu + thừa để nhân 3 * 5 ra 15.',
        },
        {
          lineNo: 2,
          text: 'print "Hoc Python vui!"',
          editable: true,
          correct: 'print("Hoc Python vui!")',
          options: ['print "Hoc Python vui!"', 'print("Hoc Python vui!")', 'Print("Hoc Python vui!")'],
          fixTip: 'Thêm cặp ngoặc đơn () và giữ print viết thường.',
        },
      ],
    },
    stage3QuickKeys: ['print(', ')', '"5 x "', '5 * ', '\n'],
  },
  2: {
    floor: 2,
    goalShort: 'Tạo biến hợp lệ, gán giá trị và cộng tổng',
    ioPreview: { output: '20' },
    stage1: {
      mission: 'Gán a = 12, b = 8, tính tong = a + b rồi in 20',
      hint: 'Gán a và b trước, sau đó gán tong = a + b rồi print(tong).',
      expectedStdout: '20',
      blocks: [
        { id: 'f2-b1', code: 'a = 12', category: 'init' },
        { id: 'f2-b2', code: 'b = 8', category: 'init' },
        { id: 'f2-b3', code: 'tong = a + b', category: 'body' },
        { id: 'f2-b4', code: 'print(tong)', category: 'io' },
        { id: 'f2-t1', code: 'if = 12', category: 'trap' },
        { id: 'f2-t2', code: '1b = 8', category: 'trap' },
      ],
    },
    stage2: {
      mission: 'Sửa 2 tên biến sai quy tắc để hạ Variable Golem',
      hint: 'Tên biến không trùng từ khóa if và không bắt đầu bằng số 1.',
      expectedStdout: '20',
      lines: [
        {
          lineNo: 1,
          text: 'if = 12',
          editable: true,
          correct: 'a = 12',
          options: ['if = 12', 'a = 12', 'for = 12'],
          fixTip: 'Đổi từ khóa if thành tên biến hợp lệ a.',
        },
        {
          lineNo: 2,
          text: '1b = 8',
          editable: true,
          correct: 'b = 8',
          options: ['1b = 8', 'b = 8', 'b-1 = 8'],
          fixTip: 'Tên biến không được bắt đầu bằng chữ số.',
        },
        { lineNo: 3, text: 'tong = a + b' },
        { lineNo: 4, text: 'print(tong)' },
      ],
    },
    stage3QuickKeys: ['a = ', 'b = ', 'tong = a + b', 'print('],
  },
  3: {
    floor: 3,
    goalShort: 'Đọc dữ liệu input() và ép kiểu int() để tính',
    ioPreview: { input: '12', output: '17' },
    stage1: {
      mission: 'Đọc x = "12" từ input(), ép sang int() rồi cộng 5 in 17',
      hint: 'Dùng x = int(input()) thay vì x = input() để cộng số học.',
      stdinLines: ['12'],
      expectedStdout: '17',
      blocks: [
        { id: 'f3-b1', code: 'x = int(input())', category: 'init' },
        { id: 'f3-b2', code: 'kq = x + 5', category: 'body' },
        { id: 'f3-b3', code: 'print(kq)', category: 'io' },
        { id: 'f3-t1', code: 'x = input()', category: 'trap' },
      ],
    },
    stage2: {
      mission: 'Sửa lỗi TypeError khi cộng xâu input() với số 5',
      hint: 'Bọc int(input()) để đổi xâu "12" thành số nguyên 12.',
      stdinLines: ['12'],
      expectedStdout: '17',
      lines: [
        {
          lineNo: 1,
          text: 'x = input()',
          editable: true,
          correct: 'x = int(input())',
          options: ['x = input()', 'x = int(input())', 'x = str(input())'],
          fixTip: 'input() trả về xâu, cần int(...) trước khi cộng 5.',
        },
        { lineNo: 2, text: 'kq = x + 5' },
        { lineNo: 3, text: 'print(kq)' },
      ],
    },
    stage3QuickKeys: ['int(input())', 'float(input())', 'print(', 'type('],
  },
  4: {
    floor: 4,
    goalShort: 'Rẽ nhánh if / else kiểm tra chẵn lẻ',
    ioPreview: { output: 'CHAN' },
    stage1: {
      mission: 'Kiểm tra n = 8: chia hết cho 2 thì in "CHAN"',
      hint: 'Lắp n = 8, tiếp theo if n % 2 == 0: rồi khối print("CHAN").',
      expectedStdout: 'CHAN',
      blocks: [
        { id: 'f4-b1', code: 'n = 8', category: 'init' },
        { id: 'f4-b2', code: 'if n % 2 == 0:', category: 'cond', indentAfterBlock: true },
        { id: 'f4-b3', code: 'print("CHAN")', category: 'io' },
        { id: 'f4-t1', code: 'if n % 2 = 0:', category: 'trap', indentAfterBlock: true },
      ],
    },
    stage2: {
      mission: 'Sửa 2 lỗi mạch rẽ nhánh (== và dấu :) để hạ Branch Sentinel',
      hint: 'So sánh dùng == (không dùng =) và cuối if/else phải có dấu (:).',
      expectedStdout: 'CHAN',
      lines: [
        { lineNo: 1, text: 'n = 8' },
        {
          lineNo: 2,
          text: 'if n % 2 = 0',
          editable: true,
          correct: 'if n % 2 == 0:',
          options: ['if n % 2 = 0', 'if n % 2 == 0:', 'if n % 2 == 0'],
          fixTip: 'Dùng == để so sánh và thêm dấu hai chấm (:) cuối dòng.',
        },
        { lineNo: 3, text: '    print("CHAN")' },
        {
          lineNo: 4,
          text: 'else',
          editable: true,
          correct: 'else:',
          options: ['else', 'else:', 'else():'],
          fixTip: 'Dòng else cũng bắt buộc kết thúc bằng dấu hai chấm (:).',
        },
        { lineNo: 5, text: '    print("LE")' },
      ],
    },
    stage3QuickKeys: ['if ', ' == 0:', 'elif ', 'else:', ' % 2'],
  },
  5: {
    floor: 5,
    goalShort: 'Dùng vòng lặp for và range() tính tổng dãy số',
    ioPreview: { output: '15' },
    stage1: {
      mission: 'Tính tổng 1 + 2 + 3 + 4 + 5 bằng for i in range(1, 6)',
      hint: 'Khởi tạo s = 0 trước vòng for, cộng s = s + i bên trong rồi in s.',
      expectedStdout: '15',
      blocks: [
        { id: 'f5-b1', code: 's = 0', category: 'init' },
        { id: 'f5-b2', code: 'for i in range(1, 6):', category: 'loop', indentAfterBlock: true },
        { id: 'f5-b3', code: 's = s + i', category: 'body' },
        { id: 'f5-b4', code: 'print(s)', category: 'io', dedentBefore: true },
        { id: 'f5-t1', code: 'for i in range(1, 5):', category: 'trap', indentAfterBlock: true },
      ],
    },
    stage2: {
      mission: 'Sửa cận trên range() và dấu (:) để tính đúng tổng 1..5 = 15',
      hint: 'range(1, 6) mới chạy đủ tới 5 (vì range dừng trước cận trên 1 đơn vị).',
      expectedStdout: '15',
      lines: [
        { lineNo: 1, text: 's = 0' },
        {
          lineNo: 2,
          text: 'for i in range(1, 5)',
          editable: true,
          correct: 'for i in range(1, 6):',
          options: ['for i in range(1, 5)', 'for i in range(1, 6):', 'for i in range(0, 5):'],
          fixTip: 'Đổi cận trên thành 6 để lấy đủ số 5 và thêm dấu (:).',
        },
        {
          lineNo: 3,
          text: '    s = i',
          editable: true,
          correct: '    s = s + i',
          options: ['    s = i', '    s = s + i', '    s = s * i'],
          fixTip: 'Cộng dồn s = s + i thay vì ghi đè s = i.',
        },
        { lineNo: 4, text: 'print(s)' },
      ],
    },
    stage3QuickKeys: ['for i in range(', 's = 0', 's += i', 'print('],
  },
  6: {
    floor: 6,
    goalShort: 'Điều khiển vòng lặp while và tránh lặp vô hạn',
    ioPreview: { output: '10' },
    stage1: {
      mission: 'Lặp while cộng 1 + 2 + 3 + 4 (kết quả 10), nhớ tăng i = i + 1!',
      hint: 'Đặt s = 0, i = 1, while i <= 4:, cộng s += i và tăng i += 1 để dừng an toàn.',
      expectedStdout: '10',
      supportsInfiniteLoop: true,
      blocks: [
        { id: 'f6-b1', code: 's = 0\ni = 1', category: 'init' },
        { id: 'f6-b2', code: 'while i <= 4:', category: 'loop', indentAfterBlock: true },
        { id: 'f6-b3', code: 's = s + i', category: 'body' },
        { id: 'f6-b4', code: 'i = i + 1', category: 'body' },
        { id: 'f6-b5', code: 'print(s)', category: 'io', dedentBefore: true },
        { id: 'f6-t1', code: 'i = i - 1', category: 'trap' },
      ],
    },
    stage2: {
      mission: 'Ngăn vòng lặp vô hạn để hạ Loop Hydra (tổng 1..4 = 10)',
      hint: 'Cần tăng i = i + 1 để i tiến tới 5 và dừng vòng while.',
      expectedStdout: '10',
      lines: [
        { lineNo: 1, text: 's = 0' },
        { lineNo: 2, text: 'i = 1' },
        {
          lineNo: 3,
          text: 'while i <= 4',
          editable: true,
          correct: 'while i <= 4:',
          options: ['while i <= 4', 'while i <= 4:', 'while i > 4:'],
          fixTip: 'Thêm dấu hai chấm (:) cuối câu lệnh while.',
        },
        { lineNo: 4, text: '    s = s + i' },
        {
          lineNo: 5,
          text: '    i = i - 1',
          editable: true,
          correct: '    i = i + 1',
          options: ['    i = i - 1', '    i = i + 1', '    i = 1'],
          fixTip: 'Tăng i = i + 1 để thoát vòng lặp sau 4 bước.',
        },
        { lineNo: 6, text: 'print(s)' },
      ],
    },
    stage3QuickKeys: ['while ', 'i = 1', 'i += 1', 'break', 'print('],
  },
  7: {
    floor: 7,
    goalShort: 'Truy cập kí tự và đo độ dài xâu len(s)',
    ioPreview: { output: 'P 6' },
    stage1: {
      mission: 'Lấy kí tự đầu s[0] và độ dài len(s) của xâu "Python"',
      hint: 'Chỉ số xâu luôn bắt đầu từ 0 (s[0] là "P").',
      expectedStdout: 'P 6',
      blocks: [
        { id: 'f7-b1', code: 's = "Python"', category: 'init' },
        { id: 'f7-b2', code: 'print(s[0], len(s))', category: 'io' },
        { id: 'f7-t1', code: 'print(s[1], len(s))', category: 'trap' },
        { id: 'f7-t2', code: 'print(s[6])', category: 'trap' },
      ],
    },
    stage2: {
      mission: 'Sửa chỉ số xâu bị lệch để in đúng "P 6"',
      hint: 'Kí tự đầu ở chỉ số 0; lấy độ dài dùng hàm len(s).',
      expectedStdout: 'P 6',
      lines: [
        { lineNo: 1, text: 's = "Python"' },
        {
          lineNo: 2,
          text: 'dau = s[1]',
          editable: true,
          correct: 'dau = s[0]',
          options: ['dau = s[1]', 'dau = s[0]', 'dau = s[6]'],
          fixTip: 'Chỉ số trong Python bắt đầu từ 0 nên kí tự đầu là s[0].',
        },
        {
          lineNo: 3,
          text: 'n = length(s)',
          editable: true,
          correct: 'n = len(s)',
          options: ['n = length(s)', 'n = len(s)', 'n = s.size()'],
          fixTip: 'Python dùng hàm len(s) để đo độ dài xâu.',
        },
        { lineNo: 4, text: 'print(dau, n)' },
      ],
    },
    stage3QuickKeys: ['len(', 's[0]', 'for ch in ', 'print('],
  },
  8: {
    floor: 8,
    goalShort: 'Tạo danh sách [], thêm phần tử .append() và xóa del',
    ioPreview: { output: '[2, 5, 9]' },
    stage1: {
      mission: 'Tạo a = [2, 5], gắn thêm số 9 vào cuối rồi in [2, 5, 9]',
      hint: 'Dùng a.append(9) để nối số 9 vào cuối danh sách a.',
      expectedStdout: '[2, 5, 9]',
      blocks: [
        { id: 'f8-b1', code: 'a = [2, 5]', category: 'list' },
        { id: 'f8-b2', code: 'a.append(9)', category: 'list' },
        { id: 'f8-b3', code: 'print(a)', category: 'io' },
        { id: 'f8-t1', code: 'a.add(9)', category: 'trap' },
      ],
    },
    stage2: {
      mission: 'Sửa 2 lệnh thao tác list để ra đúng [2, 5, 9]',
      hint: 'Thêm cuối danh sách dùng .append(9); xóa vị trí đầu dùng del a[0].',
      expectedStdout: '[2, 5, 9]',
      lines: [
        { lineNo: 1, text: 'a = [99, 2, 5]' },
        {
          lineNo: 2,
          text: 'del a[1]',
          editable: true,
          correct: 'del a[0]',
          options: ['del a[1]', 'del a[0]', 'del a[2]'],
          fixTip: 'Phần tử 99 nằm ở chỉ số 0 nên phải del a[0].',
        },
        {
          lineNo: 3,
          text: 'a.push(9)',
          editable: true,
          correct: 'a.append(9)',
          options: ['a.push(9)', 'a.append(9)', 'a.insert(9)'],
          fixTip: 'Python dùng a.append(9) để nối vào cuối list.',
        },
        { lineNo: 4, text: 'print(a)' },
      ],
    },
    stage3QuickKeys: ['[]', '.append(', 'del ', 'len(', 'print('],
  },
  9: {
    floor: 9,
    goalShort: 'Tách từ bằng .split(), tìm xâu con bằng .find()',
    ioPreview: { output: '3' },
    stage1: {
      mission: 'Tách câu "Tin hoc 10" thành danh sách từ và in số từ (3)',
      hint: 'Dùng ds = s.split() rồi in len(ds).',
      expectedStdout: '3',
      blocks: [
        { id: 'f9-b1', code: 's = "Tin hoc 10"', category: 'init' },
        { id: 'f9-b2', code: 'ds = s.split()', category: 'list' },
        { id: 'f9-b3', code: 'print(len(ds))', category: 'io' },
        { id: 'f9-t1', code: 'print(len(s))', category: 'trap' },
      ],
    },
    stage2: {
      mission: 'Sửa phương thức tách từ & tìm kiếm để hạ String Weaver',
      hint: 'Dùng .split() tách từ và .find("hoc") tìm vị trí từ "hoc" (chỉ số 4).',
      expectedStdout: '3 4',
      lines: [
        { lineNo: 1, text: 's = "Tin hoc 10"' },
        {
          lineNo: 2,
          text: 'ds = s.cut()',
          editable: true,
          correct: 'ds = s.split()',
          options: ['ds = s.cut()', 'ds = s.split()', 'ds = s.join()'],
          fixTip: 'Phương thức chuẩn tách xâu thành các từ là .split().',
        },
        {
          lineNo: 3,
          text: 'vt = s.search("hoc")',
          editable: true,
          correct: 'vt = s.find("hoc")',
          options: ['vt = s.search("hoc")', 'vt = s.find("hoc")', 'vt = find(s, "hoc")'],
          fixTip: 'Gọi s.find("hoc") để lấy vị trí xuất hiện đầu tiên.',
        },
        { lineNo: 4, text: 'print(len(ds), vt)' },
      ],
    },
    stage3QuickKeys: ['.split()', '.join(', '.find(', 'len(', 'print('],
  },
  10: {
    floor: 10,
    goalShort: 'Duyệt danh sách lọc số chẵn & đếm phần tử',
    ioPreview: { output: '2' },
    stage1: {
      mission: 'Đếm số lượng số chẵn trong a = [3, 4, 7, 8] (kết quả 2)',
      hint: 'Khởi tạo dem = 0, duyệt for x in a:, nếu x % 2 == 0 thì dem += 1.',
      expectedStdout: '2',
      blocks: [
        { id: 'f10-b1', code: 'a = [3, 4, 7, 8]\ndem = 0', category: 'list' },
        { id: 'f10-b2', code: 'for x in a:', category: 'loop', indentAfterBlock: true },
        { id: 'f10-b3', code: 'if x % 2 == 0: dem = dem + 1', category: 'cond' },
        { id: 'f10-b4', code: 'print(dem)', category: 'io', dedentBefore: true },
        { id: 'f10-t1', code: 'if x % 2 == 1: dem = dem + 1', category: 'trap' },
      ],
    },
    stage2: {
      mission: 'Sửa bộ lọc số chẵn để đếm đúng 2 phần tử trong list',
      hint: 'Số chẵn chia hết cho 2 (x % 2 == 0) và phải tăng dem = dem + 1.',
      expectedStdout: '2',
      lines: [
        { lineNo: 1, text: 'a = [3, 4, 7, 8]' },
        { lineNo: 2, text: 'dem = 0' },
        { lineNo: 3, text: 'for x in a:' },
        {
          lineNo: 4,
          text: '    if x % 2 == 1:',
          editable: true,
          correct: '    if x % 2 == 0:',
          options: ['    if x % 2 == 1:', '    if x % 2 == 0:', '    if x / 2 == 0:'],
          fixTip: 'Số chẵn có phần dư khi chia 2 bằng 0 (x % 2 == 0).',
        },
        {
          lineNo: 5,
          text: '        dem = dem + x',
          editable: true,
          correct: '        dem = dem + 1',
          options: ['        dem = dem + x', '        dem = dem + 1', '        dem = 1'],
          fixTip: 'Đếm số lượng thì cộng thêm 1 mỗi lần gặp phần tử thỏa.',
        },
        { lineNo: 6, text: 'print(dem)' },
      ],
    },
    stage3QuickKeys: ['for x in ', 'if x % 2 == 0:', 'dem += 1', 'max(', 'print('],
  },
  11: {
    floor: 11,
    goalShort: 'Định nghĩa hàm def và trả giá trị bằng return',
    ioPreview: { output: '25' },
    stage1: {
      mission: 'Tạo hàm sq(x) trả về x * x rồi gọi print(sq(5)) ra 25',
      hint: 'Định nghĩa def sq(x): rồi return x * x trước khi gọi print(sq(5)).',
      expectedStdout: '25',
      blocks: [
        { id: 'f11-b1', code: 'def sq(x):', category: 'func', indentAfterBlock: true },
        { id: 'f11-b2', code: 'return x * x', category: 'body' },
        { id: 'f11-b3', code: 'print(sq(5))', category: 'io', dedentBefore: true },
        { id: 'f11-t1', code: 'return x + x', category: 'trap' },
      ],
    },
    stage2: {
      mission: 'Sửa 2 lỗi định nghĩa hàm def để hạ Function Warden',
      hint: 'Hàm dùng từ khóa def, kết thúc bằng (:) và dùng return trả giá trị.',
      expectedStdout: '25',
      lines: [
        {
          lineNo: 1,
          text: 'function sq(x):',
          editable: true,
          correct: 'def sq(x):',
          options: ['function sq(x):', 'def sq(x):', 'def sq(x)'],
          fixTip: 'Python định nghĩa hàm bằng từ khóa def và dấu (:).',
        },
        {
          lineNo: 2,
          text: '    output x * x',
          editable: true,
          correct: '    return x * x',
          options: ['    output x * x', '    return x * x', '    print(x * x)'],
          fixTip: 'Dùng return để trả giá trị 25 ra cho lệnh print(sq(5)).',
        },
        { lineNo: 3, text: 'print(sq(5))' },
      ],
    },
    stage3QuickKeys: ['def solve(', 'return ', 'for ', 'if ', 'len('],
  },
  12: {
    floor: 12,
    goalShort: 'Truyền đúng tham số & đối số cho hàm nhiều đầu vào',
    ioPreview: { output: '16' },
    stage1: {
      mission: 'Viết hàm chu_vi(d, r) trả về (d + r) * 2 rồi in chu_vi(5, 3) = 16',
      hint: 'Truyền đủ 2 đối số (5, 3) khớp với 2 tham số (d, r).',
      expectedStdout: '16',
      blocks: [
        { id: 'f12-b1', code: 'def chu_vi(d, r):', category: 'func', indentAfterBlock: true },
        { id: 'f12-b2', code: 'return (d + r) * 2', category: 'body' },
        { id: 'f12-b3', code: 'print(chu_vi(5, 3))', category: 'io', dedentBefore: true },
        { id: 'f12-t1', code: 'print(chu_vi(5))', category: 'trap' },
      ],
    },
    stage2: {
      mission: 'Sửa lỗi thiếu đối số & sai công thức để hạ Param Knight',
      hint: 'Hàm có 2 tham số (d, r) cần gọi đủ 2 đối số (5, 3).',
      expectedStdout: '16',
      lines: [
        { lineNo: 1, text: 'def chu_vi(d, r):' },
        {
          lineNo: 2,
          text: '    return d + r * 2',
          editable: true,
          correct: '    return (d + r) * 2',
          options: ['    return d + r * 2', '    return (d + r) * 2', '    return d * r'],
          fixTip: 'Cần ngoặc (d + r) * 2 để nhân 2 cả tổng chiều dài và rộng.',
        },
        {
          lineNo: 3,
          text: 'print(chu_vi(5))',
          editable: true,
          correct: 'print(chu_vi(5, 3))',
          options: ['print(chu_vi(5))', 'print(chu_vi(5, 3))', 'print(chu_vi(5, 3, 2))'],
          fixTip: 'Truyền đủ 2 đối số (5, 3) tránh lỗi TypeError thiếu đối số.',
        },
      ],
    },
    stage3QuickKeys: ['def solve(', 'return ', 'for ', 'if ', 'divmod('],
  },
  13: {
    floor: 13,
    goalShort: 'Phân biệt biến cục bộ, toàn cục và dùng từ khóa global',
    ioPreview: { output: '15' },
    stage1: {
      mission: 'Dùng global diem trong hàm cong(k) để nâng diem = 10 lên 15',
      hint: 'Khai báo global diem ở đầu thân hàm trước khi viết diem = diem + k.',
      expectedStdout: '15',
      blocks: [
        { id: 'f13-b1', code: 'diem = 10', category: 'init' },
        { id: 'f13-b2', code: 'def cong(k):', category: 'func', indentAfterBlock: true },
        { id: 'f13-b3', code: 'global diem', category: 'body' },
        { id: 'f13-b4', code: 'diem = diem + k', category: 'body' },
        { id: 'f13-b5', code: 'cong(5)\nprint(diem)', category: 'io', dedentBefore: true },
        { id: 'f13-t1', code: 'local diem', category: 'trap' },
      ],
    },
    stage2: {
      mission: 'Khai báo đúng phạm vi global để mở ấn Trùm Cuối Tầng 13',
      hint: 'Thêm global diem trong hàm cong() để cập nhật biến toàn cục.',
      expectedStdout: '15',
      lines: [
        { lineNo: 1, text: 'diem = 10' },
        { lineNo: 2, text: 'def cong(k):' },
        {
          lineNo: 3,
          text: '    local diem',
          editable: true,
          correct: '    global diem',
          options: ['    local diem', '    global diem', '    diem = 0'],
          fixTip: 'Dùng từ khóa global diem để chỉnh sửa biến ngoài hàm.',
        },
        { lineNo: 4, text: '    diem = diem + k' },
        { lineNo: 5, text: 'cong(5)' },
        { lineNo: 6, text: 'print(diem)' },
      ],
    },
    stage3QuickKeys: ['def solve(', 'global ', 'return ', 'for ', 'if '],
  },
};

export function getFloorV4Spec(floorNum: number): FloorV4ActionSpec {
  return TOWER_V4_SPECS[floorNum] ?? TOWER_V4_SPECS[1];
}

export function getFloorWaypoint(floorNum: number): TowerMapWaypoint {
  return TOWER_MAP_WAYPOINTS.find((w) => w.floor === floorNum) ?? TOWER_MAP_WAYPOINTS[0];
}
