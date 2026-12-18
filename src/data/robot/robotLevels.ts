import type { RobotLevel } from '../../engine/robot/robotTypes';

/**
 * Học Viện Cỗ Xe Ma Thuật — 6 chapters, 21 levels.
 * Sequence follows common robotics courses: sequence -> loops/functions -> sensors & selection
 * -> line following -> maze solving (wall follower, BFS/flood fill) -> PID control.
 */

export interface RobotChapter {
  id: number;
  title: string;
  subtitle: string;
  /** Fantasy name of the robotics idea (shown on the chapter card). */
  fantasy: string;
}

export const ROBOT_CHAPTERS: RobotChapter[] = [
  { id: 1, title: 'Chương 1 · Lệnh Tuần Tự', subtitle: 'move · turn · attack · pick_up', fantasy: 'Điều khiển cỗ xe từng bước' },
  { id: 2, title: 'Chương 2 · Vòng Lặp & Hàm', subtitle: 'for · range · def', fantasy: 'Phép lặp và câu thần chú tự đặt' },
  { id: 3, title: 'Chương 3 · Cảm Biến & Rẽ Nhánh', subtitle: 'if · elif · while · cảm biến', fantasy: 'Mắt Pha Lê nhìn đường' },
  { id: 4, title: 'Chương 4 · Dò Đường Rune', subtitle: 'line following', fantasy: 'Đá Dò Rune bám vạch sáng' },
  { id: 5, title: 'Chương 5 · Giải Mê Cung', subtitle: 'bám tường · BFS / Flood fill', fantasy: 'Bản Đồ Cổ và La Bàn' },
  { id: 6, title: 'Chương 6 · Phòng Thí Nghiệm PID', subtitle: 'P · PD · PID', fantasy: 'Dây Cương Phép Thuật' },
];

export interface CommandDoc {
  name: string;
  fantasy: string;
  desc: string;
}

export const COMMAND_DOCS: Record<string, CommandDoc> = {
  move: { name: 'move()', fantasy: 'Thúc ngựa', desc: 'Tiến 1 ô theo hướng đang nhìn. move(3) tiến 3 ô.' },
  turn_left: { name: 'turn_left()', fantasy: 'Ghì cương trái', desc: 'Quay trái 90° tại chỗ.' },
  turn_right: { name: 'turn_right()', fantasy: 'Ghì cương phải', desc: 'Quay phải 90° tại chỗ.' },
  attack: { name: 'attack()', fantasy: 'Phóng tia phép', desc: 'Tấn công quái ngay phía trước (Slime 1 HP, Yêu Tinh 2, Kỵ Sĩ Xương 3).' },
  pick_up: { name: 'pick_up()', fantasy: 'Thu Pha Lê', desc: 'Nhặt Pha Lê Mana ở ô đang đứng.' },
  front_is_clear: { name: 'front_is_clear()', fantasy: 'Mắt Pha Lê · trước', desc: 'True nếu ô phía trước đi được (không tường, không quái).' },
  left_is_clear: { name: 'left_is_clear()', fantasy: 'Mắt Pha Lê · trái', desc: 'True nếu ô bên trái đi được.' },
  right_is_clear: { name: 'right_is_clear()', fantasy: 'Mắt Pha Lê · phải', desc: 'True nếu ô bên phải đi được.' },
  monster_ahead: { name: 'monster_ahead()', fantasy: 'Chuông Báo Quái', desc: 'True nếu có quái ngay phía trước.' },
  at_goal: { name: 'at_goal()', fantasy: 'Cảm nhận Cổng', desc: 'True khi cỗ xe đứng trên Cổng Dịch Chuyển.' },
  on_gem: { name: 'on_gem()', fantasy: 'Cảm nhận Pha Lê', desc: 'True nếu ô đang đứng có Pha Lê Mana.' },
  line_ahead: { name: 'line_ahead()', fantasy: 'Đá Dò Rune · trước', desc: 'True nếu ô phía trước là Đường Rune.' },
  line_left: { name: 'line_left()', fantasy: 'Đá Dò Rune · trái', desc: 'True nếu ô bên trái là Đường Rune.' },
  line_right: { name: 'line_right()', fantasy: 'Đá Dò Rune · phải', desc: 'True nếu ô bên phải là Đường Rune.' },
  get_map: { name: 'get_map()', fantasy: 'Bản Đồ Cổ', desc: "Danh sách chuỗi, mỗi chuỗi 1 hàng. '#','R','B' là vật cản; 'S','O','K' là quái; '.','*','G' đi được." },
  get_position: { name: 'get_position()', fantasy: 'Vị trí', desc: '[hàng, cột] của cỗ xe.' },
  get_goal: { name: 'get_goal()', fantasy: 'Vị trí Cổng', desc: '[hàng, cột] của Cổng Dịch Chuyển.' },
  get_heading: { name: 'get_heading()', fantasy: 'La Bàn', desc: "Hướng hiện tại: 'N' (lên), 'E' (phải), 'S' (xuống), 'W' (trái)." },
};

