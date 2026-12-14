# Code Combat — Tháp Tân Thủ & ShortQuest (`v2.0.0`)

Web Game EdTech luyện lập trình Python cho học sinh lớp 10 (Tin học 10 KNTT, Học kì 2 — Chủ đề 5: Bài 16 → Bài 28) kết hợp Đấu trường **ShortQuest 1v1**: học có hướng dẫn tại Phòng Lab → Đánh Quái củng cố kiến thức → Đấu Boss chốt đơn vị bài trên **Test Case ngẫu nhiên**, tính thắng thua công bằng bằng **Số bước thực thi logic (Operation Steps)** và luật chấm **3 tầng** bảo vệ tâm lý người học.

## Điểm mới ở phiên bản `v2.0.0`
- **Chiến dịch Tháp Tân Thủ 13 tầng (4 chặng · Bài 16–28):** Mỗi tầng đi trọn vòng lặp **Khởi động khám phá → Phòng Lab thực hành (có thực nghiệm lỗi) → Đánh Quái (5 TN + 1 code/gỡ bug) → Đấu Boss chốt đơn vị bài**, chuyển tự nhiên từ chế độ **Script tuần tự** (Tầng 1–10) sang **Hàm `def`** (Tầng 11–13).
- **Onboarding Màn 1 bắt buộc có nút Bỏ qua (Skip):** Hướng dẫn trực quan 2 nhịp (3 bước Lab + 3 bước Boss, tự tạm dừng đồng hồ Boss) và xem lại bất cứ lúc nào qua nút **`?`**.
- **Chế độ GV & Không hồi quy ShortQuest:** Có nút **Mở khóa 13 tầng** phục vụ giảng dạy/trình chiếu và giữ nguyên toàn bộ 5 ải **ShortQuest Arena** sau khi tốt nghiệp hoặc chơi tự do từ Hub.

## Số liệu kiểm đếm thực tế (`v2.0.0` — đếm trực tiếp từ mã nguồn)
- **Tháp Tân Thủ (13 tầng · 4 chặng · Bài 16–28):**
  - **13 câu Khởi động khám phá**, **34 mốc thực hành Phòng Lab** (gồm **10 mốc thí nghiệm lỗi cố ý**), **22 sơ đồ tương tác** (`DIA-16-01` → `DIA-28-02`).
  - **65 câu hỏi trắc nghiệm Đánh Quái** (5 câu/tầng) + **13 bài code kết liễu Quái** (**36 test case**, gồm **3 màn Gỡ Bug** ở Tầng 1, 11, 12).
  - **13 trận Đấu Boss chốt đơn vị bài** (10 tầng chế độ Script, 3 tầng chế độ Hàm `def`), **39 cặp ví dụ** `Input → Output`, **34 Sanity Cases** chống hard-code + **13 bộ sinh Test ngẫu nhiên** có hạt giống.
- **Đấu trường ShortQuest (5 ải):** `sq-01-find-index` → `sq-05-majority`, **15 cặp ví dụ**, **10 Sanity Cases** + bộ sinh Test ngẫu nhiên 4 nhóm (`BEST` / `AVG` / `WORST` / `SKEWED`).
- **29 Runtime Assets** sạch nền RGBA/WebP trong `public/assets/` gắn cache-bust `?v=20261214b` *(+9 ảnh đối chiếu gốc trong `public/assets/ref/` đã loại khỏi PWA precache)*:
  - `public/assets/bg/` (2): `arena_strip_bg.webp`, `tower_map_bg.webp`
  - `public/assets/props/` (2): `output_gate_base.png`, `output_gate_core.png`
  - `public/assets/rigs/player/` (6): `aura_ring_back.png`, `body_core.png`, `collar_ring_front.png`, `visor_head.png`, `wing_fin_far.png`, `wing_fin_near.png`
  - `public/assets/rigs/bot/` (7): `aura_ring_back.png`, `body_core.png`, `boss_crown_fx.png`, `collar_guard_front.png`, `optic_head.png`, `shield_fin_far.png`, `shield_fin_near.png`
  - `public/assets/vfx/` (2): `vfx_bot_bolt.png`, `vfx_player_bolt.png`
  - `public/assets/ui/` (10): `icon_boss.png`, `icon_combo.png`, `icon_dice.png`, `icon_hint.png`, `icon_hp.png`, `icon_lab.png`, `icon_quiz.png`, `icon_shield.png`, `icon_tower.png`, `icon_trophy.png`
