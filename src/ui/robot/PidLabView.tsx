import { useMemo } from 'react';
import { assetUrl } from '../../render/assetManifest';
import { PID_LABS, lineCenterY } from '../../engine/robot/pidSim';
import type { PidLabKind, PidSample } from '../../engine/robot/robotTypes';

interface PidLabViewProps {
  lab: PidLabKind;
  samples: PidSample[];
  playhead: number;
}

/** Track scene (carriage, target flag, slime) + live chart of error & reins force. */
export function PidLabView({ lab, samples, playhead }: PidLabViewProps) {
  const spec = PID_LABS[lab];
  const idx = Math.min(playhead, samples.length - 1);
  const cur = idx >= 0 ? samples[idx] : null;
  const shown = useMemo(() => (idx >= 0 ? samples.slice(0, idx + 1) : []), [samples, idx]);

  return (
    <div className="flex flex-col gap-3">
      {lab === 'line-pid' ? <LineTrack shown={shown} cur={cur} /> : <StopTrack lab={lab} cur={cur} target={spec.target} />}
      <PidChart lab={lab} samples={samples} shown={shown} />
    </div>
  );
}

function StopTrack({ lab, cur, target }: { lab: PidLabKind; cur: PidSample | null; target: number }) {
  const span = 9.6;
  const x = cur ? cur.x : 0;
  const pct = (v: number) => `${(Math.max(-0.4, Math.min(span, v)) / span) * 88 + 4}%`;
  return (
    <div
      className="relative h-36 w-full overflow-hidden rounded-2xl border-2 border-[#C88F2B] bg-gradient-to-b from-[#8EC5E8] to-[#CFE7C3] sm:h-44"
      role="img"
      aria-label={`Cỗ xe ở vị trí ${x.toFixed(2)}, đích ở ${target}.`}
    >
      {/* Road (tilted for the slope lab) */}
      <div
        className="absolute inset-x-0 bottom-0 h-[34%] origin-bottom-left"
        style={{ transform: lab === 'stop-pid' ? 'skewY(-3deg)' : undefined }}
      >
        <img src={assetUrl('robotTileCobble')} alt="" className="h-full w-full object-cover" style={{ objectPosition: 'center' }} draggable={false} />
      </div>
      {/* Distance ticks */}
      {Array.from({ length: 10 }, (_, i) => (
        <span key={i} className="absolute bottom-1 -translate-x-1/2 font-code text-[10px] font-bold text-[#1E2538]" style={{ left: pct(i) }}>
          {i}
        </span>
      ))}
      {/* Target flag */}
      <div className="absolute bottom-[30%] w-0.5 bg-[#B53024]" style={{ left: pct(target), height: '46%' }} aria-hidden="true">
        <span className="absolute top-0 left-0.5 rounded-sm bg-[#B53024] px-1 font-code text-[9px] font-bold text-white">ĐÍCH</span>
      </div>
      {/* Slime at crash line */}
      <img
        src={assetUrl('robotSlime')}
        alt="Slime Xanh"
        className="absolute bottom-[26%] h-[34%] -translate-x-[20%] object-contain"
        style={{ left: pct(PID_LABS[lab].crashAt) }}
        draggable={false}
      />
      {/* Carriage */}
      <img
        src={assetUrl('robotCarriageSide')}
        alt="Cỗ xe ma thuật"
        className="absolute bottom-[24%] h-[52%] -translate-x-[78%] object-contain drop-shadow-[0_4px_4px_rgba(0,0,0,0.45)]"
        style={{ left: pct(x) }}
        draggable={false}
      />
      {lab === 'stop-pid' && (
        <span className="absolute top-2 left-3 rounded-md bg-[#1E2538]/85 px-2 py-0.5 font-code text-[10px] font-bold text-[#F7C95C]">
          Dốc đồi kéo lùi
        </span>
      )}
      {lab === 'stop-pd' && (
        <span className="absolute top-2 left-3 rounded-md bg-[#1E2538]/85 px-2 py-0.5 font-code text-[10px] font-bold text-[#F7C95C]">
          Xe chở nặng · đường trơn
        </span>
      )}
    </div>
  );
}

