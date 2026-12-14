# Code Combat — Vương Quốc Ma Pháp & Tháp Tân Thủ (`v4.0.0`)

Web Game EdTech luyện lập trình Python cho học sinh lớp 10 (Tin học 10 KNTT, Học kì 2 — Chủ đề 5: Bài 16 → Bài 28) kết hợp Đấu trường **ShortQuest 1v1**, mang giao diện **thuần Fantasy Vương quốc Ma Pháp kiểu Gunny**: từ **Cổng Đăng nhập Vương Quốc** vào **Bản đồ Thành phố 7 địa điểm** (2 Thành trì đã mở + 5 Cổng Dungeon xanh xoay sẵn sàng cho giải đấu), đến **Tháp Tân Thủ 13 tầng phiên bản `v4.0.0`** tối giản chữ, học qua thao tác lắp khối — chạm sửa lỗi — thu thập 26 Cổ Ngữ RPG và rê chuột tra cứu từ khóa tức thì.

## Điểm mới ở phiên bản `v4.0.0` (Tái thiết kế toàn diện Tháp Tân Thủ)
- **Bản đồ Leo Tháp 13 Tầng tương tác (`tower_climb_map_bg.webp`):** 13 mốc bệ đá dọc đường núi qua 4 vùng Fantasy tươi sáng, nhân vật di chuyển mượt (GPU `transform`) giữa các tầng chọn, hiển thị sao từng tầng (`0–9 ★`, tối đa `117 ★`), nút mở **Túi Đồ Cổ Ngữ (`0–26`)**, **Chế độ GV** mở khóa nhanh và **Reset** xác nhận 2 bước.
- **Tối giản chữ — Chơi để hiểu qua 3 Chặng/Tầng (không còn hộp thoại dài chữ):**
  - **Chặng 1 — Lắp Khối Phép Thuật (0 sát thương):** Chọn lắp khối lệnh Python có tự động thụt lề (`60` khối trên 13 tầng, gồm `16` khối bẫy), bảng theo dõi trực tiếp 4 ô (`Biến | Đầu ra | Trạng thái | Bước`), chạy **Từng bước** và nút **`NGẮT KHẨN CẤP`** khi gặp vòng lặp vô hạn ở Tầng 6.
  - **Chặng 2 — Chạm Sửa Dòng Lỗi Hạ Quái (triệt lỗi treo màn Quái):** Quái (`60 HP`) làm hỏng `1–3` dòng code đỏ (`24` dòng lỗi trên 13 tầng); chạm dòng đỏ chọn bản sửa trong `3` phương án để bắn phép, lỗi lần đầu kích hoạt **Khiên Pha Lê** (0 sát thương), hạ Quái rơi **Cổ Ngữ** trực tiếp xuống sàn đấu.
  - **Chặng 3 — Tự Code có Phím Nhanh & Đấu Boss:** Giữ trọn lõi đua **Operation Steps** & luật chấm **3 tầng** công bằng trên nền Đại Sảnh Tháp (`tower_chamber_bg.webp`), bổ sung thanh **`PHÍM NHANH`** (`61` phím chèn nhanh trên 13 tầng) và rơi **Bảo Thạch** xuống sàn đấu khi hạ Boss.
- **Thuật ngữ qua Popup & Rơi/Nhặt 26 Cổ Ngữ RPG trên sàn:**
  - **Glossary Popup (`37` mục Python 10):** Rê chuột hoặc focus vào từ khóa Python (`print`, `int`, `if`, `for`, `while`, `def`, `return`, `global`...) để xem nhanh giải thích 1–2 dòng + ví dụ.
  - **Rơi vật phẩm rải rác trên sàn đá (`FloorLootLayer`):** Hạ Quái/Boss làm vật phẩm rơi rải rác trên sàn; bấm để thu ngay vào **Túi Đồ Cổ Ngữ**, hoặc sau **`10 giây`** không chạm vật phẩm sẽ **nhấp nháy `5` lần** rồi tự bay vào Túi (rời màn sớm vẫn tự lưu).
- **Dẫn tay tương tác trực tiếp ở Tầng 1 (`GuidedPointerOverlay`):** Khung vàng nhấp nháy + mũi tên bám sát nút thật (vẫn bấm được, có nút `Bỏ qua`) thay cho modal hướng dẫn 3 trang.
- **Bảo toàn 100% `v3.0.0` & Lưu trữ `codecombat_save_v4`:** Giữ nguyên Cổng Đăng nhập, Bản đồ Thành phố 7 điểm (2 tháp tĩnh không aura + 5 dungeon xanh xoay), ShortQuest Arena 5 ải, Khiên vàng–pha lê & Nhân vật mặc định #1; tự động di trú an toàn từ `v3`/`v2`/`v1`.

## Số liệu kiểm đếm thực tế (`v4.0.0` — đếm trực tiếp từ mã nguồn)
- **Cổng Đăng nhập & Bản đồ Thành phố Fantasy (`src/game/fantasyRegistry.ts`):**
  - **1** Nhân vật mặc định #1 (`cyber-drone-01`), **2** Thành trì tĩnh mở ngay (`Tháp Tân Thủ`, `Đấu trường ShortQuest`), **5** Cổng Dungeon xanh xoay chưa mở, **2** cụm mây trôi parallax.
