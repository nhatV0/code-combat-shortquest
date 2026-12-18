import { executePythonClosedLoop } from '../pythonRunner';
import type { PidLabKind, PidRunResult, PidSample } from './robotTypes';

/**
 * PID Lab — "Dây Cương Phép Thuật" (magic reins).
 * The student writes `dieu_khien(sai_so, tong_sai_so, toc_do_sai_so)` in Python; the
 * JS physics calls it every tick (closed loop) and records samples for the chart.
 */

export const PID_DT = 0.05;

export interface PidLabSpec {
  kind: PidLabKind;
  duration: number;
  /** Stop labs: target position & monster position (crash line). */
  target: number;
  crashAt: number;
  tolerance: number;
  outputLimit: number;
}

export const PID_LABS: Record<PidLabKind, PidLabSpec> = {
  'stop-p': { kind: 'stop-p', duration: 10, target: 8, crashAt: 8.6, tolerance: 0.1, outputLimit: 4 },
  'stop-pd': { kind: 'stop-pd', duration: 10, target: 8, crashAt: 8.6, tolerance: 0.1, outputLimit: 3 },
  'stop-pid': { kind: 'stop-pid', duration: 12, target: 8, crashAt: 8.6, tolerance: 0.1, outputLimit: 3 },
  'line-pid': { kind: 'line-pid', duration: 16, target: 0, crashAt: 1.0, tolerance: 0.12, outputLimit: 3 },
};

/** Rune-road centre line for the line lab. */
export function lineCenterY(x: number): number {
  return 0.9 * Math.sin(x * 0.45) + 0.4 * Math.sin(x * 1.1 + 1.3);
}

const clamp = (v: number, lim: number) => Math.max(-lim, Math.min(lim, v));

function toNumber(v: unknown): number | null {
  if (typeof v === 'number' && Number.isFinite(v)) return v;
  if (typeof v === 'boolean') return v ? 1 : 0;
  return null;
}

