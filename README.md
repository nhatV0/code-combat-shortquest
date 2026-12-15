# Code Combat — Vương Quốc Ma Pháp & Tháp Tân Thủ (`v5.0.0`)

Web Game EdTech luyện lập trình Python cho học sinh lớp 10 (Tin học 10 KNTT, Học kì 2 — Chủ đề 5: Bài 16 → Bài 28) kết hợp Đấu trường **ShortQuest 1v1**, mang giao diện **thuần Fantasy Vương quốc Ma Pháp kiểu Gunny**: từ **Cổng Đăng nhập Vương Quốc** vào **Bản đồ Thành phố 7 địa điểm** (2 Thành trì đã mở + 5 Cổng Dungeon xanh xoay sẵn sàng cho giải đấu), đến **Tháp Tân Thủ 13 tầng phiên bản `v5.0.0`** — đồng bộ 100% Fantasy từ sảnh chơi theo 4 vùng địa lý, giải đố Phiến Đá Cổ Ngữ, xoay La Bàn 4 Hướng 3 lớp, Đấu Boss Grimoire đến Màn hình Chúc Mừng thắp sáng sao & bộ **26 vật phẩm vẽ riêng nâng cấp chất liệu theo từng vùng**.

## Điểm mới ở phiên bản `v5.0.0` (Tháp Tân Thủ Thuần Fantasy & Mobile Portrait)
- **Xóa bố cục chia đôi — Chuyển đổi 4 Sảnh Chơi Động theo Tầng:**
  - Bỏ hoàn toàn dải chiến đấu mỏng ở Chặng 1 & Chặng 2 để tập trung trọn màn hình vào cơ chế giải đố (toàn bộ trận đấu nhân vật/Boss tập trung trọn vẹn tại Chặng 3).
  - Bối cảnh sảnh tự đổi theo hành trình leo tháp: **Vùng 1 — Làng** (`zone1_village_bg.webp`, Tầng 1–3) → **Vùng 2 — Cầu Đá** (`zone2_bridge_bg.webp`, Tầng 4–6) → **Vùng 3 — Cổng Tháp** (`zone3_gate_bg.webp`, Tầng 7–10) → **Vùng 4 — Lâu Đài** (`tower_chamber_bg.webp`, Tầng 11–13).
- **Gameplay cốt truyện mới cho cả 3 Chặng & Tối ưu Điện thoại màn dọc (`375px`):**
  - **Chặng 1 — Giải Đố Phiến Đá Cổ Ngữ (`FloorStage1Blocks.tsx`):** Lắp các khối cổ ngữ (`prop_rune_block_tile.png`) vào khung Phiến Đá (`prop_rune_tablet_frame.png`); **60/60** khối có chú thích code đầy đủ hiển thị qua popup khi rê chuột (PC) hoặc chạm nút `?` (Mobile). Kiểm tra bằng **hoạt ảnh quét phát sáng chậm**: đúng → qua màn; sai → **báo đỏ & rơi phiến đá xuống**.
  - **Chặng 2 — Xoay La Bàn 4 Hướng 3 Lớp (`FloorStage2DebugMob.tsx`):** Đọc đề bài trên **Cuộn Trục da dê** (`prop_quest_scroll.png`, đệm an toàn chống tràn chữ), xoay **Bánh Răng** (`prop_compass_gear.png`) và **Kim Sapphire tách lớp trên cùng** (`prop_compass_needle.png`) qua 4 hướng Bắc/Đông/Nam/Tây để phương án góc đang chỉ phát sáng. Bấm **Chấp Thuận**: đúng → vòng ngoài đổi **Xanh Ngọc–Vàng phát sáng** (`prop_compass_ring_green.png`) và rơi Cổ Ngữ xuống sàn; sai → vòng ngoài đổi **Đỏ Ruby–Vàng phát sáng** (`prop_compass_ring_red.png`) yêu cầu xoay lại.
  - **Chặng 3 — Đấu Boss Grimoire Fantasy (`FloorBossDuel.tsx`):** Sân đấu nhân vật/Boss dùng nền 4 vùng động có lớp dịu nắng giữ nét thanh HP & tia phép, kết hợp khung trình soạn thảo **Sách Phép Grimoire Fantasy**, thanh **Phím Nhanh** (`ui_box_pill_sm.png`) và bảng kết quả **Sách Phép** đồng bộ 100% Fantasy.
