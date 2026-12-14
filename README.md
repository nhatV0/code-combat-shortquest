# Code Combat — Vương Quốc Ma Pháp (`v3.0.0`)

Web Game EdTech luyện lập trình Python cho học sinh lớp 10 (Tin học 10 KNTT, Học kì 2 — Chủ đề 5: Bài 16 → Bài 28) kết hợp Đấu trường **ShortQuest 1v1**, khoác lớp vỏ vào game **thuần Fantasy Vương quốc Ma Pháp tươi sáng kiểu Gunny**: bước qua **Cổng Đăng nhập Vương Quốc** vào **Bản đồ Thành phố 7 vị trí** (2 Thành trì đã mở + 5 Cổng Dungeon xanh xoay sẵn sàng mở rộng cho Thi đấu & Giải đấu về sau), giữ trọn lõi học Python & luật chấm công bằng **3 tầng** bảo vệ tâm lý người học.

## Điểm mới ở phiên bản `v3.0.0`
- **Màn hình Đăng nhập Cổng Vương Quốc Fantasy (Demo Offline):** Cổng thành 2 tháp tươi sáng với hào quang phép thuật và mây trôi parallax; hỗ trợ nhập nhanh **Biệt danh Hiệp sĩ / Lớp**, chọn lại hồ sơ cục bộ đã lưu trên máy hoặc bấm vào ngay không cần mật khẩu, thiết kế sẵn `AuthAdapter` để nâng cấp đăng nhập tài khoản thật về sau.
- **Landing Page dạng Bản đồ Thành phố Fantasy kiểu Gunny (`7` địa điểm):**
  - **2 Thành trì đang mở (vật tĩnh cố định trên bệ đá, không aura dưới chân):** **Tháp Tân Thủ** *(hiển thị tiến độ `X/13 tầng`)* và **Đấu trường ShortQuest** *(hiển thị kỷ lục Thắng & Combo)* — di chuột sáng viền vàng & nổi biển tên, bấm vào mở thẳng 2 chế độ chơi hiện hữu; trên màn di động (`375px`) hỗ trợ vuốt ngang bản đồ kèm thanh lối vào nhanh bên dưới.
  - **5 Cổng Dungeon màu xanh xoay chưa khai mở (`dungeon_1` → `dungeon_5`):** Đặt trên 5 vùng đất & đảo bay thoáng trên bản đồ tượng trưng cho các thành trì/giải đấu sẽ mở ở các phiên bản sau.