export function runPidLab(kind: PidLabKind, code: string): PidRunResult {
  const spec = PID_LABS[kind];
  const ticks = Math.round(spec.duration / PID_DT);
  const samples: PidSample[] = [];
  let badOutput = false;
  let crashed = false;

  // Shared PID bookkeeping (given to the student's function)
  let integral = 0;
  let prevError: number | null = null;

  // Stop-lab state
  let x = 0;
  let v = 0;
  // Line-lab state
  let lx = 0;
  let ly = 0.6;
  let theta = 0;
  const speed = 1.6;
  const drift = 0.35; // one pony pulls harder than the other

  const measure = (): number => (kind === 'line-pid' ? lineCenterY(lx) - ly : spec.target - x);

  const loop = executePythonClosedLoop(
    code,
    'dieu_khien',
    (out, tick) => {
      if (tick > 0) {
        const u0 = toNumber(out);
        if (u0 === null) {
          badOutput = true;
          return null;
        }
        const u = clamp(u0, spec.outputLimit);
        const e = measure();
        if (kind === 'stop-p') {
          // Light carriage: speed follows the command with a small lag.
          v += ((u - v) * PID_DT) / 0.3;
          x += v * PID_DT;
        } else {
          // Heavy carriage: the command is a force; little friction keeps momentum.
          const slope = kind === 'stop-pid' ? -0.9 : 0;
          const a = u - 0.25 * v + slope;
          v += a * PID_DT;
          x += v * PID_DT;
        }
        if (kind === 'line-pid') {
          theta += (u + drift) * PID_DT;
          theta = clamp(theta, 1.2);
          lx += speed * Math.cos(theta) * PID_DT;
          ly += speed * Math.sin(theta) * PID_DT;
        }
        samples.push({
          t: +(tick * PID_DT).toFixed(3),
          x: kind === 'line-pid' ? lx : x,
          y: ly,
          lineY: kind === 'line-pid' ? lineCenterY(lx) : 0,
          e,
          u,
        });
        if (kind === 'line-pid' ? Math.abs(measure()) > spec.crashAt : x >= spec.crashAt) {
          crashed = true;
          return null;
        }
      }
      if (tick >= ticks) return null;
      const e = measure();
      // Anti-windup "I-zone": in the stop labs the integral only accumulates near the target.
      if (kind === 'line-pid' || Math.abs(e) < 1) integral = clamp(integral + e * PID_DT, 20);
      const de = prevError === null ? 0 : (e - prevError) / PID_DT;
      prevError = e;
      return [e, integral, de];
    },
    { maxTicks: ticks + 2 }
  );

  const errors = samples.map((s) => Math.abs(s.e));
  const finalError = samples.length ? Math.abs(samples[samples.length - 1].e) : Math.abs(spec.target);
  const meanAbsError = errors.length ? errors.reduce((a, b) => a + b, 0) / errors.length : 99;
  const overshoot = kind === 'line-pid' ? 0 : Math.max(0, ...samples.map((s) => s.x - spec.target));
  let settleTime: number | null = null;
  for (let i = samples.length - 1; i >= 0; i--) {
    if (errors[i] > spec.tolerance) {
      settleTime = i === samples.length - 1 ? null : samples[i + 1].t;
      break;
    }
    if (i === 0) settleTime = samples[0].t;
  }
  const metrics = { finalError, overshoot, settleTime, meanAbsError, crashed };

  const fail = (status: PidRunResult['status'], message: string, errorLine?: number): PidRunResult => ({
    status,
    message,
    errorLine,
    samples,
    metrics,
    stars: 0,
  });

  if (loop.status !== 'OK') {
    return fail('ERROR', loop.errorMessage ?? 'Lỗi câu thần chú', loop.errorLine);
  }
  if (badOutput) {
    return fail('ERROR', 'Hàm dieu_khien(...) phải return một con số (lực kéo dây cương).');
  }
  if (crashed) {
    return fail(
      'FAIL',
      kind === 'line-pid'
        ? 'Cỗ xe văng khỏi Đường Rune! Thử giảm KP hoặc thêm KD để bớt lắc.'
        : 'Cỗ xe lao quá đà và tông vào Slime! Lực kéo quá mạnh hoặc thiếu phanh (KD).'
    );
  }

  if (kind === 'line-pid') {
    if (lx < speed * spec.duration * 0.8) return fail('FAIL', 'Cỗ xe đi chưa hết Đường Rune.');
    if (meanAbsError > spec.tolerance) {
      return fail(
        'FAIL',
        `Sai số trung bình ${meanAbsError.toFixed(3)} > ${spec.tolerance}. Ngựa bên trái kéo lệch — cần KI để bù độ lệch.`
      );
    }
    const stars = 1 + (meanAbsError < 0.095 ? 1 : 0) + (meanAbsError < 0.07 ? 1 : 0);
    return {
      status: 'WIN',
      message: `Bám Đường Rune thành công! Sai số trung bình ${meanAbsError.toFixed(3)}.`,
      samples,
      metrics,
      stars,
    };
  }

  if (finalError > spec.tolerance || Math.abs(v) > 0.15) {
    const steady = kind === 'stop-pid' && finalError > spec.tolerance && Math.abs(v) < 0.15;
    return fail(
      'FAIL',
      steady
        ? `Cỗ xe dừng cách đích ${finalError.toFixed(2)} ô vì dốc kéo lùi — cần thành phần KI (tích phân).`
        : `Hết giờ mà cỗ xe chưa dừng đúng chỗ (sai số ${finalError.toFixed(2)} ô). Thử tăng/giảm KP.`
    );
  }
  const fast = settleTime !== null && settleTime <= spec.duration * 0.5;
  const smooth = overshoot <= 0.2;
  return {
    status: 'WIN',
    message: `Dừng chính xác trước Slime! Vượt quá ${overshoot.toFixed(2)} ô, ổn định sau ${settleTime?.toFixed(1) ?? '?'} giây.`,
    samples,
    metrics,
    stars: 1 + (fast ? 1 : 0) + (smooth ? 1 : 0),
  };
}
