/**
 * Procedural Web Audio synthesizer for AGAL – The Last Flame.
 * Handles browser autoplay unlock, master/music/SFX volume, ambient tanpura-inspired drone,
 * flute-like pentatonic phrases, wind gusts, flame crackle, footsteps, lamp ignition,
 * puzzle completion, NPC chime, and Mahadeepam victory fanfare.
 */
export class AudioManager {
  constructor(settings) {
    this.settings = settings;
    this.ctx = null;
    this.unlocked = false;
    this.masterGain = null;
    this.musicGain = null;
    this.sfxGain = null;
    this.windGain = null;
    this.windFilter = null;
    this.crackleGain = null;
    this.musicTimer = null;
    this.stepCooldown = 0;
    this.noiseBuffer = null;
  }

  unlock() {
    if (this.unlocked) {
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return;
    }
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;

    this.ctx = new AudioCtx();
    this.masterGain = this.ctx.createGain();
    this.musicGain = this.ctx.createGain();
    this.sfxGain = this.ctx.createGain();

    this.musicGain.connect(this.masterGain);
    this.sfxGain.connect(this.masterGain);
    this.masterGain.connect(this.ctx.destination);

    this.noiseBuffer = this._createNoiseBuffer(2.0);
    this._setupAmbientLoops();
    this.applySettings(this.settings);
    this.unlocked = true;
    this._startMusicLoop();
  }

