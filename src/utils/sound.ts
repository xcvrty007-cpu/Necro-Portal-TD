class SoundEngine {
  private ctx: AudioContext | null = null;
  public muted = false;
  private lastShotAt = 0;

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

  public playTone(
    freq: number,
    endFreq: number,
    duration: number,
    type: OscillatorType = 'triangle',
    gainVal = 0.06,
    throttleMs = 0
  ) {
    const nowMs = performance.now();
    if (throttleMs > 0 && nowMs - this.lastShotAt < throttleMs) return;
    if (throttleMs > 0) this.lastShotAt = nowMs;

    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);

    gain.gain.setValueAtTime(gainVal, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration);
  }

  public playBuild() {
    this.playTone(320, 520, 0.12, 'triangle', 0.08);
  }

  public playUpgrade() {
    this.playTone(440, 880, 0.18, 'sine', 0.09);
  }

  public playMerge() {
    this.playTone(392, 784, 0.28, 'triangle', 0.11);
    setTimeout(() => this.playTone(587, 1174, 0.25, 'sine', 0.09), 90);
  }

  public playShot(kind: 'arrow' | 'gun' | 'sniper' | 'magic' | 'laser' | 'rock') {
    if (kind === 'arrow') this.playTone(620, 260, 0.07, 'triangle', 0.035, 70);
    else if (kind === 'gun') this.playTone(280, 90, 0.08, 'square', 0.04, 70);
    else if (kind === 'sniper') this.playTone(190, 55, 0.22, 'sawtooth', 0.08, 60);
    else if (kind === 'magic') this.playTone(540, 320, 0.11, 'sine', 0.045, 75);
    else if (kind === 'laser') this.playTone(880, 740, 0.05, 'sine', 0.025, 95);
    else if (kind === 'rock') this.playTone(130, 50, 0.3, 'sawtooth', 0.08, 120);
  }

  public playBossRoar() {
    this.playTone(120, 42, 0.55, 'sawtooth', 0.12);
  }

  public playVictory() {
    [523, 659, 784, 1046].forEach((f, idx) => {
      setTimeout(() => this.playTone(f, f * 1.02, 0.22, 'triangle', 0.09), idx * 110);
    });
  }
}

export const soundFX = new SoundEngine();
