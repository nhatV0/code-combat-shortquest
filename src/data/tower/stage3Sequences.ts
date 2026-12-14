import type { TowerFloorSpec } from './types';

export const STAGE3_FLOORS: TowerFloorSpec[] = [
  // =========================================================================
  // TẦNG 7 — BÀI 22: KIỂU DỮ LIỆU DANH SÁCH (LIST)
  // =========================================================================
  {
    floor: 7,
    lessonNumber: 22,
    lessonTitle: 'Kiểu dữ liệu danh sách',
    sgkPages: 'SGK tr. 111–114',
    stageGroup: 3,
    stageLabel: 'Chặng 3 · Danh sách & Xâu',
    execMode: 'script',
    accentHex: '#34D399',
    unitSummary: 'Khởi tạo danh sách list, truy cập chỉ số 0..len(A)-1, nối +, xóa phần tử bằng del A[i], duyệt danh sách và thêm phần tử bằng append().',
    keyTakeaways: [
      'Danh sách A có chỉ số bắt đầu từ 0 đến len(A) - 1; truy cập A[len(A)] gây IndexError.',
      'A.append(x) thêm x vào cuối danh sách; del A[i] xóa phần tử vị trí i và dồn chỉ số các phần tử sau.',
      'Khi tìm ước thực sự của n để đưa vào danh sách, chỉ cần duyệt tới n // 2 (nhanh gấp đôi duyệt tới n - 1).',
    ],
    diagrams: ['DIA-22-01', 'DIA-22-02'],
    warmup: {
      prompt: 'Cho danh sách A = [10, 20, 30, 40]. Phần tử nào có chỉ số bằng 2?',
      options: ['10', '20', '30', '40'],
      correctIndex: 2,
      insight: 'Chính xác! Chỉ số luôn đếm từ 0: A[0]=10, A[1]=20, A[2]=30, A[3]=40.',
    },
    labSteps: [
      {
        id: 'lab-22-1',
        title: 'Thí nghiệm vượt biên IndexError',
        instruction: 'A có 3 phần tử (chỉ số 0, 1, 2). Hãy bấm CHẠY THỬ để quan sát lỗi khi truy cập A[3]!',
        isErrorExperiment: true,
        starterCode: 'A = [5, 10, 15]\nprint(A[3])\n',
        hint: 'Bấm CHẠY THỬ ngay để bắt lỗi vượt biên mảng (IndexError).',
        check: {
          expectStatus: 'RUNTIME_ERROR',
          errorIncludes: 'vượt biên',
        },
      },
      {
        id: 'lab-22-2',
        title: 'Thêm cuối bằng append() và xóa bằng del',
        instruction: 'Từ A = [10, 20, 30], thêm 40 vào cuối bằng append(40), xóa phần tử chỉ số 1 bằng del A[1], rồi in A (ra [10, 30, 40]).',
        starterCode: 'A = [10, 20, 30]\nA.append(40)\ndel A[1]\nprint(A)\n',
        hint: 'Sau del A[1], phần tử 20 bị xóa nên danh sách còn [10, 30, 40].',
        check: {
          expectStatus: 'OK',
          expectStdout: '[10, 30, 40]',
          matchMode: 'exact_lines',
          requireUsesDel: true,
        },
      },
      {
        id: 'lab-22-3',
        title: 'Duyệt danh sách tính tổng số dương',
        instruction: 'Duyệt A = [3, -2, 7, -5, 10] bằng for i in range(len(A)) để cộng các số > 0 và in ra 20.',
        starterCode: 'A = [3, -2, 7, -5, 10]\nS = 0\nfor i in range(len(A)):\n    if A[i] > 0:\n        S += A[i]\nprint(S)\n',
        hint: 'Kiểm tra if A[i] > 0 trước khi cộng vào S.',
        check: {
          expectStatus: 'OK',
          expectStdout: '20',
          matchMode: 'tokens',
          requireUsesFor: true,
        },
      },
    ],
    mobName: 'Array Drone',
    // Bộ 5 câu trắc nghiệm bổ sung mới 100% chuẩn Bài 22 (vá lỗ hổng KHBD)
    quizQuestions: [
      {
        id: 'q22-1',
        prompt: 'Cho danh sách A = [10, "Tin", 3.5, [1, 2]]. Giá trị của len(A) là bao nhiêu?',
        options: ['3', '4', '5', 'Báo lỗi vì chứa nhiều kiểu dữ liệu'],
        correctIndex: 1,
        explanation: 'Danh sách Python chứa được nhiều kiểu khác nhau; [1, 2] là 1 phần tử con nên len(A) == 4.',
      },
      {
        id: 'q22-2',
        prompt: 'Cho A = [5, 10, 15, 20]. Lệnh nào sau đây gây lỗi IndexError (vượt biên)?',
        options: ['A[0]', 'A[3]', 'A[4]', 'A[len(A) - 1]'],
        correctIndex: 2,
        explanation: 'Danh sách 4 phần tử chỉ có chỉ số hợp lệ từ 0 đến 3; A[4] vượt biên.',
      },
      {
        id: 'q22-3',
        prompt: 'Sau khi chạy A = [1, 2]; A.append(3), danh sách A trở thành gì?',
        options: ['[3, 1, 2]', '[1, 2, 3]', '[1, 2, [3]]', '6'],
        correctIndex: 1,
        explanation: 'Phương thức append(x) luôn chèn phần tử x vào cuối danh sách.',
      },
      {
        id: 'q22-4',
        prompt: 'Cho A = [10, 20, 30, 40]. Sau lệnh del A[1], giá trị của A[1] bây giờ là:',
        options: ['10', '20', '30', 'None'],
        correctIndex: 2,
        explanation: 'Xóa 20 ở vị trí 1 làm danh sách còn [10, 30, 40], nên A[1] thành 30.',
      },
      {
        id: 'q22-5',
        prompt: 'Kết quả của phép nối danh sách [1, 2] + [3, 4] là gì?',
        options: ['[4, 6]', '[1, 2, 3, 4]', '[1, 2, [3, 4]]', 'Báo lỗi TypeError'],
        correctIndex: 1,
        explanation: 'Toán tử + nối hai danh sách liên tiếp nhau thành một danh sách mới.',
      },
    ],
    mobTask: {
      // Đã sửa ERR-12: xử lý đủ trường hợp biên n == 0 -> [0]
      title: 'Tách danh sách các chữ số của n (có xử lý n = 0)',
      prompt: 'Nhập số tự nhiên n = int(input()). Tạo danh sách các chữ số của n theo thứ tự từ trái sang phải (nếu n == 0 thì kết quả là [0]) và in print(ds).',
      execMode: 'script',
      fnSignature: '1 dòng input: n >= 0 · In: danh sách chữ số',
      starterCode: 'n = int(input())\nds = []\n# Gợi ý: xử lý riêng n == 0, hoặc duyệt từng kí tự của str(n)\n',
      examples: [
        { inputLabel: '2026', outputLabel: '[2, 0, 2, 6]' },
        { inputLabel: '0', outputLabel: '[0]' },
      ],
      hintLine: 'if n == 0: ds = [0] | hoặc for ch in str(n): ds.append(int(ch))',
      matchMode: 'exact_lines',
      cases: [
        { stdinLines: ['2026'], expectedStdout: '[2, 0, 2, 6]' },
        { stdinLines: ['0'], expectedStdout: '[0]' },
        { stdinLines: ['95'], expectedStdout: '[9, 5]' },
      ],
    },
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
    sgkPages: 'SGK tr. 115–118',
    stageGroup: 3,
    stageLabel: 'Chặng 3 · Danh sách & Xâu',
    execMode: 'script',
    accentHex: '#34D399',
    unitSummary: 'Sử dụng toán tử in, duyệt for x in A, và 4 phương thức append(), insert(), remove(), clear(); phòng tránh bẫy trượt chỉ số khi xóa phần tử.',
    keyTakeaways: [
      'x in A kiểm tra tồn tại có phân biệt kiểu dữ liệu (1 in ["1"] là False).',
      'A.insert(k, x) chèn vào vị trí k; A.remove(x) xóa phần tử đầu tiên bằng x (báo ValueError nếu không có); A.clear() làm rỗng.',
      'KHÔNG dùng for + remove để xóa nhiều phần tử liền kề vì sẽ bị trượt chỉ số! Hãy dùng while tăng i có điều kiện.',
    ],
    diagrams: ['DIA-23-01', 'DIA-23-02'],
    warmup: {
      prompt: 'Giá trị của biểu thức 1 in ["0", "1", "01", "10"] là gì?',
      options: ['True vì thấy có chữ số 1', 'False vì số nguyên 1 khác xâu "1"', '1', 'Báo lỗi TypeError'],
      correctIndex: 1,
      insight: 'Chính xác! Trong Python, toán tử in so sánh đúng cả kiểu dữ liệu: số nguyên 1 khác xâu "1".',
    },
    labSteps: [
      {
        id: 'lab-23-1',
        title: 'Chèn đầu bằng insert(0, x) để đảo ngược',
        instruction: 'Duyệt các số 1, 2, 3 và dùng B.insert(0, x) để tạo ra danh sách ngược [3, 2, 1].',
        starterCode: 'B = []\nfor x in [1, 2, 3]:\n    B.insert(0, x)\nprint(B)\n',
        hint: 'Mỗi phần tử mới chèn vào chỉ số 0 sẽ đẩy các phần tử cũ sang phải.',
        check: {
          expectStatus: 'OK',
          expectStdout: '[3, 2, 1]',
          matchMode: 'exact_lines',
          requireCall: '.insert',
        },
      },
      {
        id: 'lab-23-2',
        title: 'Thí nghiệm lỗi ValueError khi remove() phần tử không có',
        instruction: 'Gọi A.remove(99) trên danh sách [1, 2, 3] để nhận diện lỗi ValueError (nên luôn kiểm tra if x in A trước).',
        isErrorExperiment: true,
        starterCode: 'A = [1, 2, 3]\nA.remove(99)\n',
        hint: 'Bấm CHẠY THỬ ngay để thấy remove() ném ValueError khi phần tử vắng mặt.',
        check: {
          expectStatus: 'RUNTIME_ERROR',
          errorIncludes: 'ValueError',
        },
      },
      {
        id: 'lab-23-3',
        title: 'Xóa sạch số âm không bị trượt chỉ số',
        instruction: 'Dùng vòng while (chỉ tăng i khi KHÔNG xóa) để xóa hết số âm trong A = [2, -1, -3, 5, -4] ra [2, 5].',
        starterCode: 'A = [2, -1, -3, 5, -4]\ni = 0\nwhile i < len(A):\n    if A[i] < 0:\n        del A[i]\n    else:\n        i += 1\nprint(A)\n',
        hint: 'Nếu dùng for + remove, số -3 đứng ngay sau -1 sẽ bị bỏ sót do mảng dồn sang trái!',
        check: {
          expectStatus: 'OK',
          expectStdout: '[2, 5]',
          matchMode: 'exact_lines',
          requireUsesWhile: true,
        },
      },
    ],
    mobName: 'List-Ops Sentinel',
    // Đã thay 2 câu pop/sort ngoài bài bằng câu chuẩn Bài 23 (insert, clear, remove, in)
    quizQuestions: [
      {
        id: 'q23-1',
        prompt: 'Cho A = [1, 2, 3]. Sau lệnh A.insert(1, 9), danh sách A trở thành gì?',
        options: ['[9, 1, 2, 3]', '[1, 9, 2, 3]', '[1, 2, 9, 3]', '[1, 2, 3, 9]'],
        correctIndex: 1,
        explanation: 'insert(1, 9) chèn 9 ngay trước vị trí chỉ số 1, đẩy 2 và 3 sang phải.',
      },
      {
        id: 'q23-2',
        prompt: 'Lệnh A.clear() thực hiện thao tác nào trên danh sách A?',
        options: [
          'Xóa phần tử cuối cùng của A',
          'Xóa toàn bộ phần tử, biến A thành danh sách rỗng []',
          'Sắp xếp tăng dần danh sách A',
          'Xóa các phần tử trùng nhau',
        ],
        correctIndex: 1,
        explanation: 'clear() loại bỏ mọi phần tử bên trong danh sách để lại [].',
      },
      {
        id: 'q23-3',
        prompt: 'Cho A = [5, 2, 5, 8]. Sau lệnh A.remove(5), danh sách A còn lại gì?',
        options: ['[2, 8]', '[2, 5, 8]', '[5, 2, 8]', 'Báo lỗi'],
        correctIndex: 1,
        explanation: 'remove(x) chỉ xóa phần tử ĐẦU TIÊN có giá trị bằng x tìm thấy từ trái sang phải.',
      },
      {
        id: 'q23-4',
        prompt: 'Vì sao KHÔNG nên dùng for x in A: kết hợp A.remove(x) để xóa các số âm đứng kề nhau?',
        options: [
          'Vì Python cấm gọi remove bên trong for',
          'Vì khi xóa, các phần tử sau dồn chỉ số sang trái làm vòng for bỏ sót phần tử kề tiếp',
          'Vì remove chỉ xóa được xâu kí tự',
          'Vì vòng for chạy ngược từ cuối lên đầu',
        ],
        correctIndex: 1,
        explanation: 'Khi xóa phần tử tại vị trí i, phần tử kế tiếp trượt vào vị trí i nhưng bộ đếm for vẫn tiến lên i+1.',
      },
      {
        id: 'q23-5',
        prompt: 'Biểu thức nào kiểm tra an toàn trước khi xóa giá trị x khỏi danh sách A?',
        options: [
          'if x == A: A.remove(x)',
          'if x in A: A.remove(x)',
          'if A in x: A.remove(x)',
          'if len(x) in A: A.remove(x)',
        ],
        correctIndex: 1,
        explanation: 'Kiểm tra if x in A đảm bảo x tồn tại nên A.remove(x) không bị lỗi ValueError.',
      },
    ],
    mobTask: {
      // Đã sửa ERR-15 (nhớ print(A))
      title: 'Tạo danh sách n số chẵn đầu tiên & lọc âm',
      prompt: 'Nhập 1 dòng gồm các số nguyên cách nhau bởi dấu cách. Hãy xóa sạch các số âm (< 0) và giữ nguyên thứ tự các số >= 0 rồi print(A).',
      execMode: 'script',
      fnSignature: '1 dòng input: dãy số nguyên · In: list không có số âm',
      starterCode: 'A = [int(x) for x in input().split()]\n# Xóa toàn bộ số âm (tránh trượt chỉ số!) rồi print(A)\n',
      examples: [
        { inputLabel: '2 -1 -3 5 -4', outputLabel: '[2, 5]' },
        { inputLabel: '-2 -5 0 4', outputLabel: '[0, 4]' },
      ],
      hintLine: 'i = 0; while i < len(A): if A[i] < 0: del A[i] else: i += 1; print(A)',
      matchMode: 'exact_lines',
      cases: [
        { stdinLines: ['2 -1 -3 5 -4'], expectedStdout: '[2, 5]' },
        { stdinLines: ['-2 -5 0 4'], expectedStdout: '[0, 4]' },
        { stdinLines: ['-1 -2 -3'], expectedStdout: '[]' },
      ],
    },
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
    sgkPages: 'SGK tr. 119–122',
    stageGroup: 3,
    stageLabel: 'Chặng 3 · Danh sách & Xâu',
    execMode: 'script',
    accentHex: '#34D399',
    unitSummary: 'Hiểu bản chất bất biến của xâu kí tự Unicode (str), đo độ dài len(), duyệt từng kí tự, kiểm tra xâu con bằng in và dừng sớm bằng break.',
    keyTakeaways: [
      'Khác với list, xâu kí tự (str) là BẤT BIẾN — cố tình gán s[0] = "A" sẽ báo lỗi TypeError.',
      'Hàm len(s) đếm mọi kí tự kể cả dấu cách (vd len("Tây Nguyên") == 10).',
      'Toán tử s1 in s2 kiểm tra s1 có là xâu con của s2; dùng break thoát vòng lặp sớm khi đã tìm thấy!',
    ],
    diagrams: ['DIA-24-01', 'DIA-24-02'],
    warmup: {
      prompt: 'Điểm khác biệt cốt lõi nhất giữa xâu kí tự s = "abc" và danh sách A = ["a", "b", "c"] là gì?',
      options: [
        'Xâu không dùng được len()',
        'Xâu không duyệt được bằng vòng lặp for',
        'Xâu bất biến nên không sửa trực tiếp từng kí tự s[0] = "X" được',
        'Danh sách không chứa được kí tự',
      ],
      correctIndex: 2,
      insight: 'Chính xác! Xâu str là bất biến (immutable); muốn thay đổi phải tạo xâu mới.',
    },
    labSteps: [
      {
        id: 'lab-24-1',
        title: 'Thí nghiệm tính bất biến của xâu (TypeError)',
        instruction: 'Cố ý gán s[0] = "H" trên xâu s = "hoc" để tận mắt thấy Python khóa chặt tính bất biến của str!',
        isErrorExperiment: true,
        starterCode: 's = "hoc"\ns[0] = "H"\nprint(s)\n',
        hint: 'Bấm CHẠY THỬ ngay để bắt lỗi TypeError: xâu bất biến.',
        check: {
          expectStatus: 'RUNTIME_ERROR',
          errorIncludes: 'bất biến',
        },
      },
      {
        id: 'lab-24-2',
        title: 'Duyệt xâu lọc các chữ số lẻ',
        instruction: 'Duyệt xâu s = "81723", ghép các chữ số lẻ ("13579") vào xâu mới kq rồi in ra "173".',
        starterCode: 's = "81723"\nkq = ""\nfor ch in s:\n    if ch in "13579":\n        kq += ch\nprint(kq)\n',
        hint: 'Vì xâu bất biến, ta tạo xâu mới kq = "" và nối dần bằng kq += ch.',
        check: {
          expectStatus: 'OK',
          expectStdout: '173',
          matchMode: 'tokens',
          requireUsesFor: true,
        },
      },
      {
        id: 'lab-24-3',
        title: 'Kiểm tra xâu con bằng in & thẻ cầu nối break',
        instruction: 'Nhập sẵn S = "ab10cd". Kiểm tra xem "10" có nằm trong S không và in "Co".',
        stdinLines: ['ab10cd'],
        starterCode: 'S = input()\nif "10" in S:\n    print("Co")\nelse:\n    print("Khong")\n',
        hint: 'Toán tử "10" in S trả về True ngay khi S chứa chuỗi con "10".',
        check: {
          expectStatus: 'OK',
          expectStdout: 'Co',
          matchMode: 'tokens',
        },
      },
    ],
    mobName: 'String-Immutable Drone',
    // Đã sửa ERR-16 (T = "" không có khoảng trắng thừa) & giữ đúng phạm vi Bài 24
    quizQuestions: [
      {
        id: 'q24-1',
        prompt: 'Giá trị của len("Thời khóa biểu") là bao nhiêu (tính cả dấu cách)?',
        options: ['12', '13', '14', '15'],
        correctIndex: 2,
        explanation: '"Thời"(4) + " "(1) + "khóa"(4) + " "(1) + "biểu"(4) = 14 kí tự.',
      },
      {
        id: 'q24-2',
        prompt: 'Giá trị của biểu thức "01" in "10101" là gì?',
        options: ['True', 'False', '1', '2'],
        correctIndex: 0,
        explanation: 'Xâu "10101" chứa xâu con "01" tại vị trí chỉ số 1 nên kết quả là True.',
      },
      {
        id: 'q24-3',
        prompt: 'Điều gì xảy ra khi thực thi hai lệnh: s = "Python"; s[0] = "p"?',
        options: [
          's đổi thành "python"',
          's giữ nguyên "Python" không báo lỗi',
          'Báo lỗi TypeError vì xâu kí tự là kiểu bất biến',
          's đổi thành "p"',
        ],
        correctIndex: 2,
        explanation: 'Không thể gán thay đổi trực tiếp từng phần tử s[i] của kiểu str.',
      },
      {
        // Đã sửa ERR-16: khởi tạo T = "" chuẩn, không dấu cách thừa
        id: 'q24-4',
        prompt: 'Cho S = "0123456789". Kết quả in ra của đoạn mã sau là gì?',
        codeSnippet: 'T = ""\nfor i in range(0, len(S), 2):\n    T = T + S[i]\nprint(T)',
        options: ['"13579"', '"02468"', '" 02468"', '"01234"'],
        correctIndex: 1,
        explanation: 'Khởi tạo T = "" (rỗng) và lấy chỉ số chẵn 0, 2, 4, 6, 8 tạo ra "02468".',
      },
      {
        id: 'q24-5',
        prompt: 'Xâu kí tự trong Python hỗ trợ bộ mã kí tự nào?',
        options: ['Chỉ 26 chữ cái tiếng Anh', 'Chỉ bảng mã ASCII', 'Bộ mã Unicode (gồm tiếng Việt có dấu)', 'Chỉ chữ số 0–9'],
        correctIndex: 2,
        explanation: 'Mỗi kí tự trong str của Python 3 là một kí tự Unicode đầy đủ.',
      },
    ],
    mobTask: {
      title: 'Chèn xâu s1 vào chính giữa xâu s2 (VD1 Bài 24)',
      prompt: 'Nhập 2 xâu s1 và s2 trên 2 dòng (đảm bảo len(s2) >= 2). Tạo xâu mới bằng cách chèn s1 vào đúng vị trí giữa m = len(s2) // 2 của s2 rồi in ra.',
      execMode: 'script',
      fnSignature: '2 dòng input: s1, s2 · In: s2[:m] + s1 + s2[m:]',
      starterCode: 's1 = input()\ns2 = input()\n# Chèn s1 vào chính giữa s2 tại m = len(s2) // 2 rồi print\n',
      examples: [
        { inputLabel: '"++", "abcd"', outputLabel: 'ab++cd' },
        { inputLabel: '"10", "TinHoc"', outputLabel: 'Tin10Hoc' },
      ],
      hintLine: 'm = len(s2) // 2; print(s2[:m] + s1 + s2[m:])',
      matchMode: 'exact_lines',
      cases: [
        { stdinLines: ['++', 'abcd'], expectedStdout: 'ab++cd' },
        { stdinLines: ['10', 'TinHoc'], expectedStdout: 'Tin10Hoc' },
        { stdinLines: ['*', 'abcde'], expectedStdout: 'ab*cde' },
      ],
    },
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
    sgkPages: 'SGK tr. 123–126',
    stageGroup: 3,
    stageLabel: 'Chặng 3 · Danh sách & Xâu',
    execMode: 'script',
    accentHex: '#34D399',
    unitSummary: 'Thành thạo find(sub, k), split(sep) và sep.join(list) để tìm kiếm xâu con tốc độ cao, tách từ chuẩn xác và chuẩn hóa văn bản.',
    keyTakeaways: [
      's.find(sub, k) tìm vị trí đầu tiên >= k của sub trong s; trả về -1 nếu không tồn tại.',
      'Trong "Bước chân trên dải Trường Sơn", chỉ số 0-based của "Trường Sơn" là 19 (KHÔNG phải 20!).',
      'Chuẩn hóa khoảng trắng chỉ cần 1 dòng: " ".join(s.split()); tách đúng tên cuối dùng s.split()[-1] (tránh nhầm tên đệm!).',
    ],
    diagrams: ['DIA-25-01', 'DIA-25-02'],
    warmup: {
      // Đã sửa ERR-20 (chỉ số 19 chuẩn Python!)
      prompt: 'Cho s = "Bước chân trên dải Trường Sơn". Lệnh s.find("Trường Sơn") trả về chỉ số nào trong Python (đếm từ 0)?',
      options: ['18', '19', '20', '-1'],
      correctIndex: 1,
      insight: 'Chính xác! Phần "Bước chân trên dải " dài đúng 19 kí tự (chỉ số 0..18), nên "Trường Sơn" bắt đầu tại chỉ số 19!',
    },
    labSteps: [
      {
        id: 'lab-25-1',
        title: 'Tìm kiếm có vị trí bắt đầu find(sub, k)',
        instruction: 'Dùng find() kiểm chứng chỉ số 19 của "Trường Sơn" và "ababababab".find("ab", 4) (trả về 4).',
        starterCode: 's = "Bước chân trên dải Trường Sơn"\nprint(s.find("Trường Sơn"))\nprint("ababababab".find("ab", 4))\n',
        hint: 'find(sub, k) bỏ qua các vị trí trước k và tìm lần xuất hiện đầu tiên từ k trở đi.',
        check: {
          expectStatus: 'OK',
          expectStdout: '19\n4',
          matchMode: 'exact_lines',
          requireCall: '.find',
        },
      },
      {
        id: 'lab-25-2',
        title: 'Chuẩn hóa dấu cách chỉ với 1 dòng split() + join()',
        instruction: 'Nhập sẵn xâu dư khoảng trắng "   Hà   Nội   Việt   Nam  ". Dùng " ".join(s.split()) in ra "Hà Nội Việt Nam".',
        stdinLines: ['   Hà   Nội   Việt   Nam  '],
        starterCode: 's = input()\nprint(" ".join(s.split()))\n',
        hint: 's.split() không đối số tự cắt bỏ mọi khoảng trắng thừa ở đầu, cuối và giữa.',
        check: {
          expectStatus: 'OK',
          expectStdout: 'Hà Nội Việt Nam',
          matchMode: 'exact_lines',
          requireCall: '.join',
        },
      },
    ],
    mobName: 'Token-Split Sentinel',
    // Đã sửa ERR-21 (đủ 4 phương án A/B/C/D cho Câu 1)
    quizQuestions: [
      {
        id: 'q25-1',
        prompt: 'Giá trị của biểu thức "" in "0123" trong Python là gì?',
        options: ['True', 'False', '0', '-1'],
        correctIndex: 0,
        explanation: 'Xâu rỗng "" luôn được coi là xâu con của mọi xâu kí tự nên kết quả là True.',
      },
      {
        id: 'q25-2',
        prompt: 'Giá trị của lệnh "abcde".find("") là bao nhiêu?',
        options: ['-1', '0', '1', 'Báo lỗi'],
        correctIndex: 1,
        explanation: 'Xâu rỗng khớp ngay tại vị trí đầu tiên nên find("") trả về 0.',
      },
      {
        id: 'q25-3',
        prompt: 'Giá trị của "0123456789".find("012abc") là:',
        options: ['-1', '0', '3', 'False'],
        correctIndex: 0,
        explanation: 'Khi không tìm thấy xâu con, phương thức find() luôn trả về -1.',
      },
      {
        id: 'q25-4',
        prompt: 'Kết quả của len("  Hà Nội   Việt Nam  ".split()) là bao nhiêu?',
        options: ['2', '4', '6', '21'],
        correctIndex: 1,
        explanation: 'split() không tham số bỏ mọi dấu cách thừa, tách thành 4 từ ["Hà", "Nội", "Việt", "Nam"].',
      },
      {
        id: 'q25-5',
        prompt: 'Để đổi "gà,vịt,chó" thành "gà vịt chó", lệnh nào ngắn gọn và đúng nhất?',
        options: [
          '" ".join(s.split(","))',
          '",".join(s.split(" "))',
          's.find(",")',
          's.split(" ")',
        ],
        correctIndex: 0,
        explanation: 'Tách theo dấu phẩy s.split(",") rồi ghép lại bằng dấu cách " ".join(...).',
      },
    ],
    mobTask: {
      // Giải quyết dứt điểm bẫy ERR-18 (không đếm nhầm tên đệm "Nguyễn Hương Giang"!)
      title: 'Đếm ĐÚNG học sinh tên "Hương" (sửa bẫy ERR-18)',
      prompt: 'Dòng 1 nhập n, n dòng tiếp nhập họ tên học sinh, dòng cuối nhập tên cần tìm (vd "Hương"). Chỉ đếm học sinh có TÊN CUỐI khớp chính xác (không nhầm tên đệm như "Nguyễn Hương Giang")!',
      execMode: 'script',
      fnSignature: 'input: n, n họ tên, name · In: số học sinh đúng tên',
      starterCode: 'n = int(input())\nds = []\nfor i in range(n):\n    ds.append(input())\nname = input()\n# Dùng split() lấy từ cuối cùng để so sánh chính xác với name!\n',
      examples: [
        { inputLabel: '3 HS (có Nguyễn Hương Giang), "Hương"', outputLabel: '1' },
        { inputLabel: '2 HS tên "An", "An"', outputLabel: '2' },
      ],
      hintLine: 'for s in ds: if s.split()[-1] == name: dem += 1',
      matchMode: 'tokens',
      cases: [
        {
          stdinLines: ['3', 'Trần Thị Hương', 'Nguyễn Hương Giang', 'Lê Văn Nam', 'Hương'],
          expectedStdout: '1',
        },
        {
          stdinLines: ['3', 'Nguyễn An', 'Phạm An', 'An Bình', 'An'],
          expectedStdout: '2',
        },
      ],
    },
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