- **Nâng cấp Khiên Bảo Vệ Nhân Vật (`vfx_hero_shield.png`):** Thay vòng lục giác đơn điệu khi kích hoạt Near-Miss bằng khiên viền vàng chạm khắc & pha lê lam-ngọc, lòng giữa rỗng giữ rõ mặt nhân vật; đồng thời giữ nguyên 100% nhân vật (đăng ký làm lựa chọn nhân vật mặc định #1 trong `HERO_REGISTRY`) và sân đấu hiện có.
- **Lưu trữ `codecombat_save_v3` tự di trú an toàn:** Tự động di trú 100% tiến trình từ `codecombat_save_v2` và `codecombat_shortquest_save_v1` mà không mất dữ liệu học tập cũ.

## Số liệu kiểm đếm thực tế (`v3.0.0` — đếm trực tiếp từ mã nguồn)
- **Màn Đăng nhập & Bản đồ Thành phố Fantasy (`src/game/fantasyRegistry.ts`):**
  - **1 Nhân vật mặc định #1** (`cyber-drone-01`), **2 Thành trì tĩnh mở ngay** (`Tháp Tân Thủ`, `Đấu trường ShortQuest`), **5 Cổng Dungeon xanh xoay** chưa khai mở, **2 cụm mây trôi parallax**.
- **Tháp Tân Thủ (13 tầng · 4 chặng · Bài 16–28):**
  - **13 câu Khởi động khám phá**, **34 mốc thực hành Phòng Lab** (gồm **24 mốc chạy đúng** + **10 mốc thí nghiệm lỗi cố ý**: `2 SYNTAX_ERROR`, `7 RUNTIME_ERROR`, `1 STEP_LIMIT`), **22 sơ đồ tương tác**.
  - **65 câu hỏi trắc nghiệm Đánh Quái** (5 câu/tầng) + **13 bài code kết liễu Quái** (**36 test case**, gồm **3 màn Gỡ Bug** ở Tầng 1, 11, 12).
  - **13 trận Đấu Boss chốt đơn vị bài** (**10** tầng chế độ Script, **3** tầng chế độ Hàm `def`), **39 cặp ví dụ** `Input → Output`, **34 Sanity Cases** chống hard-code + bộ sinh Test ngẫu nhiên có hạt giống.
- **Đấu trường ShortQuest (5 ải):** `sq-01-find-index` → `sq-05-majority`, **15 cặp ví dụ**, **10 Sanity Cases** + bộ sinh Test ngẫu nhiên 4 nhóm (`BEST` / `AVG` / `WORST` / `SKEWED`).
- **37 Runtime Assets** sạch nền RGBA/WebP trong `public/assets/` gắn cache-bust `?v=20261214c` *(+17 ảnh đối chiếu gốc trong `public/assets/ref/` đã loại khỏi PWA precache)*:
  - `public/assets/fantasy/` (7): `building_novice_tower.png`, `building_shortquest_citadel.png`, `city_map_bg.webp`, `login_portal_bg.webp`, `prop_floating_cloud.png`, `vfx_dungeon_portal_blue.png`, `vfx_portal_glow.png`
  - `public/assets/vfx/` (3): `vfx_bot_bolt.png`, `vfx_hero_shield.png`, `vfx_player_bolt.png`
  - `public/assets/bg/` (2): `arena_strip_bg.webp`, `tower_map_bg.webp`
  - `public/assets/props/` (2): `output_gate_base.png`, `output_gate_core.png`
  - `public/assets/rigs/player/` (6): `aura_ring_back.png`, `body_core.png`, `collar_ring_front.png`, `visor_head.png`, `wing_fin_far.png`, `wing_fin_near.png`
  - `public/assets/rigs/bot/` (7): `aura_ring_back.png`, `body_core.png`, `boss_crown_fx.png`, `collar_guard_front.png`, `optic_head.png`, `shield_fin_far.png`, `shield_fin_near.png`
  - `public/assets/ui/` (10): `icon_boss.png`, `icon_combo.png`, `icon_dice.png`, `icon_hint.png`, `icon_hp.png`, `icon_lab.png`, `icon_quiz.png`, `icon_shield.png`, `icon_tower.png`, `icon_trophy.png`
- **Engine, Save & PWA:** Sandboxed Python-3 Runner trong Web Worker (trần **2.000 bước** chống lặp vô hạn); `localStorage` khóa `codecombat_save_v3` (tự di trú từ `v2` & `v1`) kèm nút Đặt lại có xác nhận; PWA Workbox (`skipWaiting: true`, `clientsClaim: true`, `cleanupOutdatedCaches: true`, `ignoreURLParametersMatching: [/^v$/]`, `globIgnores: ['**/ref/**']`); `100%` cặp màu chữ/nền trên 2 màn Fantasy đạt **WCAG 2.1 AA+** (`6.15:1`–`16.57:1`).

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
1. Giải nén gói `.zip` hoặc kéo mã nguồn mới và đẩy lên nhánh `main` *(nếu cập nhật ảnh cùng tên trên repo cũ, xóa/ghi đè sạch thư mục `public/assets/` trước khi push)*.
2. Vào **Settings → Pages → Build and deployment → Source**, chọn **`GitHub Actions`** **TRƯỚC** khi workflow chạy. *(Nếu gặp 404 do để `Deploy from a branch`, đổi sang `GitHub Actions` rồi vào tab **Actions** bấm **Re-run all jobs**).*
3. Workflow [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml) dùng **Node 22**, tự động chọn `npm ci` hoặc `npm install` (an toàn cả khi không có lockfile) và tự lấy tên repo làm `VITE_BASE_PATH`.

## Smoke Test 6 điểm sau khi xuất bản
1. Mở link GitHub Pages bằng **cửa sổ ẩn danh**.
2. Nếu mở trên trình duyệt từng chơi bản cũ (`v1`/`v2`), bấm tải lại (`F5` / `Ctrl+R`) 1 lần sau khi Service Worker cập nhật để nạp bản `v3.0.0`.
3. Mở DevTools **Console** xác nhận `0` lỗi đỏ; tab **Network** xác nhận toàn bộ **37 file** trong `public/assets/` trả về `200`.
4. Đi qua **Cổng Đăng nhập → Bản đồ Thành phố Fantasy**, di chuột kiểm tra **2 Thành trì tĩnh** (không aura dưới chân, sáng viền vàng), bấm thử **5 Cổng Dungeon xanh xoay**, rồi vào **Tháp Tân Thủ** / **ShortQuest** kiểm tra khớp nhân vật, quỹ đạo kỹ năng và **Khiên vàng–pha lê mới** khi kích hoạt Near-Miss.
5. Kiểm tra màn hình di động (`375px`) không tràn ngang, vuốt ngang bản đồ mượt và thanh lối vào nhanh bên dưới dễ bấm (`≥ 44px`).
6. Kiểm tra nút **Đặt lại** (xác nhận xóa) hoạt động sạch và lưu lại đúng sau khi tải lại trang.

## Hoàn tác nhanh (Rollback)
```bash
git revert HEAD
git push
```
GitHub Actions sẽ tự động build và triển khai lại phiên bản ổn định liền trước.