function LineTrack({ shown, cur }: { shown: PidSample[]; cur: PidSample | null }) {
  const W = 26;
  const H = 4;
  const path = useMemo(() => {
    const pts: string[] = [];
    for (let x = 0; x <= W; x += 0.2) pts.push(`${x.toFixed(2)},${(H / 2 - lineCenterY(x)).toFixed(3)}`);
    return pts.join(' ');
  }, []);
  const trail = shown.map((s) => `${s.x.toFixed(2)},${(H / 2 - s.y).toFixed(3)}`).join(' ');
  return (
    <div className="relative w-full overflow-hidden rounded-2xl border-2 border-[#C88F2B] bg-[#3B4A2F]" role="img" aria-label="Đường Rune cong và vệt đi của cỗ xe">
      <svg viewBox={`0 0 ${W} ${H}`} className="block h-auto w-full" preserveAspectRatio="xMidYMid meet">
        <defs>
          <pattern id="cobble" width="1.2" height="1.2" patternUnits="userSpaceOnUse">
            <image href={assetUrl('robotTileCobble')} width="1.2" height="1.2" preserveAspectRatio="xMidYMid slice" />
          </pattern>
        </defs>
        <rect x="0" y="0" width={W} height={H} fill="url(#cobble)" opacity="0.75" />
        <polyline points={path} fill="none" stroke="#38BDF8" strokeOpacity="0.35" strokeWidth="0.5" strokeLinecap="round" />
        <polyline points={path} fill="none" stroke="#BAF2FF" strokeWidth="0.12" strokeLinecap="round" />
        {trail && <polyline points={trail} fill="none" stroke="#F7C95C" strokeWidth="0.08" strokeDasharray="0.25 0.12" />}
        {cur && (
          <image
            href={assetUrl('robotCarriageSide')}
            x={cur.x - 1.2}
            y={H / 2 - cur.y - 1}
            width="2.4"
            height="2"
            preserveAspectRatio="xMidYMid meet"
          />
        )}
      </svg>
    </div>
  );
}

function PidChart({ lab, samples, shown }: { lab: PidLabKind; samples: PidSample[]; shown: PidSample[] }) {
  const spec = PID_LABS[lab];
  const W = 100;
  const H = 40;
  const isLine = lab === 'line-pid';
  const eMax = isLine ? 1.2 : 9;
  const uMax = spec.outputLimit;
  const tx = (t: number) => (t / spec.duration) * W;
  const ey = (e: number) => H / 2 - (Math.max(-eMax, Math.min(eMax, e)) / eMax) * (H / 2 - 2);
  const uy = (u: number) => H / 2 - (u / uMax) * (H / 2 - 2);
  const ePts = shown.map((s) => `${tx(s.t).toFixed(2)},${ey(s.e).toFixed(2)}`).join(' ');
  const uPts = shown.map((s) => `${tx(s.t).toFixed(2)},${uy(s.u).toFixed(2)}`).join(' ');
  const tol = spec.tolerance;
  return (
    <figure className="rounded-2xl border-2 border-[#C88F2B]/70 bg-[#131A26] p-3">
      <figcaption className="mb-2 flex flex-wrap items-center gap-x-4 gap-y-1 font-code text-[11px] font-bold">
        <span className="text-[#FFF8E7]">⏱ {spec.duration}s</span>
        <span className="flex items-center gap-1 text-[#7DD3FC]">
          <span className="inline-block h-0.5 w-4 bg-[#7DD3FC]" /> sai_so
        </span>
        <span className="flex items-center gap-1 text-[#F7C95C]">
          <span className="inline-block h-0.5 w-4 bg-[#F7C95C]" /> lực dây cương
        </span>
        <span className="flex items-center gap-1 text-[#34D399]">
          <span className="inline-block h-2 w-4 bg-[#34D399]/25" /> vùng đạt (±{tol})
        </span>
      </figcaption>
      <svg viewBox={`0 0 ${W} ${H}`} className="block h-40 w-full sm:h-48" preserveAspectRatio="none" role="img" aria-label={samples.length ? 'Đồ thị sai số và lực điều khiển' : 'Chưa có dữ liệu, hãy bấm Chạy'}>
        <rect x="0" y={ey(tol)} width={W} height={Math.max(0.3, ey(-tol) - ey(tol))} fill="#34D399" opacity="0.22" />
        <line x1="0" y1={H / 2} x2={W} y2={H / 2} stroke="#334155" strokeWidth="0.3" />
        {[0.25, 0.5, 0.75].map((f) => (
          <line key={f} x1={W * f} y1="0" x2={W * f} y2={H} stroke="#263248" strokeWidth="0.25" />
        ))}
        {uPts && <polyline points={uPts} fill="none" stroke="#F7C95C" strokeWidth="1.5" vectorEffect="non-scaling-stroke" opacity="0.85" />}
        {ePts && <polyline points={ePts} fill="none" stroke="#7DD3FC" strokeWidth="2.25" vectorEffect="non-scaling-stroke" />}
      </svg>
      {samples.length === 0 && (
        <p className="mt-2 flex items-center gap-1.5 font-code text-xs font-bold text-[#D6CBB8]">
          <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#F4B942] text-[#2B1B10]">
            <svg viewBox="0 0 24 24" className="h-3 w-3" aria-hidden="true"><path d="M7 4.5v15l12.5-7.5z" fill="currentColor" /></svg>
          </span>
          → đồ thị
        </p>
      )}
    </figure>
  );
}
