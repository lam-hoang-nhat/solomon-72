import type { GraphicsSettings } from '../types/game';

export type BgmMode = 'none' | 'hub' | 'battle';

export type SfxId =
  | 'click'
  | 'step'
  | 'slash'
  | 'ranged'
  | 'hit'
  | 'crit'
  | 'dodge'
  | 'heal'
  | 'shield'
  | 'stealth'
  | 'ko'
  | 'revive'
  | 'cutin'
  | 'impact'
  | 'ring'
  | 'box_q1'
  | 'box_q2'
  | 'box_q3'
  | 'box_q4'
  | 'victory'
  | 'defeat';

const MAX_ACTIVE_VOICES = 14;

/**
 * Hybrid Web Audio API Sound & Procedural BGM Engine (`SakugaAudioEngine`):
 * - 3 independent volume channels (`Master`, `BGM`, `SFX`) routed through `DynamicsCompressorNode`
 * - Mobile touch/pointer auto-unlock + `visibilitychange` auto-suspend/resume
 * - Polyphony limiter (`MAX_ACTIVE_VOICES`) to prevent distortion during 6v6 AoE bursts
 * - Optional `./assets/sfx/{id}.ogg` sample playback with real-time procedural synth default
 * - Frame-accurate Sakuga SFX including 40ms "Vacuum Drop" -> Sub-Bass Impact Boom
 * - 2 lightweight procedural BGM tracks (`hub` Sanctum & `battle` 6v6 Clash)
 */
export class SakugaAudioEngine {
  enabled = true;
  masterVolume = 0.85;
  bgmVolume = 0.45;
  sfxVolume = 0.8;

  private ctx: AudioContext | null = null;
  private compressor: DynamicsCompressorNode | null = null;
  private masterGain: GainNode | null = null;
  private bgmGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;

  private activeVoices = 0;
  private bgmMode: BgmMode = 'none';
  private bgmTimer: number | null = null;
  private bgmStep = 0;
  private lifecycleBound = false;

  private sampleBuffers = new Map<SfxId, AudioBuffer>();
  private missingSamples = new Set<SfxId>();

  constructor() {
    this.bindBrowserLifecycle();
  }

  private bindBrowserLifecycle() {
    if (this.lifecycleBound || typeof window === 'undefined' || typeof document === 'undefined') return;
    this.lifecycleBound = true;

    const unlock = () => {
      const ctx = this.ensureGraph();
      if (ctx && ctx.state === 'suspended' && !document.hidden) {
        ctx.resume().catch(() => {});
      }
      if (this.bgmMode !== 'none' && this.bgmTimer === null && this.enabled) {
        this.startBgmLoop();
      }
    };

    window.addEventListener('pointerdown', unlock, { passive: true });
    window.addEventListener('touchstart', unlock, { passive: true });
    window.addEventListener('keydown', unlock, { passive: true });

    document.addEventListener('visibilitychange', () => {
      if (!this.ctx) return;
      if (document.hidden) {
        this.stopBgmLoop();
        this.ctx.suspend().catch(() => {});
      } else if (this.enabled) {
        this.ctx.resume().catch(() => {});
        if (this.bgmMode !== 'none') this.startBgmLoop();
      }
    });
  }

  private ensureGraph(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const Ctx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctx) return null;
      const ctx = new Ctx();
      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -16;
      comp.knee.value = 18;
      comp.ratio.value = 6;
      comp.attack.value = 0.003;
      comp.release.value = 0.18;

      const master = ctx.createGain();
      const bgm = ctx.createGain();
      const sfx = ctx.createGain();

      bgm.connect(master);
      sfx.connect(master);
      master.connect(comp);
      comp.connect(ctx.destination);

