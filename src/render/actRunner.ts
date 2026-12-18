import { IDLE_RESET_TRANSFORM, type PartTransform } from './rigConfig';

export type RigPose =
  | 'idle'
  | 'focus'
  | 'strike'
  | 'slow'
  | 'nearmiss'
  | 'telegraph'
  | 'victory'
  | 'crash';

export interface ActPhaseState {
  pose: RigPose;
  startedAtSec: number;
  freezeRemainingSec: number;
  hitFlashFrames: number;
  shakeAmp: number;
}

function easeOutExpo(t: number): number {
  return t >= 1 ? 1 : 1 - Math.pow(2, -10 * Math.max(0, t));
}

export class ActRunner {
  public playerPose: RigPose = 'idle';
  public botPose: RigPose = 'idle';
  public playerPoseStart = 0;
  public botPoseStart = 0;
  public freezeRemainingSec = 0;
  public playerHitFlashFrames = 0;
  public botHitFlashFrames = 0;
  public shakeAmp = 0;
  public shakeX = 0;
  public shakeY = 0;
  public pillarShakeAmp = 0;
  private shakeSeed = 1337;

  setPose(faction: 'player' | 'bot', pose: RigPose, nowSec: number): void {
    if (faction === 'player') {
      this.playerPose = pose;
      this.playerPoseStart = nowSec;
    } else {
      this.botPose = pose;
      this.botPoseStart = nowSec;
    }
  }

  triggerImpact(target: 'player' | 'bot' | 'both', shakePx: number, hitStopSec: number): void {
    this.shakeAmp = Math.max(this.shakeAmp, shakePx);
    this.freezeRemainingSec = Math.max(this.freezeRemainingSec, hitStopSec);
    if (target === 'player' || target === 'both') this.playerHitFlashFrames = 2;
    if (target === 'bot' || target === 'both') {
      this.botHitFlashFrames = 2;
      this.pillarShakeAmp = Math.max(this.pillarShakeAmp, 14.0);
    }
  }

  resetAll(): void {
    this.playerPose = 'idle';
    this.botPose = 'idle';
    this.freezeRemainingSec = 0;
    this.playerHitFlashFrames = 0;
    this.botHitFlashFrames = 0;
    this.shakeAmp = 0;
    this.shakeX = 0;
    this.shakeY = 0;
    this.pillarShakeAmp = 0;
  }

  step(dt: number, reducedMotion: boolean): boolean {
    if (reducedMotion) {
      this.freezeRemainingSec = 0;
      this.shakeAmp = 0;
      this.shakeX = 0;
      this.shakeY = 0;
      this.pillarShakeAmp = 0;
      return false;
    }

    if (this.pillarShakeAmp > 0.12) {
      this.pillarShakeAmp *= Math.pow(0.018, dt);
    } else {
      this.pillarShakeAmp = 0;
    }

    if (this.playerHitFlashFrames > 0) this.playerHitFlashFrames--;
    if (this.botHitFlashFrames > 0) this.botHitFlashFrames--;

    if (this.shakeAmp > 0.15) {
      // Deterministic LCG jitter (no Math.random in render hot-loop)
      this.shakeSeed = (this.shakeSeed * 1664525 + 1013904223) >>> 0;
      const rx = ((this.shakeSeed & 0xffff) / 0xffff) * 2 - 1;
      this.shakeSeed = (this.shakeSeed * 1664525 + 1013904223) >>> 0;
      const ry = ((this.shakeSeed & 0xffff) / 0xffff) * 2 - 1;
      this.shakeX = rx * this.shakeAmp;
      this.shakeY = ry * this.shakeAmp;
      this.shakeAmp *= Math.pow(0.06, dt);
    } else {
      this.shakeAmp = 0;
      this.shakeX = 0;
      this.shakeY = 0;
    }

    if (this.freezeRemainingSec > 0) {
      this.freezeRemainingSec = Math.max(0, this.freezeRemainingSec - dt);
      return true; // Hit-stop active
    }

    return false;
  }