- **Bộ UI Kit & Ô Thông Tin Fantasy Tái Sử Dụng (`FantasyUiKit.tsx`):** Thay thế toàn bộ nút/khung CSS phẳng bằng 8 khung vẽ tay (`ui_btn_gold`, `ui_btn_wood`, `ui_hud_plaque`, `ui_victory_banner`, `ui_box_pill_sm`, `ui_box_wide_bar`, `ui_panel_square_card`, `ui_panel_modal_lg`), đảm bảo chạm dễ trên di động (`≥ 44px`).
- **Màn Hình Chúc Mừng Thắp Sáng Sao & 26 Vật Phẩm Nâng Cấp Theo Vùng (`StageVictoryModal.tsx`):**
  - Cuối mỗi chặng hiện bảng chúc mừng viền vàng, **thắp sáng lần lượt 1 → 2 → 3 ngôi sao**, thống kê vật phẩm nhận được và nút **Qua phần tiếp theo**.
  - **26/26 vật phẩm vẽ biểu tượng riêng** (`public/assets/fantasy/relics/relic_16_mob.png` → `relic_28_boss.png`) phân bậc chất liệu từ **Dân Dã** (Làng: gỗ/đồng mộc) → **Rèn Luyện** (Cầu: đồng rèn/hổ phách) → **Tinh Chế** (Cổng Tháp: bạc/ngọc lục bảo) → **Cống Phẩm Hoàng Gia** (Lâu Đài: vàng 24K/thạch anh tím). Vật phẩm rơi dưới sàn **ẩn hộp chữ nhãn** để giữ cảnh sạch (bấm nhặt ngay hoặc sau `10s` nhấp nháy `5` lần tự bay về Túi Đồ góc trên phải).
- **Bảo toàn 100% `v3.0.0` & `v4.0.0`:** Giữ nguyên Cổng Đăng nhập, Bản đồ Thành phố 7 điểm (2 thành trì tĩnh + 5 dungeon xanh xoay), ShortQuest Arena 5 ải, Khiên vàng–pha lê, Nhân vật mặc định #1, Glossary Popup 37 mục và lưu trữ `codecombat_save_v4`.

## Số liệu kiểm đếm thực tế (`v5.0.0` — đếm trực tiếp từ mã nguồn)
- **Cổng Đăng nhập & Bản đồ Thành phố Fantasy (`src/game/fantasyRegistry.ts`):**
  - **1** Nhân vật mặc định #1 (`cyber-drone-01`), **2** Thành trì tĩnh mở ngay (`Tháp Tân Thủ`, `Đấu trường ShortQuest`), **5** Cổng Dungeon xanh xoay chưa mở, **2** cụm mây trôi parallax.
- **Tháp Tân Thủ `v5.0.0` (`13` tầng · `4` Vùng · Bài 16 → Bài 28):**
  - **13** mốc bản đồ leo tháp (`TOWER_MAP_WAYPOINTS`), **4** bối cảnh sảnh chơi động (`zone1VillageBg`, `zone2BridgeBg`, `zone3GateBg`, `towerChamberBg`), tổng tối đa **117 sao** (`3 ★`/chặng × `3` chặng × `13` tầng).
  - **Chặng 1 (Phiến Đá Cổ Ngữ):** **60** khối lệnh (gồm **16** khối bẫy cú pháp/logic), **60/60** chú thích code đầy đủ trong `STAGE1_BLOCK_NOTES`, chạy thực bằng Python-3 Sandbox.
  - **Chặng 2 (La Bàn 4 Hướng 3 Lớp):** **24** la bàn sửa lỗi (`4` phương án/la bàn = **96** hướng xoay), `100%` xác minh trạng thái ban đầu sai & hướng đúng vượt kiểm thử trên cả 13 tầng.
  - **Chặng 3 (Đấu Boss Grimoire):** **13** Boss (**10** tầng chế độ Script, **3** tầng chế độ Hàm `def`), **61** phím chèn nhanh, **39** cặp ví dụ `Input → Output`, **34** Sanity Cases + bộ sinh Test ngẫu nhiên có hạt giống.
  - **Học khái niệm không tường chữ:** **37** mục từ điển Glossary Popup (`src/data/tower/glossary.ts`) + **26** Cổ Ngữ & Bảo Thạch RPG với **26/26** biểu tượng vẽ riêng (`6` Dân Dã · `6` Rèn Luyện · `8` Tinh Chế · `6` Cống Phẩm Hoàng Gia).
