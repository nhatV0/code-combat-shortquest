import { useState } from 'react';
import type { DiagramId } from '../../../data/tower/types';

interface DiagramRendererProps {
  id: DiagramId;
}

export function DiagramRenderer({ id }: DiagramRendererProps) {
  const [swapped, setSwapped] = useState(false);
  const [logicA, setLogicA] = useState(true);
  const [logicB, setLogicB] = useState(false);
  const [forStep, setForStep] = useState(0);
  const [findStart, setFindStart] = useState(0);
  const [scopeTab, setScopeTab] = useState<'read' | 'shadow' | 'global'>('read');

  switch (id) {
    case 'DIA-16-01':
      return (
        <div className="rounded-xl border border-[#263248] bg-[#0F1520] p-3">
          <div className="mb-2 font-code text-[11px] font-semibold text-[#22D3EE]">
            DIA-16-01 · So sánh Shell (&gt;&gt;&gt;) vs Editor (.py)
          </div>
          <div className="grid grid-cols-2 gap-2 text-xs">
            <div className="rounded-lg border border-[#22D3EE]/30 bg-[#131A26] p-2.5">
              <div className="font-code font-bold text-[#22D3EE]">Shell (&gt;&gt;&gt;)</div>
              <p className="mt-1 text-[#94A3B8]">Gõ từng dòng → chạy ngay lập tức → tiện thử nhanh nhưng không lưu file.</p>
            </div>
            <div className="rounded-lg border border-[#34D399]/30 bg-[#131A26] p-2.5">
              <div className="font-code font-bold text-[#34D399]">Editor (.py)</div>
              <p className="mt-1 text-[#94A3B8]">Viết nhiều dòng → lưu thành chương trình → chạy tuần tự từ trên xuống.</p>
            </div>
          </div>
        </div>
      );

    case 'DIA-17-01':
      return (
        <div className="rounded-xl border border-[#263248] bg-[#0F1520] p-3">
          <div className="mb-2 flex items-center justify-between gap-2">
            <span className="font-code text-[11px] font-semibold text-[#22D3EE]">
              DIA-17-01 · Ô nhớ Biến &amp; Đa gán đồng thời
            </span>
            <button
              type="button"
              onClick={() => setSwapped((v) => !v)}
              className="min-h-[44px] cursor-pointer rounded-md border border-[#22D3EE]/40 bg-[#131A26] px-3 font-code text-[11px] font-semibold text-[#22D3EE] transition hover:bg-[#1C2536]"
            >
              Chạy a, b = b, a
            </button>
          </div>
          <div className="flex items-center justify-center gap-4 py-1 font-code text-xs">
            <div className="flex flex-col items-center rounded-lg border border-[#22D3EE]/40 bg-[#131A26] px-4 py-2">
              <span className="text-[10px] text-[#94A3B8]">Biến a</span>
              <span className="text-base font-bold text-[#22D3EE]">{swapped ? 25 : 10}</span>
            </div>
            <span className="font-bold text-[#FBBF24]">⇄</span>
            <div className="flex flex-col items-center rounded-lg border border-[#FBBF24]/40 bg-[#131A26] px-4 py-2">
              <span className="text-[10px] text-[#94A3B8]">Biến b</span>
              <span className="text-base font-bold text-[#FBBF24]">{swapped ? 10 : 25}</span>
            </div>
          </div>
        </div>
      );

    case 'DIA-18-01':
      return (
        <div className="rounded-xl border border-[#263248] bg-[#0F1520] p-3">
          <div className="mb-2 font-code text-[11px] font-semibold text-[#22D3EE]">
            DIA-18-01 · Băng chuyền Ép kiểu input() → int / float
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 font-code text-[11px]">
            <div className="rounded-lg border border-[#34D399]/40 bg-[#131A26] px-2.5 py-1.5 text-[#34D399]">
              input() → &quot;12&quot; (str)
            </div>
            <span className="text-[#94A3B8]">→</span>
            <div className="rounded-lg border border-[#22D3EE]/40 bg-[#131A26] px-2.5 py-1.5 text-[#22D3EE]">
              int(&quot;12&quot;) → 12 (int)
            </div>
            <span className="text-[#94A3B8]">|</span>
            <div className="rounded-lg border border-[#FB7185]/40 bg-[#131A26] px-2.5 py-1.5 text-[#FB7185]">
              int(&quot;12.0&quot;) → ValueError
            </div>
          </div>
        </div>
      );

    case 'DIA-19-01':
      return (
        <div className="rounded-xl border border-[#263248] bg-[#0F1520] p-3">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <span className="font-code text-[11px] font-semibold text-[#FBBF24]">
              DIA-19-01 · Cổng Chân trị tương tác (bấm bật/tắt A, B)
            </span>
            <div className="flex items-center gap-1.5 font-code text-[11px]">
              <button
                type="button"
                onClick={() => setLogicA((v) => !v)}
                className={`min-h-[44px] cursor-pointer rounded px-3 font-bold ${
                  logicA ? 'bg-[#34D399]/20 text-[#34D399] ring-1 ring-[#34D399]/50' : 'bg-[#FB7185]/15 text-[#FB7185] ring-1 ring-[#FB7185]/40'
                }`}
              >
                A={logicA ? 'True' : 'False'}
              </button>
              <button
                type="button"
                onClick={() => setLogicB((v) => !v)}
                className={`min-h-[44px] cursor-pointer rounded px-3 font-bold ${
                  logicB ? 'bg-[#34D399]/20 text-[#34D399] ring-1 ring-[#34D399]/50' : 'bg-[#FB7185]/15 text-[#FB7185] ring-1 ring-[#FB7185]/40'
                }`}
              >
                B={logicB ? 'True' : 'False'}
              </button>
            </div>
          </div>
          <div className="grid grid-cols-3 gap-2 font-code text-[11px]">
            <div className="rounded-lg border border-[#263248] bg-[#131A26] px-2.5 py-1.5 text-center">
              <div className="text-[#94A3B8]">A and B</div>
              <div className={logicA && logicB ? 'font-bold text-[#34D399]' : 'font-bold text-[#FB7185]'}>
                {logicA && logicB ? 'True' : 'False'}
              </div>
            </div>
            <div className="rounded-lg border border-[#263248] bg-[#131A26] px-2.5 py-1.5 text-center">
              <div className="text-[#94A3B8]">A or B</div>
              <div className={logicA || logicB ? 'font-bold text-[#34D399]' : 'font-bold text-[#FB7185]'}>
                {logicA || logicB ? 'True' : 'False'}
              </div>
            </div>
            <div className="rounded-lg border border-[#263248] bg-[#131A26] px-2.5 py-1.5 text-center">
              <div className="text-[#94A3B8]">not A</div>
              <div className={!logicA ? 'font-bold text-[#34D399]' : 'font-bold text-[#FB7185]'}>
                {!logicA ? 'True' : 'False'}
              </div>
            </div>
          </div>
        </div>
      );

    case 'DIA-19-02':
      return (
        <div className="rounded-xl border border-[#263248] bg-[#0F1520] p-3">
          <div className="mb-2 font-code text-[11px] font-semibold text-[#FBBF24]">
            DIA-19-02 · Lưu đồ if / elif / else &amp; Quy tắc Thụt lề 4 dấu cách
          </div>
          <div className="grid grid-cols-2 gap-2 font-code text-[11px]">
            <div className="rounded-lg border border-[#34D399]/35 bg-[#131A26] p-2 text-[#F1F5F9]">
              <div className="text-[#34D399]">Đúng chuẩn:</div>
              <pre className="mt-1 text-[11px] leading-relaxed text-[#94A3B8]">{`if k <= 50:\n    tien = k * 1678\nelif k <= 100:\n    tien = ...`}</pre>
            </div>
            <div className="rounded-lg border border-[#FB7185]/35 bg-[#131A26] p-2 text-[#F1F5F9]">
              <div className="text-[#FB7185]">Bẫy thường gặp:</div>
              <p className="mt-1 text-[#94A3B8]">Quên dấu <code className="text-[#F1F5F9]">:</code>, lệch thụt lề (<code className="text-[#FB7185]">IndentationError</code>), hoặc nhầm <code className="text-[#F1F5F9]">=</code> thay <code className="text-[#22D3EE]">==</code>.</p>
            </div>
          </div>
        </div>
      );

    case 'DIA-20-01': {
      const vals = [0, 1, 2, 3, 4];
      const partialSum = vals.slice(0, forStep + 1).reduce((a, b) => a + b, 0);
      return (
        <div className="rounded-xl border border-[#263248] bg-[#0F1520] p-3">
          <div className="mb-2 flex items-center justify-between gap-2">
            <span className="font-code text-[11px] font-semibold text-[#FBBF24]">
              DIA-20-01 · Trace vòng lặp for k in range(5)
            </span>
            <button
              type="button"
              onClick={() => setForStep((s) => (s + 1) % vals.length)}
              className="min-h-[44px] cursor-pointer rounded border border-[#FBBF24]/40 bg-[#131A26] px-3 font-code text-[11px] font-semibold text-[#FBBF24] hover:bg-[#1C2536]"
            >
              Bước tiếp →
            </button>
          </div>
          <div className="flex items-center justify-between gap-2 font-code text-xs">
            <div className="flex gap-1.5">
              {vals.map((v, idx) => (
                <span
                  key={v}
                  className={`flex h-7 w-7 items-center justify-center rounded-md border ${
                    idx === forStep
                      ? 'border-[#22D3EE] bg-[#22D3EE]/20 font-bold text-[#22D3EE]'
                      : idx < forStep
                      ? 'border-[#34D399]/40 bg-[#34D399]/10 text-[#34D399]'
                      : 'border-[#263248] bg-[#131A26] text-[#8294AC]'
                  }`}
                >
                  {v}
                </span>
              ))}
            </div>
            <div className="rounded-md border border-[#263248] bg-[#131A26] px-2.5 py-1 text-[11px]">
              k=<span className="text-[#22D3EE]">{vals[forStep]}</span> · S=<span className="text-[#34D399]">{partialSum}</span>
            </div>
          </div>
        </div>
      );
    }

    case 'DIA-20-02':
      return (
        <div className="rounded-xl border border-[#263248] bg-[#0F1520] p-3">
          <div className="mb-2 font-code text-[11px] font-semibold text-[#FBBF24]">
            DIA-20-02 · Thước số range(start, stop) chống Off-by-one
          </div>
          <div className="flex flex-wrap items-center gap-1.5 font-code text-[11px]">
            <span className="text-[#94A3B8]">range(1, 6):</span>
            {[1, 2, 3, 4, 5].map((n) => (
              <span key={n} className="rounded bg-[#34D399]/15 px-2 py-0.5 font-bold text-[#34D399] ring-1 ring-[#34D399]/40">
                {n}
              </span>
            ))}
            <span className="rounded bg-[#FB7185]/15 px-2 py-0.5 text-[#FB7185] line-through ring-1 ring-[#FB7185]/40">
              6 (dừng trước stop)
            </span>
          </div>
        </div>
      );

    case 'DIA-21-01':
      return (
        <div className="rounded-xl border border-[#263248] bg-[#0F1520] p-3">
          <div className="mb-2 font-code text-[11px] font-semibold text-[#FBBF24]">
            DIA-21-01 · Cán cân Chọn for vs while
          </div>
          <div className="grid grid-cols-2 gap-2 text-xs">
            <div className="rounded-lg border border-[#22D3EE]/30 bg-[#131A26] p-2">
              <div className="font-code font-bold text-[#22D3EE]">Biết trước số lần → for</div>
              <p className="mt-1 text-[#94A3B8]">In 10 dòng, duyệt mảng N phần tử, tính tổng 1..n.</p>
            </div>
            <div className="rounded-lg border border-[#FBBF24]/30 bg-[#131A26] p-2">
              <div className="font-code font-bold text-[#FBBF24]">Chưa biết trước → while</div>
              <p className="mt-1 text-[#94A3B8]">Cộng đến khi S &gt; 1000, chia đến khi n == 0.</p>
            </div>
          </div>
        </div>
      );

    case 'DIA-21-02':
      return (
        <div className="rounded-xl border border-[#263248] bg-[#0F1520] p-3">
          <div className="mb-2 font-code text-[11px] font-semibold text-[#FBBF24]">
            DIA-21-02 · 3 Móc bắt buộc của while (chống lặp vô hạn)
          </div>
          <div className="flex flex-wrap items-center gap-2 font-code text-[11px]">
            <span className="rounded-md border border-[#22D3EE]/40 bg-[#131A26] px-2 py-1 text-[#22D3EE]">1. Khởi tạo (k=1)</span>
            <span className="text-[#94A3B8]">→</span>
            <span className="rounded-md border border-[#FBBF24]/40 bg-[#131A26] px-2 py-1 text-[#FBBF24]">2. Điều kiện (k&lt;N)</span>
            <span className="text-[#94A3B8]">→</span>
            <span className="rounded-md border border-[#34D399]/40 bg-[#131A26] px-2 py-1 text-[#34D399]">3. Cập nhật (k+=3)</span>
          </div>
        </div>
      );

    case 'DIA-22-01':
      return (
        <div className="rounded-xl border border-[#263248] bg-[#0F1520] p-3">
          <div className="mb-2 font-code text-[11px] font-semibold text-[#34D399]">
            DIA-22-01 · Dãy ô nhớ Danh sách A = [10, 20, 30, 40]
          </div>
          <div className="flex items-center gap-1.5 font-code text-xs">
            {[10, 20, 30, 40].map((v, idx) => (
              <div key={idx} className="flex flex-col items-center rounded-md border border-[#34D399]/40 bg-[#131A26] px-3 py-1">
                <span className="text-[10px] text-[#8294AC]">A[{idx}]</span>
                <span className="font-bold text-[#F1F5F9]">{v}</span>
              </div>
            ))}
            <div className="flex flex-col items-center rounded-md border border-dashed border-[#FB7185]/60 bg-[#FB7185]/10 px-2.5 py-1">
              <span className="text-[10px] text-[#FB7185]">A[4]</span>
              <span className="text-[10px] font-bold text-[#FB7185]">IndexError</span>
            </div>
          </div>
        </div>
      );

    case 'DIA-22-02':
      return (
        <div className="rounded-xl border border-[#263248] bg-[#0F1520] p-3">
          <div className="mb-2 font-code text-[11px] font-semibold text-[#34D399]">
            DIA-22-02 · Thao tác cốt lõi: append() · del · +
          </div>
          <div className="grid grid-cols-3 gap-2 font-code text-[11px]">
            <div className="rounded border border-[#263248] bg-[#131A26] p-2">
              <div className="font-bold text-[#34D399]">A.append(x)</div>
              <div className="mt-0.5 text-[#94A3B8]">Gắn vào cuối</div>
            </div>
            <div className="rounded border border-[#263248] bg-[#131A26] p-2">
              <div className="font-bold text-[#FB7185]">del A[i]</div>
              <div className="mt-0.5 text-[#94A3B8]">Xóa &amp; dồn chỉ số</div>
            </div>
            <div className="rounded border border-[#263248] bg-[#131A26] p-2">
              <div className="font-bold text-[#22D3EE]">A + B</div>
              <div className="mt-0.5 text-[#94A3B8]">Nối thành list mới</div>
            </div>
          </div>
        </div>
      );

    case 'DIA-23-01':
      return (
        <div className="rounded-xl border border-[#263248] bg-[#0F1520] p-3">
          <div className="mb-2 font-code text-[11px] font-semibold text-[#34D399]">
            DIA-23-01 · Chọn Cách duyệt &amp; Toán tử in
          </div>
          <div className="grid grid-cols-2 gap-2 font-code text-[11px]">
            <div className="rounded border border-[#34D399]/30 bg-[#131A26] p-2">
              <div className="font-bold text-[#34D399]">for x in A:</div>
              <div className="text-[#94A3B8]">Gọn nhẹ khi chỉ cần ĐỌC giá trị</div>
            </div>
            <div className="rounded border border-[#22D3EE]/30 bg-[#131A26] p-2">
              <div className="font-bold text-[#22D3EE]">for i in range(len(A)):</div>
              <div className="text-[#94A3B8]">Khi cần CHỈ SỐ i hoặc sửa A[i]</div>
            </div>
          </div>
        </div>
      );

    case 'DIA-23-02':
      return (
        <div className="rounded-xl border border-[#263248] bg-[#0F1520] p-3">
          <div className="mb-2 font-code text-[11px] font-semibold text-[#34D399]">
            DIA-23-02 · 4 Phương thức &amp; Cảnh báo Trượt chỉ số
          </div>
          <div className="grid grid-cols-2 gap-1.5 font-code text-[11px] sm:grid-cols-4">
            <div className="rounded border border-[#263248] bg-[#131A26] px-2 py-1.5"><span className="text-[#34D399]">insert(k,x)</span><div className="text-[10px] text-[#94A3B8]">Chèn vị trí k</div></div>
            <div className="rounded border border-[#263248] bg-[#131A26] px-2 py-1.5"><span className="text-[#FB7185]">remove(x)</span><div className="text-[10px] text-[#94A3B8]">Xóa x đầu tiên</div></div>
            <div className="rounded border border-[#263248] bg-[#131A26] px-2 py-1.5"><span className="text-[#FBBF24]">clear()</span><div className="text-[10px] text-[#94A3B8]">Làm rỗng []</div></div>
            <div className="rounded border border-[#FB7185]/40 bg-[#FB7185]/10 px-2 py-1.5"><span className="text-[#FB7185]">Xóa nhiều?</span><div className="text-[10px] text-[#F1F5F9]">Dùng while i!</div></div>
          </div>
        </div>
      );

    case 'DIA-24-01':
      return (
        <div className="rounded-xl border border-[#263248] bg-[#0F1520] p-3">
          <div className="mb-2 font-code text-[11px] font-semibold text-[#34D399]">
            DIA-24-01 · Danh sách (Khả biến) vs Xâu kí tự (Bất biến)
          </div>
          <div className="grid grid-cols-2 gap-2 font-code text-[11px]">
            <div className="rounded border border-[#34D399]/35 bg-[#131A26] p-2">
              <div className="font-bold text-[#34D399]">list: A[0] = &quot;X&quot; → Hợp lệ</div>
              <div className="text-[#94A3B8]">Sửa trực tiếp từng ô nhớ</div>
            </div>
            <div className="rounded border border-[#FB7185]/35 bg-[#131A26] p-2">
              <div className="font-bold text-[#FB7185]">str: s[0] = &quot;X&quot; → TypeError</div>
              <div className="text-[#94A3B8]">Phải ghép tạo xâu mới</div>
            </div>
          </div>
        </div>
      );

    case 'DIA-24-02':
      return (
        <div className="rounded-xl border border-[#263248] bg-[#0F1520] p-3">
          <div className="mb-2 font-code text-[11px] font-semibold text-[#34D399]">
            DIA-24-02 · Duyệt kí tự &amp; Thoát sớm bằng break
          </div>
          <div className="font-code text-[11px] text-[#94A3B8]">
            Duyệt <code className="text-[#22D3EE]">for ch in S:</code> gặp <code className="text-[#34D399]">ch in &quot;0123456789&quot;</code> gọi ngay <code className="text-[#FBBF24]">break</code> để dừng vòng lặp sớm (tiết kiệm hàng chục bước thực thi!).
          </div>
        </div>
      );

    case 'DIA-25-01': {
      const sample = 'ababababab';
      const idx = sample.indexOf('ab', findStart);
      return (
        <div className="rounded-xl border border-[#263248] bg-[#0F1520] p-3">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <span className="font-code text-[11px] font-semibold text-[#34D399]">
              DIA-25-01 · Thước find(&quot;ab&quot;, k) (bấm chọn vị trí k)
            </span>
            <div className="flex gap-1 font-code text-[11px]">
              {[0, 1, 4, 9].map((k) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => setFindStart(k)}
                  className={`min-h-[44px] min-w-[44px] cursor-pointer rounded px-2.5 ${
                    findStart === k ? 'bg-[#34D399]/20 font-bold text-[#34D399] ring-1 ring-[#34D399]' : 'bg-[#131A26] text-[#94A3B8]'
                  }`}
                >
                  k={k}
                </button>
              ))}
            </div>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 font-code text-xs">
            <div className="flex gap-0.5">
              {sample.split('').map((c, i) => (
                <span
                  key={i}
                  className={`flex h-7 w-6 flex-col items-center justify-center rounded border text-[10px] ${
                    idx !== -1 && (i === idx || i === idx + 1)
                      ? 'border-[#34D399] bg-[#34D399]/20 font-bold text-[#34D399]'
                      : i < findStart
                      ? 'border-[#1E293B] bg-[#0B0F17] text-[#475569]'
                      : 'border-[#263248] bg-[#131A26] text-[#F1F5F9]'
                  }`}
                >
                  {c}
                </span>
              ))}
            </div>
            <span className="rounded bg-[#131A26] px-2.5 py-1 text-[11px] text-[#22D3EE]">
              Kết quả: <b>{idx}</b>
            </span>
          </div>
        </div>
      );
    }

    case 'DIA-25-02':
      return (
        <div className="rounded-xl border border-[#263248] bg-[#0F1520] p-3">
          <div className="mb-2 font-code text-[11px] font-semibold text-[#34D399]">
            DIA-25-02 · Cầu Đảo chiều split() ⇄ join()
          </div>
          <div className="flex flex-wrap items-center gap-2 font-code text-[11px]">
            <span className="rounded border border-[#263248] bg-[#131A26] px-2 py-1 text-[#94A3B8]">&quot;gà,vịt,cá&quot;</span>
            <span className="text-[#22D3EE]">.split(&quot;,&quot;) →</span>
            <span className="rounded border border-[#22D3EE]/40 bg-[#131A26] px-2 py-1 text-[#22D3EE]">[&apos;gà&apos;, &apos;vịt&apos;, &apos;cá&apos;]</span>
            <span className="text-[#34D399]">&quot; &quot;.join(...) →</span>
            <span className="rounded border border-[#34D399]/40 bg-[#131A26] px-2 py-1 text-[#34D399]">&quot;gà vịt cá&quot;</span>
          </div>
        </div>
      );

    case 'DIA-26-01':
      return (
        <div className="rounded-xl border border-[#263248] bg-[#0F1520] p-3">
          <div className="mb-2 font-code text-[11px] font-semibold text-[#C084FC]">
            DIA-26-01 · Hộp đen Hàm def &amp; Cửa thoát sớm return
          </div>
          <div className="flex flex-wrap items-center gap-2 font-code text-[11px]">
            <span className="rounded border border-[#22D3EE]/40 bg-[#131A26] px-2 py-1 text-[#22D3EE]">Đầu vào (n)</span>
            <span className="text-[#94A3B8]">→</span>
            <span className="rounded border border-[#C084FC]/50 bg-[#C084FC]/10 px-2.5 py-1 text-[#C084FC]">def prime(n): gặp ước → return False ngay!</span>
            <span className="text-[#94A3B8]">→</span>
            <span className="rounded border border-[#34D399]/40 bg-[#131A26] px-2 py-1 text-[#34D399]">True / False</span>
          </div>
        </div>
      );

    case 'DIA-27-01':
      return (
        <div className="rounded-xl border border-[#263248] bg-[#0F1520] p-3">
          <div className="mb-2 font-code text-[11px] font-semibold text-[#C084FC]">
            DIA-27-01 · Ánh xạ Tham số (khai báo) ↔ Đối số (truyền vào)
          </div>
          <div className="grid grid-cols-3 gap-2 font-code text-[11px] text-center">
            <div className="rounded border border-[#22D3EE]/35 bg-[#131A26] p-1.5"><span className="text-[#94A3B8]">a</span> ← <span className="font-bold text-[#22D3EE]">10</span></div>
            <div className="rounded border border-[#FBBF24]/35 bg-[#131A26] p-1.5"><span className="text-[#94A3B8]">b</span> ← <span className="font-bold text-[#FBBF24]">x</span></div>
            <div className="rounded border border-[#34D399]/35 bg-[#131A26] p-1.5"><span className="text-[#94A3B8]">c</span> ← <span className="font-bold text-[#34D399]">y</span></div>
          </div>
        </div>
      );

    case 'DIA-27-02':
      return (
        <div className="rounded-xl border border-[#263248] bg-[#0F1520] p-3">
          <div className="mb-2 font-code text-[11px] font-semibold text-[#C084FC]">
            DIA-27-02 · Chương trình chính gọi Hàm con tái sử dụng
          </div>
          <div className="flex flex-wrap items-center gap-2 font-code text-[11px]">
            <span className="rounded border border-[#263248] bg-[#131A26] px-2.5 py-1 text-[#F1F5F9]">Main: duyệt k in range(m, n+1)</span>
            <span className="text-[#C084FC]">gọi →</span>
            <span className="rounded border border-[#C084FC]/45 bg-[#C084FC]/10 px-2.5 py-1 text-[#C084FC]">prime(k)</span>
            <span className="text-[#34D399]">→ tái sử dụng gọn nhẹ</span>
          </div>
        </div>
      );

    case 'DIA-28-01':
      return (
        <div className="rounded-xl border border-[#263248] bg-[#0F1520] p-3">
          <div className="mb-2 font-code text-[11px] font-semibold text-[#C084FC]">
            DIA-28-01 · Tường chắn Biến Địa phương (Local Scope)
          </div>
          <div className="flex flex-wrap items-center gap-2 font-code text-[11px]">
            <div className="rounded border border-[#C084FC]/45 bg-[#C084FC]/10 px-2.5 py-1 text-[#C084FC]">
              Trong f(): secret = 42
            </div>
            <span className="text-[#FB7185]">|| tường phạm vi ||</span>
            <div className="rounded border border-[#FB7185]/45 bg-[#FB7185]/10 px-2.5 py-1 text-[#FB7185]">
              Ngoài f(): print(secret) → NameError
            </div>
          </div>
        </div>
      );

    case 'DIA-28-02':
      return (
        <div className="rounded-xl border border-[#263248] bg-[#0F1520] p-3">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <span className="font-code text-[11px] font-semibold text-[#C084FC]">
              DIA-28-02 · 3 Kịch bản Toàn cục (t = 3 ngoài hàm)
            </span>
            <div className="flex gap-1 font-code text-[10px]">
              {(['read', 'shadow', 'global'] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setScopeTab(tab)}
                  className={`min-h-[44px] cursor-pointer rounded px-2.5 font-semibold ${
                    scopeTab === tab ? 'bg-[#C084FC]/20 text-[#C084FC] ring-1 ring-[#C084FC]' : 'bg-[#131A26] text-[#94A3B8]'
                  }`}
                >
                  {tab === 'read' ? '1. Đọc' : tab === 'shadow' ? '2. Gán trùng' : '3. global'}
                </button>
              ))}
            </div>
          </div>
          <div className="rounded-lg border border-[#263248] bg-[#131A26] px-3 py-2 font-code text-[11px] text-[#F1F5F9]">
            {scopeTab === 'read' && 'def f(): return t + 2  →  Đọc được t = 3, trả về 5. Ngoài hàm t vẫn = 3.'}
            {scopeTab === 'shadow' && 'def f(): t = 9  →  Tạo biến cục bộ t = 9 che khuất tạm; ngoài hàm t VẪN = 3!'}
            {scopeTab === 'global' && 'def f(): global t; t = t + 2  →  Xuyên tường phạm vi, ngoài hàm t đổi thành 5!'}
          </div>
        </div>
      );
  }
}
