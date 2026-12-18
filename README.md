# Code Combat — Vương Quốc Ma Pháp (`v8.0.0`)

Web Game EdTech luyện lập trình Python 3 cho học sinh lớp 10 (Tin học 10 KNTT, Bài 16 → Bài 28) kết hợp Đấu trường **ShortQuest 1v1**, hoàn thiện **100% thuần Fantasy Vương quốc Ma Pháp** trên kiến trúc 5 lớp chuẩn (`src/engine/`, `src/render/`, `src/data/`, `src/audio/`, `src/ui/`) kèm bộ kiểm thử tự động **Vitest** và **PWA Offline**.

## Điểm mới ở phiên bản `v8.0.0` — Học Viện Cỗ Xe Ma Thuật (lập trình Robot)
- Chế độ mới vào từ cổng **Học Viện Cỗ Xe** trên bản đồ Thành phố (và nút **Robot** ở thanh dock mobile).
- **Cỗ xe ngựa của Pháp Sư là robot**; cảm biến được hình tượng hóa: Mắt Pha Lê (khoảng cách), Chuông Báo Quái, Đá Dò Rune (dò line), Bản Đồ Cổ + La Bàn (mê cung), Dây Cương Phép Thuật (PID).
- **6 chương · 21 màn** đếm từ `src/data/robot/robotLevels.ts`: Lệnh tuần tự (4) → Vòng lặp & hàm (4) → Cảm biến & rẽ nhánh (4) → Dò Đường Rune (2) → Giải mê cung bám tường / BFS-Flood fill (3) → Phòng thí nghiệm PID: P, PD, PID, PID dò line (4).
- Màn nhiều **bản đồ biến thể** chống code cứng; chấm 3 sao; phát lại từng bước 1×/2×/4×; đồ thị sai số và lực cho PID.
- Engine thuần TS chạy trong Web Worker (`src/engine/robot/`), `70` test Vitest mới (tổng `84`) kiểm lời giải mẫu trên mọi biến thể.
- `17` ảnh runtime mới trong `public/assets/robot/` tạo bằng Gemini Nano Banana 3, tách nền/cắt bằng `scripts/process-robot-assets.py` từ ảnh gốc `design/source/robot/`.
- Kế hoạch chi tiết: [`docs/ROBOT_SPEC.md`](docs/ROBOT_SPEC.md).

## Cũng trong `v8.0.0` — Đấu trường Code theo cấp độ
- **1 Robot + ngân hàng 18 đề** (`src/data/shortquests.ts`, 6 đề × 3 cấp Tân thủ / Trung cấp / Thử thách), mỗi đề có lời giải chuẩn lớp 10 (không cần `set`/`dict`), code Robot và gợi ý 3 tầng. Trận 3–5 hiệp, bốc đề ngẫu nhiên không lặp.
- **Đoán thuật toán từ ví dụ:** 3 thẻ `input → output`; cấp 2–3 ẩn mô tả (mở sau 2 lần sai, đổi lại mất thưởng).
- **Luật chấm mới "đúng trước, nhanh sau"** (`src/engine/validator.ts`): sửa lỗi code O(n²) đúng bị "Quá tải", tie-break ưu tiên người chơi, Khiên không còn đỡ code mẫu/lỗi cú pháp, gần đúng ±1 chỉ cho đề chỉ số/số đếm, bộ sinh đề trộn đều.
- **Gợi ý theo lỗi** (tô đỏ dòng lỗi + 1 câu ngắn) và chỗ cắm AI dẫn đường (chưa gọi API).
- **Số liệu cho giáo viên:** log mỗi lượt nộp, nút ⬇ **Xuất CSV** (UTF-8 BOM, mở thẳng bằng Excel), ô nhập mã học sinh. Bảng vàng tách theo cấp, gợi ý lên/xuống cấp sau 3 trận liền.
- Chi tiết luật và kế hoạch PvP v9: xem `GAME_SPEC.md` mục 5b.

## Phiên bản `v7.0.0` (Tái cấu trúc Thuần Fantasy & Chặng 3 1-Shot)
- **Chặng 3 Tháp Tân Thủ — Luật 1-Shot Dứt Điểm (`src/engine/combatRules.ts`):**
  - Đạt `TIER1_WIN` (đúng Output + đủ Sanity + số bước `<=` mục tiêu) **kết liễu 100% HP ngay trong 1 hiệp**, loại bỏ hoàn toàn việc phải bấm lặp lại cùng 1 đoạn code 2–3 hiệp.
  - `TIER2_VALID_SLOW` gây `50%` sát thương Trụ/Boss + `-15 HP` & mở gợi ý tối ưu ngay; `TIER3_NEAR_MISS` kích hoạt Khiên Pha Lê (`1` lần/hiệp).
  - Tầng `1–12` đấu **Cột Luyện Tập Fantasy** (4 lớp tách khớp); **Tầng 13** đấu **Boss Hoàng Gia T13** (3 lớp có Vương Miện & Hào Quang Boss).
