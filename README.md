# Code Combat — Vương Quốc Ma Pháp & Tháp Tân Thủ (`v6.0.0`)

Web Game EdTech luyện lập trình Python cho học sinh lớp 10 (Tin học 10 KNTT, Học kì 2 — Chủ đề 5: Bài 16 → Bài 28) kết hợp Đấu trường **ShortQuest 1v1**, mang giao diện **thuần Fantasy Vương quốc Ma Pháp kiểu Gunny**: từ **Cổng Đăng nhập Vương Quốc** vào **Bản đồ Thành phố 7 địa điểm** (2 Thành trì tĩnh + 5 Cổng Dungeon xanh xoay), đến **Tháp Tân Thủ 13 tầng phiên bản `v6.0.0`** với **Cột Luyện Tập Tân Thủ Fantasy**, **37 Từ khóa Python phân 7 bậc Tier `F → S` mở khóa qua 26 Vật phẩm**, **La bàn giải tuần tự `1 → 2`**, **bộ Web Font tiếng Việt chuẩn** và kiến trúc **`FantasySafeFrame` chống tràn text** trên cả PC lẫn điện thoại màn dọc (`375px`).

## Điểm mới ở phiên bản `v6.0.0` (Cột Luyện Tập Tân Thủ & Chuẩn hóa UI/UX Fantasy)
- **Cột Luyện Tập Tân Thủ Fantasy (`rigs/training_pillar/`, 4 lớp tách khớp):**
  - Thay thế con Boss cơ khí ở toàn bộ **13 tầng Tháp Tân Thủ Chặng 3** bằng **Cột Luyện Tập Tân Thủ** (đế đá khắc cổ ngữ bám sàn cố định `pillar_base`, thân gỗ đai sắt gắn khiên pha lê lắc đàn hồi quanh khớp đáy `pillar_trunk_core` khi trúng phép, đỉnh huy hiệu có cánh rung trễ pha `pillar_crest_top`, vòng cổ ngữ nền `pillar_aura_back`). *(Đấu trường ShortQuest 1v1 vẫn giữ đối thủ Bot đối kháng).*
- **Bản đồ Leo Tháp & Bảng Thông Tin Tầng Tinh Giản (`TowerClimbMapView.tsx`):**
  - Bảng thông tin tầng gắn liền mạch cạnh dưới bản đồ trong khung gỗ–đá viền vàng (`ui_panel_modal_lg.png`), tinh giản còn đúng **Tên màn (`Tầng X · Tên bài`)**, **Số sao (`★`)**, **2 Ô Vật phẩm của tầng** và nút **`VÀO TẦNG`**.
  - Vật phẩm chưa đạt hiển thị bằng **chính ảnh thật ở dạng silhouette bôi đen mờ kèm dấu `?` vàng ở tâm**; khi đã nhặt sáng rõ nguyên bản.
- **Bộ Font Chuẩn Tiếng Việt & Kiến trúc `FantasySafeFrame` Chống Tràn (`index.html`, `src/index.css`, `FantasyUiKit.tsx`):**
  - Nạp đồng bộ 3 Web Fonts tiếng Việt (`Playfair Display`, `Be Vietnam Pro`, `JetBrains Mono`) kèm `font-synthesis: none` khắc phục triệt để lỗi nhảy/lệch dấu tiếng Việt.
  - Tách cứng lớp ảnh khung (`FrameArtLayer`) và lớp nội dung (`SafeContentBox`) theo tỷ lệ viền thực tế cho **Cuộn Trục** (`px-[21%]` trên Mobile `375px` / `px-[19%]` trên PC), **Popover Từ khóa** (`px-7 py-6` né trọn 4 góc kim loại vàng + kẹp biên màn hình `12px`), **Phiến Đá Cổ Ngữ** và **Bảng Chúc Mừng**.
- **3 Asset Button UI Fantasy Mới (`public/assets/fantasy/`):**
  - Huy hiệu Gợi ý **`?`** vẽ tay (`ui_btn_hint_question.png`) thay hình tròn CSS phẳng.
  - Bộ nút **Thanh chuyển 3 chặng** (`1. Phiến đá` | `2. La bàn` | `3. Trụ luyện`) dùng `ui_tab_stage_active.png` (vàng kim loại) & `ui_tab_stage_idle.png` (đá navy viền đồng).
