import type { AssetKey } from '../../assets/assetManifest';
import { getFloorV4Spec, type Stage1BlockItem, type Stage2DebugLine } from './towerV4Data';

export function getZoneBgKey(floorNum: number): AssetKey {
  if (floorNum <= 3) return 'zone1VillageBg';
  if (floorNum <= 6) return 'zone2BridgeBg';
  if (floorNum <= 10) return 'zone3GateBg';
  return 'towerChamberBg';
}

export function getZoneSceneTitle(floorNum: number): string {
  if (floorNum <= 3) return 'Làng Cổ Ngữ';
  if (floorNum <= 6) return 'Cầu Đá Lò Luyện';
  if (floorNum <= 10) return 'Cổng Tháp Pha Lê';
  return 'Lâu Đài Tinh Tú';
}

/**
 * Full pedagogical code notes for Stage 1 Rune Stone blocks (60 blocks across 13 floors).
 * Displayed via Hover (PC) / Tap ? (Mobile) so main UI stays ultra-clean without cutting ANY knowledge!
 */
export const STAGE1_BLOCK_NOTES: Record<string, string> = {
  // Floor 1 (Bài 16)
  'f1-b1': 'Hàm print() trong Python 3 dùng để in chuỗi chữ "Xin chao!" ra màn hình; bắt buộc có ngoặc đơn ().',
  'f1-b2': 'Biểu thức 3 * 5 nằm trong print() sẽ được Python tính ra kết quả 15 trước rồi mới in.',
  'f1-t1': 'Cẩn thận bẫy cú pháp: Python 3 không cho phép viết print thiếu cặp ngoặc đơn ().',
  'f1-t2': 'Cẩn thận bẫy cú pháp: Không được viết 2 toán tử + và * liền nhau (3 + * 5 sẽ gây SyntaxError).',
  // Floor 2 (Bài 17)
  'f2-b1': 'Tạo biến hợp lệ tên a và gán giá trị số nguyên 12 bằng dấu gán (=).',
  'f2-b2': 'Tạo biến hợp lệ tên b và gán giá trị 8 để dùng cho phép cộng bên dưới.',
  'f2-b3': 'Tính tổng giá trị đang lưu trong a và b rồi cất kết quả vào biến mới tên tong.',
  'f2-b4': 'In giá trị số đang nằm trong biến tong (kết quả 20) ra màn hình.',
  'f2-t1': 'Bẫy đặt tên biến: if là từ khóa dành riêng của Python, không được dùng làm tên biến!',
  'f2-t2': 'Bẫy đặt tên biến: Tên biến Python không bao giờ được bắt đầu bằng chữ số (như 1b).',
  // Floor 3 (Bài 18)
  'f3-b1': 'input() đọc dữ liệu dưới dạng xâu "12", hàm int(...) ép đổi sang số nguyên 12 để tính toán được.',
  'f3-b2': 'Cộng thêm 5 vào số nguyên x đã ép kiểu, lưu vào biến kq (12 + 5 = 17).',
  'f3-b3': 'In giá trị của biến kq ra màn hình.',
  'f3-t1': 'Bẫy kiểu dữ liệu: input() luôn trả về xâu kí tự (str); nếu cộng trực tiếp với số 5 sẽ gây TypeError!',
  // Floor 4 (Bài 19)
  'f4-b1': 'Khởi tạo biến n mang giá trị 8 để kiểm tra điều kiện chia hết cho 2.',
  'f4-b2': 'Câu lệnh rẽ nhánh if kiểm tra phần dư n % 2 có bằng (==) 0 không; bắt buộc kết thúc bằng dấu (:).',
  'f4-b3': 'Khối lệnh thụt lề bên trong if — chỉ chạy khi điều kiện n % 2 == 0 đúng.',
  'f4-t1': 'Bẫy toán tử: Dấu = đơn là lệnh gán, muốn so sánh bằng trong if phải dùng ==!',
  // Floor 5 (Bài 20)
  'f5-b1': 'Khởi tạo biến tổng s = 0 trước vòng lặp để cộng dồn từng số.',
  'f5-b2': 'range(1, 6) sinh dãy 1, 2, 3, 4, 5 (luôn dừng trước cận trên 6 một đơn vị).',
  'f5-b3': 'Cộng dồn giá trị i hiện tại vào tổng s trong mỗi lượt lặp (s = s + i).',
  'f5-b4': 'Lệnh print(s) đặt ngang hàng với for (hết thụt lề) để chỉ in tổng cuối cùng 1 lần.',
  'f5-t1': 'Bẫy cận trên range(): range(1, 5) chỉ chạy tới 4 (thiếu số 5), tổng sẽ chỉ ra 10 thay vì 15!',
  // Floor 6 (Bài 21)
  'f6-b1': 'Khởi tạo biến tổng s = 0 và biến đếm bắt đầu i = 1 trước khi vào vòng while.',
  'f6-b2': 'Vòng while tiếp tục lặp chừng nào điều kiện i <= 4 vẫn còn Đúng.',
  'f6-b3': 'Cộng dồn i hiện tại vào biến tổng s.',
  'f6-b4': 'Cập nhật tăng i = i + 1 sau mỗi lượt để i tiến tới 5 và dừng vòng lặp an toàn.',
  'f6-b5': 'In tổng s sau khi vòng while đã kết thúc hoàn toàn.',
  'f6-t1': 'Bẫy lặp vô hạn: Giảm i = i - 1 làm i luôn <= 4 mãi mãi, kích hoạt trần bước STEP_LIMIT!',
  // Floor 7 (Bài 22)
  'f7-b1': 'Khai báo biến xâu s chứa 6 kí tự "Python" (chỉ số chạy từ 0 đến 5).',
  'f7-b2': 's[0] lấy kí tự đầu tiên ("P") và len(s) đo độ dài xâu (6).',
  'f7-t1': 'Bẫy chỉ số xâu: Trong Python chỉ số bắt đầu từ 0, nên s[1] là "y" chứ không phải "P"!',
  'f7-t2': 'Bẫy vượt chỉ số: Xâu dài 6 chỉ có chỉ số 0..5, gọi s[6] sẽ gây IndexError!',
  // Floor 8 (Bài 23)
  'f8-b1': 'Khởi tạo danh sách (list) gồm 2 phần tử số nguyên [2, 5].',
  'f8-b2': 'Phương thức .append(9) gắn thêm phần tử 9 vào cuối danh sách a.',
  'f8-b3': 'In toàn bộ danh sách a sau khi đã thêm phần tử.',
  'f8-t1': 'Bẫy phương thức: Danh sách (list) dùng .append() để thêm cuối, không có phương thức .add()!',
  // Floor 9 (Bài 24)
  'f9-b1': 'Gán câu xâu kí tự "Tin hoc 10" gồm 3 từ cách nhau bởi dấu cách.',
  'f9-b2': 'Phương thức s.split() tách xâu theo dấu cách thành danh sách ["Tin", "hoc", "10"].',
  'f9-b3': 'len(ds) đếm số phần tử (số từ) trong danh sách ds → kết quả 3.',
  'f9-t1': 'Bẫy đếm kí tự: len(s) đếm cả 10 kí tự và dấu cách của xâu gốc chứ không phải số từ!',
  // Floor 10 (Bài 25)
  'f10-b1': 'Tạo danh sách a = [3, 4, 7, 8] và biến đếm dem = 0.',
  'f10-b2': 'Duyệt lần lượt từng giá trị phần tử x nằm trong danh sách a.',
  'f10-b3': 'Nếu x chia hết cho 2 (số chẵn: x % 2 == 0) thì tăng biến đếm dem thêm 1.',
  'f10-b4': 'In tổng số phần tử chẵn đếm được sau khi duyệt xong danh sách.',
  'f10-t1': 'Bẫy điều kiện: x % 2 == 1 là kiểm tra số lẻ chứ không phải số chẵn!',
  // Floor 11 (Bài 26)
  'f11-b1': 'Từ khóa def định nghĩa hàm tên sq nhận 1 tham số x; kết thúc dòng bằng dấu (:).',
  'f11-b2': 'Lệnh return x * x trả kết quả bình phương ra ngoài cho nơi gọi hàm.',
  'f11-b3': 'Gọi hàm sq(5) nhận giá trị 25 rồi truyền vào print() để in ra màn hình.',
  'f11-t1': 'Bẫy công thức: x + x chỉ gấp đôi (5 + 5 = 10), không phải bình phương x * x = 25!',
  // Floor 12 (Bài 27)
  'f12-b1': 'Định nghĩa hàm chu_vi nhận 2 tham số d (dài) và r (rộng).',
  'f12-b2': 'Trả về chu vi hình chữ nhật (d + r) * 2 (cần ngoặc để cộng trước khi nhân 2).',
  'f12-b3': 'Gọi hàm với đủ 2 đối số (5, 3) khớp lần lượt với (d, r) → kết quả 16.',
  'f12-t1': 'Bẫy thiếu đối số: Hàm đòi 2 tham số (d, r), truyền mỗi (5) sẽ báo lỗi TypeError!',
  // Floor 13 (Bài 28)
  'f13-b1': 'Khai báo biến toàn cục diem = 10 bên ngoài hàm.',
  'f13-b2': 'Định nghĩa hàm cong(k) để cộng thêm điểm vào biến toàn cục.',
  'f13-b3': 'Từ khóa global diem cho phép thân hàm sửa trực tiếp biến toàn cục diem bên ngoài.',
  'f13-b4': 'Cộng thêm k vào biến toàn cục diem.',
  'f13-b5': 'Gọi cong(5) để nâng diem lên 15, rồi in giá trị diem.',
  'f13-t1': 'Bẫy từ khóa giả: Python không có từ khóa local; muốn sửa biến ngoài hàm phải dùng global!',
};