      this.ctx = ctx;
      this.compressor = comp;
      this.masterGain = master;
      this.bgmGain = bgm;
      this.sfxGain = sfx;
      this.applyGainValues();
    }
    if (this.ctx.state === 'suspended' && typeof document !== 'undefined' && !document.hidden) {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private applyGainValues() {
    if (!this.ctx || !this.masterGain || !this.bgmGain || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    const masterTarget = this.enabled ? Math.max(0, Math.min(1, this.masterVolume)) : 0;
    this.masterGain.gain.setTargetAtTime(masterTarget, now, 0.015);
    this.bgmGain.gain.setTargetAtTime(Math.max(0, Math.min(1, this.bgmVolume)), now, 0.02);
    this.sfxGain.gain.setTargetAtTime(Math.max(0, Math.min(1, this.sfxVolume)), now, 0.015);
  }

  syncSettings(
    settings: Pick<GraphicsSettings, 'soundEnabled' | 'masterVolume' | 'bgmVolume' | 'sfxVolume'>,
  ) {
    this.enabled = settings.soundEnabled;
    this.masterVolume = settings.masterVolume ?? 0.85;
    this.bgmVolume = settings.bgmVolume ?? 0.45;
    this.sfxVolume = settings.sfxVolume ?? 0.8;
    this.applyGainValues();

    if (!this.enabled || this.masterVolume <= 0.001 || this.bgmVolume <= 0.001) {
      this.stopBgmLoop();
    } else if (this.bgmMode !== 'none' && this.bgmTimer === null) {
      this.startBgmLoop();
    }
  }

  /** Attempt optional `.ogg` sample playback from `./assets/sfx/{id}.ogg` if present */
  private tryPlayOptionalSample(id: SfxId, vol = 0.8): boolean {
    if (!this.enabled || !this.ctx || !this.sfxGain) return false;
    const cached = this.sampleBuffers.get(id);
    if (cached) {
      if (this.activeVoices >= MAX_ACTIVE_VOICES) return true;
      const src = this.ctx.createBufferSource();
      const gain = this.ctx.createGain();
      src.buffer = cached;
      gain.gain.value = vol;
      src.connect(gain);
      gain.connect(this.sfxGain);
      this.activeVoices++;
      src.onended = () => {
        this.activeVoices = Math.max(0, this.activeVoices - 1);
      };
      src.start();
      return true;
    }

    // Lazy background probe once per session if running over http(s)
    if (
      !this.missingSamples.has(id) &&
      typeof fetch !== 'undefined' &&
      typeof location !== 'undefined' &&
      location.protocol.startsWith('http')
    ) {
      this.missingSamples.add(id);
      fetch(`./assets/sfx/${id}.ogg`)
        .then((res) => {
          if (!res.ok) return null;
          const ct = res.headers.get('content-type') || '';
          if (ct.includes('text/html')) return null;
          return res.arrayBuffer();
        })
        .then((ab) => (ab && this.ctx ? this.ctx.decodeAudioData(ab) : null))
        .then((decoded) => {
          if (decoded) this.sampleBuffers.set(id, decoded);
        })
        .catch(() => {});
    }
    return false;
  }

  private playTone(
    freq: number,
    endFreq: number,
    dur: number,
    type: OscillatorType,
    vol = 0.14,
    delaySec = 0,
    bus: 'sfx' | 'bgm' = 'sfx',
  ) {
    if (!this.enabled) return;
    const ctx = this.ensureGraph();
    const targetBus = bus === 'bgm' ? this.bgmGain : this.sfxGain;
    if (!ctx || !targetBus) return;
    if (bus === 'sfx' && this.activeVoices >= MAX_ACTIVE_VOICES) return;

    const start = ctx.currentTime + delaySec;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(20, freq), start);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), start + dur);

    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(vol, start + Math.min(0.012, dur * 0.25));
    gain.gain.exponentialRampToValueAtTime(0.0008, start + dur);

    osc.connect(gain);
    gain.connect(targetBus);

    if (bus === 'sfx') {
      this.activeVoices++;
      osc.onended = () => {
        this.activeVoices = Math.max(0, this.activeVoices - 1);
      };
    }

    osc.start(start);
    osc.stop(start + dur + 0.02);
  }

  private playFilteredNoise(
    dur: number,
    vol = 0.12,
    filterFreq = 1400,
    filterType: BiquadFilterType = 'bandpass',
    delaySec = 0,
  ) {
    if (!this.enabled) return;
    const ctx = this.ensureGraph();
    if (!ctx || !this.sfxGain || this.activeVoices >= MAX_ACTIVE_VOICES) return;

    const start = ctx.currentTime + delaySec;
    const length = Math.max(64, Math.floor(ctx.sampleRate * dur));
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / length, 1.35);
    }

    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.setValueAtTime(filterFreq, start);
    filter.Q.value = 1.4;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(vol, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + dur);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);

    this.activeVoices++;
    src.onended = () => {
      this.activeVoices = Math.max(0, this.activeVoices - 1);
    };
    src.start(start);
  }

  // ===================== COMBAT & UI SFX =====================

  click() {
    if (this.tryPlayOptionalSample('click', 0.5)) return;
    this.playTone(480, 210, 0.05, 'triangle', 0.09);
  }

  stepRun() {
    if (this.tryPlayOptionalSample('step', 0.45)) return;
    this.playFilteredNoise(0.055, 0.07, 650, 'lowpass');
  }

  slash() {
    if (this.tryPlayOptionalSample('slash', 0.8)) return;
    this.playFilteredNoise(0.11, 0.15, 1850, 'bandpass');
    this.playTone(580, 115, 0.13, 'sawtooth', 0.12);
  }

  rangedShot() {
    if (this.tryPlayOptionalSample('ranged', 0.75)) return;
    this.playFilteredNoise(0.09, 0.1, 2600, 'highpass');
    this.playTone(760, 340, 0.14, 'triangle', 0.11);
  }

  hit() {
    if (this.tryPlayOptionalSample('hit', 0.8)) return;
    this.playFilteredNoise(0.09, 0.14, 920, 'lowpass');
    this.playTone(190, 62, 0.12, 'square', 0.12);
  }

  crit() {
    if (this.tryPlayOptionalSample('crit', 0.9)) return;
    this.playFilteredNoise(0.16, 0.2, 1600, 'bandpass');
    this.playTone(260, 58, 0.22, 'sawtooth', 0.18);
    this.playTone(920, 1480, 0.13, 'square', 0.1, 0.02);
  }

  dodge() {
    if (this.tryPlayOptionalSample('dodge', 0.75)) return;
    this.playFilteredNoise(0.12, 0.12, 3200, 'bandpass');
    this.playTone(360, 820, 0.11, 'sine', 0.1);
  }

  heal() {
    if (this.tryPlayOptionalSample('heal', 0.75)) return;
    this.playTone(523.25, 659.25, 0.18, 'sine', 0.11, 0);
    this.playTone(659.25, 1046.5, 0.24, 'triangle', 0.1, 0.08);
  }

  shield() {
    if (this.tryPlayOptionalSample('shield', 0.75)) return;
    this.playTone(330, 440, 0.2, 'triangle', 0.12);
    this.playTone(660, 880, 0.18, 'sine', 0.08, 0.04);
  }

  stealth() {
    if (this.tryPlayOptionalSample('stealth', 0.75)) return;
    this.playFilteredNoise(0.22, 0.12, 720, 'bandpass');
    this.playTone(240, 130, 0.24, 'sine', 0.09);
  }

  ko() {
    if (this.tryPlayOptionalSample('ko', 0.85)) return;
    this.playFilteredNoise(0.28, 0.16, 540, 'lowpass');
    this.playTone(165, 42, 0.34, 'sawtooth', 0.14);
  }

  revive() {
    if (this.tryPlayOptionalSample('revive', 0.9)) return;
    this.playFilteredNoise(0.26, 0.14, 1900, 'bandpass');
    [440, 554.37, 659.25, 880].forEach((f, i) => {
      this.playTone(f, f * 1.03, 0.24, 'triangle', 0.12, i * 0.06);
    });
  }

  /** Cut-in SFX: Sakuga ink-brush sweep + Goetia Sigil resonant bell */
  rageCutIn() {
    if (this.tryPlayOptionalSample('cutin', 0.9)) return;
    this.playFilteredNoise(0.24, 0.18, 1450, 'bandpass');
    this.playTone(130, 310, 0.32, 'sawtooth', 0.14);
    this.playTone(587.33, 587.33, 0.42, 'sine', 0.14, 0.04);
    this.playTone(1174.66, 1160, 0.36, 'triangle', 0.09, 0.05);
  }

  /**
   * Impact Frame SFX: 40ms "Vacuum Drop" silence ducking -> Sub-Bass Seismic Boom!
   */
  impactFrame() {
    if (this.tryPlayOptionalSample('impact', 0.95)) return;
    const ctx = this.ensureGraph();
    if (!ctx || !this.bgmGain || !this.sfxGain) return;

    const now = ctx.currentTime;
    // 40ms Vacuum Drop!
    this.bgmGain.gain.cancelScheduledValues(now);
    this.bgmGain.gain.setValueAtTime(0.001, now);
    this.bgmGain.gain.linearRampToValueAtTime(this.bgmVolume, now + 0.28);

    // Massive sub-bass boom + high-contrast ink shatter right after 40ms vacuum!
    this.playTone(148, 28, 0.36, 'sine', 0.32, 0.04);
    this.playTone(96, 24, 0.3, 'triangle', 0.24, 0.04);
    this.playFilteredNoise(0.24, 0.24, 1250, 'lowpass', 0.04);
  }

  ringCast() {
    if (this.tryPlayOptionalSample('ring', 0.85)) return;
    this.playTone(392, 784, 0.36, 'triangle', 0.14);
    this.playTone(587.33, 1174.66, 0.42, 'sine', 0.11, 0.05);
  }

  boxOpen(tierOrVip: boolean | 'q1' | 'q2' | 'q3' | 'q4') {
    const tier: 'q1' | 'q2' | 'q3' | 'q4' =
      typeof tierOrVip === 'boolean' ? (tierOrVip ? 'q4' : 'q1') : tierOrVip;
    const sampleId = `box_${tier}` as SfxId;
    if (this.tryPlayOptionalSample(sampleId, 0.85)) return;

    if (tier === 'q4' || tier === 'q3') {
      const chord = tier === 'q4' ? [440, 554.37, 659.25, 880, 1108.73] : [392, 493.88, 587.33, 783.99];
      this.playFilteredNoise(0.14, 0.12, 2400, 'highpass');
      chord.forEach((n, idx) => {
        this.playTone(n, n * 1.015, 0.32, 'triangle', 0.13, idx * 0.075);
      });
    } else if (tier === 'q2') {
      this.playTone(392, 587.33, 0.2, 'triangle', 0.11, 0);
      this.playTone(587.33, 783.99, 0.24, 'sine', 0.11, 0.09);
    } else {
      this.playFilteredNoise(0.08, 0.09, 1400, 'bandpass');
      this.playTone(330, 494, 0.16, 'triangle', 0.11);
    }
  }

  victory() {
    if (this.tryPlayOptionalSample('victory', 0.85)) return;
    [523.25, 659.25, 783.99, 1046.5].forEach((n, idx) => {
      this.playTone(n, n * 1.01, 0.28, 'triangle', 0.14, idx * 0.09);
    });
  }

  defeat() {
    if (this.tryPlayOptionalSample('defeat', 0.8)) return;
    [293.66, 261.63, 220.0, 174.61].forEach((n, idx) => {
      this.playTone(n, n * 0.96, 0.32, 'sawtooth', 0.1, idx * 0.13);
    });
  }

  // ===================== PROCEDURAL LOW-CPU BGM ENGINE =====================

  setBgmMode(mode: BgmMode) {
    if (this.bgmMode === mode) return;
    this.bgmMode = mode;
    this.bgmStep = 0;
    this.stopBgmLoop();
    if (mode !== 'none' && this.enabled && this.bgmVolume > 0.001 && this.masterVolume > 0.001) {
      this.startBgmLoop();
    }
  }

  private stopBgmLoop() {
    if (this.bgmTimer !== null && typeof window !== 'undefined') {
      window.clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
  }

  private startBgmLoop() {
    if (typeof window === 'undefined' || this.bgmTimer !== null || this.bgmMode === 'none') return;
    const intervalMs = this.bgmMode === 'battle' ? 220 : 420;

    // Mystical D-Phrygian Sanctum vs Driving 6v6 Combat Ostinato
    const hubScale = [146.83, 155.56, 196.0, 220.0, 261.63, 293.66, 220.0, 185.0];
    const battleBass = [73.42, 73.42, 77.78, 73.42, 87.31, 82.41, 77.78, 65.41];
    const battleLead = [293.66, 311.13, 369.99, 440.0, 392.0, 369.99, 311.13, 293.66];

    this.bgmTimer = window.setInterval(() => {
      if (!this.enabled || !this.ctx || this.ctx.state !== 'running') return;
      const step = this.bgmStep++;

      if (this.bgmMode === 'hub') {
        const note = hubScale[step % hubScale.length];
        this.playTone(note, note * 0.998, 0.38, 'sine', 0.075, 0, 'bgm');
        if (step % 4 === 0) {
          this.playTone(73.42, 73.42, 1.3, 'triangle', 0.055, 0, 'bgm');
        }
      } else if (this.bgmMode === 'battle') {
        const bass = battleBass[step % battleBass.length];
        this.playTone(bass, bass * 0.96, 0.18, 'sawtooth', 0.065, 0, 'bgm');
        if (step % 2 === 0) {
          // Taiko low pulse
          this.playTone(98, 42, 0.11, 'sine', 0.09, 0, 'bgm');
        }
        if (step % 3 === 0) {
          const lead = battleLead[(step / 3) % battleLead.length | 0];
          this.playTone(lead, lead * 1.005, 0.2, 'triangle', 0.05, 0, 'bgm');
        }
      }
    }, intervalMs);
  }
}

export const sfx = new SakugaAudioEngine();
