/**
 * Web Audio API holiday celebration chimes, soft winter music-box loop,
 * and realistic firework burst sound synthesizer.
 *
 * Strictly user-initiated: never autoplays audio before visitor interaction.
 */

class CelebrationAudioEngine {
  private ctx: AudioContext | null = null;
  private musicTimer: number | null = null;
  private isPlayingMusic = false;
  private noteStep = 0;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return null;

    if (!this.ctx) {
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private playBellNote(
    freq: number,
    delaySec = 0,
    durationSec = 1.6,
    gainLevel = 0.06
  ) {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime + delaySec;
    const osc = ctx.createOscillator();
    const overtone = ctx.createOscillator();
    const gain = ctx.createGain();
    const overtoneGain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);

    overtone.type = 'triangle';
    overtone.frequency.setValueAtTime(freq * 2, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(gainLevel, now + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

    overtoneGain.gain.setValueAtTime(0.0001, now);
    overtoneGain.gain.exponentialRampToValueAtTime(gainLevel * 0.25, now + 0.02);
    overtoneGain.gain.exponentialRampToValueAtTime(
      0.0001,
      now + Math.min(durationSec * 0.65, 0.9)
    );

    osc.connect(gain);
    overtone.connect(overtoneGain);
    gain.connect(ctx.destination);
    overtoneGain.connect(ctx.destination);

    osc.start(now);
    overtone.start(now);
    osc.stop(now + durationSec + 0.05);
    overtone.stop(now + durationSec + 0.05);
  }

  public playFireworkBurst(delaySec = 0, volume = 0.14) {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime + delaySec;

    // 1. Deep celebratory shell thump
    const subOsc = ctx.createOscillator();
    const subGain = ctx.createGain();
    subOsc.type = 'sine';
    subOsc.frequency.setValueAtTime(145, now);
    subOsc.frequency.exponentialRampToValueAtTime(38, now + 0.34);
    subGain.gain.setValueAtTime(0.001, now);
    subGain.gain.exponentialRampToValueAtTime(volume * 0.85, now + 0.018);
    subGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.38);
    subOsc.connect(subGain);
    subGain.connect(ctx.destination);
    subOsc.start(now);
    subOsc.stop(now + 0.42);

    // 2. Shimmering golden crackle burst using filtered noise
    const length = Math.floor(ctx.sampleRate * 0.75);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      const env = Math.pow(1 - i / length, 2.2);
      const crackle = Math.random() > 0.84 ? 1 : 0.25;
      data[i] = (Math.random() * 2 - 1) * env * crackle;
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(2400, now);
    filter.Q.setValueAtTime(0.9, now);

    const noiseGain = ctx.createGain();
    noiseGain.gain.setValueAtTime(volume * 0.75, now);
    noiseGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.72);

    noise.connect(filter);
    filter.connect(noiseGain);
    noiseGain.connect(ctx.destination);
    noise.start(now);
    noise.stop(now + 0.75);

    // 3. Soft celestial sparkle chime
    const bellNotes = [1046.5, 1318.5, 1567.98, 2093.0];
    const pick = bellNotes[Math.floor(Math.random() * bellNotes.length)];
    this.playBellNote(pick, delaySec + 0.04, 0.9, 0.025);
  }

  public playCelebrateFanfare() {
    // Festive Winter & New Year ascending chime fanfare + 4 firework bursts
    const motif = [523.25, 659.25, 783.99, 1046.5, 987.77, 1046.5, 1318.5, 1567.98];
    motif.forEach((freq, idx) => {
      this.playBellNote(freq, idx * 0.11, 1.5, 0.055);
    });
    this.playFireworkBurst(0.05, 0.16);
    this.playFireworkBurst(0.45, 0.15);
    this.playFireworkBurst(0.9, 0.17);
    this.playFireworkBurst(1.45, 0.14);
  }

  public playCountdownTick(isFinal = false) {
    if (isFinal) {
      this.playCelebrateFanfare();
    } else {
      this.playBellNote(880, 0, 0.35, 0.045);
    }
  }

  public startAmbientHolidayMusic() {
    if (this.isPlayingMusic) return;
    this.ensureContext();
    this.isPlayingMusic = true;

    // Gentle festive winter waltz chord progression in C major / A minor
    const pattern = [
      [523.25, 329.63],
      [659.25],
      [783.99],
      [659.25],
      [587.33, 293.66],
      [659.25],
      [698.46],
      [587.33],
      [523.25, 261.63],
      [659.25],
      [783.99],
      [1046.5],
      [987.77, 392.0],
      [783.99],
      [659.25],
      [587.33],
    ];

    const stepTick = () => {
      if (!this.isPlayingMusic) return;
      const chord = pattern[this.noteStep % pattern.length];
      chord.forEach((freq, idx) => {
        this.playBellNote(freq, idx * 0.03, 1.4, idx === 0 ? 0.038 : 0.022);
      });
      this.noteStep += 1;
    };

    stepTick();
    this.musicTimer = window.setInterval(stepTick, 620);
  }

  public stopAmbientHolidayMusic() {
    this.isPlayingMusic = false;
    if (this.musicTimer !== null) {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }

  public playRibbonUntie() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Delicate silk shimmer whoosh
    const length = Math.floor(ctx.sampleRate * 0.42);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      const env = Math.sin((Math.PI * i) / length);
      data[i] = (Math.random() * 2 - 1) * env * 0.25;
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1600, now);
    filter.frequency.exponentialRampToValueAtTime(4200, now + 0.38);
    filter.Q.setValueAtTime(1.8, now);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.055, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.42);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    noise.start(now);
    noise.stop(now + 0.42);

    // Gentle ascending silk bell grace notes
    this.playBellNote(659.25, 0.04, 0.85, 0.025);
    this.playBellNote(880.0, 0.14, 1.0, 0.028);
  }

  public playGiftRevealChime(
    variant: 'letter' | 'rose' | 'promise' | 'christmas' | 'future' | 'memory' = 'letter'
  ) {
    const chords: Record<typeof variant, number[]> = {
      letter: [523.25, 659.25, 783.99, 987.77, 1318.5],
      rose: [587.33, 739.99, 880.0, 1174.66],
      promise: [440.0, 554.37, 659.25, 880.0, 1108.73],
      christmas: [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98],
      future: [493.88, 659.25, 739.99, 987.77, 1318.5],
      memory: [440.0, 523.25, 659.25, 783.99, 1046.5],
    };
    const notes = chords[variant] ?? chords.letter;
    notes.forEach((freq, idx) => {
      this.playBellNote(freq, idx * 0.095, 1.9, idx === notes.length - 1 ? 0.036 : 0.028);
    });
  }

  public playLetterFold() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const length = Math.floor(ctx.sampleRate * 0.24);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      const env = Math.sin((Math.PI * i) / length) * Math.pow(1 - i / length, 0.7);
      data[i] = (Math.random() * 2 - 1) * env * 0.3;
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.setValueAtTime(1900, now);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.035, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.24);
    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    noise.start(now);
    noise.stop(now + 0.24);
  }

  public get isMusicActive(): boolean {
    return this.isPlayingMusic;
  }
}

export const celebrationAudio = new CelebrationAudioEngine();
