// Web Audio API gentle low-volume site BGM, breathing music & game SFX generator

class AmbientSoundEngine {
  private ctx: AudioContext | null = null;

  // Site-wide gentle low-volume background music state
  private siteBgmIntervalId: number | null = null;
  private siteBgmMasterGain: GainNode | null = null;
  private siteBgmStep = 0;
  private siteBgmPlaying = false;

  // Breathing exercise gentle cheerful music state
  private musicIntervalId: number | null = null;
  private musicMasterGain: GainNode | null = null;
  private musicStep = 0;

  private initContext(): boolean {
    try {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
        if (!AudioCtx) return false;
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      return true;
    } catch {
      return false;
    }
  }

  /**
   * Gentle, low-volume soothing ambient lullaby for the whole website.
   * Stops automatically when entering the Breathing Exercise section.
   */
  public startSiteBgm(): boolean {
    if (!this.initContext() || !this.ctx) return false;
    if (this.siteBgmPlaying && this.siteBgmMasterGain) {
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      return this.ctx.state === 'running';
    }

    this.stopSiteBgm();

    const masterGain = this.ctx.createGain();
    // Intentionally soft & low volume so it never overwhelms reading or chatting
    masterGain.gain.setValueAtTime(0.0001, this.ctx.currentTime);
    masterGain.gain.linearRampToValueAtTime(0.22, this.ctx.currentTime + 1.4);

    const lowpass = this.ctx.createBiquadFilter();
    lowpass.type = 'lowpass';
    lowpass.frequency.setValueAtTime(1450, this.ctx.currentTime);

    lowpass.connect(masterGain);
    masterGain.connect(this.ctx.destination);
    this.siteBgmMasterGain = masterGain;
    this.siteBgmPlaying = true;
    this.siteBgmStep = 0;

    // Warm, unhurried Fmaj7 -> Em7 -> Dm7 -> Cmaj7 acoustic felt-piano motif
    const melodyNotes = [
      349.23, 440.0, 523.25, 659.25, // F4 A4 C5 E5
      329.63, 392.0, 493.88, 587.33, // E4 G4 B4 D5
      293.66, 349.23, 440.0, 523.25, // D4 F4 A4 C5
      261.63, 329.63, 392.0, 493.88  // C4 E4 G4 B4
    ];

    const padRoots = [174.61, 164.81, 146.83, 130.81]; // F3 E3 D3 C3

    const tick = () => {
      if (!this.ctx || !this.siteBgmMasterGain || !this.siteBgmPlaying) return;
      if (this.ctx.state === 'suspended') return;

      const now = this.ctx.currentTime;
      const idx = this.siteBgmStep % melodyNotes.length;
      const freq = melodyNotes[idx];

      // Soft felt-piano / music-box note at very gentle gain
      const osc = this.ctx.createOscillator();
      const noteGain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);

      noteGain.gain.setValueAtTime(0.0001, now);
      noteGain.gain.linearRampToValueAtTime(0.032, now + 0.08);
      noteGain.gain.exponentialRampToValueAtTime(0.0005, now + 2.1);

      osc.connect(noteGain);
      noteGain.connect(lowpass);
      osc.start(now);
      osc.stop(now + 2.2);

      // Subtle warm bass pad every 4 notes
      if (idx % 4 === 0) {
        const rootFreq = padRoots[Math.floor(idx / 4) % padRoots.length];
        const pad = this.ctx.createOscillator();
        const padGain = this.ctx.createGain();
        pad.type = 'sine';
        pad.frequency.setValueAtTime(rootFreq, now);

        padGain.gain.setValueAtTime(0.0001, now);
        padGain.gain.linearRampToValueAtTime(0.022, now + 0.7);
        padGain.gain.exponentialRampToValueAtTime(0.0005, now + 3.8);

        pad.connect(padGain);
        padGain.connect(lowpass);
        pad.start(now);
        pad.stop(now + 3.9);
      }

      this.siteBgmStep += 1;
    };