  _createNoiseBuffer(durationSec) {
    const length = Math.floor(this.ctx.sampleRate * durationSec);
    const buffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let lastOut = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      data[i] = (lastOut + 0.04 * white) / 1.04;
      lastOut = data[i];
    }
    return buffer;
  }

  _setupAmbientLoops() {
    // Wind loop (filtered pink-ish noise)
    const windSrc = this.ctx.createBufferSource();
    windSrc.buffer = this.noiseBuffer;
    windSrc.loop = true;

    this.windFilter = this.ctx.createBiquadFilter();
    this.windFilter.type = 'bandpass';
    this.windFilter.frequency.value = 340;
    this.windFilter.Q.value = 1.6;

    this.windGain = this.ctx.createGain();
    this.windGain.gain.value = 0.03;

    windSrc.connect(this.windFilter);
    this.windFilter.connect(this.windGain);
    this.windGain.connect(this.sfxGain);
    windSrc.start();

    // Gentle flame crackle bed
    const crackleSrc = this.ctx.createBufferSource();
    crackleSrc.buffer = this.noiseBuffer;
    crackleSrc.loop = true;
    const crackleFilter = this.ctx.createBiquadFilter();
    crackleFilter.type = 'highpass';
    crackleFilter.frequency.value = 1400;
    this.crackleGain = this.ctx.createGain();
    this.crackleGain.gain.value = 0.014;
    crackleSrc.connect(crackleFilter);
    crackleFilter.connect(this.crackleGain);
    this.crackleGain.connect(this.sfxGain);
    crackleSrc.start();

    // Warm atmospheric drone (Sa - Pa - Sa, culturally respectful meditative hum)
    const droneFreqs = [130.81, 196.0, 261.63];
    for (const freq of droneFreqs) {
      const osc = this.ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = freq;
      const g = this.ctx.createGain();
      g.gain.value = freq === 130.81 ? 0.045 : 0.022;
      osc.connect(g);
      g.connect(this.musicGain);
      osc.start();
    }
  }

  _startMusicLoop() {
    // Gentle South-Indian-inspired pentatonic melodic motif (C4, D4, E4, G4, A4, C5)
    const scale = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25];
    const pattern = [0, 2, 3, 4, 3, 2, 1, 0, 2, 4, 5, 4, 3, 2];
    let step = 0;

    const tick = () => {
      if (!this.ctx || this.ctx.state !== 'running') return;
      const freq = scale[pattern[step % pattern.length]];
      step++;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now);

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 1100;

      const env = this.ctx.createGain();
      env.gain.setValueAtTime(0.0001, now);
      env.gain.exponentialRampToValueAtTime(0.055, now + 0.35);
      env.gain.exponentialRampToValueAtTime(0.0001, now + 2.2);

      osc.connect(filter);
      filter.connect(env);
      env.connect(this.musicGain);
      osc.start(now);
      osc.stop(now + 2.25);
    };

    this.musicTimer = setInterval(tick, 1950);
  }

  applySettings(settings) {
    this.settings = settings;
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const master = settings.muted ? 0 : settings.masterVolume;
    this.masterGain.gain.setTargetAtTime(master, now, 0.05);
    this.musicGain.gain.setTargetAtTime(settings.musicVolume, now, 0.05);
    this.sfxGain.gain.setTargetAtTime(settings.sfxVolume, now, 0.05);
  }

  updateEnvironment(windIntensity, flameStability, dt) {
    if (this.stepCooldown > 0) this.stepCooldown -= dt;
    if (!this.ctx || !this.windGain) return;
    const now = this.ctx.currentTime;
    const windVol = 0.02 + windIntensity * 0.14;
    this.windGain.gain.setTargetAtTime(windVol, now, 0.15);
    this.windFilter.frequency.setTargetAtTime(260 + windIntensity * 620, now, 0.15);
    const crackleVol = 0.008 + (flameStability / 100) * 0.018;
    this.crackleGain.gain.setTargetAtTime(crackleVol, now, 0.15);
  }

  playFootstep(running = false) {
    if (!this.ctx || this.stepCooldown > 0) return;
    this.stepCooldown = running ? 0.25 : 0.39;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(115, now);
    osc.frequency.exponentialRampToValueAtTime(48, now + 0.07);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.055, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.09);
  }

  playLampIgnite() {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    // Soft flame whoosh (filtered noise burst)
    if (this.noiseBuffer) {
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(520, now);
      filter.frequency.exponentialRampToValueAtTime(1400, now + 0.25);
      const wg = this.ctx.createGain();
      wg.gain.setValueAtTime(0.001, now);
      wg.gain.exponentialRampToValueAtTime(0.12, now + 0.05);
      wg.gain.exponentialRampToValueAtTime(0.0001, now + 0.35);
      src.connect(filter);
      filter.connect(wg);
      wg.connect(this.sfxGain);
      src.start(now);
      src.stop(now + 0.36);
    }

    // Warm bell harmonic + magical sparkle
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((f, idx) => {
      const osc = this.ctx.createOscillator();
      osc.type = idx === 3 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(f, now + idx * 0.06);
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.001, now + idx * 0.06);
      g.gain.exponentialRampToValueAtTime(idx === 3 ? 0.07 : 0.1, now + idx * 0.06 + 0.04);
      g.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.06 + 0.55);
      osc.connect(g);
      g.connect(this.sfxGain);
      osc.start(now + idx * 0.06);
      osc.stop(now + idx * 0.06 + 0.6);
    });
  }

  playCoinReward() {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const notes = [880, 1174.66];
    notes.forEach((f, i) => {
      const osc = this.ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, now + i * 0.065);
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.001, now + i * 0.065);
      g.gain.exponentialRampToValueAtTime(0.065, now + i * 0.065 + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.065 + 0.32);
      osc.connect(g);
      g.connect(this.sfxGain);
      osc.start(now + i * 0.065);
      osc.stop(now + i * 0.065 + 0.35);
    });
  }

  playRestorationStage() {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const chord = [261.63, 329.63, 392.0, 523.25, 659.25];
    chord.forEach((f, i) => {
      const osc = this.ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, now + i * 0.08);
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.001, now + i * 0.08);
      g.gain.exponentialRampToValueAtTime(0.11, now + i * 0.08 + 0.06);
      g.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.08 + 1.1);
      osc.connect(g);
      g.connect(this.sfxGain);
      osc.start(now + i * 0.08);
      osc.stop(now + i * 0.08 + 1.15);
    });
  }

  playPuzzleSolved() {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const chord = [392.0, 493.88, 587.33, 783.99];
    chord.forEach((f, i) => {
      const osc = this.ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, now + i * 0.09);
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.001, now + i * 0.09);
      g.gain.exponentialRampToValueAtTime(0.14, now + i * 0.09 + 0.04);
      g.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.09 + 0.9);
      osc.connect(g);
      g.connect(this.sfxGain);
      osc.start(now + i * 0.09);
      osc.stop(now + i * 0.09 + 0.95);
    });
  }

  playDialogueBlip() {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(420, now);
    osc.frequency.exponentialRampToValueAtTime(510, now + 0.06);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.05, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.09);
  }

  playLevelComplete() {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const notes = [261.63, 329.63, 392.0, 523.25, 659.25];
    notes.forEach((f, i) => {
      const osc = this.ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, now + i * 0.11);
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.001, now + i * 0.11);
      g.gain.exponentialRampToValueAtTime(0.16, now + i * 0.11 + 0.05);
      g.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.11 + 1.2);
      osc.connect(g);
      g.connect(this.sfxGain);
      osc.start(now + i * 0.11);
      osc.stop(now + i * 0.11 + 1.25);
    });
  }

  playFinalBeacon() {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const notes = [196.0, 261.63, 329.63, 392.0, 523.25, 659.25, 783.99, 1046.5];
    notes.forEach((f, i) => {
      const osc = this.ctx.createOscillator();
      osc.type = i < 2 ? 'sawtooth' : 'sine';
      osc.frequency.setValueAtTime(f, now + i * 0.14);
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 1800;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.001, now + i * 0.14);
      g.gain.exponentialRampToValueAtTime(0.15, now + i * 0.14 + 0.08);
      g.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.14 + 2.4);
      osc.connect(filter);
      filter.connect(g);
      g.connect(this.sfxGain);
      osc.start(now + i * 0.14);
      osc.stop(now + i * 0.14 + 2.5);
    });
  }

  playExtinguish() {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(240, now);
    osc.frequency.exponentialRampToValueAtTime(65, now + 0.65);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.14, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.7);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.72);
  }

  playMonsterRoar() {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(110, now);
    osc.frequency.exponentialRampToValueAtTime(48, now + 1.15);

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(420, now);
    filter.frequency.exponentialRampToValueAtTime(140, now + 1.1);

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.exponentialRampToValueAtTime(0.18, now + 0.12);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 1.25);

    osc.connect(filter);
    filter.connect(g);
    g.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 1.3);
  }

  playMonsterHit() {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(185, now);
    osc.frequency.exponentialRampToValueAtTime(85, now + 0.4);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.11, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.42);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.45);
  }

  dispose() {
    if (this.musicTimer) clearInterval(this.musicTimer);
    if (this.ctx) this.ctx.close().catch(() => {});
  }
}
