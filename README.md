# Code Combat — ShortQuest (`v1.0.0`)

Đấu trường lập trình 1v1 tối giản: đua tốc độ thuật toán Python với Bot AI 5 cấp độ trên **Test Case ngẫu nhiên**, tính thắng thua công bằng bằng **Số bước thực thi logic (Operation Steps)** và luật chấm **3 tầng** bảo vệ tâm lý người học.

## Số liệu kiểm đếm thực tế (`v1.0.0`)
- **5 ải ShortQuest** (`sq-01-find-index` → `sq-05-majority` Boss AI), **15 cặp ví dụ** `Input → Output` (3 cặp/ải, không văn bản đề bài dài), **10 Sanity Cases** chống hard-code + bộ sinh Test ngẫu nhiên 4 nhóm (`BEST` / `AVG` / `WORST` / `SKEWED`).
- **23 Runtime Assets** sạch nền RGBA/WebP trong `public/assets/` gắn cache-bust `?v=20261214a`:
  - `public/assets/bg/` (1): `arena_strip_bg.webp`
  - `public/assets/props/` (2): `output_gate_base.png`, `output_gate_core.png`
  - `public/assets/rigs/player/` (6): `aura_ring_back.png`, `wing_fin_far.png`, `body_core.png`, `wing_fin_near.png`, `collar_ring_front.png`, `visor_head.png`
  - `public/assets/rigs/bot/` (7): `aura_ring_back.png`, `shield_fin_far.png`, `body_core.png`, `shield_fin_near.png`, `collar_guard_front.png`, `optic_head.png`, `boss_crown_fx.png`
  - `public/assets/vfx/` (2): `vfx_player_bolt.png`, `vfx_bot_bolt.png`
  - `public/assets/ui/` (5): `icon_dice.png`, `icon_shield.png`, `icon_combo.png`, `icon_hint.png`, `icon_hp.png`
- **Engine & PWA:** Sandboxed Python-3 Runner chạy trong Web Worker (trần **2.000 bước** chống lặp vô hạn), lưu tiến trình `localStorage` khóa `codecombat_shortquest_save_v1` kèm `resetSaveData()`, PWA Workbox (`skipWaiting`, `clientsClaim`, `cleanupOutdatedCaches`, `ignoreURLParametersMatching: [/^v$/]`).
- **Hỗ trợ tiếp cận & 60 FPS:** Đạt chuẩn tương phản WCAG 2.1 AA+ (`≥ 5.22:1`), `prefers-reduced-motion` (L05), `IDLE_RESET_TRANSFORM` (L04), thanh HP/Timer dùng GPU `scaleX` không reflow.

## Chạy thử trên máy (Local Development)

> **Lưu ý:** Không mở trực tiếp `dist/index.html` bằng giao thức `file://` vì Web Worker và ES Modules yêu cầu máy chủ HTTP.

```bash
npm install
npm run dev
```

## Build & Local Preview theo đường dẫn GitHub Pages (`VITE_BASE_PATH`)

### Trên Windows PowerShell
```powershell
$env:VITE_BASE_PATH="/TEN-REPO/"
npm run build
npm run preview
```

### Trên Git Bash (Windows)
> **Cảnh báo bắt buộc:** Phải thêm tiền tố `MSYS_NO_PATHCONV=1` để Git Bash không tự biến `/TEN-REPO/` thành đường dẫn ổ đĩa Windows (`C:/Program Files/Git/...`).

```bash
MSYS_NO_PATHCONV=1 VITE_BASE_PATH="/TEN-REPO/" npm run build
npm run preview
```

## Triển khai lên GitHub Pages
1. Giải nén gói `.zip` và đẩy mã nguồn lên nhánh `main` (nếu cập nhật ảnh cùng tên trên repo cũ, xóa/ghi đè sạch thư mục `public/assets/` trước khi push).
2. Vào **Settings → Pages → Build and deployment → Source**, chọn **`GitHub Actions`** **TRƯỚC** khi workflow chạy. *(Nếu gặp 404 do để `Deploy from a branch`, đổi sang `GitHub Actions` rồi vào tab **Actions** bấm **Re-run all jobs**).*
3. Workflow [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml) dùng Node 22 và tự động nhận tên repo làm `VITE_BASE_PATH`.

## Hoàn tác nhanh (Rollback)
```bash
git revert HEAD
git push
```
GitHub Actions sẽ tự động build và triển khai lại phiên bản ổn định liền trước.