- **Chuẩn hóa Ngôn ngữ Đề bài & La bàn Giải Tuần Tự (`FloorStage1Blocks.tsx`, `FloorStage2DebugMob.tsx`):**
  - Giữ nguyên 100% thuật ngữ **`input`**, **`output`** và mọi từ khóa/hàm Python; Chặng 1 nêu rõ *`Lựa chọn mảnh cổ ngữ phù hợp để chèn vào phiến đá`*; Cuộn trục Chặng 2 bỏ `Dòng 1` / `Ra:` / badge lặp, nêu thẳng việc cần làm gắn với **`Output: ...`**.
  - **Chặng 2 giải tuần tự `La bàn 1 → La bàn 2`** (xong La bàn 1 tự chuyển sang La bàn 2); khi xoay sai báo vòng Đỏ + giải thích lỗi **tự tắt sau 3 giây** (hoặc tắt ngay lập tức khi người chơi xoay sang hướng mới).
- **Hệ thống 37 Từ khóa Python Tier `F → S` Gắn Mở Khóa Vật Phẩm (`glossary.ts`, `GlossaryCodeLine.tsx`):**
  - Toàn bộ 37 từ khóa Python được **in đậm & tô màu theo 7 bậc độ khó `F → S`** (21/21 cặp màu đạt WCAG 2.1 AA `4.74:1`–`10.35:1`).
  - Rê chuột (PC) hoặc chạm (Mobile) vào từ khóa: **đã nhặt vật phẩm liên kết** (hoặc bật Chế độ GV) → mở Popover đủ **Tier + giải thích + ví dụ**; **chưa nhặt** → hiển thị **"Vật phẩm chưa được mở khóa"** kèm silhouette `?` và chỉ dẫn tầng/chặng rơi vật phẩm đó.

## Số liệu kiểm đếm thực tế (`v6.0.0` — đếm trực tiếp từ mã nguồn)
- **Cổng Đăng nhập & Bản đồ Thành phố Fantasy (`src/game/fantasyRegistry.ts`):**
  - **1** Nhân vật mặc định #1 (`cyber-drone-01`), **2** Thành trì tĩnh mở ngay (`Tháp Tân Thủ`, `Đấu trường ShortQuest`), **5** Cổng Dungeon xanh xoay chưa mở, **2** cụm mây trôi parallax.
- **Tháp Tân Thủ `v6.0.0` (`13` tầng · `4` Vùng · Bài 16 → Bài 28):**
  - **13** mốc bản đồ leo tháp, **4** bối cảnh sảnh chơi động (`Làng T1–3`, `Cầu T4–6`, `Cổng Tháp T7–10`, `Lâu Đài T11–13`), tổng tối đa **117 sao** (`3 ★`/chặng × `3` chặng × `13` tầng).
  - **Chặng 1 (Phiến Đá Cổ Ngữ):** **60** khối lệnh (gồm **16** khối bẫy), **60/60** chú thích code đầy đủ.
  - **Chặng 2 (La Bàn 4 Hướng Tuần Tự):** **24** la bàn sửa lỗi (**96** phương án 4 hướng), lỗi tự tắt `3 giây`.
  - **Chặng 3 (Đấu Cột Luyện Tập Tân Thủ):** **13** thử thách (**10** Script, **3** Hàm `def`), **61** phím chèn nhanh, **39** cặp ví dụ `Input → Output`, **34** Sanity Cases.
  - **Hệ thống Tri thức & Vật phẩm:** **37** từ khóa Python phân 7 bậc (`F: 3`, `E: 6`, `D: 5`, `C: 6`, `B: 5`, `A: 9`, `S: 3`) liên kết mở khóa **37/37** với **26** vật phẩm vẽ riêng theo 4 bậc chất liệu (`6` Dân Dã · `6` Rèn Luyện · `8` Tinh Chế · `6` Cống Phẩm Hoàng Gia).
