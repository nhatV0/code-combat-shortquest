import type { TowerFloorSpec } from './types';

export const STAGE2_FLOORS: TowerFloorSpec[] = [
  // =========================================================================
  // TẦNG 4 — BÀI 19: CÂU LỆNH RẼ NHÁNH IF
  // =========================================================================
  {
    floor: 4,
    lessonNumber: 19,
    lessonTitle: 'Câu lệnh rẽ nhánh if',
    sgkPages: 'SGK tr. 101–104',
    stageGroup: 2,
    stageLabel: 'Chặng 2 · Điều khiển Luồng',
    execMode: 'script',
    accentHex: '#FBBF24',
    unitSummary: 'Thiết lập biểu thức so sánh & lôgic (and, or, not), viết câu lệnh rẽ nhánh if / elif / else đúng thụt lề và phân biệt = với ==.',
    keyTakeaways: [
      'Toán tử so sánh: ==, !=, <, <=, >, >= kết hợp and / or / not tạo biểu thức lôgic (True / False).',
      'Khối lệnh sau dấu : bắt buộc thụt đầu dòng đều nhau (4 dấu cách); sai lề gây IndentationError.',
      'Dùng chuỗi if ... elif ... else để dừng ngay ở nhánh đúng đầu tiên, tiết kiệm bước so với nhiều lệnh if tách rời.',
    ],
    diagrams: ['DIA-19-01', 'DIA-19-02'],
    warmup: {
      prompt: 'Cho x = 10. Biểu thức lôgic (x > 5) and (not (x == 10)) có giá trị là gì?',
      options: ['True', 'False', '10', 'Báo lỗi cú pháp'],
      correctIndex: 1,
      insight: 'Chính xác! x == 10 là True nên not(x == 10) là False; True and False cho kết quả False.',
    },
    labSteps: [
      {
        id: 'lab-19-1',
        title: 'Rẽ nhánh chẵn / lẻ với if-else',
        instruction: 'Nhập sẵn n = 14. Dùng if n % 2 == 0 để in "Chan", ngược lại in "Le".',
        stdinLines: ['14'],
        starterCode: 'n = int(input())\nif n % 2 == 0:\n    print("Chan")\nelse:\n    print("Le")\n',
        hint: 'Nhớ dùng == (so sánh bằng), KHÔNG dùng = (gán).',
        check: {
          expectStatus: 'OK',
          expectStdout: 'Chan',
          matchMode: 'tokens',
          requireUsesIf: true,
        },
      },
      {
        id: 'lab-19-2',
        title: 'Thí nghiệm lỗi thụt lề IndentationError',
        instruction: 'Chạy đoạn code thiếu thụt đầu dòng bên dưới để nhận diện lỗi IndentationError trong Python.',
        isErrorExperiment: true,
        starterCode: 'x = 5\nif x > 0:\nprint("Duong")\n',
        hint: 'Bấm CHẠY THỬ ngay để thấy Python báo lỗi thiếu thụt lề sau dấu :.',
        check: {
          expectStatus: 'SYNTAX_ERROR',
        },
      },
      {
        id: 'lab-19-3',
        title: 'Rút gọn điều kiện bằng elif',
        instruction: 'Cho x = 0 (nhập sẵn). Dùng if / elif / else để in "Duong", "Am" hoặc "Khong".',
        stdinLines: ['0'],
        starterCode: 'x = int(input())\nif x > 0:\n    print("Duong")\nelif x < 0:\n    print("Am")\nelse:\n    print("Khong")\n',
        hint: 'elif kiểm tra điều kiện tiếp theo chỉ khi nhánh if phía trên bị sai.',
        check: {
          expectStatus: 'OK',
          expectStdout: 'Khong',
          matchMode: 'tokens',
          requireUsesIf: true,
        },
      },
    ],
    mobName: 'Branch Sentinel',
    quizQuestions: [
      {
        id: 'q19-1',
        prompt: 'Phép so sánh "khác nhau" trong Python được viết bằng kí hiệu nào?',
        options: ['<>', '!=', '=/=', 'not ='],
        correctIndex: 1,
        explanation: 'Trong Python, != kiểm tra hai giá trị có khác nhau hay không.',
      },
      {
        id: 'q19-2',
        prompt: 'Biểu thức nào kiểm tra số nguyên n vừa chia hết cho 3 vừa chia hết cho 5?',
        options: [
          'n % 3 == 0 or n % 5 == 0',
          'n % 3 = 0 and n % 5 = 0',
          'n % 3 == 0 and n % 5 == 0',
          'n // 3 == 0 and n // 5 == 0',
        ],
        correctIndex: 2,
        explanation: 'Dùng phép chia dư % == 0 kết hợp toán tử lôgic and.',
      },
      {
        id: 'q19-3',
        prompt: 'Điều gì xảy ra khi so sánh 5 > "3" trong Python 3?',
        options: ['Trả về True', 'Trả về False', 'Báo lỗi TypeError', 'Tự chuyển "3" thành 3'],
        correctIndex: 2,
        explanation: 'Python 3 không cho phép so sánh lớn/nhỏ giữa kiểu số (int) và xâu (str).',
      },
      {
        // Đã sửa ERR-09: xuống dòng chuẩn cú pháp Python
        id: 'q19-4',
        prompt: 'Cú pháp nào dưới đây viết ĐÚNG dạng câu lệnh if-else đầy đủ?',
        codeSnippet: 'A) if a > b: print(a) else: print(b)\nB) if a > b:\n       print(a)\n   else:\n       print(b)',
        options: [
          'Chỉ cách A đúng',
          'Chỉ cách B đúng',
          'Cả A và B đều đúng',
          'Cả A và B đều sai vì thiếu từ khóa then',
        ],
        correctIndex: 1,
        explanation: 'else: bắt buộc xuống dòng và thẳng hàng với if tương ứng; đặt trên 1 dòng như A sẽ báo SyntaxError.',
      },
      {
        id: 'q19-5',
        prompt: 'Cho x = -4. Sau đoạn mã: if x < 0: x = -x, giá trị mới của x là:',
        options: ['-4', '0', '4', 'True'],
        correctIndex: 2,
        explanation: 'Vì -4 < 0 đúng nên x được đổi dấu thành 4 (tính giá trị tuyệt đối |x|).',
      },
    ],
    mobTask: {
      title: 'Kiểm tra Năm nhuận',
      prompt: 'Nhập năm y = int(input()). Năm nhuận là năm chia hết cho 400 HOẶC (chia hết cho 4 và không chia hết cho 100). In "Nhuan" hoặc "Khong".',
      execMode: 'script',
      fnSignature: '1 dòng input: y · In: Nhuan / Khong',
      starterCode: 'y = int(input())\n# Kiểm tra năm nhuận và in "Nhuan" hoặc "Khong"\n',
      examples: [
        { inputLabel: '2024', outputLabel: 'Nhuan' },
        { inputLabel: '1900', outputLabel: 'Khong' },
      ],
      hintLine: 'if (y % 400 == 0) or (y % 4 == 0 and y % 100 != 0): print("Nhuan")',
      matchMode: 'tokens',
      cases: [
        { stdinLines: ['2024'], expectedStdout: 'Nhuan' },
        { stdinLines: ['1900'], expectedStdout: 'Khong' },
        { stdinLines: ['2000'], expectedStdout: 'Nhuan' },
      ],
    },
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
    sgkPages: 'SGK tr. 105–107',
    stageGroup: 2,
    stageLabel: 'Chặng 2 · Điều khiển Luồng',
    execMode: 'script',
    accentHex: '#FBBF24',
    unitSummary: 'Sử dụng vòng lặp for và hàm range(start, stop) cho các bài toán lặp biết trước số lần, tránh lỗi lệch biên Off-by-one và tối ưu miền lặp.',
    keyTakeaways: [
      'range(n) sinh dãy 0, 1, ..., n - 1; range(start, stop) sinh từ start đến stop - 1 (KHÔNG lấy stop).',
      'Muốn duyệt đủ đến n phải viết range(1, n + 1) để tránh lỗi Off-by-one.',
      'Thu hẹp phạm vi lặp hoặc bỏ vòng for lồng thừa giúp giảm số bước từ O(n²) xuống O(n)!',
    ],
    diagrams: ['DIA-20-01', 'DIA-20-02'],
    warmup: {
      prompt: 'Lệnh range(3, 8) tạo ra chính xác dãy số nguyên nào sau đây?',
      options: ['3, 4, 5, 6, 7, 8', '3, 4, 5, 6, 7', '4, 5, 6, 7, 8', '0, 1, 2, 3, 4, 5, 6, 7'],
      correctIndex: 1,
      insight: 'Chính xác! range(start, stop) luôn bắt đầu tại start và dừng ngay TRƯỚC stop (tới 7).',
    },
    labSteps: [
      {
        id: 'lab-20-1',
        title: 'Sửa lỗi Off-by-one & in ngang với end=" "',
        instruction: 'Sửa lệnh range(1, 5) thành range(1, 6) để in đủ 5 số: 1 2 3 4 5 trên cùng 1 dòng.',
        starterCode: 'for k in range(1, 5):\n    print(k, end=" ")\n',
        hint: 'Đổi stop từ 5 thành 6 để vòng for lấy thêm số 5.',
        check: {
          expectStatus: 'OK',
          expectStdout: '1 2 3 4 5',
          matchMode: 'tokens',
          requireUsesFor: true,
        },
      },
      {
        id: 'lab-20-2',
        title: 'Tính tổng dãy 1×2 + 2×3 + ... + (n-1)×n (ERR-10)',
        instruction: 'Nhập sẵn n = 5. Dùng vòng for tính tổng S = 1*2 + 2*3 + 3*4 + 4*5 rồi in S (ra 40).',
        stdinLines: ['5'],
        starterCode: 'n = int(input())\nS = 0\nfor k in range(1, n):\n    S += k * (k + 1)\nprint(S)\n',
        hint: 'Với k chạy từ 1 đến n - 1, mỗi số hạng chính là k * (k + 1).',
        check: {
          expectStatus: 'OK',
          expectStdout: '40',
          matchMode: 'tokens',
          requireUsesFor: true,
        },
      },
    ],
    mobName: 'Loop-For Drone',
    quizQuestions: [
      {
        id: 'q20-1',
        prompt: 'Vòng lặp for i in range(10): thực hiện thân vòng lặp bao nhiêu lần?',
        options: ['9 lần', '10 lần', '11 lần', 'Vô hạn lần'],
        correctIndex: 1,
        explanation: 'range(10) gồm 10 số từ 0 đến 9 nên lặp đúng 10 lần.',
      },
      {
        id: 'q20-2',
        prompt: 'Lệnh range(5, 2) tạo ra bao nhiêu phần tử?',
        options: ['3 phần tử', '4 phần tử', '0 phần tử (rỗng)', 'Báo lỗi RuntimeError'],
        correctIndex: 2,
        explanation: 'Với bước mặc định +1, khi start >= stop thì range() tạo dãy rỗng và không báo lỗi.',
      },
      {
        id: 'q20-3',
        prompt: 'Muốn in các số 2, 4, 6, 8, 10 bằng range 3 tham số, lệnh nào đúng?',
        options: ['range(2, 10, 2)', 'range(2, 11, 2)', 'range(0, 10, 2)', 'range(2, 12, 1)'],
        correctIndex: 1,
        explanation: 'stop phải lớn hơn 10 (ví dụ 11) để bao gồm cả số 10.',
      },
      {
        id: 'q20-4',
        prompt: 'Sau đoạn mã: S = 0; for k in range(1, 5): S = S + k, giá trị của S là:',
        options: ['15', '10', '6', '4'],
        correctIndex: 1,
        explanation: 'k nhận các giá trị 1, 2, 3, 4 nên S = 1 + 2 + 3 + 4 = 10.',
      },
      {
        id: 'q20-5',
        prompt: 'Tham số end=" " trong print(k, end=" ") có tác dụng gì?',
        options: [
          'Xuống dòng 2 lần sau mỗi số',
          'In các giá trị trên cùng một dòng, cách nhau bởi dấu cách',
          'Kết thúc vòng lặp ngay lập tức',
          'Chỉ in số cuối cùng của vòng lặp',
        ],
        correctIndex: 1,
        explanation: 'Mặc định end="\\n" (xuống dòng); đổi thành end=" " sẽ in nối tiếp trên cùng dòng.',
      },
    ],
    mobTask: {
      title: 'Đếm số ước thực sự của n',
      prompt: 'Nhập n = int(input()). Đếm và in số lượng các ước thực sự của n (những số nguyên k từ 1 đến n - 1 sao cho n % k == 0).',
      execMode: 'script',
      fnSignature: '1 dòng input: n · In: số lượng ước thực sự',
      starterCode: 'n = int(input())\ndem = 0\n# Duyệt k và đếm ước thực sự của n\n',
      examples: [
        { inputLabel: '12', outputLabel: '5' },
        { inputLabel: '7', outputLabel: '1' },
      ],
      hintLine: 'for k in range(1, n // 2 + 1): if n % k == 0: dem += 1',
      matchMode: 'tokens',
      cases: [
        { stdinLines: ['12'], expectedStdout: '5' },
        { stdinLines: ['7'], expectedStdout: '1' },
        { stdinLines: ['20'], expectedStdout: '5' },
      ],
    },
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
    sgkPages: 'SGK tr. 108–110',
    stageGroup: 2,
    stageLabel: 'Chặng 2 · Điều khiển Luồng',
    execMode: 'script',
    accentHex: '#FBBF24',
    unitSummary: 'Sử dụng vòng lặp while khi chưa biết trước số lần lặp, phòng tránh vòng lặp vô hạn (Step Limit) và tổng hợp 3 cấu trúc điều khiển cơ bản.',
    keyTakeaways: [
      'while kiểm tra điều kiện TRƯỚC mỗi vòng lặp; lặp khi điều kiện còn True và dừng ngay khi False.',
      'Bắt buộc có lệnh cập nhật biến điều kiện bên trong thân while, nếu quên sẽ bị lặp vô hạn (chạm trần Step Limit).',
      'Mọi chương trình đều xây dựng từ 3 cấu trúc cơ bản: Tuần tự, Rẽ nhánh (if) và Lặp (for/while).',
    ],
    diagrams: ['DIA-21-01', 'DIA-21-02'],
    warmup: {
      prompt: 'Bài toán nào sau đây NÊN dùng vòng lặp while thay vì for?',
      options: [
        'In 10 dòng bảng nhân 5',
        'Tính tổng các số từ 1 đến 100',
        'Cộng dồn 1 + 2 + 3 + ... cho đến khi tổng vượt quá 1000',
        'In 26 chữ cái tiếng Anh từ A đến Z',
      ],
      correctIndex: 2,
      insight: 'Chuẩn! Khi chưa biết trước cần cộng bao nhiêu số hạng mới vượt 1000, vòng lặp while là lựa chọn tự nhiên nhất.',
    },
    labSteps: [
      {
        id: 'lab-21-1',
        title: 'Thí nghiệm bẫy lặp vô hạn (Step Limit)',
        instruction: 'Đoạn mã dưới thiếu dòng tăng k = k + 1. Hãy bấm CHẠY THỬ để thấy game chặn vòng lặp vô hạn như thế nào!',
        isErrorExperiment: true,
        starterCode: '# Bấm CHẠY THỬ để quan sát trần Step Limit\nk = 1\nwhile k <= 5:\n    s = k * 2\n',
        hint: 'Đừng sửa vội — bấm CHẠY THỬ để tận mắt thấy cảnh báo vượt giới hạn 2000 bước.',
        check: {
          expectStatus: 'STEP_LIMIT',
        },
      },
      {
        id: 'lab-21-2',
        title: 'Phá bẫy vô hạn & tính tổng bằng while',
        instruction: 'Thêm k = k + 1 vào trong thân while để tính và in tổng 1 + 2 + 3 + 4 + 5 = 15.',
        starterCode: 'k = 1\nS = 0\nwhile k <= 5:\n    S = S + k\n    # Thêm dòng cập nhật k ở đây:\n    k = k + 1\nprint(S)\n',
        hint: 'Cập nhật k = k + 1 ở cuối thân while để điều kiện k <= 5 sớm trở thành False.',
        check: {
          expectStatus: 'OK',
          expectStdout: '15',
          matchMode: 'tokens',
          requireUsesWhile: true,
        },
      },
      {
        id: 'lab-21-3',
        title: 'In chữ cái A..F bằng chr() & while',
        instruction: 'Dùng mã ASCII 65..70 với hàm chr(k) trong vòng while để in A B C D E F.',
        starterCode: 'k = 65\nwhile k <= 70:\n    print(chr(k), end=" ")\n    k += 1\n',
        hint: 'chr(65) là "A", chr(70) là "F".',
        check: {
          expectStatus: 'OK',
          expectStdout: 'A B C D E F',
          matchMode: 'tokens',
          requireUsesWhile: true,
        },
      },
    ],
    mobName: 'Infinite-Guard Sentinel',
    quizQuestions: [
      {
        id: 'q21-1',
        prompt: 'Vòng lặp while dừng lại khi nào?',
        options: [
          'Khi điều kiện có giá trị True',
          'Khi điều kiện có giá trị False',
          'Sau đúng 10 lần lặp',
          'Khi biến đếm bằng 0',
        ],
        correctIndex: 1,
        explanation: 'while chạy khi điều kiện True và thoát ngay khi điều kiện chuyển sang False.',
      },
      {
        id: 'q21-2',
        prompt: 'Cho k = 10; while k < 5: print(k). Vòng lặp này chạy mấy lần?',
        options: ['0 lần', '1 lần', '5 lần', 'Vô hạn lần'],
        correctIndex: 0,
        explanation: 'while kiểm tra điều kiện trước; 10 < 5 sai ngay từ đầu nên thân vòng lặp chạy 0 lần.',
      },
      {
        id: 'q21-3',
        prompt: 'Nguyên nhân phổ biến nhất gây vòng lặp vô hạn ở while là gì?',
        options: [
          'Dùng quá nhiều lệnh print()',
          'Không cập nhật biến điều kiện bên trong thân vòng lặp',
          'Đặt tên biến bằng chữ cái thường',
          'Dùng dấu <= thay vì <',
        ],
        correctIndex: 1,
        explanation: 'Nếu biến điều kiện không tiến tới ngưỡng dừng, điều kiện sẽ luôn True mãi mãi.',
      },
      {
        id: 'q21-4',
        prompt: 'Ba cấu trúc điều khiển cơ bản của mọi ngôn ngữ lập trình bậc cao là:',
        options: [
          'Biến, Hằng, Biểu thức',
          'Tuần tự, Rẽ nhánh, Lặp',
          'Nhập, Xuất, Ép kiểu',
          'Danh sách, Xâu, Hàm',
        ],
        correctIndex: 1,
        explanation: 'Định lí cấu trúc khẳng định mọi thuật toán đều biểu diễn được bằng Tuần tự, Rẽ nhánh và Lặp.',
      },
      {
        id: 'q21-5',
        prompt: 'Giá trị của chr(65) và ord("A") lần lượt là:',
        options: ['"a" và 97', '"A" và 65', '65 và "A"', '"B" và 66'],
        correctIndex: 1,
        explanation: 'chr(65) chuyển mã 65 thành kí tự "A"; ord("A") trả về mã số 65.',
      },
    ],
    mobTask: {
      title: 'Tìm k lớn nhất sao cho 1 + 2 + ... + k ≤ n',
      prompt: 'Nhập số nguyên dương n = int(input()). Dùng while tìm số nguyên dương k lớn nhất sao cho tổng 1 + 2 + ... + k <= n rồi in k.',
      execMode: 'script',
      fnSignature: '1 dòng input: n · In: k',
      starterCode: 'n = int(input())\nS = 0\nk = 0\n# Cộng dồn bằng while cho tới ngưỡng n\n',
      examples: [
        { inputLabel: '10', outputLabel: '4' },
        { inputLabel: '15', outputLabel: '5' },
      ],
      hintLine: 'while S + (k + 1) <= n: k += 1; S += k; print(k)',
      matchMode: 'tokens',
      cases: [
        { stdinLines: ['10'], expectedStdout: '4' },
        { stdinLines: ['15'], expectedStdout: '5' },
        { stdinLines: ['20'], expectedStdout: '5' },
      ],
    },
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