- **Đấu trường ShortQuest (`5` ải):** `sq-01-find-index` → `sq-05-majority`, **15** cặp ví dụ, **10** Sanity Cases + bộ sinh Test ngẫu nhiên 4 nhóm (`BEST` / `AVG` / `WORST` / `SKEWED`).
- **90 Runtime Assets** sạch nền RGBA/WebP trong `public/assets/` (`9.309,0 KB`) gắn cache-bust `?v=20261215a` *(+30 ảnh đối chiếu gốc trong `public/assets/ref/` đã loại khỏi PWA precache & gói `.zip` phát hành)*:
  - `public/assets/fantasy/` (**34**): `building_novice_tower.png`, `building_shortquest_citadel.png`, `city_map_bg.webp`, `icon_star_empty.png`, `icon_star_filled.png`, `login_portal_bg.webp`, `prop_compass_gear.png`, `prop_compass_needle.png`, `prop_compass_ring.png`, `prop_compass_ring_green.png`, `prop_compass_ring_red.png`, `prop_floating_cloud.png`, `prop_quest_scroll.png`, `prop_rune_block_tile.png`, `prop_rune_tablet_frame.png`, `relic_crown_sigil.png`, `relic_crystal_gear.png`, `relic_prism_chest.png`, `relic_rune_scroll.png`, `tower_chamber_bg.webp`, `tower_climb_map_bg.webp`, `ui_box_pill_sm.png`, `ui_box_wide_bar.png`, `ui_btn_gold.png`, `ui_btn_wood.png`, `ui_hud_plaque.png`, `ui_panel_modal_lg.png`, `ui_panel_square_card.png`, `ui_victory_banner.png`, `vfx_dungeon_portal_blue.png`, `vfx_portal_glow.png`, `zone1_village_bg.webp`, `zone2_bridge_bg.webp`, `zone3_gate_bg.webp`
  - `public/assets/fantasy/relics/` (**26**): `relic_16_mob.png`, `relic_16_boss.png` → `relic_28_mob.png`, `relic_28_boss.png` (26 biểu tượng vẽ riêng theo 4 bậc chất liệu)
  - `public/assets/vfx/` (**3**): `vfx_bot_bolt.png`, `vfx_hero_shield.png`, `vfx_player_bolt.png`
  - `public/assets/bg/` (**2**): `arena_strip_bg.webp`, `tower_map_bg.webp`
  - `public/assets/props/` (**2**): `output_gate_base.png`, `output_gate_core.png`
  - `public/assets/rigs/player/` (**6**): `aura_ring_back.png`, `body_core.png`, `collar_ring_front.png`, `visor_head.png`, `wing_fin_far.png`, `wing_fin_near.png`
  - `public/assets/rigs/bot/` (**7**): `aura_ring_back.png`, `body_core.png`, `boss_crown_fx.png`, `collar_guard_front.png`, `optic_head.png`, `shield_fin_far.png`, `shield_fin_near.png`
  - `public/assets/ui/` (**10**): `icon_boss.png`, `icon_combo.png`, `icon_dice.png`, `icon_hint.png`, `icon_hp.png`, `icon_lab.png`, `icon_quiz.png`, `icon_shield.png`, `icon_tower.png`, `icon_trophy.png`
- **Engine, Save & PWA:** Sandboxed Python-3 Runner trong Web Worker có tự động `fallbackSync()` chống treo (trần **2.000 bước**); `localStorage` khóa `codecombat_save_v4` (tự di trú từ `v3`, `v2`, `v1`); PWA Workbox (`skipWaiting: true`, `clientsClaim: true`, `cleanupOutdatedCaches: true`, `ignoreURLParametersMatching: [/^v$/]`, `globIgnores: ['**/ref/**']`).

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
2. Nếu mở trên trình duyệt từng chơi bản cũ (`v1`–`v4`), bấm tải lại (`F5` / `Ctrl+R`) 1 lần sau khi Service Worker cập nhật để nạp bản `v5.0.0` (`?v=20261215a`).
3. Mở DevTools **Console** xác nhận `0` lỗi đỏ; tab **Network** xác nhận toàn bộ **90 file** trong `public/assets/` trả về `200` (không lỗi 404).
4. Vào **Tháp Tân Thủ Tầng 1 (Vùng Làng)**: chơi trọn 3 chặng — **Chặng 1 Phiến Đá Cổ Ngữ** (rê/chạm xem chú thích code, kiểm tra quét sáng & bảng Chúc Mừng thắp 3 sao) → **Chặng 2 La Bàn 4 Hướng** (xoay kim Sapphire nằm trên cùng, thử sai báo vòng Đỏ / đúng báo vòng Xanh Ngọc, nhặt vật phẩm ẩn nhãn chữ bay về Túi Đồ góc trên phải) → **Chặng 3 Đấu Boss Grimoire** (gõ code bằng Phím Nhanh, kiểm tra sảnh nền động và nhặt Bảo Thạch).
5. Kiểm tra màn hình điện thoại màn dọc (`375px`): cuộn trục Chặng 2 không tràn chữ, 4 hướng la bàn hiển thị gọn không cắt ngang, toàn bộ nút bấm dễ chạm (`≥ 44px`).
6. Mở **Túi Đồ Cổ Ngữ** xác nhận vật phẩm hiển thị đúng ảnh riêng theo bậc vùng (Làng/Cầu/Cổng Tháp/Lâu Đài), kiểm tra **Chế độ GV** chuyển nhanh qua 4 vùng sảnh nền khác nhau, kiểm tra nút **Reset** và quay lại Bản đồ Thành phố xác nhận **2 Thành trì tĩnh + 5 Dungeon xanh xoay + ShortQuest Arena** nguyên vẹn.

## Hoàn tác nhanh (Rollback)
```bash
git revert HEAD
git push
```
GitHub Actions sẽ tự động build và triển khai lại phiên bản ổn định liền trước.