const BASIC = ['move', 'turn_left', 'turn_right'];

const PID_TEMPLATE = (kp: string, ki: string, kd: string, note: string) => `# ${note}
KP = ${kp}   # lực kéo theo khoảng cách còn lại (P)
KI = ${ki}   # lực bù sai số tích lũy (I)
KD = ${kd}   # lực hãm theo tốc độ thay đổi sai số (D)

def dieu_khien(sai_so, tong_sai_so, toc_do_sai_so):
    return KP * sai_so + KI * tong_sai_so + KD * toc_do_sai_so
`;

const BFS_STARTER = `HUONG = {'N': (-1, 0), 'E': (0, 1), 'S': (1, 0), 'W': (0, -1)}

def quay_ve(h):
    while get_heading() != h:
        turn_right()

ban_do = get_map()
bat_dau = get_position()
dich = get_goal()

# BFS: loang từ ô xuất phát, ghi lại ô nào đến từ đâu
truoc = {}
truoc[(bat_dau[0], bat_dau[1])] = None
hang_doi = [(bat_dau[0], bat_dau[1])]
while len(hang_doi) > 0:
    r, c = hang_doi.pop(0)
    # TODO: dừng khi tới đích
    for h in ['N', 'E', 'S', 'W']:
        dr, dc = HUONG[h]
        nr = r + dr
        nc = c + dc
        # TODO: nếu ô (nr, nc) đi được và chưa thăm thì ghi truoc[(nr, nc)] = (r, c, h)
        #       rồi thêm vào hang_doi

# TODO: lần ngược từ đích về xuất phát để lấy danh sách hướng, đảo ngược,
#       rồi với mỗi hướng: quay_ve(h) và move()
`;

const BFS_SOLUTION = `HUONG = {'N': (-1, 0), 'E': (0, 1), 'S': (1, 0), 'W': (0, -1)}

def quay_ve(h):
    while get_heading() != h:
        turn_right()

ban_do = get_map()
bat_dau = get_position()
dich = get_goal()
truoc = {}
truoc[(bat_dau[0], bat_dau[1])] = None
hang_doi = [(bat_dau[0], bat_dau[1])]
while len(hang_doi) > 0:
    r, c = hang_doi.pop(0)
    if r == dich[0] and c == dich[1]:
        break
    for h in ['N', 'E', 'S', 'W']:
        dr, dc = HUONG[h]
        nr = r + dr
        nc = c + dc
        if ban_do[nr][nc] in '.*G-' and (nr, nc) not in truoc:
            truoc[(nr, nc)] = (r, c, h)
            hang_doi.append((nr, nc))
duong = []
o = (dich[0], dich[1])
while truoc[o] != None:
    r, c, h = truoc[o]
    duong.append(h)
    o = (r, c)
duong.reverse()
for h in duong:
    quay_ve(h)
    move()
`;

