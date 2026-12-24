// Dreamy Music-Box & Celesta Christmas BGM Synthesizer (Web Audio API)
// Zero external audio dependencies — lush stereo reverb, celesta melody, harp arpeggios, and warm pad.

export interface BgmTrackInfo {
  id: string;
  title: string;
  subtitle: string;
}

interface NoteEvent {
  time: number; // in beats
  note: string;
  duration: number; // in beats
  velocity?: number;
}

interface ChordEvent {
  time: number; // in beats
  notes: string[];
  duration: number; // in beats
  arpeggio?: boolean;
}

interface TrackScore extends BgmTrackInfo {
  bpm: number;
  totalBeats: number;
  melody: NoteEvent[];
  chords: ChordEvent[];
}

const NOTE_SEMITONES: Record<string, number> = {
  C: 0,
  'C#': 1,
  Db: 1,
  D: 2,
  'D#': 3,
  Eb: 3,
  E: 4,
  F: 5,
  'F#': 6,
  Gb: 6,
  G: 7,
  'G#': 8,
  Ab: 8,
  A: 9,
  'A#': 10,
  Bb: 10,
  B: 11,
};

function noteToFreq(note: string): number {
  const match = /^([A-G][#b]?)(\d)$/.exec(note);
  if (!match) return 440;
  const semitone = NOTE_SEMITONES[match[1]];
  const octave = parseInt(match[2], 10);
  const midi = (octave + 1) * 12 + semitone;
  return 440 * Math.pow(2, (midi - 69) / 12);
}

// ============================================================================
// Classic Christmas Scores (Dreamy Music-Box Arrangements)
// ============================================================================
const TRACKS: TrackScore[] = [
  {
    id: 'silent-night',
    title: '平安夜',
    subtitle: 'Silent Night',
    bpm: 78,
    totalBeats: 72,
    melody: [
      // Silent night, holy night
      { time: 0, note: 'G5', duration: 1.5, velocity: 0.9 },
      { time: 1.5, note: 'A5', duration: 0.5, velocity: 0.78 },
      { time: 2, note: 'G5', duration: 1, velocity: 0.85 },
      { time: 3, note: 'E5', duration: 2.8, velocity: 0.82 },

      { time: 6, note: 'G5', duration: 1.5, velocity: 0.9 },
      { time: 7.5, note: 'A5', duration: 0.5, velocity: 0.78 },
      { time: 8, note: 'G5', duration: 1, velocity: 0.85 },
      { time: 9, note: 'E5', duration: 2.8, velocity: 0.82 },

      // All is calm, all is bright
      { time: 12, note: 'D6', duration: 2, velocity: 0.95 },
      { time: 14, note: 'D6', duration: 1, velocity: 0.84 },
      { time: 15, note: 'B5', duration: 2.8, velocity: 0.85 },

      { time: 18, note: 'C6', duration: 2, velocity: 0.95 },
      { time: 20, note: 'C6', duration: 1, velocity: 0.84 },
      { time: 21, note: 'G5', duration: 2.8, velocity: 0.82 },

      // Round yon Virgin Mother and Child
      { time: 24, note: 'A5', duration: 2, velocity: 0.88 },
      { time: 26, note: 'A5', duration: 1, velocity: 0.82 },
      { time: 27, note: 'C6', duration: 1.5, velocity: 0.92 },
      { time: 28.5, note: 'B5', duration: 0.5, velocity: 0.8 },
      { time: 29, note: 'A5', duration: 1, velocity: 0.84 },
      { time: 30, note: 'G5', duration: 1.5, velocity: 0.88 },
      { time: 31.5, note: 'A5', duration: 0.5, velocity: 0.78 },
      { time: 32, note: 'G5', duration: 1, velocity: 0.82 },
      { time: 33, note: 'E5', duration: 2.8, velocity: 0.8 },

      // Holy Infant so tender and mild
      { time: 36, note: 'A5', duration: 2, velocity: 0.88 },
      { time: 38, note: 'A5', duration: 1, velocity: 0.82 },
      { time: 39, note: 'C6', duration: 1.5, velocity: 0.92 },
      { time: 40.5, note: 'B5', duration: 0.5, velocity: 0.8 },
      { time: 41, note: 'A5', duration: 1, velocity: 0.84 },
      { time: 42, note: 'G5', duration: 1.5, velocity: 0.88 },
      { time: 43.5, note: 'A5', duration: 0.5, velocity: 0.78 },
      { time: 44, note: 'G5', duration: 1, velocity: 0.82 },
      { time: 45, note: 'E5', duration: 2.8, velocity: 0.8 },

      // Sleep in heavenly peace
      { time: 48, note: 'D6', duration: 2, velocity: 0.96 },
      { time: 50, note: 'D6', duration: 1, velocity: 0.85 },
      { time: 51, note: 'F6', duration: 1.5, velocity: 0.95 },
      { time: 52.5, note: 'D6', duration: 0.5, velocity: 0.82 },
      { time: 53, note: 'B5', duration: 1, velocity: 0.84 },
      { time: 54, note: 'C6', duration: 2.8, velocity: 0.92 },
      { time: 57, note: 'E6', duration: 2.8, velocity: 0.96 },

      // Sleep in heavenly peace (closing)
      { time: 60, note: 'C6', duration: 1, velocity: 0.86 },
      { time: 61, note: 'G5', duration: 1, velocity: 0.8 },
      { time: 62, note: 'E5', duration: 1, velocity: 0.78 },
      { time: 63, note: 'G5', duration: 1.5, velocity: 0.84 },
      { time: 64.5, note: 'F5', duration: 0.5, velocity: 0.76 },
      { time: 65, note: 'D5', duration: 1, velocity: 0.76 },
      { time: 66, note: 'C5', duration: 5.5, velocity: 0.86 },
    ],
    chords: [
      { time: 0, notes: ['C3', 'G3', 'C4', 'E4'], duration: 6, arpeggio: true },
      { time: 6, notes: ['C3', 'G3', 'C4', 'E4'], duration: 6, arpeggio: true },
      { time: 12, notes: ['G2', 'D3', 'G3', 'B3', 'F4'], duration: 6, arpeggio: true },
      { time: 18, notes: ['C3', 'G3', 'C4', 'E4'], duration: 6, arpeggio: true },
      { time: 24, notes: ['F2', 'C3', 'F3', 'A3'], duration: 6, arpeggio: true },
      { time: 30, notes: ['C3', 'G3', 'C4', 'E4'], duration: 6, arpeggio: true },
      { time: 36, notes: ['F2', 'C3', 'F3', 'A3'], duration: 6, arpeggio: true },
      { time: 42, notes: ['C3', 'G3', 'C4', 'E4'], duration: 6, arpeggio: true },
      { time: 48, notes: ['G2', 'D3', 'G3', 'B3', 'F4'], duration: 6, arpeggio: true },
      { time: 54, notes: ['C3', 'G3', 'C4', 'E4', 'G4'], duration: 6, arpeggio: true },
      { time: 60, notes: ['C3', 'G3', 'E4'], duration: 3, arpeggio: true },
      { time: 63, notes: ['G2', 'D3', 'B3', 'F4'], duration: 3, arpeggio: true },
      { time: 66, notes: ['C3', 'G3', 'C4', 'E4', 'G4'], duration: 6, arpeggio: true },
    ],
  },
  {
    id: 'merry-christmas',
    title: '祝你圣诞快乐',
    subtitle: 'We Wish You a Merry Christmas',
    bpm: 112,
    totalBeats: 51,
    melody: [
      // Pickup + We wish you a Merry Christmas (1)
      { time: 0, note: 'D5', duration: 1, velocity: 0.8 },
      { time: 1, note: 'G5', duration: 1, velocity: 0.92 },
      { time: 2, note: 'G5', duration: 0.5, velocity: 0.82 },
      { time: 2.5, note: 'A5', duration: 0.5, velocity: 0.85 },
      { time: 3, note: 'G5', duration: 0.5, velocity: 0.82 },
      { time: 3.5, note: 'F#5', duration: 0.5, velocity: 0.8 },
      { time: 4, note: 'E5', duration: 1, velocity: 0.88 },
      { time: 5, note: 'E5', duration: 1, velocity: 0.84 },

      // We wish you a Merry Christmas (2)
      { time: 6, note: 'E5', duration: 1, velocity: 0.82 },
      { time: 7, note: 'A5', duration: 1, velocity: 0.94 },
      { time: 8, note: 'A5', duration: 0.5, velocity: 0.84 },
      { time: 8.5, note: 'B5', duration: 0.5, velocity: 0.88 },
      { time: 9, note: 'A5', duration: 0.5, velocity: 0.84 },
      { time: 9.5, note: 'G5', duration: 0.5, velocity: 0.82 },
      { time: 10, note: 'F#5', duration: 1, velocity: 0.88 },
      { time: 11, note: 'D5', duration: 1, velocity: 0.82 },

      // We wish you a Merry Christmas (3)
      { time: 12, note: 'D5', duration: 1, velocity: 0.82 },
      { time: 13, note: 'B5', duration: 1, velocity: 0.96 },
      { time: 14, note: 'B5', duration: 0.5, velocity: 0.85 },
      { time: 14.5, note: 'C6', duration: 0.5, velocity: 0.9 },
      { time: 15, note: 'B5', duration: 0.5, velocity: 0.85 },
      { time: 15.5, note: 'A5', duration: 0.5, velocity: 0.82 },
      { time: 16, note: 'G5', duration: 1, velocity: 0.9 },
      { time: 17, note: 'E5', duration: 1, velocity: 0.84 },

      // And a Happy New Year
      { time: 18, note: 'D5', duration: 0.5, velocity: 0.78 },
      { time: 18.5, note: 'D5', duration: 0.5, velocity: 0.8 },
      { time: 19, note: 'E5', duration: 1, velocity: 0.88 },
      { time: 20, note: 'A5', duration: 1, velocity: 0.92 },
      { time: 21, note: 'F#5', duration: 1, velocity: 0.88 },
      { time: 22, note: 'G5', duration: 2, velocity: 0.94 },

      // Good tidings we bring to you and your kin
      { time: 24, note: 'D5', duration: 1, velocity: 0.82 },
      { time: 25, note: 'G5', duration: 1, velocity: 0.9 },
      { time: 26, note: 'G5', duration: 1, velocity: 0.86 },
      { time: 27, note: 'G5', duration: 1, velocity: 0.88 },
      { time: 28, note: 'F#5', duration: 2, velocity: 0.9 },
      { time: 30, note: 'F#5', duration: 1, velocity: 0.82 },
      { time: 31, note: 'G5', duration: 1, velocity: 0.88 },
      { time: 32, note: 'F#5', duration: 1, velocity: 0.84 },
      { time: 33, note: 'E5', duration: 1, velocity: 0.84 },
      { time: 34, note: 'D5', duration: 2, velocity: 0.88 },

      // Good tidings for Christmas and a Happy New Year
      { time: 36, note: 'A5', duration: 1, velocity: 0.88 },
      { time: 37, note: 'B5', duration: 1, velocity: 0.94 },
      { time: 38, note: 'A5', duration: 1, velocity: 0.88 },
      { time: 39, note: 'G5', duration: 1, velocity: 0.88 },
      { time: 40, note: 'D6', duration: 1, velocity: 0.96 },
      { time: 41, note: 'D5', duration: 1, velocity: 0.82 },
      { time: 42, note: 'D5', duration: 0.5, velocity: 0.78 },
      { time: 42.5, note: 'D5', duration: 0.5, velocity: 0.82 },
      { time: 43, note: 'E5', duration: 1, velocity: 0.88 },
      { time: 44, note: 'A5', duration: 1, velocity: 0.94 },
      { time: 45, note: 'F#5', duration: 1, velocity: 0.88 },
      { time: 46, note: 'G5', duration: 4.5, velocity: 0.96 },
    ],
    chords: [
      { time: 1, notes: ['G3', 'B3', 'D4', 'G4'], duration: 3, arpeggio: true },
      { time: 4, notes: ['C3', 'G3', 'C4', 'E4'], duration: 3, arpeggio: true },
      { time: 7, notes: ['A3', 'C#4', 'E4', 'G4'], duration: 3, arpeggio: true },
      { time: 10, notes: ['D3', 'A3', 'D4', 'F#4'], duration: 3, arpeggio: true },
      { time: 13, notes: ['B2', 'F#3', 'B3', 'D#4'], duration: 3, arpeggio: true },
      { time: 16, notes: ['E3', 'B3', 'E4', 'G4'], duration: 3, arpeggio: true },
      { time: 19, notes: ['C3', 'G3', 'E4'], duration: 1.5, arpeggio: true },
      { time: 20.5, notes: ['D3', 'A3', 'F#4'], duration: 1.5, arpeggio: true },
      { time: 22, notes: ['G3', 'B3', 'D4', 'G4'], duration: 3, arpeggio: true },
      { time: 25, notes: ['G3', 'B3', 'D4', 'G4'], duration: 3, arpeggio: true },
      { time: 28, notes: ['D3', 'A3', 'D4', 'F#4'], duration: 3, arpeggio: true },
      { time: 31, notes: ['E3', 'B3', 'E4', 'G4'], duration: 3, arpeggio: true },
      { time: 34, notes: ['D3', 'A3', 'D4', 'F#4'], duration: 3, arpeggio: true },
      { time: 37, notes: ['G3', 'B3', 'D4', 'G4'], duration: 3, arpeggio: true },
      { time: 40, notes: ['D3', 'A3', 'D4', 'F#4'], duration: 3, arpeggio: true },
      { time: 43, notes: ['C3', 'G3', 'E4'], duration: 1.5, arpeggio: true },
      { time: 44.5, notes: ['D3', 'A3', 'F#4'], duration: 1.5, arpeggio: true },
      { time: 46, notes: ['G3', 'B3', 'D4', 'G4'], duration: 5, arpeggio: true },
    ],
  },
  {
    id: 'jingle-bells',
    title: '铃儿响叮当',
    subtitle: 'Jingle Bells',
    bpm: 118,
    totalBeats: 64,
    melody: [
      // Jingle bells, jingle bells, jingle all the way
      { time: 0, note: 'E5', duration: 0.9, velocity: 0.88 },
      { time: 1, note: 'E5', duration: 0.9, velocity: 0.85 },
      { time: 2, note: 'E5', duration: 1.8, velocity: 0.92 },
      { time: 4, note: 'E5', duration: 0.9, velocity: 0.88 },
      { time: 5, note: 'E5', duration: 0.9, velocity: 0.85 },
      { time: 6, note: 'E5', duration: 1.8, velocity: 0.92 },
      { time: 8, note: 'E5', duration: 0.9, velocity: 0.88 },
      { time: 9, note: 'G5', duration: 0.9, velocity: 0.95 },
      { time: 10, note: 'C5', duration: 1.4, velocity: 0.86 },
      { time: 11.5, note: 'D5', duration: 0.5, velocity: 0.82 },
      { time: 12, note: 'E5', duration: 3.6, velocity: 0.94 },

      // Oh what fun it is to ride in a one-horse open sleigh
      { time: 16, note: 'F5', duration: 0.9, velocity: 0.9 },
      { time: 17, note: 'F5', duration: 0.9, velocity: 0.86 },
      { time: 18, note: 'F5', duration: 1.4, velocity: 0.92 },
      { time: 19.5, note: 'F5', duration: 0.5, velocity: 0.84 },
      { time: 20, note: 'F5', duration: 0.9, velocity: 0.88 },
      { time: 21, note: 'E5', duration: 0.9, velocity: 0.86 },
      { time: 22, note: 'E5', duration: 0.9, velocity: 0.85 },
      { time: 23, note: 'E5', duration: 0.45, velocity: 0.8 },
      { time: 23.5, note: 'E5', duration: 0.45, velocity: 0.82 },
      { time: 24, note: 'E5', duration: 0.9, velocity: 0.86 },
      { time: 25, note: 'D5', duration: 0.9, velocity: 0.84 },
      { time: 26, note: 'D5', duration: 0.9, velocity: 0.84 },
      { time: 27, note: 'E5', duration: 0.9, velocity: 0.88 },
      { time: 28, note: 'D5', duration: 1.8, velocity: 0.86 },
      { time: 30, note: 'G5', duration: 1.8, velocity: 0.94 },

      // Repeat chorus
      { time: 32, note: 'E5', duration: 0.9, velocity: 0.9 },
      { time: 33, note: 'E5', duration: 0.9, velocity: 0.86 },
      { time: 34, note: 'E5', duration: 1.8, velocity: 0.94 },
      { time: 36, note: 'E5', duration: 0.9, velocity: 0.9 },
      { time: 37, note: 'E5', duration: 0.9, velocity: 0.86 },
      { time: 38, note: 'E5', duration: 1.8, velocity: 0.94 },
      { time: 40, note: 'E5', duration: 0.9, velocity: 0.9 },
      { time: 41, note: 'G5', duration: 0.9, velocity: 0.96 },
      { time: 42, note: 'C5', duration: 1.4, velocity: 0.88 },
      { time: 43.5, note: 'D5', duration: 0.5, velocity: 0.84 },
      { time: 44, note: 'E5', duration: 3.6, velocity: 0.95 },

      { time: 48, note: 'F5', duration: 0.9, velocity: 0.92 },
      { time: 49, note: 'F5', duration: 0.9, velocity: 0.88 },
      { time: 50, note: 'F5', duration: 1.4, velocity: 0.92 },
      { time: 51.5, note: 'F5', duration: 0.5, velocity: 0.85 },
      { time: 52, note: 'F5', duration: 0.9, velocity: 0.9 },
      { time: 53, note: 'E5', duration: 0.9, velocity: 0.88 },
      { time: 54, note: 'E5', duration: 0.9, velocity: 0.86 },
      { time: 55, note: 'E5', duration: 0.45, velocity: 0.82 },
      { time: 55.5, note: 'E5', duration: 0.45, velocity: 0.84 },
      { time: 56, note: 'G5', duration: 0.9, velocity: 0.94 },
      { time: 57, note: 'G5', duration: 0.9, velocity: 0.92 },
      { time: 58, note: 'F5', duration: 0.9, velocity: 0.88 },
      { time: 59, note: 'D5', duration: 0.9, velocity: 0.86 },
      { time: 60, note: 'C5', duration: 3.8, velocity: 0.96 },
    ],
    chords: [
      { time: 0, notes: ['C3', 'G3', 'C4', 'E4'], duration: 4, arpeggio: true },
      { time: 4, notes: ['C3', 'G3', 'C4', 'E4'], duration: 4, arpeggio: true },
      { time: 8, notes: ['C3', 'G3', 'C4', 'E4'], duration: 4, arpeggio: true },
      { time: 12, notes: ['C3', 'G3', 'C4', 'E4'], duration: 4, arpeggio: true },
      { time: 16, notes: ['F2', 'C3', 'F3', 'A3'], duration: 4, arpeggio: true },
      { time: 20, notes: ['C3', 'G3', 'C4', 'E4'], duration: 4, arpeggio: true },
      { time: 24, notes: ['D3', 'A3', 'D4', 'F#4'], duration: 4, arpeggio: true },
      { time: 28, notes: ['G2', 'D3', 'G3', 'B3'], duration: 4, arpeggio: true },
      { time: 32, notes: ['C3', 'G3', 'C4', 'E4'], duration: 4, arpeggio: true },
      { time: 36, notes: ['C3', 'G3', 'C4', 'E4'], duration: 4, arpeggio: true },
      { time: 40, notes: ['C3', 'G3', 'C4', 'E4'], duration: 4, arpeggio: true },
      { time: 44, notes: ['C3', 'G3', 'C4', 'E4'], duration: 4, arpeggio: true },
      { time: 48, notes: ['F2', 'C3', 'F3', 'A3'], duration: 4, arpeggio: true },
      { time: 52, notes: ['C3', 'G3', 'C4', 'E4'], duration: 4, arpeggio: true },
      { time: 56, notes: ['G2', 'D3', 'G3', 'B3', 'F4'], duration: 4, arpeggio: true },
      { time: 60, notes: ['C3', 'G3', 'C4', 'E4', 'G4'], duration: 4, arpeggio: true },
    ],
  },
];

class ChristmasBgmEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private dryGain: GainNode | null = null;
  private reverbNode: ConvolverNode | null = null;
  private wetGain: GainNode | null = null;

  private isPlaying = false;
  private currentTrackIndex = 0;
  private trackStartTime = 0;
  private lastScheduledBeat = -0.001;
  private schedulerId: number | null = null;
  private volume = 0.55;
  private listeners = new Set<(state: { isPlaying: boolean; track: BgmTrackInfo }) => void>();

  public getTrack(): BgmTrackInfo {
    const t = TRACKS[this.currentTrackIndex];
    return { id: t.id, title: t.title, subtitle: t.subtitle };
  }

  public getIsPlaying(): boolean {
    return this.isPlaying;
  }

  public subscribe(listener: (state: { isPlaying: boolean; track: BgmTrackInfo }) => void): () => void {
    this.listeners.add(listener);
    listener({ isPlaying: this.isPlaying, track: this.getTrack() });
    return () => this.listeners.delete(listener);
  }

  private emit() {
    const payload = { isPlaying: this.isPlaying, track: this.getTrack() };
    this.listeners.forEach((fn) => fn(payload));
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (this.ctx) return this.ctx;

    const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioCtx) return null;

    const ctx = new AudioCtx();
    const compressor = ctx.createDynamicsCompressor();
    compressor.threshold.value = -16;
    compressor.knee.value = 18;
    compressor.ratio.value = 4;
    compressor.attack.value = 0.005;
    compressor.release.value = 0.2;

    const masterGain = ctx.createGain();
    masterGain.gain.value = 0.0001;

    const dryGain = ctx.createGain();
    dryGain.gain.value = 0.72;

    const wetGain = ctx.createGain();
    wetGain.gain.value = 0.48;

    const reverb = ctx.createConvolver();
    reverb.buffer = this.createDreamyHallImpulse(ctx, 2.8, 2.4);

    dryGain.connect(compressor);
    reverb.connect(wetGain);
    wetGain.connect(compressor);
    compressor.connect(masterGain);
    masterGain.connect(ctx.destination);

    this.ctx = ctx;
    this.masterGain = masterGain;
    this.dryGain = dryGain;
    this.reverbNode = reverb;
    this.wetGain = wetGain;
    return ctx;
  }

  private createDreamyHallImpulse(ctx: AudioContext, durationSec: number, decay: number): AudioBuffer {
    const rate = ctx.sampleRate;
    const length = Math.floor(rate * durationSec);
    const buffer = ctx.createBuffer(2, length, rate);

    for (let ch = 0; ch < 2; ch++) {
      const data = buffer.getChannelData(ch);
      let lp = 0;
      for (let i = 0; i < length; i++) {
        const t = i / length;
        const env = Math.pow(1 - t, decay) * Math.min(1, i / (rate * 0.02));
        const white = Math.random() * 2 - 1;
        // Gentle low-pass smoothing for warm snow-globe hall reverb
        lp = lp * 0.72 + white * 0.28;
        data[i] = lp * env;
      }
    }
    return buffer;
  }

  public async play(): Promise<boolean> {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return false;

    try {
      if (ctx.state === 'suspended') {
        await ctx.resume();
      }
    } catch {
      return false;
    }

    if (ctx.state !== 'running') return false;
    if (this.isPlaying) return true;

    this.isPlaying = true;
    const now = ctx.currentTime;
    this.trackStartTime = now + 0.08;
    this.lastScheduledBeat = -0.001;

    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setValueAtTime(Math.max(this.masterGain.gain.value, 0.0001), now);
    this.masterGain.gain.exponentialRampToValueAtTime(this.volume, now + 0.9);

    this.startScheduler();
    this.emit();
    return true;
  }

  public pause() {
    if (!this.isPlaying) return;
    this.isPlaying = false;
    this.stopScheduler();

    if (this.ctx && this.masterGain) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setValueAtTime(Math.max(this.masterGain.gain.value, 0.0001), now);
      this.masterGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.35);
    }

    this.emit();
  }

  public async toggle(): Promise<boolean> {
    if (this.isPlaying) {
      this.pause();
      return false;
    }
    return this.play();
  }

  public async nextTrack() {
    this.currentTrackIndex = (this.currentTrackIndex + 1) % TRACKS.length;
    if (this.ctx && this.isPlaying) {
      this.trackStartTime = this.ctx.currentTime + 0.12;
      this.lastScheduledBeat = -0.001;
      this.emit();
    } else {
      this.emit();
      await this.play();
    }
  }

  private startScheduler() {
    this.stopScheduler();
    this.schedulerId = window.setInterval(() => this.scheduleLookahead(), 55);
    this.scheduleLookahead();
  }

  private stopScheduler() {
    if (this.schedulerId !== null) {
      window.clearInterval(this.schedulerId);
      this.schedulerId = null;
    }
  }

  private scheduleLookahead() {
    if (!this.isPlaying || !this.ctx) return;

    const track = TRACKS[this.currentTrackIndex];
    const secPerBeat = 60 / track.bpm;
    const now = this.ctx.currentTime;
    const lookaheadSec = 0.22;
    const horizonBeat = (now + lookaheadSec - this.trackStartTime) / secPerBeat;

    if (horizonBeat < 0) return;

    // Schedule melody notes inside (lastScheduledBeat, horizonBeat]
    for (const ev of track.melody) {
      if (ev.time > this.lastScheduledBeat && ev.time <= horizonBeat) {
        const startTime = this.trackStartTime + ev.time * secPerBeat;
        this.playCelestaNote(ev.note, startTime, ev.duration * secPerBeat, ev.velocity ?? 0.85);
      }
    }

    // Schedule warm pad & harp arpeggio chords
    for (const ch of track.chords) {
      if (ch.time > this.lastScheduledBeat && ch.time <= horizonBeat) {
        const startTime = this.trackStartTime + ch.time * secPerBeat;
        const durSec = ch.duration * secPerBeat;
        this.playWarmPad(ch.notes, startTime, durSec);
        if (ch.arpeggio) {
          this.playHarpArpeggio(ch.notes, startTime, durSec, secPerBeat);
        }
      }
    }

    this.lastScheduledBeat = horizonBeat;

    // Seamlessly transition to next track in the Christmas medley
    if (horizonBeat >= track.totalBeats) {
      const nextStart = this.trackStartTime + track.totalBeats * secPerBeat + 0.4;
      this.currentTrackIndex = (this.currentTrackIndex + 1) % TRACKS.length;
      this.trackStartTime = nextStart;
      this.lastScheduledBeat = -0.001;
      this.emit();
    }
  }

  private connectVoice(node: AudioNode) {
    if (this.dryGain) node.connect(this.dryGain);
    if (this.reverbNode) node.connect(this.reverbNode);
  }

  // Dreamy Celesta / Crystal Music Box Voice
  private playCelestaNote(note: string, startTime: number, durationSec: number, velocity: number) {
    if (!this.ctx) return;
    const ctx = this.ctx;
    const freq = noteToFreq(note);

    const panner = ctx.createStereoPanner();
    // Subtle pitch-mapped stereo spread like a real celesta
    panner.pan.setValueAtTime(Math.max(-0.35, Math.min(0.35, (freq - 650) / 1400)), startTime);

    const voiceGain = ctx.createGain();
    const peak = 0.22 * velocity;
    const release = Math.max(durationSec + 0.65, 1.35);

    voiceGain.gain.setValueAtTime(0.0001, startTime);
    voiceGain.gain.linearRampToValueAtTime(peak, startTime + 0.01);
    voiceGain.gain.exponentialRampToValueAtTime(peak * 0.42, startTime + Math.min(0.32, release * 0.35));
    voiceGain.gain.exponentialRampToValueAtTime(0.0001, startTime + release);

    // Fundamental pure bell sine
    const osc1 = ctx.createOscillator();
    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(freq, startTime);

    // Warm 2nd harmonic
    const osc2 = ctx.createOscillator();
    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(freq * 2, startTime);
    const g2 = ctx.createGain();
    g2.gain.setValueAtTime(0.24, startTime);
    g2.gain.exponentialRampToValueAtTime(0.001, startTime + release * 0.55);

    // Delicate crystalline music-box 3rd/4th sparkle shimmer
    const osc3 = ctx.createOscillator();
    osc3.type = 'triangle';
    osc3.frequency.setValueAtTime(freq * 3, startTime);
    const g3 = ctx.createGain();
    g3.gain.setValueAtTime(0.055, startTime);
    g3.gain.exponentialRampToValueAtTime(0.0005, startTime + 0.26);

    osc1.connect(voiceGain);
    osc2.connect(g2).connect(voiceGain);
    osc3.connect(g3).connect(voiceGain);
    voiceGain.connect(panner);
    this.connectVoice(panner);

    osc1.start(startTime);
    osc2.start(startTime);
    osc3.start(startTime);
    osc1.stop(startTime + release + 0.05);
    osc2.stop(startTime + release + 0.05);
    osc3.stop(startTime + 0.32);
  }

  // Gentle Harp Arpeggio Accompaniment
  private playHarpArpeggio(notes: string[], startTime: number, durationSec: number, secPerBeat: number) {
    if (!this.ctx || notes.length === 0) return;
    const ctx = this.ctx;
    const step = secPerBeat * 0.5;
    const steps = Math.max(notes.length, Math.floor(durationSec / step));

    for (let i = 0; i < steps; i++) {
      const note = notes[i % notes.length];
      const t = startTime + i * step;
      if (t >= startTime + durationSec - 0.05) break;

      const freq = noteToFreq(note);
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(1600, t);
      filter.frequency.exponentialRampToValueAtTime(480, t + 0.9);

      const gain = ctx.createGain();
      const peak = i === 0 ? 0.085 : 0.058;
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(peak, t + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 1.15);

      const panner = ctx.createStereoPanner();
      panner.pan.setValueAtTime(i % 2 === 0 ? -0.28 : 0.28, t);

      osc.connect(filter).connect(gain).connect(panner);
      this.connectVoice(panner);

      osc.start(t);
      osc.stop(t + 1.2);
    }
  }

  // Lush Warm Dreamy Velvet Pad
  private playWarmPad(notes: string[], startTime: number, durationSec: number) {
    if (!this.ctx) return;
    const ctx = this.ctx;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(720, startTime);

    const padGain = ctx.createGain();
    const peak = 0.042 / Math.max(1, notes.length * 0.55);
    const attack = Math.min(0.75, durationSec * 0.35);
    const total = durationSec + 0.9;

    padGain.gain.setValueAtTime(0.0001, startTime);
    padGain.gain.linearRampToValueAtTime(peak, startTime + attack);
    padGain.gain.setValueAtTime(peak * 0.9, startTime + durationSec);
    padGain.gain.exponentialRampToValueAtTime(0.0001, startTime + total);

    filter.connect(padGain);
    this.connectVoice(padGain);

    for (const note of notes) {
      const freq = noteToFreq(note);
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, startTime);
      osc.detune.setValueAtTime((Math.random() - 0.5) * 8, startTime);
      osc.connect(filter);
      osc.start(startTime);
      osc.stop(startTime + total + 0.05);
    }
  }
}

export const christmasBgm = new ChristmasBgmEngine();
