let audioCtx: AudioContext | null = null;

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (Ctx) audioCtx = new Ctx();
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

class SakugaAudioEngine {
  enabled = true;

  private tone(freq: number, endFreq: number, dur: number, type: OscillatorType, vol = 0.08) {
    if (!this.enabled) return;
    const ctx = getCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(25, endFreq), now + dur);
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  private noise(dur: number, vol = 0.06) {
    if (!this.enabled) return;
    const ctx = getCtx();
    if (!ctx) return;
    const size = Math.floor(ctx.sampleRate * dur);
    const buffer = ctx.createBuffer(1, size, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < size; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / size);
    }
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const gain = ctx.createGain();
    gain.gain.value = vol;
    src.connect(gain);
    gain.connect(ctx.destination);
    src.start();
  }

  click() {
    this.tone(420, 180, 0.055, 'triangle', 0.045);
  }

  slash() {
    this.noise(0.11, 0.06);
    this.tone(520, 110, 0.12, 'sawtooth', 0.05);
  }

  crit() {
    this.noise(0.16, 0.09);
    this.tone(240, 65, 0.22, 'sawtooth', 0.08);
    this.tone(880, 1320, 0.12, 'square', 0.04);
  }

  rageCutIn() {
    this.tone(110, 290, 0.42, 'sawtooth', 0.09);
    this.tone(587, 880, 0.35, 'triangle', 0.06);
  }

  impactFrame() {
    this.noise(0.24, 0.14);
    this.tone(140, 32, 0.28, 'sine', 0.14);
  }

  ringCast() {
    this.tone(392, 784, 0.38, 'triangle', 0.09);
    this.tone(523.25, 1046.5, 0.45, 'sine', 0.07);
  }

  boxOpen(isVip: boolean) {
    if (isVip) {
      this.tone(440, 880, 0.25, 'triangle', 0.08);
      setTimeout(() => this.tone(659, 1318, 0.32, 'sine', 0.08), 110);
      setTimeout(() => this.tone(880, 1760, 0.45, 'triangle', 0.07), 220);
    } else {
      this.noise(0.08, 0.05);
      this.tone(320, 480, 0.14, 'triangle', 0.06);
    }
  }

  victory() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      setTimeout(() => this.tone(n, n * 1.01, 0.26, 'triangle', 0.08), idx * 95);
    });
  }

  defeat() {
    const notes = [293.66, 261.63, 220.0];
    notes.forEach((n, idx) => {
      setTimeout(() => this.tone(n, n * 0.96, 0.3, 'sawtooth', 0.055), idx * 140);
    });
  }
}

export const sfx = new SakugaAudioEngine();
