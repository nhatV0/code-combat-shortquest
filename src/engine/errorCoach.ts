/**
 * v8.0 — Gợi ý theo lỗi (không tốn API). Thuần hàm.
 * Đầu vào: thông báo lỗi của pythonRunner + code + output. Đầu ra: 1 câu ≤ 15 từ.
 */

export type CoachKind =
  | 'STARTER'
  | 'SYNTAX'
  | 'RUNTIME'
  | 'STEP_LIMIT'
  | 'NO_RETURN'
  | 'WRONG_TYPE'
  | 'WRONG';

export interface CoachInput {
  kind: CoachKind;
  errorMessage?: string;
  code: string;
  got?: unknown;
  expected?: unknown;
}

function typeLabel(v: unknown): string {
  if (Array.isArray(v)) return 'danh sách';
  if (typeof v === 'string') return 'xâu';
  if (typeof v === 'number') return 'số';
  if (typeof v === 'boolean') return 'True/False';
  return 'giá trị';
}

export function coachTip(input: CoachInput): string | null {
  const msg = input.errorMessage ?? '';
  switch (input.kind) {
    case 'STARTER':
      return 'Hãy viết thân hàm bên dưới dòng def.';
    case 'STEP_LIMIT':
      return 'Vòng lặp chạy quá lâu. Kiểm tra điều kiện dừng.';
    case 'NO_RETURN':
      return /\breturn\b/.test(input.code)
        ? 'Có trường hợp hàm chưa chạy tới return.'
        : 'Hàm chưa có lệnh return kết quả.';
    case 'WRONG_TYPE':
      return `Kết quả cần là ${typeLabel(input.expected)}, không phải ${typeLabel(input.got)}.`;
    case 'SYNTAX': {
      if (msg.includes("Thiếu dấu ':'")) return 'Thêm dấu : ở cuối dòng này.';
      if (msg.includes('Thiếu thụt lề')) return 'Dòng sau dấu : cần thụt vào 4 dấu cách.';
      if (msg.includes('thụt lề') || msg.includes('IndentationError'))
        return 'Thụt lề chưa đều. Dùng 4 dấu cách mỗi cấp.';
      if (msg.includes('nháy')) return 'Xâu kí tự thiếu dấu nháy đóng.';
      if (msg.includes("Thiếu ')'")) return 'Thiếu dấu ) đóng ngoặc.';
      if (msg.includes("Thiếu ']'")) return 'Thiếu dấu ] đóng ngoặc vuông.';
      if (msg.includes('Thiếu định nghĩa hàm')) return 'Giữ nguyên dòng def solve(...) ở đầu.';
      if (msg.includes("Thiếu từ khóa 'in'")) return "Vòng for cần dạng: for i in range(n):";
      if (msg.includes('Ký tự không hợp lệ')) return 'Có kí tự lạ. Kiểm tra dấu và bộ gõ tiếng Việt.';
      return 'Kiểm tra lại cú pháp ở dòng được tô đỏ.';
    }
    case 'RUNTIME': {
      const nameMatch = msg.match(/NameError: Biến '([^']+)'/);
      if (nameMatch) return `Biến ${nameMatch[1]} chưa được gán trước khi dùng.`;
      if (msg.includes('IndexError') || msg.includes('vượt biên')) return 'Chỉ số vượt quá độ dài danh sách.';
      if (msg.includes('ZeroDivisionError')) return 'Đang chia cho 0.';
      if (msg.includes('TypeError')) return 'Hai kiểu dữ liệu không dùng chung phép toán này.';
      if (msg.includes('Không tồn tại phương thức')) return 'Tên lệnh sau dấu chấm bị sai.';
      return 'Lỗi khi chạy dòng này. Thử chạy tay với ví dụ 1.';
    }
    case 'WRONG':
    default:
      return null;
  }
}

/**
 * Chỗ cắm AI dẫn đường (chưa gọi API ở v8). Một adapter thật sau này nhận ngữ cảnh
 * lượt nộp và trả về 1 câu gợi ý ngắn; bản mặc định luôn trả null.
 */
export interface AiGuideRequest {
  problemId: string;
  level: number;
  code: string;
  lastTier: string | null;
  lastErrorMessage?: string;
  hintsOpened: number;
}

export interface AiGuideAdapter {
  readonly enabled: boolean;
  suggest(req: AiGuideRequest): Promise<string | null>;
}

export const NoopAiGuide: AiGuideAdapter = {
  enabled: false,
  async suggest() {
    return null;
  },
};
