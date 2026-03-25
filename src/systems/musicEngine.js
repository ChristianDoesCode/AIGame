/* ═══════════════════════════════════════════════════════════ */
/* MUSIC ENGINE — Dual-layer: Procedural + AI-Generated      */
/* ═══════════════════════════════════════════════════════════ */

import { generateMusicTrack, buildMusicPrompt, MUSIC_MOODS } from '../services/musicService';

// ─── AUDIO CONTEXT SINGLETON ───
let audioCtx = null;
let masterGain = null;

function getAudioContext() {
  if (!audioCtx) {
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    masterGain = audioCtx.createGain();
    masterGain.gain.value = 0.3;
    masterGain.connect(audioCtx.destination);
  }
  if (audioCtx.state === 'suspended') audioCtx.resume();
  return audioCtx;
}

// ─── MUSICAL SCALES (NOTE FREQUENCIES) ───
const NOTE_FREQS = {
  C3: 130.81, D3: 146.83, E3: 164.81, F3: 174.61, G3: 196.00, A3: 220.00, B3: 246.94,
  C4: 261.63, D4: 293.66, E4: 329.63, F4: 349.23, G4: 392.00, A4: 440.00, B4: 493.88,
  C5: 523.25, D5: 587.33, E5: 659.25, G5: 783.99,
};

// Mood-specific scales
const SCALES = {
  ethereal:  [NOTE_FREQS.C4, NOTE_FREQS.D4, NOTE_FREQS.E4, NOTE_FREQS.G4, NOTE_FREQS.A4, NOTE_FREQS.C5, NOTE_FREQS.D5],
  dark:      [NOTE_FREQS.C4, NOTE_FREQS.D4, NOTE_FREQS.E4 * 0.944, NOTE_FREQS.F4, NOTE_FREQS.G4, NOTE_FREQS.A4 * 0.944, NOTE_FREQS.B4 * 0.944], // natural minor
  mystical:  [NOTE_FREQS.C4, NOTE_FREQS.E4 * 0.944, NOTE_FREQS.F4, NOTE_FREQS.G4, NOTE_FREQS.B4 * 0.944, NOTE_FREQS.C5], // phrygian feel
  peaceful:  [NOTE_FREQS.C4, NOTE_FREQS.E4, NOTE_FREQS.G4, NOTE_FREQS.A4, NOTE_FREQS.C5, NOTE_FREQS.E5], // pentatonic major
  combat:    [NOTE_FREQS.C3, NOTE_FREQS.D3, NOTE_FREQS.E3 * 0.944, NOTE_FREQS.G3, NOTE_FREQS.C4, NOTE_FREQS.D4], // low minor pentatonic
};

// ─── PROCEDURAL MUSIC ENGINE ───
class ProceduralMusicEngine {
  constructor() {
    this.layers = [];   // Active oscillator/noise layers
    this.melody = null;  // Melody sequencer interval
    this.currentMood = null;
    this.isPlaying = false;
    this.volume = 0.3;
  }

  /**
   * Start procedural music for a given mood
   */
  start(mood = 'ethereal') {
    if (this.currentMood === mood && this.isPlaying) return;
    this.stop();

    const ctx = getAudioContext();
    this.currentMood = mood;
    this.isPlaying = true;

    const scale = SCALES[mood] || SCALES.ethereal;

    // Layer 1: Deep pad (filtered sawtooth, very quiet)
    this._createPad(ctx, scale[0] / 2, mood);

    // Layer 2: Mid-range pad harmony
    this._createPad(ctx, scale[2], mood, 0.06);

    // Layer 3: High shimmering pad
    if (mood !== 'combat') {
      this._createShimmer(ctx, scale);
    }

    // Layer 4: Melodic arpeggiation
    this._startMelody(ctx, scale, mood);

    // Layer 5: Subtle rhythm (for combat/tension)
    if (mood === 'combat' || mood === 'dark') {
      this._createRhythm(ctx, mood);
    }
  }

  /**
   * Create a warm pad layer
   */
  _createPad(ctx, freq, mood, vol = 0.08) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const filter = ctx.createBiquadFilter();

    osc.type = mood === 'combat' ? 'sawtooth' : 'sine';
    osc.frequency.value = freq;

    // Slow LFO modulation for movement
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfo.type = 'sine';
    lfo.frequency.value = 0.15 + Math.random() * 0.1;
    lfoGain.gain.value = freq * 0.008;
    lfo.connect(lfoGain);
    lfoGain.connect(osc.frequency);
    lfo.start();

    filter.type = 'lowpass';
    filter.frequency.value = mood === 'combat' ? 800 : mood === 'dark' ? 600 : 1200;
    filter.Q.value = 1;

    gain.gain.value = 0;
    gain.gain.linearRampToValueAtTime(vol * this.volume, ctx.currentTime + 3);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(masterGain);
    osc.start();