- **100% Thuần Fantasy (đã loại bỏ hoàn toàn tài nguyên Cyber cũ):**
  - **Hero #1 Pháp Sư Cổ Ngữ** (`rigs/hero_mage/` — sprite RGBA sạch nền + avatar HUD tròn) thay thế Cyber Drone, vẫn tự động ánh xạ ngược hồ sơ cũ `cyber-drone-01` không mất tiến trình.
  - **Đấu trường ShortQuest Fantasy** (`shortquest_arena_bg.webp` Colosseum ngập nắng + **Pháp Sư Đối Thủ** `rigs/shortquest_rival/` + giao diện khung vàng Royal Plaque đồng bộ).
  - `ArenaCanvas` tích hợp **Overscan `1.10x` + Micro-Parallax**, bụi sáng ma pháp nền động siêu nhẹ (`24` hạt PC / `12` hạt Mobile, tự tắt theo `prefers-reduced-motion`) và bảng chỉnh khớp `?debug=rig`.
- **Kiến trúc 5 lớp sạch, Web Worker toàn diện & Vitest:**
  - Chạy Python qua Web Worker cho cả **Chặng 1, Chặng 2, Chặng 3 và ShortQuest** (`RUN_SCRIPT`, `DUEL_TOWER_BOSS`, `DUEL_SHORTQUEST`).
  - Xóa sạch `6` component chết, `~70 KB` dữ liệu lab/quiz thừa và `35` file ảnh thừa/Cyber cũ (còn đúng **`84` Runtime Assets** khớp `1:1` với `src/render/assetManifest.ts`).
  - `FantasySoundManager` (`src/audio/soundFx.ts`) có cooldown chống chồng tiếng (`50–80ms`) và tự tạm dừng âm thanh khi chuyển tab (`visibilitychange`).
  - Bộ unit test **Vitest** (`src/engine/engine.test.ts` — `14` test phủ `pythonRunner`, `combatRules`, `validator`, `13/13` tầng Tháp, `5/5` ải ShortQuest và tương thích `codecombat_save_v4`).

## Chạy thử & Kiểm thử trên máy (Local Development)
> **Lưu ý trên Windows PowerShell:** Nếu gặp lỗi `npm.ps1 cannot be loaded`, hãy dùng `npm.cmd` thay cho `npm`.

```powershell
npm.cmd install
npm.cmd run dev
```

Chạy kiểm tra kiểu, unit test và build:
```powershell
npm.cmd run typecheck
npm.cmd test
npm.cmd run build
```

## Build & Local Preview theo đường dẫn GitHub Pages (`VITE_BASE_PATH`)
- **Windows PowerShell:**
  ```powershell
  $env:VITE_BASE_PATH="/code-combat-shortquest/"
  npm.cmd run build
  npm.cmd run preview
  ```
- **Git Bash (Windows — bắt buộc thêm `MSYS_NO_PATHCONV=1`):**
  ```bash
  MSYS_NO_PATHCONV=1 VITE_BASE_PATH="/code-combat-shortquest/" npm run build
  npm run preview
  ```

## Triển khai lên GitHub Pages (CI/CD 2 Job)
1. Vào **Settings → Pages → Build and deployment → Source**, chọn **`GitHub Actions`** trước khi đẩy code.
2. Đẩy mã nguồn lên nhánh `main`: workflow [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml) tự chạy job `check` (`typecheck` → `test` → `build`) trên Node 22 rồi tự động triển khai job `deploy` lên GitHub Pages.

## Smoke Test 5 điểm sau khi xuất bản
1. Mở link GitHub Pages bằng cửa sổ ẩn danh, kiểm tra Console `0` lỗi đỏ và Network `200` cho toàn bộ ảnh.
2. Đăng nhập vào Thành phố: xác nhận avatar **Pháp Sư Cổ Ngữ**, 2 thành trì mở + 5 cổng Dungeon xoay.
3. Chơi 1 tầng Tháp Tân Thủ (Chặng 1 ghép khối → Chặng 2 xoay la bàn → Chặng 3 code đúng thắng dứt điểm **1 hiệp** rơi Bảo Thạch) và kiểm tra Tầng 13 đấu **Boss Hoàng Gia**.
4. Mở **Đấu trường**: chọn 1 trong 3 thẻ cấp, giải 1 hiệp (nút `▶ Chạy`), thử 1 lỗi cú pháp để thấy dòng tô đỏ, rồi bấm `⬇ Xuất CSV` ở màn chọn cấp và mở file bằng Excel.
5. Kiểm tra nút `SFX/OFF` (tắt/bật âm thanh), chuyển tab không kẹt âm thanh, và tải lại trang xác nhận `localStorage` (`codecombat_save_v4`) giữ nguyên tiến trình.

## Hoàn tác nhanh (Rollback)
```bash
git revert HEAD
git push
```