  evaluatePartTransform(
    faction: 'player' | 'bot',
    partId: string,
    facing: 1 | -1,
    idlePeriod: number,
    lagSec: number,
    nowSec: number,
    reducedMotion: boolean
  ): PartTransform {
    // Rule L04 & L05: Explicit reset transform under reduced motion
    if (reducedMotion) {
      return { ...IDLE_RESET_TRANSFORM };
    }

    const pose = faction === 'player' ? this.playerPose : this.botPose;
    const poseStart = faction === 'player' ? this.playerPoseStart : this.botPoseStart;
    const elapsed = Math.max(0, nowSec - poseStart);

    // Training Pillar Rig specialized physics (Base stays 100% planted; Trunk pivots around 50/92% socket on hit!)
    if (partId.startsWith('pillar_')) {
      if (partId === 'pillar_base') {
        return { ...IDLE_RESET_TRANSFORM };
      }
      if (partId === 'pillar_aura_back') {
        const pulse = 0.96 + 0.05 * Math.sin(nowSec * 2.4);
        return {
          x: 0,
          y: 0,
          rotate: (nowSec * 18) % 360,
          scale: 1,
          scaleX: pulse,
          scaleY: pulse,
        };
      }
      if (partId === 'pillar_trunk_core') {
        let rot = Math.sin(nowSec * 36) * this.pillarShakeAmp;
        if (pose === 'crash') rot += 13;
        else if (pose === 'telegraph') rot += Math.sin(nowSec * 18) * 1.8;
        else if (pose === 'strike' && elapsed < 0.45) {
          rot -= Math.sin((elapsed / 0.45) * Math.PI) * 7.5;
        }
        return { x: 0, y: 0, rotate: rot, scale: 1, scaleX: 1, scaleY: 1 };
      }
      if (partId === 'pillar_crest_top') {
        let rot = Math.sin((nowSec - 0.05) * 36) * this.pillarShakeAmp * 1.35;
        const dy = Math.sin((nowSec - lagSec) * 2.5) * 1.4;
        if (pose === 'crash') rot += 19;
        return { x: 0, y: dy, rotate: rot, scale: 1, scaleX: 1, scaleY: 1 };
      }
    }

    if (partId.endsWith('_aura_back') && !partId.startsWith('pillar_')) {
      const pulse = 0.94 + 0.06 * Math.sin(nowSec * 2.2);
      return {
        x: 0,
        y: 0,
        rotate: (nowSec * 16 * facing) % 360,
        scale: 1,
        scaleX: pulse,
        scaleY: pulse,
      };
    }

    const lagT = nowSec - lagSec;
    const wave = Math.sin((lagT / idlePeriod) * Math.PI * 2);
    const baseWave = Math.sin((nowSec / idlePeriod) * Math.PI * 2);

    // Start cleanly from L04 origin (feet stay grounded on arena floor!)
    const isFullHumanoidBody = partId === 'hero_torso_body' || partId === 'boss_armor_torso' || partId === 'rival_torso_body';
    let x = IDLE_RESET_TRANSFORM.x;
    let y = isFullHumanoidBody ? 0 : wave * 3.8;
    let rotate = IDLE_RESET_TRANSFORM.rotate;
    let scaleX = IDLE_RESET_TRANSFORM.scaleX;
    let scaleY = IDLE_RESET_TRANSFORM.scaleY;

    const isWingNear =
      partId.includes('near') || partId.includes('staff') || partId.includes('halberd');
    const isWingFar = partId.includes('far') || partId.includes('cape');
    const isHead =
      partId.includes('head') || partId.includes('helm') || partId.includes('hat');
    const isBody =
      partId === 'body_core' || partId.includes('torso');
    const isCrown = partId === 'boss_crown_fx' || partId.includes('hat_crest');

    if (isBody) {
      scaleY = 1.0 + (isFullHumanoidBody ? 0.022 : 0.014) * (baseWave * 0.5 + 0.5);
      scaleX = 1.0 - (isFullHumanoidBody ? 0.012 : 0.008) * (baseWave * 0.5 + 0.5);
      if (isFullHumanoidBody) {
        rotate += Math.sin((nowSec / idlePeriod) * Math.PI * 2) * 0.9 * facing;
      }
    }
    if (isWingNear) rotate += -baseWave * 5.2 * facing;
    if (isWingFar) rotate += baseWave * 4.4 * facing;
    if (isHead) rotate += Math.sin(lagT * 1.9) * 2.0;
    if (isCrown) y = Math.sin((lagT / idlePeriod) * Math.PI * 2) * 6.5;

    if (pose === 'focus') {
      x += 3.5 * facing;
      if (isHead) rotate += 3.5 * facing;
      if (isWingNear) rotate -= 7.0 * facing;
    } else if (pose === 'strike') {
      // 4-phase Strike: Windup (0-0.13s) -> Snap (0.13-0.21s easeOutExpo) -> Hold/Hit-Stop (0.21-0.31s) -> Recovery (0.31-0.56s -> 0)
      if (elapsed < 0.13) {
        const p = elapsed / 0.13;
        x -= 13 * p * facing;
        rotate -= 7 * p * facing;
      } else if (elapsed < 0.21) {
        const p = easeOutExpo((elapsed - 0.13) / 0.08);
        x += (-13 + 31 * p) * facing;
        rotate += (-7 + 15 * p) * facing;
      } else if (elapsed < 0.31) {
        x += 18 * facing;
        rotate += 8 * facing;
      } else if (elapsed < 0.56) {
        const p = (elapsed - 0.31) / 0.25;
        x += 18 * (1 - p) * facing;
        rotate += 8 * (1 - p) * facing;
      }
      // After 0.56s: naturally settles back to clean idle/L04 origin (repeat: 0)
    } else if (pose === 'slow') {
      const p = Math.min(1, elapsed / 0.44);
      const recoil = Math.sin(p * Math.PI) * 13;
      x -= recoil * facing;
      rotate -= recoil * 0.38 * facing;
    } else if (pose === 'telegraph') {
      const pulse = Math.sin(nowSec * 18);
      x += pulse * 2.0;
      if (isWingNear || isWingFar) rotate += pulse * 6.5;
    } else if (pose === 'victory') {
      y -= 8 + Math.abs(Math.sin(nowSec * 4.8)) * 8;
      if (isWingNear) rotate -= 12 * facing;
      if (isWingFar) rotate += 12 * facing;
    } else if (pose === 'crash') {
      y += 11;
      rotate += (isHead ? 16 : 9) * facing;
      x -= 7 * facing;
    }

    return { x, y, rotate, scale: 1, scaleX, scaleY };
  }
}
