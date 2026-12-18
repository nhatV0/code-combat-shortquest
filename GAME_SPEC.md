# GAME_SPEC: Code Combat — Vương Quốc Ma Pháp (v8.0)

## 1. North Star & Trụ cột (Không được phá vỡ)
- Ý tưởng 1 câu: Học sinh lớp 10 luyện Python 3 qua 13 tầng Tháp Tân Thủ và 5 ải ShortQuest 1v1 để nắm vững cú pháp & thuật toán với cảm giác nhập vai pháp sư Fantasy tốc độ cao.
- 3 Trụ cột: Học qua hành động không tường chữ | Chấm code 3 tầng công bằng kèm Khiên gần đúng | Thuần Fantasy 100% mượt 60 FPS trên PC & Mobile 375px.
- Đối tượng & Thiết bị: Học sinh lớp 10 (Tin học 10 KNTT Bài 16–28) & GV | PC bàn phím + Mobile 375px | Offline PWA: Có (lưu cục bộ, không đăng nhập server).

## 2. Main Lane & Ranh giới (Chống lạc đề)
- IN-SCOPE (Lane chính): (1) Chặng 3 Tháp Tân Thủ 1-Shot dứt điểm khi TIER1_WIN; (2) Thuần Fantasy 100%: 1 Hero Pháp Sư Slot-Cutout, Boss Giáp Tầng 13, đồng bộ nền/UI/đối thủ ShortQuest; (3) Dọn sạch 6 component chết, dữ liệu lab/quiz thừa, 18 ảnh rig nháp & asset thừa; (4) Chạy Python toàn bộ qua Web Worker + chuẩn hóa 5 lớp thư mục + bộ test Vitest cho Engine & 13 tầng/5 ải.
- OUT-OF-SCOPE (Cấm thêm ở bản này): 5 nhân vật, hệ thống Paper-Doll đổi Skin rời, Túi trang bị/Character Info, LongQuest, mở 5 Cổng Dungeon phụ, Multiplayer online/Backend.

## 3. Core Loop & Thông số Khóa
- Vòng lặp chính: Chọn tầng/ải -> Ghép khối / Xoay la bàn / Code Python -> Web Worker chấm & đua tia phép -> Hạ Trụ/Boss, nhận Sao & Cổ Ngữ mở khóa từ khóa -> Leo tầng kế (< 2s chơi lại).
- Thông số & Luật: Đua tia 2.15s theo Operation Steps (trần 2.000 bước); Strike Windup 0.13s / Snap 0.08s / Hitstop 0.085s / Recovery 0.25s; Chấm 3 tầng (TIER1_WIN / TIER2_VALID_SLOW / TIER3_NEAR_MISS Khiên 1 lần/hiệp) + HARD_FAIL; Chặng 2 lỗi tự tắt 3.0s.
- Cân bằng nhanh: 13 tầng (117 sao, 26 Cổ Ngữ, 37 từ khóa F->S) + 5 ải ShortQuest | Player 100 HP; Chặng 3 Tháp: TIER1_WIN 100% HP (1-Shot), VALID_SLOW 50% HP Trụ & -15 HP, FAIL -30 HP; ShortQuest: WIN 35(+10 Combo/+5 Luck) dmg, SLOW -15 HP, FAIL -30 HP | Hạn giờ 90/75/70/60s, Telegraph <= 15s.

## 4. Hoạt ảnh & Ràng buộc Kỹ thuật
- Chế độ Hoạt ảnh: Slot-Cutout (Hero Pháp Sư 6–8 mảnh, Cột Luyện Tập 4 mảnh, Boss Giáp T13 5–6 mảnh, Pháp Sư Đối Thủ ShortQuest 6–7 mảnh).
- Tech Stack & Lưu trữ: HTML5 Canvas 2D + React 19 + TypeScript + Vite 6 + Tailwind v4 + CodeMirror 6 + Motion + Vitest + VitePWA | Key localStorage: codecombat_save_v4 (tương thích ngược v1–v4).
- Kiến trúc bắt buộc: src/engine (thuần TS + Vitest) | src/render | src/data | src/ui | src/audio.