    this.layers.push({ osc, gain, filter, lfo, lfoGain });
  }

  /**
   * Create a high shimmering layer with reverb-like effect
   */
  _createShimmer(ctx, scale, vol = 0.03) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const filter = ctx.createBiquadFilter();
    const delay = ctx.createDelay(1);
    const delayGain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.value = scale[scale.length - 1];

    // Tremolo LFO
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfo.type = 'sine';
    lfo.frequency.value = 0.3;
    lfoGain.gain.value = vol * 0.5 * this.volume;
    lfo.connect(lfoGain);
    lfoGain.connect(gain.gain);
    lfo.start();

    filter.type = 'highpass';
    filter.frequency.value = 2000;

    delay.delayTime.value = 0.4;
    delayGain.gain.value = 0.3;

    gain.gain.value = vol * this.volume;

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(masterGain);
    gain.connect(delay);
    delay.connect(delayGain);
    delayGain.connect(masterGain);
    osc.start();

    this.layers.push({ osc, gain, filter, lfo, lfoGain, delay, delayGain });
  }

  /**
   * Start a melodic arpeggio sequence
   */
  _startMelody(ctx, scale, mood) {
    const noteLength = mood === 'combat' ? 200 : mood === 'dark' ? 800 : 600;
    const pauseChance = mood === 'combat' ? 0.1 : 0.35;
    let noteIndex = 0;

    this.melody = setInterval(() => {
      if (!this.isPlaying) return;
      if (Math.random() < pauseChance) return; // musical rests

      const freq = scale[noteIndex % scale.length];
      noteIndex++;

      // Occasional octave jump
      const octMul = Math.random() < 0.2 ? 2 : 1;

      this._playNote(ctx, freq * octMul, noteLength / 1000, mood);
    }, noteLength + Math.random() * (noteLength * 0.5));
  }

  /**
   * Play a single melodic note with envelope
   */
  _playNote(ctx, freq, duration, mood) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const filter = ctx.createBiquadFilter();

    osc.type = mood === 'combat' ? 'square' : 'triangle';
    osc.frequency.value = freq;

    filter.type = 'lowpass';
    filter.frequency.value = mood === 'combat' ? 2000 : 3000;
    filter.Q.value = 2;

    const now = ctx.currentTime;
    const vol = (mood === 'combat' ? 0.06 : 0.04) * this.volume;
    const attack = mood === 'combat' ? 0.02 : 0.08;
    const release = mood === 'combat' ? 0.1 : duration * 1.5;

    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(vol, now + attack);
    gain.gain.exponentialRampToValueAtTime(0.001, now + attack + release);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(masterGain);
    osc.start(now);
    osc.stop(now + attack + release + 0.1);
  }

  /**
   * Create a rhythmic pulse for combat/tension
   */
  _createRhythm(ctx, mood) {
    const bpm = mood === 'combat' ? 140 : 80;
    const interval = (60 / bpm) * 1000;

    const rhythmInterval = setInterval(() => {
      if (!this.isPlaying) { clearInterval(rhythmInterval); return; }

      // Kick-like hit using noise + filter
      const bufferSize = ctx.sampleRate * 0.08;
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.15));
      }

      const source = ctx.createBufferSource();
      source.buffer = buffer;

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = mood === 'combat' ? 200 : 100;
      filter.Q.value = 8;

      const gain = ctx.createGain();
      gain.gain.value = (mood === 'combat' ? 0.12 : 0.06) * this.volume;

      source.connect(filter);
      filter.connect(gain);
      gain.connect(masterGain);
      source.start();

      // Hi-hat on off-beats
      if (mood === 'combat' && Math.random() > 0.3) {
        setTimeout(() => {
          const hatBuffer = ctx.createBuffer(1, ctx.sampleRate * 0.03, ctx.sampleRate);
          const hatData = hatBuffer.getChannelData(0);
          for (let i = 0; i < hatData.length; i++) {
            hatData[i] = (Math.random() * 2 - 1) * Math.exp(-i / (hatData.length * 0.1));
          }
          const hatSource = ctx.createBufferSource();
          hatSource.buffer = hatBuffer;
          const hatFilter = ctx.createBiquadFilter();
          hatFilter.type = 'highpass';
          hatFilter.frequency.value = 8000;
          const hatGain = ctx.createGain();
          hatGain.gain.value = 0.04 * this.volume;
          hatSource.connect(hatFilter);
          hatFilter.connect(hatGain);
          hatGain.connect(masterGain);
          hatSource.start();
        }, interval / 2);
      }
    }, interval);

    this.layers.push({ rhythmInterval });
  }

  /**
   * Stop all procedural music with fade-out
   */
  stop() {
    if (!audioCtx) return;
    const fadeTime = 1.5;
    const now = audioCtx.currentTime;

    this.layers.forEach(layer => {
      if (layer.gain) {
        layer.gain.gain.linearRampToValueAtTime(0, now + fadeTime);
        setTimeout(() => {
          try {
            layer.osc?.stop();
            layer.lfo?.stop();
          } catch {}
        }, fadeTime * 1000 + 100);
      }
      if (layer.rhythmInterval) clearInterval(layer.rhythmInterval);
    });

    if (this.melody) { clearInterval(this.melody); this.melody = null; }
    setTimeout(() => { this.layers = []; }, fadeTime * 1000 + 200);
    this.isPlaying = false;
    this.currentMood = null;
  }

  setVolume(v) {
    this.volume = Math.max(0, Math.min(1, v));
    if (masterGain) masterGain.gain.value = this.volume;
  }
}

