/**
 * Procedural Web Audio Synthesizer for Gunbird STG
 * Generates all 80s/90s FM-style arcade music and sound effects on the fly!
 */

export class AudioManager {
  private ctx: AudioContext | null = null;
  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private masterGain: GainNode | null = null;

  private isMuted: boolean = false;
  private musicVolume: number = 0.45;
  private sfxVolume: number = 0.65;
  private masterVolume: number = 0.8;

  private currentTrack: 'title' | 'stage1' | 'stage2' | 'boss' | 'none' = 'none';
  private bgmIntervalId: number | null = null;
  private bgmStep: number = 0;
  private bgmTempo: number = 135;

  constructor() {
    // AudioContext will be lazily initialized on user interaction
  }

  public init() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') {
        this.ctx.resume();
      }
      return;
    }

    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx();

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.setValueAtTime(this.isMuted ? 0 : this.masterVolume, this.ctx.currentTime);
      this.masterGain.connect(this.ctx.destination);

      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.setValueAtTime(this.musicVolume, this.ctx.currentTime);
      this.musicGain.connect(this.masterGain);

      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.setValueAtTime(this.sfxVolume, this.ctx.currentTime);
      this.sfxGain.connect(this.masterGain);
    } catch {
      // Audio not supported in environment
    }
  }

  public toggleMute(): boolean {
    this.isMuted = !this.isMuted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setValueAtTime(this.isMuted ? 0 : this.masterVolume, this.ctx.currentTime);
    }
    return this.isMuted;
  }

  public getMuted(): boolean {
    return this.isMuted;
  }

  public setVolumes(master: number, music: number, sfx: number) {
    this.masterVolume = Math.max(0, Math.min(1, master));
    this.musicVolume = Math.max(0, Math.min(1, music));
    this.sfxVolume = Math.max(0, Math.min(1, sfx));

    if (this.ctx) {
      if (this.masterGain) {
        this.masterGain.gain.setValueAtTime(this.isMuted ? 0 : this.masterVolume, this.ctx.currentTime);
      }
      if (this.musicGain) {
        this.musicGain.gain.setValueAtTime(this.musicVolume, this.ctx.currentTime);
      }
      if (this.sfxGain) {
        this.sfxGain.gain.setValueAtTime(this.sfxVolume, this.ctx.currentTime);
      }
    }
  }

  // --- BGM Sequencer ---
  public playBGM(track: 'title' | 'stage1' | 'stage2' | 'boss' | 'none') {
    this.init();
    if (this.currentTrack === track) return;
    this.stopBGM();
    this.currentTrack = track;
    if (track === 'none' || !this.ctx) return;

    this.bgmStep = 0;
    this.bgmTempo = track === 'boss' ? 150 : track === 'stage2' ? 142 : track === 'stage1' ? 134 : 120;
    const stepDuration = (60 / this.bgmTempo) / 4; // 16th note in seconds

    this.bgmIntervalId = window.setInterval(() => {
      this.tickBGM();
    }, stepDuration * 1000);
  }

  public stopBGM() {
    if (this.bgmIntervalId !== null) {
      clearInterval(this.bgmIntervalId);
      this.bgmIntervalId = null;
    }
    this.currentTrack = 'none';
  }

  private tickBGM() {
    if (!this.ctx || !this.musicGain || this.isMuted) return;

    const step = this.bgmStep % 32;
    const bar = Math.floor(this.bgmStep / 32) % 4;

    if (this.currentTrack === 'stage1') {
      // Energetic heroic FM-style bassline in D minor / F major
      const bassNotes = [
        146.83, 146.83, 220.00, 146.83, // D3, D3, A3, D3
        174.61, 146.83, 196.00, 220.00, // F3, D3, G3, A3
        130.81, 130.81, 196.00, 130.81, // C3, C3, G3, C3
        164.81, 196.00, 220.00, 261.63  // E3, G3, A3, C4
      ];
      const bassFreq = bassNotes[step % 16];
      if (step % 2 === 0) {
        this.synthBassNote(bassFreq, 0.12, 'sawtooth');
      }

      // Melody lead
      if (bar === 0 || bar === 1) {
        const leadPattern: { [key: number]: number } = {
          0: 587.33, // D5
          4: 659.25, // E5
          8: 698.46, // F5
          12: 880.00, // A5
          16: 783.99, // G5
          20: 698.46, // F5
          24: 659.25, // E5
          28: 587.33  // D5
        };
        if (leadPattern[step]) {
          this.synthLeadNote(leadPattern[step], 0.22, 'square');
        }
      } else {
        const leadPattern2: { [key: number]: number } = {
          0: 880.00, // A5
          6: 1046.50, // C6
          12: 987.77, // B5
          16: 880.00, // A5
          22: 783.99, // G5
          26: 880.00  // A5
        };
        if (leadPattern2[step]) {
          this.synthLeadNote(leadPattern2[step], 0.25, 'triangle');
        }
      }

      // Snappy arcade hi-hat / snare rhythm
      if (step % 4 === 2) {
        this.synthSnare();
      } else if (step % 2 === 0) {
        this.synthHiHat(step % 8 === 0 ? 0.05 : 0.02);
      }
    } else if (this.currentTrack === 'boss') {
      // Intense, menacing chromatic drive in B minor / F#
      const bossBass = [
        123.47, 123.47, 130.81, 123.47, // B2, B2, C3, B2
        116.54, 123.47, 138.59, 123.47  // Bb2, B2, C#3, B2
      ];
      this.synthBassNote(bossBass[step % 8], 0.09, 'sawtooth', 0.22);

      // Warning siren-like arpeggios
      if (step % 4 === 0) {
        const sirenTones = [493.88, 523.25, 493.88, 587.33, 622.25, 587.33, 739.99, 493.88];
        this.synthLeadNote(sirenTones[(step / 4) % 8], 0.16, 'sawtooth', 0.18);
      }

      // Pounding heavy drum
      if (step % 8 === 0 || step % 8 === 4) {
        this.synthKick();
      }
      if (step % 8 === 4) {
        this.synthSnare(0.25);
      }
    } else if (this.currentTrack === 'title') {
      // Adventurous Steampunk Airship March
      if (step % 4 === 0) {
        const titleChords = [220.00, 261.63, 293.66, 329.63];
        this.synthLeadNote(titleChords[(step / 8) % 4] * 1.5, 0.35, 'triangle', 0.2);
      }
      if (step % 8 === 0) {
        this.synthBassNote(110.00, 0.4, 'sine', 0.2);
      }
    }

    this.bgmStep++;
  }

  private synthBassNote(freq: number, duration: number, type: OscillatorType = 'sawtooth', gainVal = 0.18) {
    if (!this.ctx || !this.musicGain) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    const filter = this.ctx.createBiquadFilter();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, this.ctx.currentTime);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(freq * 3, this.ctx.currentTime);
    filter.frequency.exponentialRampToValueAtTime(freq * 1.2, this.ctx.currentTime + duration);

    gain.gain.setValueAtTime(gainVal, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + duration);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.musicGain);

    osc.start();
    osc.stop(this.ctx.currentTime + duration);
  }

  private synthLeadNote(freq: number, duration: number, type: OscillatorType = 'square', gainVal = 0.14) {
    if (!this.ctx || !this.musicGain) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, this.ctx.currentTime);

    gain.gain.setValueAtTime(gainVal, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + duration);

    osc.connect(gain);
    gain.connect(this.musicGain);

    osc.start();
    osc.stop(this.ctx.currentTime + duration);
  }

  private synthKick() {
    if (!this.ctx || !this.musicGain) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.frequency.setValueAtTime(150, this.ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(35, this.ctx.currentTime + 0.15);
    gain.gain.setValueAtTime(0.3, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.15);
    osc.connect(gain);
    gain.connect(this.musicGain);
    osc.start();
    osc.stop(this.ctx.currentTime + 0.15);
  }

  private synthSnare(vol = 0.15) {
    if (!this.ctx || !this.musicGain) return;
    const bufferSize = this.ctx.sampleRate * 0.1;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.3));
    }
    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.setValueAtTime(1200, this.ctx.currentTime);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(vol, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.1);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.musicGain);
    noise.start();
  }

  private synthHiHat(vol = 0.03) {
    if (!this.ctx || !this.musicGain) return;
    const bufferSize = this.ctx.sampleRate * 0.04;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1);
    }
    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.setValueAtTime(7000, this.ctx.currentTime);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(vol, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.04);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.musicGain);
    noise.start();
  }

  // --- Sound Effects (SFX) ---

  public playLaser(charId = 'marion') {
    this.init();
    if (!this.ctx || !this.sfxGain || this.isMuted) return;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    if (charId === 'valnus') {
      // Heavy steam shot
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(320, this.ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(90, this.ctx.currentTime + 0.1);
      gain.gain.setValueAtTime(0.25, this.ctx.currentTime);
      gain.gain.linearRampToValueAtTime(0.01, this.ctx.currentTime + 0.1);
    } else if (charId === 'alucard') {
      // Swift bat scythe
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(680, this.ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(140, this.ctx.currentTime + 0.08);
      gain.gain.setValueAtTime(0.18, this.ctx.currentTime);
      gain.gain.linearRampToValueAtTime(0.01, this.ctx.currentTime + 0.08);
    } else if (charId === 'yuannang') {
      // Dragon chime pulse
      osc.type = 'sine';
      osc.frequency.setValueAtTime(540, this.ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(220, this.ctx.currentTime + 0.1);
      gain.gain.setValueAtTime(0.22, this.ctx.currentTime);
      gain.gain.linearRampToValueAtTime(0.01, this.ctx.currentTime + 0.1);
    } else {
      // Marion starlight shot
      osc.type = 'square';
      osc.frequency.setValueAtTime(820, this.ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(240, this.ctx.currentTime + 0.09);
      gain.gain.setValueAtTime(0.14, this.ctx.currentTime);
      gain.gain.linearRampToValueAtTime(0.01, this.ctx.currentTime + 0.09);
    }

    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start();
    osc.stop(this.ctx.currentTime + 0.12);
  }

  public playChargeUp() {
    this.init();
    if (!this.ctx || !this.sfxGain || this.isMuted) return;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(220, this.ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(880, this.ctx.currentTime + 0.35);

    gain.gain.setValueAtTime(0.08, this.ctx.currentTime);
    gain.gain.linearRampToValueAtTime(0.2, this.ctx.currentTime + 0.35);

    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start();
    osc.stop(this.ctx.currentTime + 0.35);
  }

  public playChargeRelease() {
    this.init();
    if (!this.ctx || !this.sfxGain || this.isMuted) return;

    const osc = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(880, this.ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(110, this.ctx.currentTime + 0.4);

    osc2.type = 'square';
    osc2.frequency.setValueAtTime(440, this.ctx.currentTime);
    osc2.frequency.exponentialRampToValueAtTime(55, this.ctx.currentTime + 0.4);

    gain.gain.setValueAtTime(0.35, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + 0.4);

    osc.connect(gain);
    osc2.connect(gain);
    gain.connect(this.sfxGain);

    osc.start();
    osc2.start();
    osc.stop(this.ctx.currentTime + 0.4);
    osc2.stop(this.ctx.currentTime + 0.4);
  }

  public playBomb() {
    this.init();
    if (!this.ctx || !this.sfxGain || this.isMuted) return;

    // Sub rumble
    const subOsc = this.ctx.createOscillator();
    const subGain = this.ctx.createGain();
    subOsc.type = 'sine';
    subOsc.frequency.setValueAtTime(90, this.ctx.currentTime);
    subOsc.frequency.exponentialRampToValueAtTime(25, this.ctx.currentTime + 1.2);
    subGain.gain.setValueAtTime(0.6, this.ctx.currentTime);
    subGain.gain.linearRampToValueAtTime(0.001, this.ctx.currentTime + 1.2);
    subOsc.connect(subGain);
    subGain.connect(this.sfxGain);
    subOsc.start();
    subOsc.stop(this.ctx.currentTime + 1.2);

    // Filtered noise blast
    const bufferSize = this.ctx.sampleRate * 0.8;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.25));
    }
    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(600, this.ctx.currentTime);
    filter.frequency.exponentialRampToValueAtTime(100, this.ctx.currentTime + 0.8);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.5, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + 0.8);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);
    noise.start();
  }

  public playEnemyShoot() {
    this.init();
    if (!this.ctx || !this.sfxGain || this.isMuted) return;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(580, this.ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(120, this.ctx.currentTime + 0.08);

    gain.gain.setValueAtTime(0.12, this.ctx.currentTime);
    gain.gain.linearRampToValueAtTime(0.01, this.ctx.currentTime + 0.08);

    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start();
    osc.stop(this.ctx.currentTime + 0.08);
  }

  public playExplosion(isBig = false) {
    this.init();
    if (!this.ctx || !this.sfxGain || this.isMuted) return;

    const dur = isBig ? 0.65 : 0.25;
    const bufferSize = Math.floor(this.ctx.sampleRate * dur);
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.25));
    }
    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(isBig ? 350 : 750, this.ctx.currentTime);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(isBig ? 0.45 : 0.22, this.ctx.currentTime);
    gain.gain.linearRampToValueAtTime(0.01, this.ctx.currentTime + dur);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);
    noise.start();
  }

  public playCoin(multiplier = 1) {
    this.init();
    if (!this.ctx || !this.sfxGain || this.isMuted) return;

    const baseFreq = 987.77 * (multiplier >= 2 ? 1.25 : 1.0);
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(baseFreq, this.ctx.currentTime);
    osc.frequency.setValueAtTime(baseFreq * 1.5, this.ctx.currentTime + 0.06);

    gain.gain.setValueAtTime(0.2, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + 0.2);

    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start();
    osc.stop(this.ctx.currentTime + 0.2);
  }

  public playPowerUp() {
    this.init();
    if (!this.ctx || !this.sfxGain || this.isMuted) return;

    const notes = [523.25, 659.25, 783.99, 1046.50, 1318.51];
    notes.forEach((freq, idx) => {
      const osc = this.ctx!.createOscillator();
      const gain = this.ctx!.createGain();
      const startTime = this.ctx!.currentTime + idx * 0.05;

      osc.type = 'square';
      osc.frequency.setValueAtTime(freq, startTime);
      gain.gain.setValueAtTime(0.18, startTime);
      gain.gain.linearRampToValueAtTime(0.01, startTime + 0.08);

      osc.connect(gain);
      gain.connect(this.sfxGain!);
      osc.start(startTime);
      osc.stop(startTime + 0.08);
    });
  }

  public playBossWarning() {
    this.init();
    if (!this.ctx || !this.sfxGain || this.isMuted) return;

    // Klaxon siren
    for (let i = 0; i < 3; i++) {
      const startTime = this.ctx.currentTime + i * 0.35;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(440, startTime);
      osc.frequency.exponentialRampToValueAtTime(880, startTime + 0.2);

      gain.gain.setValueAtTime(0.3, startTime);
      gain.gain.linearRampToValueAtTime(0.01, startTime + 0.3);

      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(startTime);
      osc.stop(startTime + 0.3);
    }
  }

  public playPlayerDie() {
    this.init();
    if (!this.ctx || !this.sfxGain || this.isMuted) return;
    this.playExplosion(true);

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(300, this.ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(40, this.ctx.currentTime + 0.6);

    gain.gain.setValueAtTime(0.4, this.ctx.currentTime);
    gain.gain.linearRampToValueAtTime(0.01, this.ctx.currentTime + 0.6);

    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start();
    osc.stop(this.ctx.currentTime + 0.6);
  }
}

export const soundEngine = new AudioManager();
