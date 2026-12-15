class CyberSoundEngine {
  private ctx: AudioContext | null = null;
  private muted = false;

  setMuted(muted: boolean): void {
    this.muted = muted;
  }

  isMuted(): boolean {
    return this.muted;
  }

  private ensureContext(): AudioContext | null {
    if (this.muted) return null;
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private tone(
    freqStart: number,
    freqEnd: number,
    durationSec: number,
    type: OscillatorType = 'sine',
    gainPeak = 0.08,
    delaySec = 0
  ): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime + delaySec;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    if (freqEnd !== freqStart) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(30, freqEnd), now + durationSec);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainPeak, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + durationSec + 0.02);
  }

  playRoundStart(): void {
    this.tone(420, 620, 0.11, 'triangle', 0.06, 0);
    this.tone(620, 840, 0.12, 'sine', 0.05, 0.07);
  }

  playRaceStart(): void {
    this.tone(240, 760, 0.18, 'sawtooth', 0.045, 0);
    this.tone(520, 1040, 0.14, 'triangle', 0.05, 0.05);
  }

  playOvertake(): void {
    this.tone(880, 1320, 0.07, 'sine', 0.04, 0);
  }

  playTargetHit(): void {
    this.tone(180, 70, 0.16, 'triangle', 0.11, 0);
    this.tone(523.25, 659.25, 0.14, 'sine', 0.08, 0.03);
    this.tone(783.99, 1046.5, 0.22, 'triangle', 0.07, 0.09);
  }

  playValidSlow(): void {
    this.tone(440, 392, 0.16, 'sine', 0.06, 0);
    this.tone(392, 349.23, 0.18, 'triangle', 0.045, 0.08);
  }

  playNearMiss(): void {
    this.tone(560, 700, 0.09, 'triangle', 0.07, 0);
    this.tone(700, 520, 0.14, 'sine', 0.06, 0.06);
  }

  playComboUp(): void {
    this.tone(587.33, 880, 0.12, 'triangle', 0.07, 0);
    this.tone(880, 1174.66, 0.18, 'sine', 0.08, 0.09);
  }

  playTelegraph(): void {
    this.tone(310, 290, 0.08, 'sine', 0.035, 0);
  }

  playTimeoutOrCrash(): void {
    this.tone(260, 95, 0.28, 'sawtooth', 0.06, 0);
    this.tone(160, 62, 0.32, 'triangle', 0.07, 0.08);
  }

  playVictory(): void {
    [523.25, 659.25, 783.99, 1046.5].forEach((f, idx) => {
      this.tone(f, f * 1.01, 0.24, 'triangle', 0.08, idx * 0.09);
    });
  }

  playDefeat(): void {
    [392.0, 349.23, 311.13, 261.63].forEach((f, idx) => {
      this.tone(f, f * 0.98, 0.26, 'sine', 0.07, idx * 0.11);
    });
  }

  playLabStep(): void {
    this.tone(523.25, 783.99, 0.13, 'triangle', 0.06, 0);
    this.tone(783.99, 1046.5, 0.12, 'sine', 0.05, 0.07);
  }

  playTutorialTick(): void {
    this.tone(660, 740, 0.07, 'sine', 0.04, 0);
  }

  playPortalEnter(): void {
    [440, 554.37, 659.25, 880].forEach((f, idx) => {
      this.tone(f, f * 1.02, 0.22, 'triangle', 0.065, idx * 0.065);
    });
  }

  playBuildingHover(): void {
    this.tone(620, 760, 0.055, 'sine', 0.03, 0);
  }

  playBuildingEnter(): void {
    this.tone(523.25, 659.25, 0.14, 'triangle', 0.075, 0);
    this.tone(659.25, 987.77, 0.2, 'sine', 0.07, 0.07);
  }

  playLockedSlot(): void {
    this.tone(360, 460, 0.09, 'sine', 0.045, 0);
    this.tone(460, 390, 0.12, 'triangle', 0.04, 0.06);
  }

  playBlockSnap(): void {
    this.tone(480, 660, 0.06, 'triangle', 0.05, 0);
  }

  playStepTick(): void {
    this.tone(540, 620, 0.045, 'sine', 0.03, 0);
  }

  playStarEarned(): void {
    this.tone(659.25, 880, 0.11, 'triangle', 0.065, 0);
    this.tone(880, 1174.66, 0.14, 'sine', 0.065, 0.07);
  }

  playRelicDrop(): void {
    this.tone(587.33, 440, 0.09, 'triangle', 0.055, 0);
    this.tone(783.99, 659.25, 0.11, 'sine', 0.05, 0.08);
  }

  playRelicCollect(): void {
    [523.25, 659.25, 783.99, 1046.5].forEach((f, idx) => {
      this.tone(f, f * 1.03, 0.14, 'sine', 0.065, idx * 0.045);
    });
  }

  playCompassClick(): void {
    this.tone(360, 520, 0.055, 'triangle', 0.055, 0);
    this.tone(680, 620, 0.04, 'sine', 0.03, 0.025);
  }

  playStoneScanTick(stepIdx = 0): void {
    const base = 440 + Math.min(stepIdx, 6) * 65;
    this.tone(base, base * 1.15, 0.12, 'sine', 0.055, 0);
  }

  playStoneFallReject(): void {
    this.tone(240, 110, 0.24, 'sawtooth', 0.05, 0);
    this.tone(160, 75, 0.22, 'triangle', 0.06, 0.09);
  }

  playStarPop(starIdx: number): void {
    const notes = [523.25, 659.25, 880.0];
    const f = notes[Math.max(0, Math.min(2, starIdx))];
    this.tone(f, f * 1.04, 0.18, 'triangle', 0.08, 0);
    this.tone(f * 1.5, f * 1.52, 0.16, 'sine', 0.05, 0.05);
  }

  dispose(): void {
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
    }
  }
}

export const soundFx = new CyberSoundEngine();