// ─── MAIN MUSIC MANAGER ───
class MusicManager {
  constructor() {
    this.procedural = new ProceduralMusicEngine();
    this.aiAudio = null;       // HTMLAudioElement for AI tracks
    this.aiTrackCache = {};    // cached blob URLs by mood
    this.elevenLabsKey = null;
    this.useAI = false;
    this.currentMood = 'exploration';
    this.volume = 0.4;
    this.muted = false;
    this.isPlaying = false;
  }

  /**
   * Initialize with optional ElevenLabs key
   */
  init(elevenLabsKey = null) {
    this.elevenLabsKey = elevenLabsKey;
    this.useAI = !!elevenLabsKey;
    this.aiAudio = new Audio();
    this.aiAudio.loop = true;
    this.aiAudio.volume = this.volume;
  }

  /**
   * Set music mood based on game state
   */
  async setMood(mood, gameState = null) {
    if (mood === this.currentMood && this.isPlaying) return;
    this.currentMood = mood;

    // Map game moods to procedural moods
    const proceduralMood =
      mood === 'combat' ? 'combat'
      : mood === 'corrupt' || mood === 'dread' ? 'dark'
      : mood === 'tension' || mood === 'danger' ? 'mystical'
      : mood === 'peaceful' || mood === 'relief' || mood === 'victory' ? 'peaceful'
      : 'ethereal';

    // Always start procedural immediately (instant, no loading)
    if (!this.muted) {
      this.procedural.start(proceduralMood);
      this.isPlaying = true;
    }

    // If AI is enabled, generate and crossfade to AI track
    if (this.useAI && this.elevenLabsKey && !this.muted) {
      this._loadAITrack(mood, gameState);
    }
  }

  /**
   * Load and play an AI-generated track (async, crossfades from procedural)
   */
  async _loadAITrack(mood, gameState) {
    try {
      // Check cache first
      if (this.aiTrackCache[mood]) {
        this._playAITrack(this.aiTrackCache[mood]);
        return;
      }

      const prompt = gameState
        ? buildMusicPrompt(gameState)
        : (MUSIC_MOODS[mood] || MUSIC_MOODS.exploration);

      const url = await generateMusicTrack({
        apiKey: this.elevenLabsKey,
        prompt,
        durationSeconds: 120,
      });

      this.aiTrackCache[mood] = url;
      // Only play if mood hasn't changed while we were generating
      if (this.currentMood === mood) {
        this._playAITrack(url);
      }
    } catch (err) {
      console.warn('AI music generation failed, continuing with procedural:', err.message);
      // Procedural is already playing, so this is graceful
    }
  }

  _playAITrack(url) {
    if (!this.aiAudio || this.muted) return;
    // Fade out procedural
    this.procedural.setVolume(this.volume * 0.15);

    this.aiAudio.src = url;
    this.aiAudio.volume = 0;
    this.aiAudio.play().then(() => {
      // Fade in AI track
      let vol = 0;
      const fadeIn = setInterval(() => {
        vol += 0.02;
        if (vol >= this.volume) { vol = this.volume; clearInterval(fadeIn); }
        this.aiAudio.volume = vol;
      }, 50);
    }).catch(err => {
      console.warn('AI audio playback failed:', err);
      this.procedural.setVolume(this.volume);
    });
  }

  /**
   * Automatically determine mood from game state
   */
  updateFromGameState(state) {
    if (!state) return;

    let mood;
    if (state.combatActive) mood = 'combat';
    else if (state.player?.corruption > 60) mood = 'corrupt';
    else if (state.globalTension > 60) mood = 'tension';
    else if (state.currentBeat?.emotionalTone === 'somber') mood = 'somber';
    else if (state.currentBeat?.emotionalTone === 'hope') mood = 'peaceful';
    else if (state.currentBeat?.emotionalTone === 'relief') mood = 'peaceful';
    else if (state.currentBeat?.emotionalTone === 'dread') mood = 'corrupt';
    else mood = 'exploration';

    this.setMood(mood, state);
  }

  setVolume(v) {
    this.volume = Math.max(0, Math.min(1, v));
    this.procedural.setVolume(this.volume);
    if (this.aiAudio) this.aiAudio.volume = this.volume;
    if (masterGain) masterGain.gain.value = this.volume;
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.muted) {
      this.procedural.stop();
      if (this.aiAudio) this.aiAudio.pause();
      this.isPlaying = false;
    } else {
      this.setMood(this.currentMood);
    }
    return this.muted;
  }

  stop() {
    this.procedural.stop();
    if (this.aiAudio) {
      this.aiAudio.pause();
      this.aiAudio.currentTime = 0;
    }
    this.isPlaying = false;
  }

  destroy() {
    this.stop();
    Object.values(this.aiTrackCache).forEach(url => URL.revokeObjectURL(url));
    this.aiTrackCache = {};
  }
}

// Global singleton
export const musicManager = new MusicManager();
export default musicManager;
