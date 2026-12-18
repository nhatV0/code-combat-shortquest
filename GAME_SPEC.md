# GAME_SPEC: Code Combat — Vương Quốc Ma Pháp (v7.0)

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

## 6. Upgrade Log
- v6.0.0: Base hiện tại (Tháp 13 tầng, Cột Luyện Tập, 37 từ khóa F->S, ShortQuest 5 ải, save v4).
- v8.0.0: Học Viện Cỗ Xe Ma Thuật — chế độ lập trình robot trên lưới ô (21 màn, 6 chương: tuần tự, vòng lặp/hàm, cảm biến, dò line, mê cung BFS, PID). Xem docs/ROBOT_SPEC.md.
- v7.0.0: Hoàn tất release — Chặng 3 1-Shot, Thuần Fantasy 100% (84 Runtime Assets), Web Worker toàn diện, 5 lớp + Vitest (14/14), Ambient VFX & Audio visibilitychange, CI/CD 2 job.
