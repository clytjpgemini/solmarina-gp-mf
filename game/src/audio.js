export class SoundEngine {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.engineOsc = null;
    this.engineGain = null;
    this.muted = false;
  }

  unlock() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = this.muted ? 0 : 0.28;
    this.master.connect(this.ctx.destination);

    this.engineOsc = this.ctx.createOscillator();
    this.engineOsc.type = 'sawtooth';
    const filt = this.ctx.createBiquadFilter();
    filt.type = 'lowpass';
    filt.frequency.value = 340;
    this.engineGain = this.ctx.createGain();
    this.engineGain.gain.value = 0;
    this.engineOsc.connect(filt);
    filt.connect(this.engineGain);
    this.engineGain.connect(this.master);
    this.engineOsc.start();
  }

  setMuted(muted) {
    this.muted = muted;
    if (this.master) this.master.gain.value = muted ? 0 : 0.28;
  }

  updateEngine(speed, boosting, active) {
    if (!this.ctx || !this.engineOsc || !this.engineGain) return;
    const now = this.ctx.currentTime;
    if (!active) {
      this.engineGain.gain.setTargetAtTime(0, now, 0.08);
      return;
    }
    const freq = 58 + Math.min(60, Math.abs(speed)) * 2.1 + (boosting ? 38 : 0);
    this.engineOsc.frequency.setTargetAtTime(freq, now, 0.06);
    this.engineGain.gain.setTargetAtTime(0.06 + Math.min(1, Math.abs(speed) / 48) * 0.08, now, 0.06);
  }

  playTone(freq, dur, type = 'triangle', vol = 0.22, slideTo = null) {
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo !== null) osc.frequency.exponentialRampToValueAtTime(Math.max(40, slideTo), now + dur);
    g.gain.setValueAtTime(vol, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + dur);
    osc.connect(g);
    g.connect(this.master);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  playCountdown(isGo) {
    this.playTone(isGo ? 880 : 440, isGo ? 0.36 : 0.18, 'triangle', 0.32);
  }

  playHop() {
    this.playTone(180, 0.11, 'sine', 0.18, 360);
  }

  playDriftTier(tier) {
    this.playTone(380 + tier * 170, 0.12, 'triangle', 0.18);
  }

  playBoost(tier) {
    this.playTone(220 + tier * 70, 0.32, 'sawtooth', 0.22, 680 + tier * 160);
  }

  playPickup() {
    this.playTone(587, 0.10, 'triangle', 0.22);
    setTimeout(() => this.playTone(880, 0.16, 'triangle', 0.22), 70);
  }

  playFireDisc() {
    this.playTone(720, 0.22, 'sawtooth', 0.2, 260);
  }

  playDropHazard() {
    this.playTone(190, 0.18, 'square', 0.15, 95);
  }

  playShieldUp() {
    this.playTone(480, 0.24, 'sine', 0.22, 760);
  }

  playShieldBreak() {
    this.playTone(620, 0.25, 'triangle', 0.25, 160);
  }

  playOverdrive() {
    this.playTone(330, 0.45, 'sawtooth', 0.24, 990);
  }

  playLockWarning() {
    this.playTone(980, 0.07, 'square', 0.12);
  }

  playHitSpin() {
    this.playTone(520, 0.48, 'sawtooth', 0.28, 120);
  }

  playLap(isFinal) {
    this.playTone(523, 0.14, 'triangle', 0.24);
    setTimeout(() => this.playTone(659, 0.14, 'triangle', 0.24), 100);
    if (isFinal) setTimeout(() => this.playTone(784, 0.26, 'triangle', 0.28), 200);
  }

  playVictory() {
    [523, 659, 784, 1046].forEach((f, i) => {
      setTimeout(() => this.playTone(f, 0.28, 'triangle', 0.28), i * 115);
    });
  }
}
