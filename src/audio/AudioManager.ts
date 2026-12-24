import type { CarSpec } from '../cars/specs';

export class AudioManager {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private engineGain: GainNode | null = null;
  private engineOsc1: OscillatorNode | null = null;
  private engineOsc2: OscillatorNode | null = null;
  private engineFilter: BiquadFilterNode | null = null;

  private windGain: GainNode | null = null;
  private windFilter: BiquadFilterNode | null = null;
  private screechGain: GainNode | null = null;
  private gravelGain: GainNode | null = null;

  private hornOsc1: OscillatorNode | null = null;
  private hornOsc2: OscillatorNode | null = null;
  private hornGain: GainNode | null = null;

  private masterVolume = 0.8;
  private engineVolume = 0.75;
  private ambienceVolume = 0.55;
  private uiVolume = 0.6;
  private muted = false;
  private drivingActive = false;

  public unlock(): void {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      return;
    }
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : this.masterVolume;
      this.masterGain.connect(this.ctx.destination);
    } catch {
      this.ctx = null;
    }
  }

  public setVolumes(master: number, ui: number, muted: boolean, engine = 0.75, ambience = 0.55): void {
    this.masterVolume = master;
    this.uiVolume = ui;
    this.engineVolume = engine;
    this.ambienceVolume = ambience;
    this.muted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(muted ? 0 : master, this.ctx.currentTime, 0.04);
    }
  }

  private createNoiseBuffer(durationSec = 2): AudioBuffer | null {
    if (!this.ctx) return null;
    const len = Math.floor(this.ctx.sampleRate * durationSec);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buf;
  }

  public startDrivingAudio(spec: CarSpec): void {
    if (!this.ctx || !this.masterGain) return;
    this.stopDrivingAudio();

    const now = this.ctx.currentTime;

    // Engine synth (2 oscillators -> lowpass -> gain)
    this.engineFilter = this.ctx.createBiquadFilter();
    this.engineFilter.type = 'lowpass';
    this.engineFilter.frequency.value = 340;
    this.engineFilter.Q.value = 2.4;

    this.engineGain = this.ctx.createGain();
    this.engineGain.gain.value = 0.0;

    this.engineOsc1 = this.ctx.createOscillator();
    this.engineOsc1.type = 'sawtooth';
    this.engineOsc1.frequency.setValueAtTime(spec.engineBaseHz, now);

    this.engineOsc2 = this.ctx.createOscillator();
    this.engineOsc2.type = 'triangle';
    this.engineOsc2.frequency.setValueAtTime(spec.engineBaseHz * 2.01, now);

    this.engineOsc1.connect(this.engineFilter);
    this.engineOsc2.connect(this.engineFilter);
    this.engineFilter.connect(this.engineGain);
    this.engineGain.connect(this.masterGain);

    this.engineOsc1.start(now);
    this.engineOsc2.start(now);

    // Noise sources for wind, tyre screech, and gravel
    const noiseBuf = this.createNoiseBuffer(2);
    if (noiseBuf) {
      const windSrc = this.ctx.createBufferSource();
      windSrc.buffer = noiseBuf;
      windSrc.loop = true;
      this.windFilter = this.ctx.createBiquadFilter();
      this.windFilter.type = 'bandpass';
      this.windFilter.frequency.value = 360;
      this.windFilter.Q.value = 0.8;
      this.windGain = this.ctx.createGain();
      this.windGain.gain.value = 0;
      windSrc.connect(this.windFilter);
      this.windFilter.connect(this.windGain);
      this.windGain.connect(this.masterGain);
      windSrc.start(now);

      const screechSrc = this.ctx.createBufferSource();
      screechSrc.buffer = noiseBuf;
      screechSrc.loop = true;
      const screechFilter = this.ctx.createBiquadFilter();
      screechFilter.type = 'bandpass';
      screechFilter.frequency.value = 1850;
      screechFilter.Q.value = 8;
      this.screechGain = this.ctx.createGain();
      this.screechGain.gain.value = 0;
      screechSrc.connect(screechFilter);
      screechFilter.connect(this.screechGain);
      this.screechGain.connect(this.masterGain);
      screechSrc.start(now);

      const gravelSrc = this.ctx.createBufferSource();
      gravelSrc.buffer = noiseBuf;
      gravelSrc.loop = true;
      const gravelFilter = this.ctx.createBiquadFilter();
      gravelFilter.type = 'lowpass';
      gravelFilter.frequency.value = 720;
      this.gravelGain = this.ctx.createGain();
      this.gravelGain.gain.value = 0;
      gravelSrc.connect(gravelFilter);
      gravelFilter.connect(this.gravelGain);
      this.gravelGain.connect(this.masterGain);
      gravelSrc.start(now);
    }

    this.drivingActive = true;
    this.playStarterSound();
  }

  public updateDrivingAudio(
    spec: CarSpec,
    rpmNorm: number,
    throttle: number,
    speedKmh: number,
    slipAmount: number,
    offRoad: boolean,
    paused: boolean,
  ): void {
    if (!this.drivingActive || !this.ctx || !this.engineGain || !this.engineOsc1 || !this.engineOsc2) {
      return;
    }
    const now = this.ctx.currentTime;
    if (paused || this.muted) {
      this.engineGain.gain.setTargetAtTime(0, now, 0.05);
      this.windGain?.gain.setTargetAtTime(0, now, 0.05);
      this.screechGain?.gain.setTargetAtTime(0, now, 0.05);
      this.gravelGain?.gain.setTargetAtTime(0, now, 0.05);
      return;
    }

    const baseHz = spec.engineBaseHz + rpmNorm * (spec.engineMaxHz - spec.engineBaseHz);
    this.engineOsc1.frequency.setTargetAtTime(baseHz, now, 0.04);
    this.engineOsc2.frequency.setTargetAtTime(baseHz * 2.02, now, 0.04);
    if (this.engineFilter) {
      this.engineFilter.frequency.setTargetAtTime(280 + rpmNorm * 820 + throttle * 260, now, 0.05);
    }
    const eVol = (0.04 + throttle * 0.055 + rpmNorm * 0.04) * this.engineVolume;
    this.engineGain.gain.setTargetAtTime(eVol, now, 0.05);

    const speedNorm = Math.min(1, speedKmh / 140);
    if (this.windGain && this.windFilter) {
      this.windFilter.frequency.setTargetAtTime(260 + speedNorm * 680, now, 0.08);
      this.windGain.gain.setTargetAtTime(speedNorm * speedNorm * 0.09 * this.ambienceVolume, now, 0.08);
    }
    if (this.screechGain) {
      this.screechGain.gain.setTargetAtTime(Math.min(1, slipAmount) * 0.065 * this.engineVolume, now, 0.04);
    }
    if (this.gravelGain) {
      this.gravelGain.gain.setTargetAtTime(offRoad ? speedNorm * 0.08 * this.ambienceVolume : 0, now, 0.05);
    }
  }

  public stopDrivingAudio(): void {
    this.drivingActive = false;
    this.setHorn(false, 515, 650);
    try {
      this.engineOsc1?.stop();
      this.engineOsc2?.stop();
    } catch {
      // Ignore already stopped oscillators.
    }
    this.engineOsc1 = null;
    this.engineOsc2 = null;
    this.engineGain = null;
    this.engineFilter = null;
    this.windGain = null;
    this.screechGain = null;
    this.gravelGain = null;
  }

  public setHorn(active: boolean, baseHz: number, harmonicHz: number): void {
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    if (active && !this.muted) {
      if (!this.hornGain) {
        this.hornGain = this.ctx.createGain();
        this.hornGain.gain.setValueAtTime(0.001, now);
        const lp = this.ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.value = 2100;
        this.hornOsc1 = this.ctx.createOscillator();
        this.hornOsc1.type = 'sawtooth';
        this.hornOsc1.frequency.value = baseHz;
        this.hornOsc2 = this.ctx.createOscillator();
        this.hornOsc2.type = 'triangle';
        this.hornOsc2.frequency.value = harmonicHz;
        this.hornOsc1.connect(lp);
        this.hornOsc2.connect(lp);
        lp.connect(this.hornGain);
        this.hornGain.connect(this.masterGain);
        this.hornOsc1.start(now);
        this.hornOsc2.start(now);
      }
      this.hornGain.gain.setTargetAtTime(0.095, now, 0.015);
    } else if (this.hornGain) {
      const g = this.hornGain;
      const o1 = this.hornOsc1;
      const o2 = this.hornOsc2;
      g.gain.setTargetAtTime(0.0001, now, 0.02);
      window.setTimeout(() => {
        try {
          o1?.stop();
          o2?.stop();
        } catch {
          // ignore
        }
      }, 90);
      this.hornGain = null;
      this.hornOsc1 = null;
      this.hornOsc2 = null;
    }
  }

  private playStarterSound(): void {
    if (this.muted || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(110, now);
    osc.frequency.exponentialRampToValueAtTime(240, now + 0.14);
    osc.frequency.exponentialRampToValueAtTime(140, now + 0.34);
    g.gain.setValueAtTime(0.04, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.38);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.4);
  }

  public playCollisionThud(intensity: number): void {
    if (this.muted || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(115, now);
    osc.frequency.exponentialRampToValueAtTime(38, now + 0.16);
    const vol = Math.min(0.22, 0.05 + intensity * 0.15);
    g.gain.setValueAtTime(vol, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.19);
  }

  public playIndicatorClick(): void {
    if (this.muted || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(760, now);
    g.gain.setValueAtTime(0.025 * this.uiVolume, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.018);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.02);
  }

  public playClick(): void {
    if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(240, now + 0.045);

    const vol = Math.max(0.001, this.masterVolume * this.uiVolume * 0.14);
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.05);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.055);
  }
}