const WALL_FOLLOW = `while not at_goal():
    if right_is_clear():
        turn_right()
        move()
    elif front_is_clear():
        move()
    else:
        turn_left()
`;

const LINE_FOLLOW = `while not at_goal():
    if line_ahead():
        move()
    elif line_left():
        turn_left()
    elif line_right():
        turn_right()
`;

export const ROBOT_LEVELS: RobotLevel[] = [
  // ───────────── Chapter 1: sequence ─────────────
  {
    kind: 'grid',
    id: 'r1-1',
    chapter: 1,
    title: 'Chuyến xe đầu tiên',
    brief: 'Đưa cỗ xe ma thuật tới Cổng Dịch Chuyển.',
    lesson: 'Robot làm đúng từng lệnh theo thứ tự từ trên xuống. Mỗi move() là một bước tiến 1 ô.',
    commands: BASIC,
    starterCode: '# Mỗi dòng là một lệnh cho cỗ xe\nmove()\n',
    hint: 'Đếm số ô từ cỗ xe tới cổng: cần 4 lệnh move().',
    worlds: [{ rows: ['#######', '#....G#', '#######'], start: [1, 1, 'E'] }],
    win: { reachGoal: true },
    concept: 'none',
    targetLines: 4,
    solution: 'move()\nmove()\nmove()\nmove()\n',
  },
  {
    kind: 'grid',
    id: 'r1-2',
    chapter: 1,
    title: 'Khúc quanh làng',
    brief: 'Rẽ qua hai góc phố để tới cổng.',
    lesson: 'turn_left() và turn_right() chỉ xoay cỗ xe tại chỗ, không tiến lên. Hãy tưởng tượng mình ngồi trên xe để biết trái hay phải.',
    commands: BASIC,
    starterCode: 'move()\nmove()\n',
    hint: 'Tiến 2 ô, rẽ phải, tiến 2 ô, rẽ trái, tiến 2 ô.',
    worlds: [{ rows: ['#######', '#...###', '###.###', '###..G#', '#######'], start: [1, 1, 'E'] }],
    win: { reachGoal: true },
    concept: 'none',
    targetLines: 8,
    solution: 'move()\nmove()\nturn_right()\nmove()\nmove()\nturn_left()\nmove()\nmove()\n',
  },
  {
    kind: 'grid',
    id: 'r1-3',
    chapter: 1,
    title: 'Slime chặn đường',
    brief: 'Hạ Slime Xanh rồi tới cổng.',
    lesson: 'Quái là vật cản biết "chặn đường". Đứng ngay trước quái và gọi attack(). Slime chỉ có 1 HP.',
    commands: [...BASIC, 'attack'],
    starterCode: 'move()\n',
    hint: 'move(), attack(), rồi tiến tiếp 4 ô.',
    worlds: [{ rows: ['########', '#..S..G#', '########'], start: [1, 1, 'E'] }],
    win: { reachGoal: true, defeatAll: true },
    concept: 'none',
    targetLines: 6,
    solution: 'move()\nattack()\nmove()\nmove()\nmove()\nmove()\n',
  },
  {
    kind: 'grid',
    id: 'r1-4',
    chapter: 1,
    title: 'Pha Lê và Yêu Tinh',
    brief: 'Nhặt Pha Lê Mana, hạ Yêu Tinh (2 HP), tới cổng.',
    lesson: 'pick_up() nhặt Pha Lê ở ô đang đứng. Yêu Tinh cần 2 lần attack(). Bạn có thể viết move(4) thay cho 4 dòng move().',
    commands: [...BASIC, 'attack', 'pick_up'],
    starterCode: 'move()\npick_up()\n',
    hint: 'move(), pick_up(), move(), attack() hai lần, rồi move(4).',
    worlds: [{ rows: ['#########', '#.*.O..G#', '#########'], start: [1, 1, 'E'] }],
    win: { reachGoal: true, defeatAll: true, collectAll: true },
    concept: 'none',
    targetLines: 6,
    solution: 'move()\npick_up()\nmove()\nattack()\nattack()\nmove(4)\n',
  },

  // ───────────── Chapter 2: loops & functions ─────────────
  {
    kind: 'grid',
    id: 'r2-1',
    chapter: 2,
    title: 'Đại lộ dài',
    brief: 'Đi hết đại lộ 11 ô chỉ với 2 dòng code.',
    lesson: 'for i in range(n): lặp lại khối lệnh thụt vào bên dưới đúng n lần. Đây là "vòng lặp đếm" của robot.',
    commands: BASIC,
    starterCode: 'for i in range(3):\n    move()\n',
    hint: 'Đổi số trong range(...) cho đúng số ô.',
    worlds: [{ rows: ['##############', '#...........G#', '##############'], start: [1, 1, 'E'] }],
    win: { reachGoal: true },
    concept: 'for',
    targetLines: 2,
    solution: 'for i in range(11):\n    move()\n',
  },
  {
    kind: 'grid',
    id: 'r2-2',
    chapter: 2,
    title: 'Bầy Slime',
    brief: 'Bốn Slime xếp hàng cách đều. Tìm mẫu lặp lại!',
    lesson: 'Khi một chuỗi lệnh lặp lại, gom chúng vào thân vòng for. Tìm "nhịp" của bài: tấn công, tiến, tiến.',
    commands: [...BASIC, 'attack'],
    starterCode: 'for i in range(4):\n    attack()\n',
    hint: 'Trong vòng lặp: attack(), move(), move(). Sau vòng lặp còn 1 move().',
    worlds: [{ rows: ['############', '#.S.S.S.S.G#', '############'], start: [1, 1, 'E'] }],
    win: { reachGoal: true, defeatAll: true },
    concept: 'for',
    targetLines: 5,
    solution: 'for i in range(4):\n    attack()\n    move()\n    move()\nmove()\n',
  },
  {
    kind: 'grid',
    id: 'r2-3',
    chapter: 2,
    title: 'Cầu thang đá',
    brief: 'Leo cầu thang bằng câu thần chú tự đặt.',
    lesson: 'def ten_ham(): đặt tên cho một nhóm lệnh (hàm). Gọi ten_ham() để dùng lại. Robot thật cũng được lập trình bằng các "hành vi" nhỏ ghép lại.',
    commands: BASIC,
    starterCode: 'def buoc_len():\n    move()\n    turn_left()\n    # ...\n\nbuoc_len()\n',
    hint: 'Một bậc: move(), turn_left(), move(), turn_right(). Gọi 3 lần rồi move() thêm 1 ô.',
    worlds: [{ rows: ['#######', '####.G#', '###..##', '##..###', '#..####', '#######'], start: [4, 1, 'E'] }],
    win: { reachGoal: true },
    concept: 'def',
    targetLines: 8,
    solution: 'def buoc_len():\n    move()\n    turn_left()\n    move()\n    turn_right()\n\nfor i in range(3):\n    buoc_len()\nmove()\n',
  },
  {
    kind: 'grid',
    id: 'r2-4',
    chapter: 2,
    title: 'Tuần tra quanh tháp',
    brief: 'Nhặt 4 Pha Lê ở 4 góc tháp canh.',
    lesson: 'Vòng lặp lồng nhau: vòng ngoài lặp 4 cạnh, vòng trong lặp 4 bước trên mỗi cạnh.',
    commands: [...BASIC, 'pick_up'],
    starterCode: 'for canh in range(4):\n    pick_up()\n    # đi hết 1 cạnh rồi rẽ\n',
    hint: 'Bên trong vòng ngoài: pick_up(), một vòng for 4 lần move(), rồi turn_right().',
    worlds: [
      { rows: ['#######', '#*...*#', '#.###.#', '#.###.#', '#.###.#', '#*...*#', '#######'], start: [1, 1, 'E'] },
    ],
    win: { collectAll: true },
    concept: 'nested-for',
    targetLines: 5,
    solution: 'for canh in range(4):\n    pick_up()\n    for b in range(4):\n        move()\n    turn_right()\n',
  },

  // ───────────── Chapter 3: sensors & selection ─────────────
  {
    kind: 'grid',
    id: 'r3-1',
    chapter: 3,
    title: 'Hành lang sương mù',
    brief: 'Không biết hành lang dài bao nhiêu. Có 3 bản đồ khác nhau!',
    lesson: 'while điều_kiện: lặp đến khi điều kiện sai. at_goal() là cảm biến báo đã tới cổng. Code đúng phải chạy được trên mọi bản đồ biến thể, không đếm cứng số ô.',
    commands: ['move', 'at_goal'],
    starterCode: 'while not at_goal():\n    pass\n',
    hint: 'Thay pass bằng move().',
    worlds: [
      { rows: ['########', '#.....G#', '########'], start: [1, 1, 'E'] },
      { rows: ['############', '#.........G#', '############'], start: [1, 1, 'E'] },
      { rows: ['###############', '#............G#', '###############'], start: [1, 1, 'E'] },
    ],
    win: { reachGoal: true },
    concept: 'while',
    targetLines: 2,
    solution: 'while not at_goal():\n    move()\n',
  },
  {
    kind: 'grid',
    id: 'r3-2',
    chapter: 3,
    title: 'Quái phục kích',
    brief: 'Quái nấp ở chỗ khác nhau trên mỗi bản đồ.',
    lesson: 'if/else: robot quyết định dựa trên cảm biến. Chuông Báo Quái monster_ahead() reo khi có quái phía trước. Quái nhiều HP thì vòng while sẽ tự đánh tiếp đến khi hạ.',
    commands: ['move', 'attack', 'at_goal', 'monster_ahead'],
    starterCode: 'while not at_goal():\n    if monster_ahead():\n        pass\n    else:\n        move()\n',
    hint: 'Trong nhánh if gọi attack().',
    worlds: [
      { rows: ['############', '#..S...O..G#', '############'], start: [1, 1, 'E'] },
      { rows: ['############', '#.K.S.....G#', '############'], start: [1, 1, 'E'] },
      { rows: ['############', '#....S.S.OG#', '############'], start: [1, 1, 'E'] },
    ],
    win: { reachGoal: true, defeatAll: true },
    concept: 'if',
    targetLines: 5,
    solution: 'while not at_goal():\n    if monster_ahead():\n        attack()\n    else:\n        move()\n',
  },
  {
    kind: 'grid',
    id: 'r3-3',
    chapter: 3,
    title: 'Đường núi ngoằn ngoèo',
    brief: 'Mắt Pha Lê giúp cỗ xe tự tìm khúc quanh.',
    lesson: 'if / elif / else chọn 1 trong nhiều nhánh. Mắt Pha Lê front_is_clear(), left_is_clear() cho biết hướng nào đi được — giống cảm biến khoảng cách trên robot thật.',
    commands: [...BASIC, 'at_goal', 'front_is_clear', 'left_is_clear', 'right_is_clear'],
    starterCode: 'while not at_goal():\n    if front_is_clear():\n        move()\n    # elif ...\n',
    hint: 'Nếu phía trước trống thì move(); elif bên trái trống thì turn_left(); else turn_right().',
    worlds: [
      { rows: ['#######', '#...###', '###.###', '###...#', '#####.#', '#####G#', '#######'], start: [1, 1, 'E'] },
      { rows: ['#######', '#...#G#', '#.#.#.#', '#.#...#', '#.#####', '#.#####', '#######'], start: [5, 1, 'N'] },
      { rows: ['######', '#G...#', '####.#', '####.#', '######'], start: [3, 4, 'N'] },
    ],
    win: { reachGoal: true },
    concept: 'if',
    targetLines: 7,
    solution:
      'while not at_goal():\n    if front_is_clear():\n        move()\n    elif left_is_clear():\n        turn_left()\n    else:\n        turn_right()\n',
  },
  {
    kind: 'grid',
    id: 'r3-4',
    chapter: 3,
    title: 'Mỏ Pha Lê',
    brief: 'Pha Lê nằm rải rác, mỗi bản đồ một kiểu.',
    lesson: 'Kết hợp while và if: mỗi bước, kiểm tra cảm biến on_gem() trước rồi mới đi tiếp.',
    commands: ['move', 'pick_up', 'at_goal', 'on_gem'],
    starterCode: 'while not at_goal():\n    move()\n',
    hint: 'Trước move(), thêm: if on_gem(): pick_up().',
    worlds: [
      { rows: ['##########', '#.*..*.*G#', '##########'], start: [1, 1, 'E'] },
      { rows: ['##########', '#..**...G#', '##########'], start: [1, 1, 'E'] },
      { rows: ['##########', '#*.....*G#', '##########'], start: [1, 1, 'E'] },
    ],
    win: { reachGoal: true, collectAll: true },
    concept: 'if',
    targetLines: 4,
    solution: 'while not at_goal():\n    if on_gem():\n        pick_up()\n    move()\n',
  },

  // ───────────── Chapter 4: line following ─────────────
  {
    kind: 'grid',
    id: 'r4-1',
    chapter: 4,
    title: 'Đường Rune phát sáng',
    brief: 'Chỉ được đi trên Đường Rune. Rời vạch là thua!',
    lesson:
      'Dò line (line following): robot thật dùng cảm biến ánh sáng để bám vạch đen. Ở đây Đá Dò Rune line_ahead(), line_left(), line_right() cho biết vạch còn ở hướng nào. Luật: còn vạch phía trước thì tiến, không thì rẽ về phía có vạch.',
    commands: [...BASIC, 'at_goal', 'line_ahead', 'line_left', 'line_right'],
    starterCode: 'while not at_goal():\n    if line_ahead():\n        move()\n',
    hint: 'Thêm elif line_left(): turn_left() và elif line_right(): turn_right().',
    worlds: [
      { rows: ['#########', '#-----..#', '#....-..#', '#..---..#', '#..-....#', '#..----G#', '#########'], start: [1, 1, 'E'] },
      { rows: ['########', '#G---..#', '#...-..#', '#...---#', '#.....-#', '#.-----#', '########'], start: [5, 2, 'E'] },
    ],
    win: { reachGoal: true, stayOnLine: true },
    concept: 'if',
    targetLines: 7,
    solution: LINE_FOLLOW,
  },
  {
    kind: 'grid',
    id: 'r4-2',
    chapter: 4,
    title: 'Quái trên Đường Rune',
    brief: 'Bám vạch và dọn quái đứng trên vạch.',
    lesson: 'Thứ tự các nhánh if rất quan trọng: kiểm tra quái trước, rồi mới tới cảm biến vạch. Đây là "ưu tiên hành vi" (behavior priority) trong robot.',
    commands: [...BASIC, 'attack', 'at_goal', 'monster_ahead', 'line_ahead', 'line_left', 'line_right'],
    starterCode: LINE_FOLLOW,
    hint: 'Thêm nhánh đầu tiên: if monster_ahead(): attack(), rồi đổi if line_ahead() thành elif.',
    worlds: [
      { rows: ['#########', '#--s--..#', '#....-..#', '#..---..#', '#..-....#', '#..-o--G#', '#########'], start: [1, 1, 'E'] },
      { rows: ['########', '#Gs--..#', '#...-..#', '#...---#', '#.....-#', '#.--k--#', '########'], start: [5, 2, 'E'] },
    ],
    win: { reachGoal: true, stayOnLine: true, defeatAll: true },
    concept: 'if',
    targetLines: 9,
    solution:
      'while not at_goal():\n    if monster_ahead():\n        attack()\n    elif line_ahead():\n        move()\n    elif line_left():\n        turn_left()\n    elif line_right():\n        turn_right()\n',
  },

  // ───────────── Chapter 5: maze solving ─────────────
  {
    kind: 'grid',
    id: 'r5-1',
    chapter: 5,
    title: 'Mê cung bám tường',
    brief: 'Một bàn tay luôn chạm tường phải sẽ dẫn ra lối thoát.',
    lesson:
      'Thuật toán bám tường phải (right-hand rule): ưu tiên rẽ phải; không được thì đi thẳng; không được nữa thì quay trái. Với mê cung mà các bức tường nối liền nhau, cách này luôn tìm ra lối ra.',
    commands: [...BASIC, 'at_goal', 'front_is_clear', 'left_is_clear', 'right_is_clear'],
    starterCode: 'while not at_goal():\n    if right_is_clear():\n        turn_right()\n        move()\n    # elif ...\n',
    hint: 'elif front_is_clear(): move()  —  else: turn_left()',
    worlds: [
      {
        rows: ['#########', '#.....#.#', '#.###.#.#', '#.#...#.#', '#.#.###.#', '#.#.....#', '#.#####.#', '#......G#', '#########'],
        start: [1, 1, 'E'],
      },
      {
        rows: ['#########', '#.#.....#', '#.#.###.#', '#...#...#', '###.#.###', '#...#...#', '#.#####.#', '#.....#G#', '#########'],
        start: [1, 1, 'S'],
      },
      {
        rows: ['###########', '#...#.....#', '#.#.#.###.#', '#.#...#G#.#', '#.#####.#.#', '#.......#.#', '###########'],
        start: [1, 1, 'E'],
      },
    ],
    win: { reachGoal: true },
    concept: 'while',
    targetLines: 8,
    solution: WALL_FOLLOW,
  },
  {
    kind: 'grid',
    id: 'r5-2',
    chapter: 5,
    title: 'Đường ngắn nhất (BFS)',
    brief: 'Bám tường thì tới được, nhưng vòng vèo. Hãy đi đường NGẮN NHẤT!',
    lesson:
      'BFS (tìm kiếm theo chiều rộng) giống nước loang: từ ô xuất phát loang ra từng vòng, ô nào tới trước thì là đường ngắn nhất. Micromouse gọi ý tưởng này là Flood fill. Dùng Bản Đồ Cổ get_map() để biết trước toàn bộ địa hình.',
    commands: [...BASIC, 'get_map', 'get_position', 'get_goal', 'get_heading'],
    starterCode: BFS_STARTER,
    hint: "Ô đi được: ban_do[nr][nc] in '.*G-'. Đã thăm: (nr, nc) in truoc. Lần ngược: while truoc[o] != None: r, c, h = truoc[o] ...",
    worlds: [
      { rows: ['##########', '#........#', '#.##.###.#', '#.#...R#.#', '#.#.B..#.#', '#...#..G.#', '##########'], start: [1, 1, 'E'] },
      { rows: ['##########', '#...R....#', '#.#.#.##.#', '#.#...#..#', '#.###.#.##', '#....B..G#', '##########'], start: [5, 1, 'N'] },
    ],
    win: { reachGoal: true, shortestPath: true },
    concept: 'while',
    targetLines: 34,
    solution: BFS_SOLUTION,
  },
  {
    kind: 'grid',
    id: 'r5-3',
    chapter: 5,
    title: 'Hầm ngục Kỵ Sĩ',
    brief: 'Mê cung lớn có Slime gác. Tránh quái, đi đường ngắn nhất.',
    lesson: "Quái trên bản đồ là chữ 'S','O','K' — coi như vật cản để BFS đi vòng qua. Thuật toán tổng quát dùng lại được cho mọi bản đồ.",
    commands: [...BASIC, 'get_map', 'get_position', 'get_goal', 'get_heading'],
    starterCode: BFS_STARTER,
    hint: 'Có thể dùng lại nguyên code BFS ở màn trước.',
    worlds: [
      {
        rows: ['#############', '#.....#.....#', '#.###.#.###.#', '#.#S..#...#.#', '#.#.#####.#.#', '#...#...#.#.#', '###.#.#.#.#.#', '#.....#...#G#', '#############'],
        start: [1, 1, 'E'],
      },
    ],
    win: { reachGoal: true, shortestPath: true },
    concept: 'while',
    targetLines: 34,
    solution: BFS_SOLUTION,
  },

  // ───────────── Chapter 6: PID lab ─────────────
  {
    kind: 'pid',
    id: 'r6-1',
    chapter: 6,
    title: 'P · Dừng trước Slime',
    brief: 'Cho cỗ xe dừng đúng ô số 8, ngay trước Slime.',
    lesson:
      'Điều khiển tỉ lệ (P): lực kéo = KP × sai_so, với sai_so = vị trí đích − vị trí hiện tại. Còn xa thì kéo mạnh, gần đích thì kéo nhẹ. KP nhỏ quá: tới không kịp. KP lớn quá: vọt qua đích.',
    lab: 'stop-p',
    starterCode: PID_TEMPLATE('0.3', '0', '0', 'Chỉnh KP để cỗ xe dừng trong 10 giây, không tông Slime'),
    hint: 'Thử KP trong khoảng 1 đến 2.',
    solution: PID_TEMPLATE('1.5', '0', '0', 'P'),
  },
  {
    kind: 'pid',
    id: 'r6-2',
    chapter: 6,
    title: 'PD · Cỗ xe nặng',
    brief: 'Xe chở đầy Pha Lê, trơn trượt. Chỉ P sẽ lao quá đà!',
    lesson:
      'Thành phần D (đạo hàm) nhìn tốc độ thay đổi sai số: khi sai số giảm nhanh (xe lao tới), D tạo lực hãm. P kéo, D phanh — như người đánh xe ghì cương trước khi tới nơi.',
    lab: 'stop-pd',
    starterCode: PID_TEMPLATE('1.5', '0', '0', 'Chỉ P sẽ tông Slime. Thêm KD để phanh'),
    hint: 'Thử KP = 3, KD = 3.',
    solution: PID_TEMPLATE('3', '0', '3', 'PD'),
  },
  {
    kind: 'pid',
    id: 'r6-3',
    chapter: 6,
    title: 'PID · Dốc đồi gió ngược',
    brief: 'Dốc kéo cỗ xe lùi lại. PD dừng thiếu một đoạn.',
    lesson:
      'Thành phần I (tích phân) cộng dồn sai số theo thời gian. Khi còn thiếu một chút mãi không hết (sai số tĩnh), I lớn dần và đẩy xe tới đích. Ở đây tong_sai_so chỉ được cộng khi xe đã gần đích (chống "bão hòa tích phân").',
    lab: 'stop-pid',
    starterCode: PID_TEMPLATE('3', '0', '3', 'PD bị dốc kéo lùi. Thêm KI'),
    hint: 'Thử KI = 1.',
    solution: PID_TEMPLATE('3', '1', '3', 'PID'),
  },
  {
    kind: 'pid',
    id: 'r6-4',
    chapter: 6,
    title: 'PID · Bám Đường Rune',
    brief: 'Cỗ xe chạy liên tục trên đường cong. Ngựa trái kéo khỏe hơn ngựa phải!',
    lesson:
      'Dò line bằng PID: sai_so là độ lệch so với tâm Đường Rune, đầu ra là lực ghì cương (bẻ lái). P đưa xe về giữa, D chống lắc lư, I bù lại việc một con ngựa kéo lệch. Đây là cách robot thi đấu dò line nhanh mà vẫn mượt.',
    lab: 'line-pid',
    starterCode: PID_TEMPLATE('2', '0', '0', 'Bám tâm Đường Rune suốt 16 giây'),
    hint: 'P quá lớn sẽ lắc, cần KD. Còn lệch đều một bên thì cần KI. Thử KP = 8, KI = 3, KD = 2.',
    solution: PID_TEMPLATE('8', '3', '2', 'PID line'),
  },
];

export function getRobotLevel(id: string): RobotLevel | undefined {
  return ROBOT_LEVELS.find((l) => l.id === id);
}