## 5. Acceptance Criteria (Thước đo QA cuối cùng)
- [x] AC-01: Chặng 3 Tầng 1–13 giải đạt TIER1_WIN kết liễu ngay trong 1 hiệp (0 lần bấm lặp code cũ); Tầng 13 đấu Boss Giáp Fantasy; toàn bộ Chặng 1/2/3 & ShortQuest chạy Python qua Web Worker.
- [x] AC-02: Vitest xanh 100% phủ pythonRunner, validator 3 tầng, 13/13 đáp án chuẩn Tháp & 5/5 ải ShortQuest; 0 component/dữ liệu/asset chết trong repo & PWA precache.
- [x] AC-03: 100% màn hình (Login, City, Tháp 13 tầng, ShortQuest) thuần Fantasy nhất quán; rig khớp trục không trôi, Visual Smoke Chromium Pass (1280x720 PC) & kiểm tra tiếp trên thiết bị Mobile 375px thực tế.
- [ ] AC-04: Offline PWA hoạt động đầy đủ (build sw.js Pass, cần người dùng test thực tế offline/mute/reduced-motion trên trình duyệt), giữ nguyên tiến trình codecombat_save_v4 cũ (tự ánh xạ Hero #1 — Vitest Pass).

## 5b. v8.0 — Đấu trường Code: 1 Robot + ngân hàng đề theo cấp độ
- **Thay 5 ải cố định** bằng 1 Robot (Pháp Sư Đối Thủ) + ngân hàng đề `src/data/shortquests.ts` (18 đề, 6 đề × 3 cấp). Trận = 3/4/5 hiệp, mỗi hiệp bốc 1 đề trong cấp, không lặp.
- **3 cấp:** Tân thủ (biến, if, for range; ≤ 6 dòng; N ≤ 10; 120s) · Trung cấp (+ list, xâu; ≤ 10 dòng; N ≤ 20; 100s) · Thử thách (+ lặp lồng, dừng sớm, hàm tự viết; ≤ 15 dòng; N ≤ 40; 80s). Robot đổi theo cấp: code, mốc nộp giả lập (100s/75s/55s), máu (90/120/150).
- **Đoán thuật toán:** 3 thẻ ví dụ `input → output`. Cấp 1 có mô tả; cấp 2–3 ẩn mô tả, mở sau lần sai thứ 2 và mất thưởng sát thương. Code mẫu chỉ có dòng `def`.
- **Gợi ý 3 tầng:** Gợi mở (câu hỏi) → Hướng đi (tên kỹ thuật) → Khung code có `___` (chèn được vào editor). Gợi ý theo lỗi (`src/engine/errorCoach.ts`): tô đỏ dòng lỗi + 1 câu ≤ 15 từ. Chỗ cắm AI dẫn đường `AiGuideAdapter` (chưa gọi API).
- **Luật chấm "đúng trước, nhanh sau"** (`evaluateDuel`): đúng = thắng hiệp (35 sát thương). Thưởng: +10 nhanh hơn Robot về số bước (chỉ cấp 3, hoà thì người chơi được), +5 nộp trước mốc Robot, +5 combo ≥ 2. Cấp 3 nhiều bước hơn Robot = `TIER2_VALID_SLOW` (vẫn 35 sát thương, không mất máu). Nộp sai: −5/−8/−10 máu, hiệp tiếp tục. Hết giờ: −20/−25/−30. Giới hạn bước `max(2000, 10·N²)`. Khiên chỉ khi code chạy được và sai một chút; code mẫu, lỗi cú pháp, lỗi chạy, sai số tham số luôn `HARD_FAIL`. Gần đúng ±1 theo cờ `nearMissKind` (`index` / `count` / `none`).
- **Bù trình độ:** tự chọn cấp; thắng 3 trận liền ở một cấp ⇒ mũi tên ⬆ gợi ý lên cấp, thua 3 trận liền ⇒ ⬇ gợi ý xuống. Bảng vàng tách theo cấp.
- **Số liệu giáo viên:** mỗi lượt nộp ghi `thời điểm, cấp, mã đề, trận, hiệp, lần thử, kết quả, tier, thời gian làm, số gợi ý, xem mô tả` vào `localStorage` khoá `codecombat_arena_v8` (tối đa 5.000 dòng). Nút ⬇ Xuất CSV (UTF-8 có BOM, CRLF) kèm ô nhập mã học sinh.
- **Giao diện ít chữ:** chọn cấp bằng 3 thẻ hình (robot, ★, nhãn ≤ 2 từ); trạng thái bằng thanh máu, sao, khiên, đồng hồ, mốc Robot; nút có biểu tượng + nhãn ≤ 2 từ, nút chỉ có biểu tượng luôn có `aria-label` + tooltip; hướng dẫn lần đầu bằng `GuidedPointerOverlay`.
- **Save:** `codecombat_save_v4` giữ nguyên cấu trúc (thêm trường tuỳ chọn `level`, `problemIds`, `botMaxHp`, `matchId` cho trận đang dở). Trận 5 ải cũ của v7 không được tiếp tục, thành tích cũ giữ nguyên.

### Out-of-scope v8, kế hoạch v9: Chế độ 2 — Đấu người với người (PvP)
- 2 học sinh cùng cấp nhận chung 1 đề (cùng seed test ngẫu nhiên); ai nộp **đúng** trước thì thắng hiệp. Sai thì trừ máu như đấu Robot.
- Hạ tầng dự kiến: Cloudflare Workers + Durable Objects (1 Durable Object = 1 phòng đấu: ghép cặp theo cấp, phát đề, nhận kết quả, chống gian lận bằng chấm lại phía server với `evaluateDuel`).
- Đã sẵn sàng ở v8: ngân hàng đề là **thuần dữ liệu** (`src/data/shortquests.ts`, không import engine/UI), bộ sinh đề có seed (`generateArenaTest`), hàm chấm và luật trận là **thuần hàm** (`evaluateDuel`, `resolveArenaRound`, `applyArenaWrongAttempt`) — dùng lại nguyên vẹn trên Worker.

## 6. Upgrade Log
- v6.0.0: Base hiện tại (Tháp 13 tầng, Cột Luyện Tập, 37 từ khóa F->S, ShortQuest 5 ải, save v4).
- v8.0.0: Học Viện Cỗ Xe Ma Thuật — chế độ lập trình robot trên lưới ô (21 màn, 6 chương: tuần tự, vòng lặp/hàm, cảm biến, dò line, mê cung BFS, PID). Xem docs/ROBOT_SPEC.md.
- v7.0.0: Hoàn tất release — Chặng 3 1-Shot, Thuần Fantasy 100% (84 Runtime Assets), Web Worker toàn diện, 5 lớp + Vitest (14/14), Ambient VFX & Audio visibilitychange, CI/CD 2 job.
- v8.0.0: Đấu trường Code — 1 Robot + ngân hàng 18 đề theo 3 cấp, đoán thuật toán từ ví dụ, gợi ý 3 tầng + gợi ý theo lỗi, luật chấm "đúng trước, nhanh sau" (sửa B1, B2, B4, B5, B6, B7), log + Xuất CSV cho giáo viên, Vitest 94 test.
