import type { TowerFloorSpec } from './types';

export const STAGE1_FLOORS: TowerFloorSpec[] = [
  // =========================================================================
  // TẦNG 1 — BÀI 16: NGÔN NGỮ LẬP TRÌNH BẬC CAO VÀ PYTHON
  // =========================================================================
  {
    floor: 1,
    lessonNumber: 16,
    lessonTitle: 'Ngôn ngữ lập trình bậc cao và Python',
    sgkPages: 'SGK tr. 86–90',
    stageGroup: 1,
    stageLabel: 'Chặng 1 · Cú pháp & Dữ liệu',
    execMode: 'script',
    accentHex: '#22D3EE',
    unitSummary: 'Làm quen Python, phân biệt chế độ gõ lệnh trực tiếp (Shell) với soạn thảo chương trình, và sử dụng lệnh print() cùng biểu thức số học.',
    keyTakeaways: [
      'Python là ngôn ngữ lập trình bậc cao gần ngôn ngữ tự nhiên, chạy được trên nhiều hệ điều hành.',
      'Lệnh print(...) xuất giá trị ra màn hình; bắt buộc có cặp ngoặc đơn () và đóng đủ dấu nháy cho xâu kí tự.',
      'Các phép toán số học cơ bản: +, -, *, / được tính trực tiếp bên trong print().',
    ],
    diagrams: ['DIA-16-01'],
    warmup: {
      prompt: 'Quan sát 3 cách yêu cầu máy tính cộng hai số: (1) 01001010 00110001, (2) ADD AX, BX, (3) print(3 + 7). Cách nào gần với ngôn ngữ tự nhiên và dễ đọc nhất?',
      options: [
        'Cách (1) — Dãy bit 0 và 1',
        'Cách (2) — Hợp ngữ viết tắt',
        'Cách (3) — Python bậc cao',
        'Cả 3 đều khó đọc như nhau',
      ],
      correctIndex: 2,
      insight: 'Chính xác! Python là ngôn ngữ lập trình bậc cao giúp con người viết ngắn gọn, dễ đọc và không phụ thuộc phần cứng cụ thể.',
    },
    labSteps: [
      {
        id: 'lab-16-1',
        title: 'Lệnh print() đầu tiên',
        instruction: 'Dùng lệnh print() in ra đúng câu chào "Xin chào!" (có dấu chấm than) và phép tính 3 + 7 ở dòng tiếp theo.',
        starterCode: 'print("Xin chào!")\nprint(3 + 7)\n',
        hint: 'Bấm CHẠY THỬ để quan sát 2 dòng kết quả xuất hiện ở khung Console.',
        check: {
          expectStatus: 'OK',
          expectStdout: 'Xin chào!\n10',
          matchMode: 'exact_lines',
          requireBinOp: '+',
        },
      },
      {
        id: 'lab-16-2',
        title: 'Thí nghiệm lỗi SyntaxError',
        instruction: 'Cố ý chạy lệnh print thiếu cặp ngoặc đơn bên dưới để nhận diện thông báo lỗi cú pháp của Python!',
        isErrorExperiment: true,
        starterCode: '# Giữ nguyên lỗi thiếu ngoặc rồi bấm CHẠY THỬ\nprint "Xin chào!"\n',
        hint: 'Đừng sửa vội! Bấm CHẠY THỬ ngay để thấy Python báo lỗi cú pháp khi thiếu ngoặc ().',
        check: {
          expectStatus: 'SYNTAX_ERROR',
        },
      },
      {
        id: 'lab-16-3',
        title: 'Tính biểu thức trực tiếp trong print()',
        instruction: 'Sửa lại cho đúng cú pháp và dùng phép nhân * để in ra kết quả của 1 * 3 * 5 * 7.',
        starterCode: '# In kết quả biểu thức 1 * 3 * 5 * 7\nprint(1 * 3 * 5 * 7)\n',
        hint: 'Dùng dấu * để nhân các số bên trong print(...).',
        check: {
          expectStatus: 'OK',
          expectStdout: '105',
          matchMode: 'tokens',
          requireBinOp: '*',
        },
      },
    ],
    mobName: 'Syntax Drone',
    quizQuestions: [
      {
        id: 'q16-1',
        prompt: 'Ngôn ngữ lập trình bậc cao có ưu điểm nổi bật nào so với ngôn ngữ máy?',
        options: [
          'Chỉ chạy được trên một loại CPU duy nhất',
          'Gần ngôn ngữ tự nhiên, dễ viết, dễ hiểu và dễ nâng cấp',
          'Chỉ gồm các chữ số 0 và 1',
          'Không cần phần mềm dịch vẫn chạy trực tiếp trên mạch điện',
        ],
        correctIndex: 1,
        explanation: 'Ngôn ngữ bậc cao như Python gần gũi với tư duy con người, dễ đọc và tương thích đa nền tảng.',
      },
      {
        id: 'q16-2',
        prompt: 'Trong chế độ soạn thảo chương trình của IDLE, tệp mã nguồn Python có phần mở rộng mặc định là gì?',
        options: ['.txt', '.doc', '.py', '.exe'],
        correctIndex: 2,
        explanation: 'Tệp chương trình Python chuẩn luôn có đuôi .py (ví dụ Bai1.py).',
      },
      {
        id: 'q16-3',
        prompt: 'Dấu nhắc lệnh trong chế độ gõ lệnh trực tiếp (Python Shell) có dạng nào?',
        options: ['>>>', '###', '<<<', '---'],
        correctIndex: 0,
        explanation: 'Dấu >>> báo hiệu Shell đang sẵn sàng nhận và thực thi ngay từng lệnh đơn lẻ.',
      },
      {
        // Đã sửa ERR-01: hỏi kiểu của giá trị xâu thay vì kiểu trả về của print()
        id: 'q16-4',
        prompt: 'Giá trị "Chào mừng các em đến với Tin học 10" được đặt trong cặp dấu nháy kép thuộc kiểu dữ liệu gì?',
        options: ['Kiểu số nguyên (int)', 'Kiểu số thực (float)', 'Kiểu xâu kí tự (str)', 'Kiểu lôgic (bool)'],
        correctIndex: 2,
        explanation: 'Mọi nội dung nằm trong cặp dấu nháy đơn hoặc nháy kép đều là xâu kí tự (str).',
      },
      {
        id: 'q16-5',
        prompt: 'Lệnh nào sau đây viết ĐÚNG cú pháp trong Python 3?',
        options: [
          'print "Tin học 10"',
          'print(3 + * 5)',
          'print("Tin học 10")',
          'Print("Tin học 10")',
        ],
        correctIndex: 2,
        explanation: 'Python phân biệt chữ hoa/thường (print viết thường) và bắt buộc có ngoặc đơn ().',
      },
    ],
    mobTask: {
      title: 'Gỡ 2 lỗi cú pháp cho Syntax Drone',
      prompt: 'Sửa 2 dòng mã bị lỗi dưới đây để dòng 1 in ra 15 (từ phép 3 * 5) và dòng 2 in ra câu: Hoc Python vui!',
      isBugFix: true,
      execMode: 'script',
      fnSignature: 'Script Mode · Sửa lỗi cú pháp print()',
      starterCode: '# Sửa 2 lỗi cú pháp bên dưới:\nprint(3 + * 5)\nprint "Hoc Python vui!"\n',
      examples: [
        { inputLabel: 'Dòng 1', outputLabel: '15' },
        { inputLabel: 'Dòng 2', outputLabel: 'Hoc Python vui!' },
      ],
      hintLine: 'Bỏ dấu + thừa ở dòng 1 và thêm ngoặc đơn () cho lệnh print ở dòng 2.',
      matchMode: 'exact_lines',
      requireBinOp: '*',
      cases: [{ expectedStdout: '15\nHoc Python vui!' }],
    },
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
    sgkPages: 'SGK tr. 91–96',
    stageGroup: 1,
    stageLabel: 'Chặng 1 · Cú pháp & Dữ liệu',
    execMode: 'script',
    accentHex: '#22D3EE',
    unitSummary: 'Nắm vững khái niệm biến, quy tắc đặt tên biến & từ khóa Python, phép toán //, %, **, phép nối/lặp xâu và lệnh đa gán đồng thời.',
    keyTakeaways: [
      'Tên biến chỉ gồm chữ cái, chữ số, dấu gạch dưới _, không bắt đầu bằng chữ số và không trùng 33 từ khóa (if, for, True...).',
      'Phép chia lấy nguyên //, chia lấy dư %, lũy thừa **; trên xâu có phép nối + và phép lặp *.',
      'Đa gán đồng thời a, b = b, a giúp hoán đổi hoặc cập nhật nhiều biến rất gọn trong 1 dòng.',
    ],
    diagrams: ['DIA-17-01'],
    warmup: {
      prompt: 'Trong các tên biến sau: _diem, 12abc, My class, True — có bao nhiêu tên biến HỢP LỆ trong Python?',
      options: ['Chỉ 1 tên (_diem)', '2 tên (_diem và True)', '3 tên', 'Tất cả đều hợp lệ'],
      correctIndex: 0,
      insight: 'Chuẩn! Chỉ _diem hợp lệ: 12abc bắt đầu bằng số, My class chứa khoảng trắng, còn True là từ khóa dành riêng.',
    },
    labSteps: [
      {
        id: 'lab-17-1',
        title: 'Đa gán hoán đổi không cần biến tạm',
        instruction: 'Dùng 1 dòng đa gán a, b = b, a để hoán đổi a = 10, b = 25 rồi in print(a, b) ra 25 10.',
        starterCode: 'a, b = 10, 25\n# Viết 1 dòng đa gán hoán đổi a và b:\na, b = b, a\nprint(a, b)\n',
        hint: 'Python tính toàn bộ vế phải trước khi gán sang vế trái: a, b = b, a.',
        check: {
          expectStatus: 'OK',
          expectStdout: '25 10',
          matchMode: 'tokens',
        },
      },
      {
        id: 'lab-17-2',
        title: 'Thí nghiệm lỗi TypeError cộng số với xâu',
        instruction: 'Chạy thử lệnh 12 + "A" bên dưới để thấy Python từ chối cộng trực tiếp số với xâu kí tự.',
        isErrorExperiment: true,
        starterCode: '# Bấm CHẠY THỬ để quan sát lỗi TypeError\nprint(12 + "A")\n',
        hint: 'Giữ nguyên biểu thức 12 + "A" và bấm CHẠY THỬ.',
        check: {
          expectStatus: 'RUNTIME_ERROR',
          errorIncludes: 'TypeError',
        },
      },
      {
        id: 'lab-17-3',
        title: 'Phép lặp xâu chuẩn (ERR-03 đã hiệu đính)',
        instruction: 'In kết quả của biểu thức "10" + "0" * 5 — kiểm chứng tổng cộng có đúng 6 chữ số (100000)!',
        starterCode: 's = "10" + "0" * 5\nprint(s)\n',
        hint: '"0" * 5 tạo ra 5 số 0, ghép sau "10" sẽ thành 100000.',
        check: {
          expectStatus: 'OK',
          expectStdout: '100000',
          matchMode: 'tokens',
          requireBinOp: '*',
        },
      },
    ],
    mobName: 'Operator Sentinel',
    quizQuestions: [
      {
        id: 'q17-1',
        prompt: 'Kết quả của biểu thức 17 // 5 và 17 % 5 lần lượt là bao nhiêu?',
        options: ['3.4 và 2', '3 và 2', '2 và 3', '3 và 5'],
        correctIndex: 1,
        explanation: '17 chia 5 được thương nguyên là 3 (17 // 5) và số dư là 2 (17 % 5).',
      },
      {
        id: 'q17-2',
        prompt: 'Tên biến nào sau đây KHÔNG hợp lệ trong Python?',
        options: ['diem_tb', '_so1', 'true', '2_hoc_sinh'],
        correctIndex: 3,
        explanation: 'Tên biến không được bắt đầu bằng chữ số; true (viết thường) vẫn hợp lệ vì khác từ khóa True.',
      },
      {
        id: 'q17-3',
        prompt: 'Sau hai lệnh x, y = 4, 6 rồi x, y = x + y, y - x thì giá trị của (x, y) là gì?',
        options: ['(10, 2)', '(10, -4)', '(4, 6)', '(6, 4)'],
        correctIndex: 0,
        explanation: 'Vế phải tính đồng thời bằng giá trị cũ: x + y = 10 và y - x = 6 - 4 = 2.',
      },
      {
        // Đã sửa ERR-03
        id: 'q17-4',
        prompt: 'Giá trị của biểu thức xâu "10" + "0" * 5 trong Python là gì?',
        options: ["'1000000'", "'100000'", "'105'", 'Báo lỗi TypeError'],
        correctIndex: 1,
        explanation: '"0" * 5 sinh 5 kí tự "0", nối sau "10" tạo thành xâu 6 kí tự \'100000\'.',
      },
      {
        id: 'q17-5',
        prompt: 'Biểu thức toán học (x + y)(x² + y² - 1) viết chuẩn bằng Python là:',
        options: [
          '(x + y)(x^2 + y^2 - 1)',
          '(x + y) * (x**2 + y**2 - 1)',
          'x + y * x**2 + y**2 - 1',
          '(x + y) * (x*2 + y*2 - 1)',
        ],
        correctIndex: 1,
        explanation: 'Python bắt buộc ghi rõ dấu * khi nhân và dùng ** cho phép lũy thừa.',
      },
    ],
    mobTask: {
      title: 'Chu vi & Diện tích hình tròn',
      prompt: 'Biến r (bán kính) đã được hệ thống gán sẵn. Hãy tính chu vi cv = 2 * 3.14 * r và diện tích dt = 3.14 * r ** 2, in print(round(cv, 2), round(dt, 2)).',
      execMode: 'script',
      fnSignature: 'Biến có sẵn: r · In: cv dt',
      starterCode: '# Biến r đã được gán sẵn\ncv = 2 * 3.14 * r\ndt = 3.14 * r ** 2\nprint(round(cv, 2), round(dt, 2))\n',
      examples: [
        { inputLabel: 'r = 5', outputLabel: '31.4 78.5' },
        { inputLabel: 'r = 10', outputLabel: '62.8 314' },
      ],
      hintLine: 'Dùng r ** 2 cho bình phương và print(round(cv, 2), round(dt, 2)).',
      matchMode: 'float_tokens',
      cases: [
        { preboundVars: { r: 5 }, expectedStdout: '31.4 78.5' },
        { preboundVars: { r: 10 }, expectedStdout: '62.8 314' },
        { preboundVars: { r: 2.5 }, expectedStdout: '15.7 19.63' },
      ],
    },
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
    sgkPages: 'SGK tr. 97–100',
    stageGroup: 1,
    stageLabel: 'Chặng 1 · Cú pháp & Dữ liệu',
    execMode: 'script',
    accentHex: '#22D3EE',
    unitSummary: 'Sử dụng input() để nhập dữ liệu, kiểm tra kiểu bằng type(), và ép kiểu chuẩn xác giữa str, int, float mà không dính lỗi ValueError.',
    keyTakeaways: [
      'Lệnh input() LUÔN trả về xâu kí tự (str), kể cả khi người dùng gõ chữ số.',
      'Dùng int(input()) để nhập số nguyên, float(input()) để nhập số thực và type(x) để soi kiểu dữ liệu.',
      'int("12.0") gây ValueError vì chuỗi có dấu chấm; float(13 + 1) hoàn toàn hợp lệ và trả về 14.0.',
    ],
    diagrams: ['DIA-18-01'],
    warmup: {
      prompt: 'Nếu chạy a = input() rồi người dùng nhập 12, sau đó thực hiện a + 5 thì chuyện gì xảy ra?',
      options: [
        'In ra 17',
        'In ra "125"',
        'Báo lỗi TypeError vì a đang có kiểu xâu (str)',
        'Tự động đổi 12 thành số thực 17.0',
      ],
      correctIndex: 2,
      insight: 'Chính xác! Vì input() luôn trả về kiểu str, muốn tính toán phải ép kiểu bằng int() hoặc float().',
    },
    labSteps: [
      {
        id: 'lab-18-1',
        title: 'Khám phá kiểu str của input() & ép int()',
        instruction: 'Dữ liệu nhập sẵn là "12". Hãy dùng int(input()) để cộng thêm 5 và in ra đúng kết quả 17.',
        stdinLines: ['12'],
        starterCode: 'a = int(input())\nprint(a + 5)\n',
        hint: 'Bọc input() trong int(...) để đổi xâu "12" thành số nguyên 12.',
        check: {
          expectStatus: 'OK',
          expectStdout: '17',
          matchMode: 'tokens',
          requireCall: 'input',
        },
      },
      {
        id: 'lab-18-2',
        title: 'Thí nghiệm lỗi ép kiểu ValueError (ERR-07)',
        instruction: 'Chạy thử int("12.0") để thấy vì sao chuỗi số thực không thể ép thẳng bằng int().',
        isErrorExperiment: true,
        starterCode: '# Bấm CHẠY THỬ để quan sát lỗi ValueError\nx = int("12.0")\nprint(x)\n',
        hint: 'Bấm CHẠY THỬ ngay — đây là bẫy ép kiểu kinh điển ở Bài 18.',
        check: {
          expectStatus: 'RUNTIME_ERROR',
          errorIncludes: 'ValueError',
        },
      },
      {
        id: 'lab-18-3',
        title: 'Kiểm chứng type() và float(13 + 1)',
        instruction: 'In kết quả của float(13 + 1) và kiểu dữ liệu type(float(13 + 1)) trên 2 dòng.',
        starterCode: 'x = float(13 + 1)\nprint(x)\nprint(type(x))\n',
        hint: 'float(13 + 1) hợp lệ 100%, trả về 14.0 thuộc <class \'float\'>.',
        check: {
          expectStatus: 'OK',
          expectStdoutIncludes: "<class 'float'>",
          requireCall: 'type',
        },
      },
    ],
    mobName: 'Type-Cast Drone',
    quizQuestions: [
      {
        id: 'q18-1',
        prompt: 'Kết quả trả về của lệnh input() trong Python luôn thuộc kiểu dữ liệu nào?',
        options: ['int', 'float', 'str', 'Tự đoán theo dữ liệu nhập vào'],
        correctIndex: 2,
        explanation: 'Dù gõ số hay chữ, input() luôn trả về xâu kí tự (str).',
      },
      {
        // Đã sửa ERR-06
        id: 'q18-2',
        prompt: 'Lệnh int("1110") trả về kết quả nào sau đây?',
        options: ['110', '1110', '"1110"', 'Báo lỗi ValueError'],
        correctIndex: 1,
        explanation: 'Chuỗi "1110" chỉ gồm chữ số nguyên nên int("1110") trả về số nguyên 1110.',
      },
      {
        // Đã sửa ERR-07
        id: 'q18-3',
        prompt: 'Lệnh nào sau đây GÂY LỖI ValueError khi chạy trong Python?',
        options: ['float(13 + 1)', 'str(17.001)', 'int("12.0")', 'float("12.5")'],
        correctIndex: 2,
        explanation: 'int() không chấp nhận dấu chấm thập phân trong xâu ("12.0"), còn float(13 + 1) hoàn toàn hợp lệ (14.0).',
      },
      {
        id: 'q18-4',
        prompt: 'Giá trị của type(5 / 2) trong Python 3 là gì?',
        options: ["<class 'int'>", "<class 'float'>", "<class 'str'>", "<class 'bool'>"],
        correctIndex: 1,
        explanation: 'Phép chia thực / luôn cho kết quả kiểu float (2.5).',
      },
      {
        // Đã sửa ERR-08 (bỏ trùng A/C)
        id: 'q18-5',
        prompt: 'Cho a = "Tin", b = "học". Lệnh print(a + " " + b) in ra kết quả nào?',
        options: ['Tin học', 'Tin+học', 'Tinhọc', 'Tin  học'],
        correctIndex: 0,
        explanation: 'Nối thêm xâu dấu cách " " ở giữa tạo ra "Tin học".',
      },
    ],
    mobTask: {
      title: 'Tính diện tích hình thang',
      prompt: 'Nhập 3 số thực a (đáy lớn), b (đáy bé), h (chiều cao) trên 3 dòng bằng float(input()). In ra diện tích hình thang (a + b) * h / 2.',
      execMode: 'script',
      fnSignature: '3 dòng input: a, b, h · In: S',
      starterCode: 'a = float(input())\nb = float(input())\nh = float(input())\n# Tính và in diện tích hình thang\n',
      examples: [
        { inputLabel: '10, 6, 4', outputLabel: '32' },
        { inputLabel: '5.5, 4.5, 3', outputLabel: '15' },
      ],
      hintLine: 's = (a + b) * h / 2 rồi print(s)',
      matchMode: 'float_tokens',
      cases: [
        { stdinLines: ['10', '6', '4'], expectedStdout: '32' },
        { stdinLines: ['5.5', '4.5', '3'], expectedStdout: '15' },
        { stdinLines: ['7', '3', '5'], expectedStdout: '25' },
      ],
    },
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
