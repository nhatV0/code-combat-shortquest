export interface VfxPalette {
  dark: string;
  mid: string;
  main: string;
  bright: string;
  core: string;
}

export const VFX_PALETTES = {
  CYAN: {
    dark: '#0E7490',
    mid: '#06B6D4',
    main: '#22D3EE',
    bright: '#A5F3FC',
    core: '#FFFFFF',
  },
  CORAL: {
    dark: '#9F1239',
    mid: '#E11D48',
    main: '#FB7185',
    bright: '#FECDD3',
    core: '#FFFFFF',
  },
  EMERALD: {
    dark: '#047857',
    mid: '#10B981',
    main: '#34D399',
    bright: '#A7F3D0',
    core: '#FFFFFF',
  },
  AMBER: {
    dark: '#B45309',
    mid: '#D97706',
    main: '#FBBF24',
    bright: '#FDE68A',
    core: '#FFFFFF',
  },
  SLOW_BLUE: {
    dark: '#1D4ED8',
    mid: '#3B82F6',
    main: '#60A5FA',
    bright: '#BFDBFE',
    core: '#FFFFFF',
  },
  VIOLET: {
    dark: '#6D28D9',
    mid: '#9333EA',
    main: '#C084FC',
    bright: '#E9D5FF',
    core: '#FFFFFF',
  },
} as const satisfies Record<string, VfxPalette>;