- **Đấu trường ShortQuest (`5` ải):** `sq-01-find-index` → `sq-05-majority`, **15** cặp ví dụ, **10** Sanity Cases.
- **97 Runtime Assets** sạch nền RGBA/WebP trong `public/assets/` (`10.080,7 KB`) gắn cache-bust `?v=20261216a` *(ảnh đối chiếu trong `public/assets/ref/` đã loại khỏi PWA precache & gói `.zip` phát hành)*:
  - `public/assets/fantasy/` (**37**): `34` asset `v5` + **3 nút UI mới** (`ui_btn_hint_question.png`, `ui_tab_stage_active.png`, `ui_tab_stage_idle.png`)
  - `public/assets/fantasy/relics/` (**26**): `relic_16_mob.png` → `relic_28_boss.png`
  - `public/assets/rigs/training_pillar/` (**4**): `pillar_aura_back.png`, `pillar_base.png`, `pillar_trunk_core.png`, `pillar_crest_top.png`
  - `public/assets/rigs/player/` (**6**) · `public/assets/rigs/bot/` (**7**) · `public/assets/ui/` (**10**) · `public/assets/vfx/` (**3**) · `public/assets/bg/` (**2**) · `public/assets/props/` (**2**)
- **Engine, Save & PWA:** Sandboxed Python-3 Runner trong Web Worker (`fallbackSync()` chống treo, trần **2.000 bước**); `localStorage` khóa `codecombat_save_v4` (tương thích ngược `v1`–`v5`); PWA Workbox (`skipWaiting: true`, `clientsClaim: true`, `cleanupOutdatedCaches: true`, `ignoreURLParametersMatching: [/^v$/]`, `globIgnores: ['**/ref/**']`).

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
2. Nếu mở trên trình duyệt từng chơi bản cũ (`v1`–`v5`), bấm tải lại (`F5` / `Ctrl+R`) **1 lần** sau khi Service Worker cập nhật để nạp `v6.0.0` (`?v=20261216a`).
3. Mở DevTools **Console** xác nhận `0` lỗi đỏ; tab **Network** xác nhận toàn bộ **97 file** trong `public/assets/` trả về `200`.
4. Kiểm tra **Bản đồ Leo Tháp**: bảng thông tin tầng nối liền cạnh dưới Map, chỉ hiện **Tên màn** (chữ *`Phạm vi của biến`* sắc nét không lệch dấu) + **Số sao** + **2 Ô Vật phẩm** (vật phẩm chưa nhặt hiện silhouette mờ kèm `?`) + nút `VÀO TẦNG`.
5. Chơi trọn 1 tầng Tháp Tân Thủ ở cả PC & màn dọc **`375px`**:
   - **Chặng 1:** hiển thị nút `?` huy hiệu Fantasy, thanh chuyển 3 chặng Fantasy, câu *`Lựa chọn mảnh cổ ngữ phù hợp để chèn vào phiến đá`* và `Output:`; rê/chạm vào từ khóa màu theo Tier `F → S` xác nhận hiển thị **"Vật phẩm chưa được mở khóa"** khi chưa nhặt và hiện đủ bí kíp sau khi nhặt vật phẩm.
   - **Chặng 2:** cuộn trục ghi rõ việc cần làm + `Output:` không tràn 2 đầu gỗ trên `375px`; bấm sai hiện vòng Đỏ + thông báo lỗi **tự tắt sau 3 giây** (hoặc tắt ngay khi xoay tiếp); giải tuần tự `La bàn 1 → La bàn 2`.
   - **Chặng 3:** đối diện **Cột Luyện Tập Tân Thủ** 4 lớp lắc đàn hồi khi trúng phép (đế đá đứng yên), đánh hạ rơi Bảo Thạch.
6. Quay về Bản đồ Thành phố xác nhận **2 Thành trì tĩnh + 5 Dungeon xanh xoay + Đấu trường ShortQuest (giữ nguyên Bot đối kháng)** nguyên vẹn và nút **Reset** hoạt động chuẩn.

## Hoàn tác nhanh (Rollback)
```bash
git revert HEAD
git push
```
GitHub Actions sẽ tự động build và triển khai lại phiên bản ổn định liền trước.
