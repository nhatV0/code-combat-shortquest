/**
 * v8.0 — Lưu trữ Đấu trường + ghi số liệu cho giáo viên.
 *
 * Tách riêng khoá `codecombat_arena_v8` để không đổi cấu trúc save `codecombat_save_v4`
 * (giữ nguyên tiến trình Tháp và thành tích cũ).
 */

export const ARENA_STORE_KEY = 'codecombat_arena_v8';
export const MAX_LOG_ENTRIES = 5000;

export type ArenaLogResult = 'DUNG' | 'DUNG_CHAM' | 'GAN_DUNG' | 'SAI' | 'HET_GIO';

export interface ArenaAttemptLog {
  /** epoch ms */
  ts: number;
  profileId: string;
  level: 1 | 2 | 3;
  problemId: string;
  matchId: string;
  round: number;
  /** Lần thử thứ mấy trong hiệp (1, 2, ...). */
  attempt: number;
  /** Tier của bộ chấm, hoặc TIMEOUT. */
  tier: string;
  result: ArenaLogResult;
  elapsedSec: number;
  hintsOpened: number;
  descriptionViewed: boolean;
}

export interface ArenaLevelStats {
  wins: number;
  losses: number;
  /** Kết quả các trận gần nhất (true = thắng), tối đa 10. */
  recent: boolean[];
  bestStars: number;
}

export interface ArenaStoreV8 {
  version: 8;
  studentCode: string;
  onboardingDone: boolean;
  /** profileId -> level -> stats */
  stats: Record<string, Partial<Record<'1' | '2' | '3', ArenaLevelStats>>>;
  attempts: ArenaAttemptLog[];
}

export function createDefaultArenaStore(): ArenaStoreV8 {
  return { version: 8, studentCode: '', onboardingDone: false, stats: {}, attempts: [] };
}

export function emptyLevelStats(): ArenaLevelStats {
  return { wins: 0, losses: 0, recent: [], bestStars: 0 };
}

export function getLevelStats(store: ArenaStoreV8, profileId: string, level: 1 | 2 | 3): ArenaLevelStats {
  return store.stats[profileId]?.[String(level) as '1' | '2' | '3'] ?? emptyLevelStats();
}

export function recordMatchResult(
  store: ArenaStoreV8,
  profileId: string,
  level: 1 | 2 | 3,
  won: boolean,
  stars: number
): ArenaStoreV8 {
  const prev = getLevelStats(store, profileId, level);
  const next: ArenaLevelStats = {
    wins: prev.wins + (won ? 1 : 0),
    losses: prev.losses + (won ? 0 : 1),
    recent: [...prev.recent, won].slice(-10),
    bestStars: won ? Math.max(prev.bestStars, stars) : prev.bestStars,
  };
  return {
    ...store,
    stats: {
      ...store.stats,
      [profileId]: { ...store.stats[profileId], [String(level)]: next },
    },
  };
}

export function appendAttempt(store: ArenaStoreV8, entry: ArenaAttemptLog): ArenaStoreV8 {
  const attempts = [...store.attempts, entry];
  return { ...store, attempts: attempts.slice(-MAX_LOG_ENTRIES) };
}

function sanitizeStats(raw: unknown): ArenaLevelStats {
  const r = (raw ?? {}) as Partial<ArenaLevelStats>;
  return {
    wins: Number.isFinite(r.wins) ? Number(r.wins) : 0,
    losses: Number.isFinite(r.losses) ? Number(r.losses) : 0,
    recent: Array.isArray(r.recent) ? r.recent.map(Boolean).slice(-10) : [],
    bestStars: Number.isFinite(r.bestStars) ? Number(r.bestStars) : 0,
  };
}

