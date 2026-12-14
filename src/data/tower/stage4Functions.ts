import type { TowerFloorSpec } from './types';

export const STAGE4_FLOORS: TowerFloorSpec[] = [
  // =========================================================================
  // TẦNG 11 — BÀI 26: HÀM TRONG PYTHON (BƯỚC NGOẶT CHUYỂN SANG FUNCTION MODE def!)
  // =========================================================================
  {
    floor: 11,
    lessonNumber: 26,
    lessonTitle: 'Hàm trong Python',
    sgkPages: 'SGK tr. 127–130',
    stageGroup: 4,
    stageLabel: 'Chặng 4 · Hàm def & Phạm vi',
    execMode: 'function',
    accentHex: '#C084FC',
    unitSummary: 'Bước ngoặt lập trình cấu trúc: dùng 9 hàm dựng sẵn Bảng 26.1, tự định nghĩa hàm bằng def, phân biệt hàm có/không trả về giá trị và thoát sớm bằng nhiều lệnh return.',
    keyTakeaways: [
      'Từ Tầng 11 trở đi, bạn đóng gói lời giải thành hàm def ten_ham(...): return ... (chuẩn Đấu trường ShortQuest!).',
      'Khi gặp lệnh return, hàm lập tức trả kết quả và kết thúc ngay — các lệnh sau return không chạy nữa.',
      'Một hàm có thể có nhiều lệnh return đặt trong các nhánh if để thoát sớm, giúp giảm mạnh số bước thực thi.',
    ],
    diagrams: ['DIA-26-01'],
    warmup: {
      prompt: 'Trong các hàm dựng sẵn Bảng 26.1 sau, hàm nào KHÔNG trả về giá trị tính toán (chỉ trả về None)?',
      options: ['abs(-5)', 'divmod(10, 3)', 'round(2.356, 2)', 'print("Xin chào")'],
      correctIndex: 3,
      insight: 'Chính xác! print() chỉ hiển thị ra màn hình và trả về None; các hàm còn lại đều trả về giá trị để gán hoặc tính tiếp.',
    },
    labSteps: [
      {
        id: 'lab-26-1',
        title: 'Thực hành Bảng 26.1: divmod() và round(x, n)',
        instruction: 'Chạy thử divmod(10, 3) (ra (3, 1)) và round(2.356, 2) (ra 2.36) trên 2 dòng.',
        starterCode: 'print(divmod(10, 3))\nprint(round(2.356, 2))\n',
        hint: 'divmod(a, b) trả về đồng thời bộ (thương nguyên, số dư).',
        check: {
          expectStatus: 'OK',
          expectStdout: '(3, 1)\n2.36',
          matchMode: 'exact_lines',
          requireCall: 'divmod',
        },
      },
      {
        id: 'lab-26-2',
        title: 'Định nghĩa hàm def đầu tiên & return',
        instruction: 'Viết hàm def inc(n): return n + 1 và gọi print(inc(9)) để in ra 10.',
        starterCode: 'def inc(n):\n    return n + 1\n\nprint(inc(9))\n',
        hint: 'Nhớ dấu hai chấm : cuối dòng def và thụt lề 4 dấu cách cho lệnh return.',
        check: {
          expectStatus: 'OK',
          expectStdout: '10',
          matchMode: 'tokens',
          requireDefFn: 'inc',
        },
      },
    ],
    mobName: 'Function-Core Drone',
    quizQuestions: [
      {
        id: 'q26-1',
        prompt: 'Từ khóa nào dùng để bắt đầu định nghĩa một hàm tự tạo trong Python?',
        options: ['function', 'func', 'def', 'define'],
        correctIndex: 2,
        explanation: 'Mọi hàm người dùng định nghĩa trong Python đều mở đầu bằng từ khóa def.',
      },
      {
        id: 'q26-2',
        prompt: 'Một hàm trong Python được phép chứa tối đa bao nhiêu lệnh return?',
        options: ['Chỉ 1 lệnh duy nhất', 'Tối đa 2 lệnh', 'Không giới hạn số lượng lệnh return', 'Không được dùng return trong if'],
        correctIndex: 2,
        explanation: 'Hàm có thể có nhiều lệnh return ở nhiều nhánh; hàm thoát ngay tại lệnh return đầu tiên được chạm tới.',
      },
      {
        id: 'q26-3',
        prompt: 'Hàm nào sau đây KHÔNG trả về giá trị (trả về None)?',
        options: ['len("abc")', 'print("abc")', 'chr(65)', 'int("42")'],
        correctIndex: 1,
        explanation: 'print() thực hiện hành động in ra màn hình và trả về None.',
      },
      {
        id: 'q26-4',
        prompt: 'Làm thế nào để viết một hàm không trả về giá trị?',
        options: [
          'Không viết lệnh return, hoặc viết lệnh return đứng một mình không kèm giá trị',
          'Bắt buộc viết return 0',
          'Bắt buộc viết return ""',
          'Python không cho phép hàm không trả về giá trị',
        ],
        correctIndex: 0,
        explanation: 'Hàm không có return hoặc chỉ viết bare return sẽ mặc định trả về None.',
      },
      {
        id: 'q26-5',
        prompt: 'Phát biểu nào sau đây là SAI khi đặt tên hàm trong Python?',
        options: [
          'Tên hàm tuân theo quy tắc đặt tên định danh như biến',
          'Có thể đặt tên hàm trùng với từ khóa như def if():',
          'Tên hàm phân biệt chữ hoa và chữ thường',
          'Tên hàm có thể chứa dấu gạch dưới _',
        ],
        correctIndex: 1,
        explanation: 'Tuyệt đối không được đặt tên hàm trùng với từ khóa dành riêng (if, for, while, return...).',
      },
    ],
    mobTask: {
      // Tận dụng trực tiếp lỗi ERR-25 (in_uocso_nt thiếu n % k == 0) làm màn Gỡ Bug thực chiến!
      title: 'Gỡ Bug thực chiến: Hàm tìm ước nguyên tố (ERR-25)',
      prompt: 'Hàm uoc_nt(n) bên dưới bị thiếu 1 điều kiện nên trả về MỌI số nguyên tố ≤ n thay vì các ƯỚC nguyên tố của n! Hãy sửa đúng để hạ Quái.',
      isBugFix: true,
      execMode: 'function',
      fnName: 'uoc_nt',
      fnSignature: 'def uoc_nt(n):  # Trả về list các ước nguyên tố tăng dần của n',
      starterCode: `def prime(k):
    if k < 2:
        return False
    i = 2
    while i * i <= k:
        if k % i == 0:
            return False
        i += 1
    return True

def uoc_nt(n):
    kq = []
    for k in range(2, n + 1):
        # LỖI LOGIC: thiếu kiểm tra k có phải là ước của n hay không!
        if prime(k):
            kq.append(k)
    return kq
`,
      examples: [
        { inputLabel: 'uoc_nt(12)', outputLabel: '[2, 3]' },
        { inputLabel: 'uoc_nt(30)', outputLabel: '[2, 3, 5]' },
      ],
      hintLine: 'Thêm điều kiện chia hết: if n % k == 0 and prime(k):',
      cases: [
        { args: [12], expectedReturn: [2, 3] },
        { args: [30], expectedReturn: [2, 3, 5] },
        { args: [13], expectedReturn: [13] },
      ],
    },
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
    sgkPages: 'SGK tr. 131–135',
    stageGroup: 4,
    stageLabel: 'Chặng 4 · Hàm def & Phạm vi',
    execMode: 'function',
    accentHex: '#C084FC',
    unitSummary: 'Phân biệt rạch ròi tham số (parameter) với đối số (argument), đảm bảo khớp số lượng & thứ tự truyền vào, và thiết kế chương trình gọi hàm con đa tham số.',
    keyTakeaways: [
      'Tham số đặt trong dòng khai báo def f(a, b, c):; Đối số là giá trị thực truyền vào lúc gọi f(10, x, y).',
      'Gọi thiếu hoặc thừa đối số sẽ gây lỗi TypeError; đảo thứ tự đối số làm thay đổi giá trị nhận được trong hàm.',
      'Chia bài toán thành các hàm con có tham số rõ ràng giúp tái sử dụng và tối ưu từng phần độc lập.',
    ],
    diagrams: ['DIA-27-01', 'DIA-27-02'],
    warmup: {
      prompt: 'Cho def func(m, n): return 3 * m + n. Nếu bên ngoài có m = 10, n = 1 rồi gọi func(n, m) thì kết quả là bao nhiêu?',
      options: ['31', '13', '30', '11'],
      correctIndex: 1,
      insight: 'Chính xác! Truyền theo thứ tự vị trí: tham số thứ nhất nhận n=1, tham số thứ hai nhận m=10 nên 3*1 + 10 = 13.',
    },
    labSteps: [
      {
        id: 'lab-27-1',
        title: 'Thí nghiệm lỗi TypeError khi truyền thiếu đối số',
        instruction: 'Hàm f(a, b, c) cần 3 đối số nhưng lời gọi f(1, 2) chỉ truyền 2. Bấm CHẠY THỬ để quan sát TypeError!',
        isErrorExperiment: true,
        starterCode: 'def f(a, b, c):\n    return a + b + c\n\nprint(f(1, 2))\n',
        hint: 'Bấm CHẠY THỬ ngay để thấy Python báo thiếu đối số (TypeError).',
        check: {
          expectStatus: 'RUNTIME_ERROR',
          errorIncludes: 'TypeError',
        },
      },
      {
        id: 'lab-27-2',
        title: 'Hàm đa tham số điều khiển f_sum(A, b)',
        instruction: 'Hoàn thiện f_sum(A, b): nếu b == 0 trả tổng cả mảng A, ngược lại trả tổng các số dương trong A. In f_sum([3, -2, 5], 1) ra 8.',
        starterCode: 'def f_sum(A, b):\n    s = 0\n    for x in A:\n        if b == 0 or x > 0:\n            s += x\n    return s\n\nprint(f_sum([3, -2, 5], 1))\n',
        hint: 'Tham số b đóng vai trò công tắc chọn chế độ tính tổng.',
        check: {
          expectStatus: 'OK',
          expectStdout: '8',
          matchMode: 'tokens',
          requireDefFn: 'f_sum',
        },
      },
    ],
    mobName: 'Param-Link Sentinel',
    quizQuestions: [
      {
        id: 'q27-1',
        prompt: 'Một hàm trong Python có thể khai báo tối đa bao nhiêu tham số?',
        options: ['1 tham số', '3 tham số', '10 tham số', 'Không giới hạn số lượng tham số'],
        correctIndex: 3,
        explanation: 'Hàm Python có thể có 0, 1 hoặc nhiều tham số tùy yêu cầu bài toán.',
      },
      {
        id: 'q27-2',
        prompt: 'Trong lời gọi hàm f_sum(10, x, y), các giá trị 10, x, y được gọi là gì?',
        options: ['Tham số (parameter)', 'Đối số (argument)', 'Từ khóa (keyword)', 'Biến toàn cục'],
        correctIndex: 1,
        explanation: 'Giá trị truyền vào tại thời điểm gọi hàm được gọi là đối số (argument).',
      },
      {
        id: 'q27-3',
        prompt: 'Cho def func(m, n): return 3 * m + n. Với m = 10, n = 1, kết quả của func(n, m) là:',
        options: ['31', '13', '11', 'Báo lỗi NameError'],
        correctIndex: 1,
        explanation: 'Đối số truyền khớp theo vị trí: 3 * 1 + 10 = 13.',
      },
      {
        id: 'q27-4',
        prompt: 'Cho def f(x, y): z = x + y; return x * y * z. Kết quả của f(1, 4) là:',
        options: ['20', '9', '16', '5'],
        correctIndex: 0,
        explanation: 'z = 1 + 4 = 5; kết quả là 1 * 4 * 5 = 20.',
      },
      {
        id: 'q27-5',
        prompt: 'Cho def power(a, b): return a ** b. Giá trị của power(2, 3) là:',
        options: ['6', '9', '8', '5'],
        correctIndex: 2,
        explanation: '2 ** 3 = 8.',
      },
    ],
    mobTask: {
      // Gỡ Bug từ ERR-27 (thiếu def + sai biên BMI < 25 thay vì <= 25)
      title: 'Gỡ Bug thực chiến: Thiếu def & sai biên BMI (ERR-27)',
      prompt: 'Đoạn code dưới có 2 lỗi kinh điển: thiếu từ khóa def ở hàm bmi và sai biên "bình thường" (18 đến 25 là "Binh thuong", > 25 mới là "Thua can"). Hãy sửa chuẩn!',
      isBugFix: true,
      execMode: 'function',
      fnName: 'phan_loai',
      fnSignature: 'def phan_loai(m, h):  # <18: "Gay", 18..25: "Binh thuong", >25: "Thua can"',
      starterCode: `# Sửa 2 lỗi: thiếu def ở dòng dưới và sai dấu < 25 (đúng phải là <= 25)!
bmi(m, h):
    return m / (h * h)

def phan_loai(m, h):
    val = bmi(m, h)
    if val < 18:
        return "Gay"
    elif val < 25:
        return "Binh thuong"
    else:
        return "Thua can"
`,
      examples: [
        { inputLabel: 'phan_loai(64, 1.6)  (BMI=25)', outputLabel: '"Binh thuong"' },
        { inputLabel: 'phan_loai(45, 1.7)  (BMI<18)', outputLabel: '"Gay"' },
      ],
      hintLine: 'Thêm def trước bmi(m, h): và đổi elif val < 25: thành elif val <= 25:',
      cases: [
        { args: [64, 1.6], expectedReturn: 'Binh thuong' },
        { args: [45, 1.7], expectedReturn: 'Gay' },
        { args: [80, 1.7], expectedReturn: 'Thua can' },
      ],
    },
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
    sgkPages: 'SGK tr. 136–140',
    stageGroup: 4,
    stageLabel: 'Chặng 4 · Hàm def & Phạm vi',
    execMode: 'function',
    accentHex: '#C084FC',
    unitSummary: 'Làm chủ phạm vi biến địa phương (local) vs biến toàn cục (global), sử dụng từ khóa global đúng lúc và thiết kế hệ đa hàm sạch phạm vi biến để tốt nghiệp Tháp Tân Thủ!',
    keyTakeaways: [
      'Biến khai báo bên trong hàm là biến địa phương — không tồn tại ngoài hàm (gọi ngoài hàm gây NameError).',
      'Bên trong hàm có thể ĐỌC biến toàn cục, nhưng nếu gán tên trùng sẽ tạo biến cục bộ mới (shadowing).',
      'Chỉ khi khai báo global x bên trong hàm thì lệnh gán mới thay đổi trực tiếp biến toàn cục x bên ngoài.',
    ],
    diagrams: ['DIA-28-01', 'DIA-28-02'],
    warmup: {
      prompt: 'Cho a = 10; def f(): a = 5; f(); print(a). Giá trị in ra màn hình là bao nhiêu?',
      options: ['5', '10', '15', 'Báo lỗi NameError'],
      correctIndex: 1,
      insight: 'Chính xác! Không có từ khóa global nên a = 5 chỉ tạo biến địa phương trong f(); biến toàn cục a bên ngoài vẫn là 10!',
    },
    labSteps: [
      {
        id: 'lab-28-1',
        title: 'Thí nghiệm NameError với biến địa phương',
        instruction: 'Biến secret chỉ khai báo bên trong hàm f(). Bấm CHẠY THỬ để thấy gọi print(secret) bên ngoài sẽ báo NameError!',
        isErrorExperiment: true,
        starterCode: 'def f():\n    secret = 42\n\nf()\nprint(secret)\n',
        hint: 'Bấm CHẠY THỬ ngay để xác nhận biến địa phương không truy cập được từ ngoài hàm.',
        check: {
          expectStatus: 'RUNTIME_ERROR',
          errorIncludes: 'NameError',
        },
      },
      {
        id: 'lab-28-2',
        title: 'Cập nhật biến toàn cục bằng từ khóa global (ERR-28)',
        instruction: 'Dùng global t bên trong hàm tang() để tăng biến toàn cục t = 3 thêm 2 rồi in t ra 5.',
        starterCode: 't = 3\ndef tang():\n    global t\n    t = t + 2\n\ntang()\nprint(t)\n',
        hint: 'Nhờ dòng global t, lệnh t = t + 2 tác động trực tiếp lên biến t ở phạm vi toàn cục.',
        check: {
          expectStatus: 'OK',
          expectStdout: '5',
          matchMode: 'tokens',
          requireUsesGlobal: true,
        },
      },
    ],
    mobName: 'Scope-Guardian Sentinel',
    quizQuestions: [
      {
        id: 'q28-1',
        prompt: 'Biến được khai báo bên trong thân một hàm có phạm vi hoạt động như thế nào?',
        options: [
          'Sử dụng được ở mọi nơi trong chương trình',
          'Chỉ có hiệu lực bên trong hàm đó (biến địa phương)',
          'Tự động trở thành hằng số',
          'Tồn tại mãi sau khi hàm kết thúc',
        ],
        correctIndex: 1,
        explanation: 'Biến địa phương chỉ sống bên trong khung thực thi của hàm khai báo nó.',
      },
      {
        id: 'q28-2',
        prompt: 'Điều gì xảy ra nếu ngoài hàm ta gọi print(x) trong khi x chỉ được gán bên trong hàm f()?',
        options: ['In ra 0', 'In ra None', 'Báo lỗi NameError', 'In ra xâu "x"'],
        correctIndex: 2,
        explanation: 'Ngoài hàm không nhìn thấy biến địa phương nên Python báo lỗi NameError.',
      },
      {
        id: 'q28-3',
        prompt: 'Cho a = 10. Hàm def f(): return a + 5. Lời gọi f() trả về giá trị nào?',
        options: ['5', '10', '15', 'Báo lỗi vì thiếu global a'],
        correctIndex: 2,
        explanation: 'Bên trong hàm luôn có thể ĐỌC giá trị biến toàn cục mà không cần từ khóa global.',
      },
      {
        id: 'q28-4',
        prompt: 'Cho x = 3. Hàm def f(): global x; x = x + 2. Sau khi gọi f(), giá trị của x là:',
        options: ['2', '3', '4', '5'],
        correctIndex: 3,
        explanation: 'Từ khóa global x cho phép hàm thay đổi trực tiếp biến toàn cục x từ 3 lên 5.',
      },
      {
        id: 'q28-5',
        prompt: 'Phát biểu nào sau đây ĐÚNG về biến toàn cục (global)?',
        options: [
          'Không thể đọc giá trị biến toàn cục trong hàm',
          'Mọi lệnh gán biến trùng tên trong hàm đều tự sửa biến toàn cục',
          'Hàm đọc được biến toàn cục, nhưng muốn sửa phải khai báo global <tên_biến>',
          'Biến toàn cục chỉ dùng được cho kiểu số nguyên',
        ],
        correctIndex: 2,
        explanation: 'Đọc biến toàn cục tự do; ghi đổi biến toàn cục bắt buộc có từ khóa global.',
      },
    ],
    mobTask: {
      title: 'Hàm sạch phạm vi biến: Select(A, x)',
      prompt: 'Viết hàm def Select(A, x): trả về một danh sách mới chứa các phần tử >= x trong danh sách A (giữ nguyên thứ tự, không làm hỏng mảng gốc).',
      execMode: 'function',
      fnName: 'Select',
      fnSignature: 'def Select(A, x):  # Trả về list phần tử >= x',
      starterCode: 'def Select(A, x):\n    kq = []\n    # Lọc các phần tử >= x vào kq và return kq\n    \n',
      examples: [
        { inputLabel: 'Select([2, 7, 4, 9, 1], 5)', outputLabel: '[7, 9]' },
        { inputLabel: 'Select([1, 2, 3], 5)', outputLabel: '[]' },
      ],
      hintLine: 'for v in A: if v >= x: kq.append(v); return kq',
      cases: [
        { args: [[2, 7, 4, 9, 1], 5], expectedReturn: [7, 9] },
        { args: [[1, 2, 3], 5], expectedReturn: [] },
        { args: [[5, 5, 4, 6], 5], expectedReturn: [5, 5, 6] },
      ],
    },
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