- **Engine, Save & PWA:** Sandboxed Python-3 Runner chạy trong Web Worker (trần **2.000 bước** chống lặp vô hạn, hỗ trợ đủ `print`/`input`/`type`, ép kiểu chặt `int`/`float`, `del`/`insert`/`remove`/`clear`, `str.find`/`title`/`split` + chuỗi `"""..."""`, `divmod`/`round` + bắt `TypeError` thiếu đối số, `global` + gán nối tiếp); lưu tiến trình `localStorage` khóa `codecombat_save_v2` (tự động di trú từ `codecombat_shortquest_save_v1`) kèm nút reset; PWA Workbox (`skipWaiting`, `clientsClaim`, `cleanupOutdatedCaches`, `ignoreURLParametersMatching: [/^v$/]`, `globIgnores: ['**/ref/**']`).
- **Hỗ trợ tiếp cận & 60 FPS:** 100% cặp màu chữ/nền đạt chuẩn **WCAG 2.1 AA+** (`≥ 5.22:1`), 100% nút tương tác đạt vùng chạm `≥ 44px`, `prefers-reduced-motion` (L05), `IDLE_RESET_TRANSFORM` (L04), thanh HP/Timer dùng GPU `scaleX` không reflow.

## Chạy thử trên máy (Local Development)

> **Lưu ý:** Không mở trực tiếp `dist/index.html` bằng giao thức `file://` vì Web Worker và ES Modules yêu cầu máy chủ HTTP.

```bash
npm install
npm run dev
```

## Build & Local Preview theo đường dẫn GitHub Pages (`VITE_BASE_PATH`)

### Trên Windows PowerShell
```powershell
$env:VITE_BASE_PATH="/code-combat-shortquest/"
npm run build
npm run preview
```

### Trên Git Bash (Windows)
> **Cảnh báo bắt buộc:** Phải thêm tiền tố `MSYS_NO_PATHCONV=1` để Git Bash không tự biến `/code-combat-shortquest/` thành đường dẫn ổ đĩa Windows (`C:/Program Files/Git/...`).

```bash
MSYS_NO_PATHCONV=1 VITE_BASE_PATH="/code-combat-shortquest/" npm run build
npm run preview
```

## Triển khai lên GitHub Pages
1. Giải nén gói `.zip` và đẩy mã nguồn lên nhánh `main` *(nếu cập nhật ảnh cùng tên trên repo cũ, xóa/ghi đè sạch thư mục `public/assets/` trước khi push)*.
2. Vào **Settings → Pages → Build and deployment → Source**, chọn **`GitHub Actions`** **TRƯỚC** khi workflow chạy. *(Nếu gặp 404 do để `Deploy from a branch`, đổi sang `GitHub Actions` rồi vào tab **Actions** bấm **Re-run all jobs**).*
3. Workflow [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml) dùng **Node 22**, tự động chọn `npm ci` hoặc `npm install` (an toàn cả khi không có lockfile) và tự lấy tên repo làm `VITE_BASE_PATH`.

## Smoke Test 6 điểm sau khi xuất bản
1. Mở link GitHub Pages bằng **cửa sổ ẩn danh**.
2. Nếu mở trên trình duyệt từng chơi `v1.0.0`, bấm tải lại (`F5` / `Ctrl+R`) 1 lần sau khi Service Worker cập nhật để nạp bản `v2.0.0`.
3. DevTools **Console** có `0` lỗi đỏ; tab **Network** toàn bộ 29 file trong `public/assets/` trả về `200`.
4. Kiểm tra **Onboarding Màn 1** (bấm Tiếp theo hoặc Bỏ qua), chạy 1 mốc Lab, đánh Quái và đấu Boss để xác nhận khớp nhân vật, Aura 2 lớp và quỹ đạo kỹ năng.
5. Kiểm tra màn hình di động (`375px`) không tràn ngang và các nút đều dễ bấm (`≥ 44px`).
6. Kiểm tra nút **Reset tiến trình** hoạt động sạch và lưu lại đúng sau khi tải lại trang.

## Hoàn tác nhanh (Rollback)
```bash
git revert HEAD
git push
```
GitHub Actions sẽ tự động build và triển khai lại phiên bản ổn định liền trước.