export function parseArenaStore(raw: string | null): ArenaStoreV8 {
  if (!raw) return createDefaultArenaStore();
  try {
    const p = JSON.parse(raw) as Partial<ArenaStoreV8>;
    if (p.version !== 8) return createDefaultArenaStore();
    const stats: ArenaStoreV8['stats'] = {};
    if (p.stats && typeof p.stats === 'object') {
      for (const [pid, lv] of Object.entries(p.stats)) {
        stats[pid] = {};
        for (const k of ['1', '2', '3'] as const) {
          if (lv && (lv as Record<string, unknown>)[k]) stats[pid][k] = sanitizeStats((lv as Record<string, unknown>)[k]);
        }
      }
    }
    return {
      version: 8,
      studentCode: typeof p.studentCode === 'string' ? p.studentCode.slice(0, 40) : '',
      onboardingDone: Boolean(p.onboardingDone),
      stats,
      attempts: Array.isArray(p.attempts) ? p.attempts.slice(-MAX_LOG_ENTRIES) : [],
    };
  } catch {
    return createDefaultArenaStore();
  }
}

export function loadArenaStore(): ArenaStoreV8 {
  try {
    return parseArenaStore(window.localStorage.getItem(ARENA_STORE_KEY));
  } catch {
    return createDefaultArenaStore();
  }
}

export function persistArenaStore(store: ArenaStoreV8): void {
  try {
    window.localStorage.setItem(ARENA_STORE_KEY, JSON.stringify(store));
  } catch {
    // ignore quota / private mode
  }
}

// ---------------------------------------------------------------------------
// CSV (UTF-8 có BOM, mở được bằng Excel, tiếng Việt không lỗi font)
// ---------------------------------------------------------------------------

export const CSV_BOM = '\uFEFF';

const RESULT_LABEL: Record<ArenaLogResult, string> = {
  DUNG: 'Đúng',
  DUNG_CHAM: 'Đúng (chậm hơn Robot)',
  GAN_DUNG: 'Gần đúng (Khiên)',
  SAI: 'Sai',
  HET_GIO: 'Hết giờ',
};

const LEVEL_LABEL: Record<number, string> = { 1: 'Tân thủ', 2: 'Trung cấp', 3: 'Thử thách' };

function csvCell(v: string | number | boolean): string {
  const s = String(v);
  return /[",\r\n;]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

function pad2(n: number): string {
  return n < 10 ? `0${n}` : String(n);
}

export function formatLocalTimestamp(ts: number): string {
  const d = new Date(ts);
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())} ${pad2(d.getHours())}:${pad2(
    d.getMinutes()
  )}:${pad2(d.getSeconds())}`;
}

export const CSV_HEADER = [
  'Thời điểm',
  'Mã học sinh',
  'Tên hiển thị',
  'Cấp',
  'Mã đề',
  'Trận',
  'Hiệp',
  'Lần thử',
  'Kết quả',
  'Tier',
  'Thời gian làm (giây)',
  'Số gợi ý đã mở',
  'Đã xem mô tả',
];

export function buildAttemptsCsv(
  attempts: ArenaAttemptLog[],
  studentCode: string,
  displayNameOf: (profileId: string) => string = () => ''
): string {
  const rows = [CSV_HEADER.map(csvCell).join(',')];
  for (const a of attempts) {
    rows.push(
      [
        formatLocalTimestamp(a.ts),
        studentCode,
        displayNameOf(a.profileId),
        `${a.level} - ${LEVEL_LABEL[a.level] ?? ''}`,
        a.problemId,
        a.matchId,
        a.round,
        a.attempt,
        RESULT_LABEL[a.result] ?? a.result,
        a.tier,
        Math.round(a.elapsedSec),
        a.hintsOpened,
        a.descriptionViewed ? 'Có' : 'Không',
      ]
        .map(csvCell)
        .join(',')
    );
  }
  return CSV_BOM + rows.join('\r\n') + '\r\n';
}

export function csvFileName(studentCode: string, now: number): string {
  const safe = studentCode.trim().replace(/[^\p{L}\p{N}_-]+/gu, '_').slice(0, 30) || 'hoc_sinh';
  const d = new Date(now);
  return `dau-truong_${safe}_${d.getFullYear()}${pad2(d.getMonth() + 1)}${pad2(d.getDate())}.csv`;
}