export function getStage1BlockNote(block: Stage1BlockItem): string {
  return (
    STAGE1_BLOCK_NOTES[block.id] ??
    (block.category === 'trap'
      ? 'Hãy kiểm tra kỹ cú pháp hoặc logic của khối lệnh này trước khi lắp!'
      : 'Khối lệnh Python dùng để xây dựng chương trình theo đúng thứ tự từ trên xuống dưới.')
  );
}

/** 4th plausible distractor option for each floor-line so every Stage 2 Compass Gear has exact 4 cardinal directions (N, E, S, W) */
const FOURTH_COMPASS_OPTION: Record<string, string> = {
  '1-1': 'print(3 ** 5)',
  '1-2': 'print(Hoc Python vui!)',
  '2-1': '1a = 12',
  '2-2': 'def = 8',
  '3-1': 'x = int(input)',
  '4-2': 'if n % 2 == 0;',
  '4-4': 'elif:',
  '5-2': 'for i in range(1, 6)',
  '5-3': '    s = s + 1',
  '6-3': 'while i == 4:',
  '6-5': '    i = i + 2',
  '7-2': 'dau = s[-1]',
  '7-3': 'n = count(s)',
  '8-2': 'del a[-1]',
  '8-3': 'a.add(9)',
  '9-2': 'ds = split(s)',
  '9-3': 'vt = s.index("10")',
  '10-4': '    if x % 2 = 0:',
  '10-5': '        dem = dem + 2',
  '11-1': 'define sq(x):',
  '11-2': '    return x + x',
  '12-2': '    return (d + r) + 2',
  '12-3': 'print(chu_vi())',
  '13-3': '    diem = 10',
};

