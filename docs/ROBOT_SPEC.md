# APP_SPEC: Học Viện Cỗ Xe Ma Thuật (chế độ Robot lưới ô) — v8.0

Giả định tự chọn: giữ stack hiện tại (Vite + React 19 + TS + Tailwind v4, Python chạy trong Web Worker); tiến độ lưu localStorage riêng (`codecombat_robot_v1`) để không đụng save v4; API Python dùng tên tiếng Anh như Reeborg/Karel, phần giải thích và tên fantasy bằng tiếng Việt.

## North Star
Học sinh lớp 10 học tư duy lập trình robot (tuần tự → vòng lặp → cảm biến → dò line → giải mê cung → PID) bằng cách viết Python điều khiển cỗ xe ma thuật của Pháp Sư trên lưới ô.

## Hình tượng hóa fantasy
| Robotics | Trong game |
|---|---|
| Robot | Cỗ xe ma thuật do Pháp Sư Cổ Ngữ đánh xe |
| Cảm biến khoảng cách | Mắt Pha Lê (`front_is_clear`, `left_is_clear`, `right_is_clear`) |
| Cảm biến phát hiện vật | Chuông Báo Quái (`monster_ahead`) |
| Cảm biến dò line | Đá Dò Rune (`line_ahead/left/right`), vạch = Đường Rune phát sáng |
| Bản đồ / la bàn | Bản Đồ Cổ (`get_map`), La Bàn (`get_heading`) |
| Bộ điều khiển PID | Dây Cương Phép Thuật (`dieu_khien(sai_so, tong_sai_so, toc_do_sai_so)`) |
| Pin / giới hạn | Mana cỗ xe (400 hành động mỗi bản đồ) |
| Vật cản | Cột đá rune, tảng đá rêu, bụi cây; quái Slime (1 HP), Yêu Tinh (2), Kỵ Sĩ Xương (3) |

## Phạm vi
IN: 6 chương, 21 màn (17 màn lưới ô + 4 phòng thí nghiệm PID); bản đồ biến thể để chống code cứng; chấm 3 sao (qua màn · đúng kiến thức · code gọn); phát lại từng bước có tốc độ 1×/2×/4×; đồ thị sai số/lực cho PID; lối vào từ Thành phố (cổng "Học Viện Cỗ Xe") và thanh dock mobile; GV mở khóa mọi màn.
OUT (để sau): trình soạn màn của GV, xếp hạng, nhiều xe cùng lúc, mê cung sinh ngẫu nhiên mỗi lần chạy, mô phỏng cảm biến nhiễu.

## Lộ trình bài (tham khảo VEXcode VR, Reeborg's World, LEGO SPIKE Prime, Micromouse Floodfill, Georgia Tech Control of Mobile Robots)
1. Lệnh tuần tự (4 màn) · 2. Vòng lặp & hàm (4) · 3. Cảm biến & rẽ nhánh (4, có biến thể) · 4. Dò Đường Rune (2) · 5. Giải mê cung: bám tường phải, BFS/Flood fill đường ngắn nhất (3) · 6. PID: P dừng đúng chỗ, PD chống vọt, PID dốc có sai số tĩnh, PID bám line liên tục (4).

## Kiến trúc
- `src/engine/robot/robotSim.ts` mô phỏng lưới ô thuần TS (host functions gắn vào trình thông dịch Python).
- `src/engine/robot/pidSim.ts` mô phỏng vật lý vòng kín, gọi hàm Python mỗi 0,05 s (`executePythonClosedLoop`).
- `src/data/robot/robotLevels.ts` dữ liệu 21 màn + lời giải mẫu (Vitest kiểm trên mọi biến thể).
- `src/ui/robot/*` giao diện; chạy qua Web Worker (`RUN_ROBOT`, `RUN_PID`).
- Ảnh: Gemini Nano Banana 3 → `design/source/robot/` → `scripts/process-robot-assets.py` (tách nền, cắt knolling) → `public/assets/robot/`.

## Tiêu chí nghiệm thu
- Lời giải mẫu của cả 21 màn đạt WIN (PID ≥ 2 sao, lưới 3 sao); code mẫu ban đầu không tự thắng; code cứng thua ở bản đồ biến thể.
- Vòng lặp vô hạn dừng an toàn (hết mana / giới hạn bước), lỗi cú pháp báo số dòng.
- Build xanh, 0 lỗi console, không tràn ngang ở 390px.