- **Tháp Tân Thủ `v4.0.0` (`13` tầng · `4` Vùng · Bài 16 → Bài 28):**
  - **13** mốc bản đồ leo tháp (`TOWER_MAP_WAYPOINTS`), tổng tối đa **117 sao** (`3 ★`/chặng × `3` chặng × `13` tầng).
  - **Chặng 1 (Lắp Khối):** **60** khối lệnh (gồm **16** khối bẫy cú pháp/logic), chạy thực bằng Python-3 Sandbox.
  - **Chặng 2 (Sửa Lỗi Hạ Quái):** **24** dòng lỗi đỏ (`3` phương án chọn sửa mỗi dòng), `100%` xác minh bản lỗi fail & bản sửa pass trên cả 13 tầng.
  - **Chặng 3 (Đấu Boss):** **13** Boss (**10** tầng chế độ Script, **3** tầng chế độ Hàm `def`), **61** phím chèn nhanh, **39** cặp ví dụ `Input → Output`, **34** Sanity Cases + bộ sinh Test ngẫu nhiên có hạt giống.
  - **Học khái niệm không tường chữ:** **37** mục từ điển Glossary Popup (`src/data/tower/glossary.ts`) + **26** Cổ Ngữ & Bảo Thạch RPG sưu tầm (`src/data/tower/relics.ts`, `2` vật phẩm/tầng).
- **Đấu trường ShortQuest (`5` ải):** `sq-01-find-index` → `sq-05-majority`, **15** cặp ví dụ, **10** Sanity Cases + bộ sinh Test ngẫu nhiên 4 nhóm (`BEST` / `AVG` / `WORST` / `SKEWED`).
- **45 Runtime Assets** sạch nền RGBA/WebP trong `public/assets/` gắn cache-bust `?v=20261214d` *(+20 ảnh đối chiếu gốc trong `public/assets/ref/` đã loại khỏi PWA precache)*:
  - `public/assets/fantasy/` (**15**): `building_novice_tower.png`, `building_shortquest_citadel.png`, `city_map_bg.webp`, `icon_star_empty.png`, `icon_star_filled.png`, `login_portal_bg.webp`, `prop_floating_cloud.png`, `relic_crown_sigil.png`, `relic_crystal_gear.png`, `relic_prism_chest.png`, `relic_rune_scroll.png`, `tower_chamber_bg.webp`, `tower_climb_map_bg.webp`, `vfx_dungeon_portal_blue.png`, `vfx_portal_glow.png`
  - `public/assets/vfx/` (**3**): `vfx_bot_bolt.png`, `vfx_hero_shield.png`, `vfx_player_bolt.png`
  - `public/assets/bg/` (**2**): `arena_strip_bg.webp`, `tower_map_bg.webp`
  - `public/assets/props/` (**2**): `output_gate_base.png`, `output_gate_core.png`
  - `public/assets/rigs/player/` (**6**): `aura_ring_back.png`, `body_core.png`, `collar_ring_front.png`, `visor_head.png`, `wing_fin_far.png`, `wing_fin_near.png`
  - `public/assets/rigs/bot/` (**7**): `aura_ring_back.png`, `body_core.png`, `boss_crown_fx.png`, `collar_guard_front.png`, `optic_head.png`, `shield_fin_far.png`, `shield_fin_near.png`
  - `public/assets/ui/` (**10**): `icon_boss.png`, `icon_combo.png`, `icon_dice.png`, `icon_hint.png`, `icon_hp.png`, `icon_lab.png`, `icon_quiz.png`, `icon_shield.png`, `icon_tower.png`, `icon_trophy.png`
- **Engine, Save & PWA:** Sandboxed Python-3 Runner trong Web Worker có tự động `fallbackSync()` chống treo (trần **2.000 bước**); `localStorage` khóa `codecombat_save_v4` (tự di trú từ `v3`, `v2`, `v1`); PWA Workbox (`skipWaiting: true`, `clientsClaim: true`, `cleanupOutdatedCaches: true`, `ignoreURLParametersMatching: [/^v$/]`, `globIgnores: ['**/ref/**']`); `17/17` cặp màu Tháp `v4.0.0` đạt **WCAG 2.1 AA+** (`5.94:1`–`16.30:1`).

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
2. Nếu mở trên trình duyệt từng chơi bản cũ (`v1`/`v2`/`v3`), bấm tải lại (`F5` / `Ctrl+R`) 1 lần sau khi Service Worker cập nhật để nạp bản `v4.0.0`.
3. Mở DevTools **Console** xác nhận `0` lỗi đỏ; tab **Network** xác nhận toàn bộ **45 file** trong `public/assets/` trả về `200` (không lỗi 404).
4. Vào **Tháp Tân Thủ Tầng 1**: chơi trọn 3 chặng (**Lắp khối** + rê chuột Glossary → **Chạm sửa dòng đỏ hạ Quái** + nhặt Cổ Ngữ rơi dưới sàn hoặc chờ `10s` nhấp nháy `5` lần tự bay vào Túi → **Đấu Boss** với thanh Phím nhanh + nhặt Bảo Thạch), mở **Túi Đồ Cổ Ngữ** đọc bí kíp.
5. Kiểm tra màn hình di động (`375px`) không tràn ngang, vuốt ngang bản đồ Thành phố & bản đồ Leo Tháp mượt, nút bấm dễ chạm (`≥ 44px`).
6. Kiểm tra nút **Reset** (xác nhận 2 bước), quay lại Thành phố xác nhận **2 Thành trì tĩnh + 5 Dungeon xanh xoay + ShortQuest Arena** nguyên vẹn và lưu đúng tiến trình khi tải lại trang.

## Hoàn tác nhanh (Rollback)
```bash
git revert HEAD
git push
```
GitHub Actions sẽ tự động build và triển khai lại phiên bản ổn định liền trước.