export interface CompassGearSpec {
  lineNo: number;
  buggyText: string;
  correct: string;
  /** Always exact 4 cardinal directions: [0: North, 1: East, 2: South, 3: West] */
  options: [string, string, string, string];
  correctDir: 0 | 1 | 2 | 3;
  initialDir: 0 | 1 | 2 | 3;
  fixTip: string;
}

/**
 * Builds deterministic 4-way Compass Gears for Stage 2 of any floor 1..13.
 * Guarantees 4 unique options per gear and initialDir !== correctDir so student rotates the compass!
 */
export function buildStage2CompassGears(floorNum: number): CompassGearSpec[] {
  const spec = getFloorV4Spec(floorNum);
  const editable = spec.stage2.lines.filter(
    (ln): ln is Stage2DebugLine & { editable: true; correct: string; options: string[] } =>
      Boolean(ln.editable && ln.correct && ln.options && ln.options.length >= 3)
  );

  return editable.map((ln, idx) => {
    const key = `${floorNum}-${ln.lineNo}`;
    const fourth = FOURTH_COMPASS_OPTION[key] ?? `${ln.text} # sai`;
    const rawFour = [...ln.options.slice(0, 3), fourth];

    // Rotate the 4 options deterministically by (floorNum + idx) so correctDir varies cleanly across N/E/S/W!
    const shift = (floorNum * 3 + idx * 2 + 1) % 4;
    const rotated = [0, 1, 2, 3].map((pos) => rawFour[(pos + shift) % 4]) as [
      string,
      string,
      string,
      string,
    ];
    const correctDir = Math.max(0, rotated.indexOf(ln.correct)) as 0 | 1 | 2 | 3;
    const initialDir = ((correctDir + 2) % 4) as 0 | 1 | 2 | 3; // start opposite so student visibly turns!

    return {
      lineNo: ln.lineNo,
      buggyText: ln.text,
      correct: ln.correct,
      options: rotated,
      correctDir,
      initialDir,
      fixTip: ln.fixTip || spec.stage2.hint,
    };
  });
}