    tick();
    this.siteBgmIntervalId = window.setInterval(tick, 950);
    return this.ctx.state === 'running';
  }

  public stopSiteBgm() {
    this.siteBgmPlaying = false;
    if (this.siteBgmIntervalId) {
      window.clearInterval(this.siteBgmIntervalId);
      this.siteBgmIntervalId = null;
    }
    if (this.siteBgmMasterGain && this.ctx) {
      try {
        const now = this.ctx.currentTime;
        this.siteBgmMasterGain.gain.cancelScheduledValues(now);
        this.siteBgmMasterGain.gain.setTargetAtTime(0.0001, now, 0.12);
        const oldGain = this.siteBgmMasterGain;
        window.setTimeout(() => {
          try {
            oldGain.disconnect();
          } catch {
            // ignore
          }
        }, 350);
      } catch {
        // ignore
      }
      this.siteBgmMasterGain = null;
    }
  }

  public isSiteBgmRunning(): boolean {
    return this.siteBgmPlaying && Boolean(this.ctx && this.ctx.state === 'running');
  }

  public playCalmBell() {
    if (!this.initContext() || !this.ctx) return;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(432, this.ctx.currentTime);

    gain.gain.setValueAtTime(0.09, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, this.ctx.currentTime + 2.2);

    osc.connect(gain);
    gain.connect(this.ctx.destination);

    osc.start();
    osc.stop(this.ctx.currentTime + 2.3);
  }

  /**
   * Soft pentatonic bubble pop / tap note for relaxation games
   */
  public playBubblePopSound(step = 0) {
    if (!this.initContext() || !this.ctx) return;

    const scale = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5];
    const freq = scale[Math.abs(step) % scale.length];
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq * 0.9, now);
    osc.frequency.exponentialRampToValueAtTime(freq, now + 0.05);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.08, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0005, now + 0.45);

    osc.connect(gain);
    gain.connect(this.ctx.destination);

    osc.start(now);
    osc.stop(now + 0.48);
  }

  /**
   * Gentle positive duo-chime when matching a mindful card pair
   */
  public playCardMatchSound() {
    if (!this.initContext() || !this.ctx) return;
    const now = this.ctx.currentTime;
    [659.25, 880.0].forEach((freq, idx) => {
      if (!this.ctx) return;
      const start = now + idx * 0.09;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, start);

      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(0.08, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0005, start + 0.65);

      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(start);
      osc.stop(start + 0.7);
    });
  }

  /**
   * Soft airy jump pluck for the obstacle runner relaxation game
   */
  public playJumpSound() {
    if (!this.initContext() || !this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(340, now);
    osc.frequency.exponentialRampToValueAtTime(590, now + 0.12);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.075, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0005, now + 0.16);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.18);
  }

  /**
   * Bright soft sparkle chime when collecting positive stars or completing a quote word
   */
  public playCollectStarSound(step = 0) {
    if (!this.initContext() || !this.ctx) return;
    const now = this.ctx.currentTime;
    const baseNotes = [659.25, 783.99, 880.0, 1046.5];
    const f1 = baseNotes[Math.abs(step) % baseNotes.length];
    const f2 = f1 * 1.25;

    [f1, f2].forEach((freq, idx) => {
      if (!this.ctx) return;
      const start = now + idx * 0.055;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, start);

      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(0.07, start + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0005, start + 0.35);

      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(start);
      osc.stop(start + 0.38);
    });
  }

  /**
   * Soft, non-jarring muted wood tap when bumping an obstacle
   */
  public playObstacleBumpSound() {
    if (!this.initContext() || !this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(210, now);
    osc.frequency.exponentialRampToValueAtTime(115, now + 0.14);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.08, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0005, now + 0.18);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.2);
  }

  /**
   * Gentle, cheerful & soothing kalimba/music-box melody for breathing exercises
   */
  public startBreathingMusic() {
    this.stopBreathingMusic();
    if (!this.initContext() || !this.ctx) return;

    const masterGain = this.ctx.createGain();
    masterGain.gain.setValueAtTime(0.001, this.ctx.currentTime);
    masterGain.gain.linearRampToValueAtTime(0.75, this.ctx.currentTime + 0.8);

    const lowpass = this.ctx.createBiquadFilter();
    lowpass.type = 'lowpass';
    lowpass.frequency.setValueAtTime(2200, this.ctx.currentTime);

    lowpass.connect(masterGain);
    masterGain.connect(this.ctx.destination);
    this.musicMasterGain = masterGain;

    const melodyPattern = [
      523.25, 659.25, 783.99, 987.77, 783.99, 659.25,
      698.46, 880.0, 1046.5, 880.0, 698.46, 659.25,
      440.0, 523.25, 659.25, 783.99, 659.25, 523.25,
      392.0, 493.88, 587.33, 783.99, 659.25, 587.33
    ];

    const bassPattern = [261.63, 174.61, 220.0, 196.0];
    this.musicStep = 0;

    const playNote = () => {
      if (!this.ctx || !this.musicMasterGain) return;
      const now = this.ctx.currentTime;
      const idx = this.musicStep % melodyPattern.length;
      const freq = melodyPattern[idx];

      const osc = this.ctx.createOscillator();
      const harmonic = this.ctx.createOscillator();
      const noteGain = this.ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);

      harmonic.type = 'triangle';
      harmonic.frequency.setValueAtTime(freq * 2, now);

      const harmonicGain = this.ctx.createGain();
      harmonicGain.gain.setValueAtTime(0.18, now);
      harmonicGain.gain.exponentialRampToValueAtTime(0.001, now + 0.6);

      noteGain.gain.setValueAtTime(0.0001, now);
      noteGain.gain.linearRampToValueAtTime(0.06, now + 0.035);
      noteGain.gain.exponentialRampToValueAtTime(0.0008, now + 1.5);

      osc.connect(noteGain);
      harmonic.connect(harmonicGain);
      harmonicGain.connect(noteGain);
      noteGain.connect(lowpass);

      osc.start(now);
      harmonic.start(now);
      osc.stop(now + 1.55);
      harmonic.stop(now + 1.55);

      if (idx % 6 === 0) {
        const bassFreq = bassPattern[Math.floor(idx / 6) % bassPattern.length];
        const padOsc = this.ctx.createOscillator();
        const padGain = this.ctx.createGain();

        padOsc.type = 'sine';
        padOsc.frequency.setValueAtTime(bassFreq, now);

        padGain.gain.setValueAtTime(0.0001, now);
        padGain.gain.linearRampToValueAtTime(0.04, now + 0.5);
        padGain.gain.exponentialRampToValueAtTime(0.0008, now + 3.2);

        padOsc.connect(padGain);
        padGain.connect(lowpass);

        padOsc.start(now);
        padOsc.stop(now + 3.3);
      }

      this.musicStep += 1;
    };

    playNote();
    this.musicIntervalId = window.setInterval(playNote, 580);
  }

  public stopBreathingMusic() {
    if (this.musicIntervalId) {
      window.clearInterval(this.musicIntervalId);
      this.musicIntervalId = null;
    }
    if (this.musicMasterGain && this.ctx) {
      try {
        const now = this.ctx.currentTime;
        this.musicMasterGain.gain.cancelScheduledValues(now);
        this.musicMasterGain.gain.setTargetAtTime(0.0001, now, 0.15);
        const oldGain = this.musicMasterGain;
        window.setTimeout(() => {
          try {
            oldGain.disconnect();
          } catch {
            // ignore
          }
        }, 400);
      } catch {
        // ignore
      }
      this.musicMasterGain = null;
    }
  }

  /**
   * Soft harmonic cue for breathing phase transitions
   */
  public playSoftPhaseCue(phase: 'inhale' | 'hold' | 'exhale' | 'pause') {
    if (!this.initContext() || !this.ctx) return;

    const freqMap = {
      inhale: 523.25,
      hold: 659.25,
      exhale: 587.33,
      pause: 440.0
    };

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freqMap[phase], now);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.065, now + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.0005, now + 1.1);

    osc.connect(gain);
    gain.connect(this.ctx.destination);

    osc.start(now);
    osc.stop(now + 1.15);
  }

  /**
   * Bright, cheerful celebration chime when completing 1 full breathing cycle or game round
   */
  public playCelebrationChime() {
    if (!this.initContext() || !this.ctx) return;

    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.51];
    const now = this.ctx.currentTime;

    notes.forEach((freq, idx) => {
      if (!this.ctx) return;
      const startTime = now + idx * 0.085;
      const duration = idx === notes.length - 1 ? 1.8 : 0.75;

      const osc = this.ctx.createOscillator();
      const sparkle = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      const sparkleGain = this.ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, startTime);

      sparkle.type = 'triangle';
      sparkle.frequency.setValueAtTime(freq * 2, startTime);

      sparkleGain.gain.setValueAtTime(0.03, startTime);
      sparkleGain.gain.exponentialRampToValueAtTime(0.0005, startTime + duration * 0.6);

      gain.gain.setValueAtTime(0.0001, startTime);
      gain.gain.linearRampToValueAtTime(idx === notes.length - 1 ? 0.12 : 0.09, startTime + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.0005, startTime + duration);

      osc.connect(gain);
      sparkle.connect(sparkleGain);
      sparkleGain.connect(gain);
      gain.connect(this.ctx.destination);

      osc.start(startTime);
      sparkle.start(startTime);
      osc.stop(startTime + duration + 0.05);
      sparkle.stop(startTime + duration + 0.05);
    });
  }
}

export const soundEngine = new AmbientSoundEngine();