export function createSeededRng(seed: number): () => number {
  let s = (seed >>> 0) || 1;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export interface VfxInstance {
  update(dt: number): void;
  drawBack(ctx: CanvasRenderingContext2D): void;
  drawFront(ctx: CanvasRenderingContext2D): void;
  isDone(): boolean;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  age: number;
  maxAge: number;
  size: number;
  drag: number;
  gravity: number;
}

export class HitBurstVfx implements VfxInstance {
  private particles: Particle[] = [];
  private age = 0;
  private readonly duration = 0.52;
  private readonly x: number;
  private readonly y: number;
  private readonly palette: VfxPalette;
  private readonly radiusMax: number;

  constructor(x: number, y: number, palette: VfxPalette, seed: number, count = 20, radiusMax = 76) {
    this.x = x;
    this.y = y;
    this.palette = palette;
    this.radiusMax = radiusMax;
    const rng = createSeededRng(seed);
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (rng() - 0.5) * 0.35;
      const speed = 95 + rng() * 210;
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        age: 0,
        maxAge: 0.28 + rng() * 0.24,
        size: 2.2 + rng() * 3.4,
        drag: 0.08,
        gravity: 35,
      });
    }
  }

  update(dt: number): void {
    this.age += dt;
    for (const p of this.particles) {
      p.age += dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += p.gravity * dt;
      const damp = Math.pow(p.drag, dt);
      p.vx *= damp;
      p.vy *= damp;
    }
  }

  drawBack(ctx: CanvasRenderingContext2D): void {
    const u = Math.min(1, this.age / this.duration);
    if (u >= 1) return;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const r = 14 + this.radiusMax * (1 - Math.pow(1 - u, 3));
    const alpha = Math.pow(1 - u, 1.8) * 0.55;
    const grad = ctx.createRadialGradient(this.x, this.y, 0, this.x, this.y, r);
    grad.addColorStop(0, this.palette.bright);
    grad.addColorStop(0.45, this.palette.main);
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.globalAlpha = alpha;
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(this.x, this.y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  drawFront(ctx: CanvasRenderingContext2D): void {
    const u = Math.min(1, this.age / this.duration);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    // 2-pass crisp shockwave ring (zero shadowBlur!)
    if (u < 0.85) {
      const ru = u / 0.85;
      const rad = 10 + this.radiusMax * (1 - Math.pow(1 - ru, 2.5));
      const a = Math.pow(1 - ru, 1.6);
      ctx.strokeStyle = this.palette.main;
      ctx.globalAlpha = a * 0.55;
      ctx.lineWidth = 7 * (1 - ru) + 1;
      ctx.beginPath();
      ctx.arc(this.x, this.y, rad, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = this.palette.core;
      ctx.globalAlpha = a * 0.85;
      ctx.lineWidth = 2 * (1 - ru) + 0.5;
      ctx.beginPath();
      ctx.arc(this.x, this.y, rad, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Additive layered spark particles
    for (const p of this.particles) {
      if (p.age >= p.maxAge) continue;
      const pu = p.age / p.maxAge;
      const alpha = Math.pow(1 - pu, 1.5);
      const rad = Math.max(0.5, p.size * (1 - pu * 0.65));

      ctx.globalAlpha = alpha * 0.45;
      ctx.fillStyle = this.palette.main;
      ctx.beginPath();
      ctx.arc(p.x, p.y, rad * 2.1, 0, Math.PI * 2);
      ctx.fill();

      ctx.globalAlpha = alpha;
      ctx.fillStyle = this.palette.core;
      ctx.beginPath();
      ctx.arc(p.x, p.y, rad, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  isDone(): boolean {
    return this.age >= this.duration;
  }
}

export type TrajectoryKind = 'linear' | 'parabolic' | 'homing' | 'beam';

export class SkillProjectileVfx implements VfxInstance {
  private age = 0;
  private readonly duration: number;
  private readonly kind: TrajectoryKind;
  private readonly sx: number;
  private readonly sy: number;
  private readonly tx: number;
  private readonly ty: number;
  private readonly palette: VfxPalette;
  private readonly boltImg: HTMLImageElement | undefined;
  private readonly curveSign: number;
  private readonly onImpact?: (x: number, y: number) => void;
  private impacted = false;
  private trail: Array<{ x: number; y: number }> = [];

  constructor(opts: {
    kind: TrajectoryKind;
    sx: number;
    sy: number;
    tx: number;
    ty: number;
    palette: VfxPalette;
    boltImg?: HTMLImageElement;
    duration?: number;
    curveSign?: number;
    onImpact?: (x: number, y: number) => void;
  }) {
    this.kind = opts.kind;
    this.sx = opts.sx;
    this.sy = opts.sy;
    this.tx = opts.tx;
    this.ty = opts.ty;
    this.palette = opts.palette;
    this.boltImg = opts.boltImg;
    this.duration = opts.duration ?? (opts.kind === 'beam' ? 0.52 : 0.48);
    this.curveSign = opts.curveSign ?? -1;
    this.onImpact = opts.onImpact;
  }

  private sample(u: number): { x: number; y: number; angle: number } {
    if (this.kind === 'linear') {
      const x = this.sx + (this.tx - this.sx) * u;
      const y = this.sy + (this.ty - this.sy) * u;
      return { x, y, angle: Math.atan2(this.ty - this.sy, this.tx - this.sx) };
    }
    if (this.kind === 'parabolic') {
      const g = 540;
      const vy0 = (this.ty - this.sy) - 0.5 * g;
      const x = this.sx + (this.tx - this.sx) * u;
      const y = this.sy + vy0 * u + 0.5 * g * u * u;
      const vx = this.tx - this.sx;
      const vy = vy0 + g * u;
      return { x, y, angle: Math.atan2(vy, vx) };
    }
    // Homing / Quadratic Bezier
    const cx = (this.sx + this.tx) * 0.5;
    const cy = Math.min(this.sy, this.ty) + this.curveSign * 78;
    const inv = 1 - u;
    const x = inv * inv * this.sx + 2 * inv * u * cx + u * u * this.tx;
    const y = inv * inv * this.sy + 2 * inv * u * cy + u * u * this.ty;
    const vx = 2 * inv * (cx - this.sx) + 2 * u * (this.tx - cx);
    const vy = 2 * inv * (cy - this.sy) + 2 * u * (this.ty - cy);
    return { x, y, angle: Math.atan2(vy, vx) };
  }

  update(dt: number): void {
    this.age += dt;
    const u = Math.min(1, this.age / this.duration);
    if (this.kind !== 'beam') {
      const pos = this.sample(u);
      this.trail.push({ x: pos.x, y: pos.y });
      if (this.trail.length > 12) this.trail.shift();
    }
    if (!this.impacted && u >= 1) {
      this.impacted = true;
      this.onImpact?.(this.tx, this.ty);
    }
  }

  drawBack(_ctx: CanvasRenderingContext2D): void {
    // Projectiles render primarily in front layer
  }

  drawFront(ctx: CanvasRenderingContext2D): void {
    const u = Math.min(1, this.age / this.duration);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    if (this.kind === 'beam') {
      const dx = this.tx - this.sx;
      const dy = this.ty - this.sy;
      const len = Math.hypot(dx, dy) * Math.min(1, u * 3.5);
      const ang = Math.atan2(dy, dx);
      const fade = u < 0.65 ? 1 : Math.max(0, (1 - u) / 0.35);
      ctx.translate(this.sx, this.sy);
      ctx.rotate(ang);

      ctx.globalAlpha = fade * 0.35;
      ctx.strokeStyle = this.palette.main;
      ctx.lineWidth = 18 * fade + 2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(len, 0);
      ctx.stroke();

      ctx.globalAlpha = fade * 0.78;
      ctx.strokeStyle = this.palette.bright;
      ctx.lineWidth = 7 * fade + 1;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(len, 0);
      ctx.stroke();

      ctx.globalAlpha = fade;
      ctx.strokeStyle = this.palette.core;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(len, 0);
      ctx.stroke();
      ctx.restore();
      return;
    }

    // Smooth tapered energy ribbon trail
    if (this.trail.length > 1) {
      for (let i = 1; i < this.trail.length; i++) {
        const frac = i / this.trail.length;
        ctx.strokeStyle = this.palette.main;
        ctx.globalAlpha = frac * 0.45;
        ctx.lineWidth = frac * 11;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(this.trail[i - 1].x, this.trail[i - 1].y);
        ctx.lineTo(this.trail[i].x, this.trail[i].y);
        ctx.stroke();
      }
    }

    const { x, y, angle } = this.sample(u);
    ctx.translate(x, y);
    ctx.rotate(angle);
    if (this.boltImg) {
      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = 1;
      const bw = 66;
      const bh = bw * (this.boltImg.height / this.boltImg.width);
      ctx.drawImage(this.boltImg, -bw * 0.74, -bh * 0.5, bw, bh);
    } else {
      ctx.fillStyle = this.palette.core;
      ctx.beginPath();
      ctx.ellipse(0, 0, 12, 4, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  isDone(): boolean {
    return this.age >= this.duration;
  }
}

export class ComboHealVfx implements VfxInstance {
  private particles: Particle[] = [];
  private age = 0;
  private readonly duration = 0.75;

  constructor(x: number, y: number, seed: number) {
    const rng = createSeededRng(seed);
    for (let i = 0; i < 14; i++) {
      this.particles.push({
        x: x + (rng() - 0.5) * 60,
        y: y + 24 + (rng() - 0.5) * 18,
        vx: (rng() - 0.5) * 24,
        vy: -55 - rng() * 55,
        age: rng() * 0.14,
        maxAge: 0.55 + rng() * 0.2,
        size: 2.5 + rng() * 2.5,
        drag: 0.7,
        gravity: -15,
      });
    }
  }

  update(dt: number): void {
    this.age += dt;
    for (const p of this.particles) {
      p.age += dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }
  }

  drawBack(_ctx: CanvasRenderingContext2D): void {}

  drawFront(ctx: CanvasRenderingContext2D): void {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const p of this.particles) {
      if (p.age < 0 || p.age >= p.maxAge) continue;
      const u = p.age / p.maxAge;
      const a = Math.sin(u * Math.PI);
      ctx.globalAlpha = a * 0.5;
      ctx.fillStyle = VFX_PALETTES.EMERALD.main;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * 2.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = a;
      ctx.fillStyle = VFX_PALETTES.EMERALD.core;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  isDone(): boolean {
    return this.age >= this.duration;
  }
}

export class CircuitCrashVfx implements VfxInstance {
  private particles: Particle[] = [];
  private age = 0;
  private readonly duration = 0.65;

  constructor(x: number, y: number, seed: number) {
    const rng = createSeededRng(seed);
    for (let i = 0; i < 16; i++) {
      const a = rng() * Math.PI * 2;
      const sp = 50 + rng() * 140;
      this.particles.push({
        x: x + (rng() - 0.5) * 28,
        y: y + (rng() - 0.5) * 28,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp - 40,
        age: 0,
        maxAge: 0.35 + rng() * 0.28,
        size: 2 + rng() * 2.5,
        drag: 0.25,
        gravity: 260,
      });
    }
  }

  update(dt: number): void {
    this.age += dt;
    for (const p of this.particles) {
      p.age += dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += p.gravity * dt;
    }
  }

  drawBack(_ctx: CanvasRenderingContext2D): void {}

  drawFront(ctx: CanvasRenderingContext2D): void {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const p of this.particles) {
      if (p.age >= p.maxAge) continue;
      const u = p.age / p.maxAge;
      const a = 1 - u;
      ctx.globalAlpha = a * 0.8;
      ctx.strokeStyle = VFX_PALETTES.AMBER.main;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(p.x - p.vx * 0.03, p.y - p.vy * 0.03);
      ctx.stroke();
    }
    ctx.restore();
  }

  isDone(): boolean {
    return this.age >= this.duration;
  }
}

// Persistent Aura Back / Front Sandwich Renderers (only active when Combo >= 2 or Boss Stage 5!)
export function drawAuraBackLayer(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  shadowY: number,
  rigSize: number,
  palette: VfxPalette,
  tSec: number
): void {
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';

  // Perspective-flattened ground rune ring anchored at root_shadow (scaleY: 0.38)
  ctx.save();
  ctx.translate(cx, shadowY);
  ctx.scale(1, 0.38);
  const rad = rigSize * 0.31;
  ctx.strokeStyle = palette.main;
  ctx.globalAlpha = 0.38 + 0.12 * Math.sin(tSec * 3.4);
  ctx.lineWidth = 3;
  ctx.setLineDash([12, 9]);
  ctx.lineDashOffset = -tSec * 28;
  ctx.beginPath();
  ctx.arc(0, 0, rad, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  // Back radial energy glow
  const grad = ctx.createRadialGradient(cx, cy, rigSize * 0.03, cx, cy, rigSize * 0.36);
  grad.addColorStop(0, palette.main);
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.globalAlpha = 0.22;
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(cx, cy, rigSize * 0.36, 0, Math.PI * 2);
  ctx.fill();

  // Back half of orbiting energy sparks (sin(theta) < 0)
  for (let i = 0; i < 6; i++) {
    const theta = tSec * 2.4 + (i * Math.PI * 2) / 6;
    if (Math.sin(theta) < 0) {
      const px = cx + Math.cos(theta) * rigSize * 0.31;
      const py = cy + Math.sin(theta) * rigSize * 0.1 + rigSize * 0.05;
      ctx.globalAlpha = 0.5;
      ctx.fillStyle = palette.main;
      ctx.beginPath();
      ctx.arc(px, py, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.restore();
}

export function drawAuraFrontLayer(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rigSize: number,
  palette: VfxPalette,
  tSec: number
): void {
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  // Front half of orbiting energy sparks (sin(theta) >= 0) — clears face
  for (let i = 0; i < 6; i++) {
    const theta = tSec * 2.4 + (i * Math.PI * 2) / 6;
    if (Math.sin(theta) >= 0) {
      const px = cx + Math.cos(theta) * rigSize * 0.31;
      const py = cy + Math.sin(theta) * rigSize * 0.1 + rigSize * 0.1;
      ctx.globalAlpha = 0.4;
      ctx.fillStyle = palette.main;
      ctx.beginPath();
      ctx.arc(px, py, 5.2, 0, Math.PI * 2);
      ctx.fill();

      ctx.globalAlpha = 0.95;
      ctx.fillStyle = palette.core;
      ctx.beginPath();
      ctx.arc(px, py, 2.3, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

export function drawNearMissHexShield(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rigSize: number,
  tSec: number,
  reducedMotion: boolean,
  shieldImg?: HTMLImageElement
): void {
  ctx.save();
  ctx.translate(cx, cy);

  // Preferred Runtime Asset: Ornate golden-and-sapphire crystalline shield dome (hollow center keeps face crystal clear)
  if (shieldImg && shieldImg.complete && shieldImg.naturalWidth > 0) {
    const breath = reducedMotion ? 1.0 : 1.0 + 0.018 * Math.sin(tSec * 3.4);
    const size = rigSize * 0.96 * breath;
    const rot = reducedMotion ? 0 : tSec * 0.24;
    ctx.rotate(rot);
    ctx.globalAlpha = reducedMotion ? 0.92 : 0.88 + 0.08 * Math.sin(tSec * 5.2);
    ctx.drawImage(shieldImg, -size / 2, -size / 2, size, size);
    ctx.restore();
    return;
  }

  // Graceful fallback only if shield PNG fails to load
  const r = rigSize * 0.39;
  const pulse = reducedMotion ? 0.85 : 0.72 + 0.2 * Math.sin(tSec * 8);

  ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    const a = (Math.PI / 3) * i - Math.PI / 6;
    const x = Math.cos(a) * r;
    const y = Math.sin(a) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();

  const grad = ctx.createRadialGradient(0, 0, r * 0.45, 0, 0, r);
  grad.addColorStop(0, 'rgba(251, 191, 36, 0.03)');
  grad.addColorStop(1, 'rgba(251, 191, 36, 0.22)');
  ctx.fillStyle = grad;
  ctx.fill();

  ctx.globalCompositeOperation = 'lighter';
  ctx.strokeStyle = VFX_PALETTES.AMBER.main;
  ctx.globalAlpha = pulse * 0.45;
  ctx.lineWidth = 6;
  ctx.stroke();

  ctx.strokeStyle = VFX_PALETTES.AMBER.bright;
  ctx.globalAlpha = pulse;
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.restore();
}

export function drawRaceEnergyBeam(
  ctx: CanvasRenderingContext2D,
  startX: number,
  headX: number,
  y: number,
  palette: VfxPalette,
  boltImg: HTMLImageElement | undefined,
  facing: 1 | -1
): void {
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';

  // Soft wide outer energy stream
  const grad = ctx.createLinearGradient(startX, y, headX, y);
  grad.addColorStop(0, 'rgba(0,0,0,0)');
  grad.addColorStop(0.55, palette.main);
  grad.addColorStop(1, palette.bright);

  ctx.strokeStyle = grad;
  ctx.globalAlpha = 0.42;
  ctx.lineWidth = 10;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(startX, y);
  ctx.lineTo(headX, y);
  ctx.stroke();

  // Crisp inner white-hot core line
  ctx.globalAlpha = 0.9;
  ctx.strokeStyle = palette.core;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(startX + (headX - startX) * 0.35, y);
  ctx.lineTo(headX, y);
  ctx.stroke();

  // Leading energy bolt sprite (0 deg right, rotated PI when facing -1)
  if (boltImg) {
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
    ctx.translate(headX, y);
    if (facing === -1) ctx.rotate(Math.PI);
    const bw = 64;
    const bh = bw * (boltImg.height / boltImg.width);
    ctx.drawImage(boltImg, -bw * 0.78, -bh * 0.5, bw, bh);
  }

  ctx.restore();
}
