// Musik und Geräusche: eigener kleiner Synthesizer, keine Tondateien. Die Melodien entstehen aus Akkorden und Motiven.
import { dice } from './sim';

export type Sfx = 'klick' | 'ok' | 'fehler' | 'kasse' | 'stift' | 'bau' | 'greif' | 'klack' | 'schritt' | 'tuer' | 'ding' | 'muenze' | 'flop' | 'ticker' | 'fanfare' | 'gong' | 'papier' | 'rein' | 'raus' | 'rascheln' | 'boing' | 'gaehnen' | 'funkeln' | 'knistern' | 'schnurren';
export type Track = 'titel' | 'tag' | 'abend' | 'zeitung';
type Wave = 'dreieck' | 'rechteck' | 'puls' | 'sinus';
interface Song { bpm: number; root: number; chords: [number, number[]][]; seed: number; drums: number; lead: Wave; swing: number }
const M7 = [0, 4, 7, 11], m7 = [0, 3, 7, 10], D7 = [0, 4, 7, 10], hz = (n: number) => 440 * 2 ** ((n - 69) / 12);
/** Je Stück acht Takte Harmonie; Grundton als MIDI-Nummer, Akkorde relativ dazu */
export const SONGS: Record<Track, Song> = {
  titel: { bpm: 108, root: 62, chords: [[0, M7], [9, m7], [2, m7], [7, D7], [4, m7], [9, m7], [5, M7], [7, D7]], seed: 11, drums: 1, lead: 'puls', swing: 0.16 },
  tag: { bpm: 98, root: 65, chords: [[0, M7], [5, M7], [4, m7], [9, m7], [2, m7], [5, M7], [10, D7], [7, D7]], seed: 23, drums: 0.7, lead: 'dreieck', swing: 0.2 },
  abend: { bpm: 116, root: 57, chords: [[0, m7], [0, m7], [5, m7], [8, M7], [3, M7], [10, D7], [5, m7], [7, D7]], seed: 37, drums: 1, lead: 'puls', swing: 0.08 },
  zeitung: { bpm: 78, root: 60, chords: [[0, M7], [7, D7], [9, m7], [4, m7], [5, M7], [0, M7], [2, m7], [7, D7]], seed: 53, drums: 0.35, lead: 'sinus', swing: 0.22 },
};
/** Rhythmen eines Takts in Achteln */
const RHYTHMS = [[0, 3, 4, 6], [0, 2, 3, 5], [1, 2, 4, 7], [0, 3, 6], [2, 3, 5, 6], [0, 1, 4, 5]];

/** Erzeugt Klänge in einem beliebigen Audio-Kontext, auch zum Vorausberechnen in Tests */
export class Synth {
  private noise: AudioBuffer; private pulse: PeriodicWave;
  constructor(private c: BaseAudioContext, public music: AudioNode, public fx: AudioNode) {
    this.noise = c.createBuffer(1, c.sampleRate, c.sampleRate); const d = this.noise.getChannelData(0), r = dice({ seed: 7 }, 'rauschen'); for (let i = 0; i < d.length; i++) d[i] = r() * 2 - 1;
    const n = 24, im = new Float32Array(n), re = new Float32Array(n); for (let k = 1; k < n; k++) im[k] = 2 / (k * Math.PI) * Math.sin(k * Math.PI * 0.25); this.pulse = c.createPeriodicWave(re, im);
  }
  tone(f: number, t: number, len: number, vol: number, wave: Wave, out: AudioNode, slide = 0, attack = 0.006) {
    const o = this.c.createOscillator(), g = this.c.createGain(); if (wave === 'puls') o.setPeriodicWave(this.pulse); else o.type = wave === 'dreieck' ? 'triangle' : wave === 'rechteck' ? 'square' : 'sine';
    o.frequency.setValueAtTime(f, t); if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, f * slide), t + len);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + attack); g.gain.exponentialRampToValueAtTime(0.0008, t + len); o.connect(g).connect(out); o.start(t); o.stop(t + len + 0.02);
  }
  hiss(t: number, len: number, vol: number, freq: number, out: AudioNode, type: BiquadFilterType = 'highpass') {
    const s = this.c.createBufferSource(), f = this.c.createBiquadFilter(), g = this.c.createGain(); s.buffer = this.noise; f.type = type; f.frequency.value = freq; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0008, t + len); s.connect(f).connect(g).connect(out); s.start(t, (t * 0.37) % 0.5); s.stop(t + len + 0.02);
  }
  /** Ein Takt Musik. Form über 16 Takte: A A' B A', jede zweite Runde lässt die Melodie Luft. */
  bar(song: Song, n: number, t: number, out: AudioNode) {
    const beat = 60 / song.bpm, at = (e: number) => t + (e + (e % 2 ? song.swing : 0)) * beat / 2, [deg, shape] = song.chords[n % 8], base = song.root + deg, round = Math.floor(n / 16), phrase = Math.floor((n % 16) / 4), dr = song.drums;
    // Bass mit Wechselton
    const low = (base % 12) + 36; for (const [e, k] of [[0, 0], [3, 7], [4, 0], [7, shape[1]]]) this.tone(hz(low + k), at(e), beat * 0.42, 0.2, 'dreieck', out);
    // Begleitung: kurze Akkorde auf den Zwischenzeiten
    for (const e of [1, 3, 5, 7]) shape.slice(1).forEach(k => this.tone(hz(52 + ((base + k - 52) % 12 + 12) % 12), at(e), beat * 0.22, 0.035, 'rechteck', out));
    // Schlagzeug
    for (const e of [0, 4]) this.tone(120, at(e), 0.16, 0.3 * dr, 'sinus', out, 0.35); for (const e of [2, 6]) this.hiss(at(e), 0.11, 0.11 * dr, 1800, out, 'bandpass'); for (let e = 0; e < 8; e++) this.hiss(at(e), 0.035, (e % 2 ? 0.05 : 0.025) * dr, 7500, out);
    // Melodie: Motiv je Phrase, Akkordtöne auf den schweren Zeiten, dazwischen kleine Schritte
    const theme = phrase === 2 ? 1 : 0, step = n % 4, r = dice({ seed: song.seed }, 'motiv', theme, step, phrase === 3 && step === 3 ? 1 : 0, Math.floor(round / 2) % 3); if (round % 2 && phrase % 2 === 0) return;
    const scale = [0, 2, 4, 7, 9], minor = song.chords[0][1] === m7 ? [0, 3, 5, 7, 10] : scale, rhythm = RHYTHMS[Math.floor(r() * RHYTHMS.length)]; let pos = 5 + Math.floor(r() * 4);
    rhythm.forEach((e, i) => {
      pos = Math.max(3, Math.min(10, pos + Math.floor(r() * 5) - 2)); let note = song.root + 12 * Math.floor(pos / 5) + minor[pos % 5];
      if (e % 4 === 0) { const c = shape.map(k => base + k), pc = c.map(k => note + ((k - note) % 12 + 18) % 12 - 6); note = pc.reduce((a, b) => (Math.abs(b - note) < Math.abs(a - note) ? b : a)); }
      while (note > 86) note -= 12; const len = ((rhythm[i + 1] ?? 8) - e) * beat / 2; this.tone(hz(note), at(e), Math.min(len * 0.95, beat * 0.9), song.lead === 'puls' ? 0.075 : 0.15, song.lead, out, 0, 0.012);
    });
  }
  play(s: Sfx, t: number) {
    const o = this.fx, T = (f: number, d: number, len: number, v: number, w: Wave = 'puls', sl = 0) => this.tone(f, t + d, len, v, w, o, sl);
    switch (s) {
      case 'klick': T(660, 0, 0.05, 0.12, 'rechteck'); break;
      case 'ok': T(520, 0, 0.07, 0.14); T(780, 0.06, 0.1, 0.14); break;
      case 'fehler': T(210, 0, 0.11, 0.17, 'rechteck'); T(158, 0.1, 0.18, 0.17, 'rechteck'); break;
      case 'kasse': this.hiss(t, 0.05, 0.2, 3000, o); T(1050, 0.05, 0.09, 0.14); T(1400, 0.12, 0.28, 0.16, 'dreieck'); break;
      case 'stift': for (let i = 0; i < 5; i++) this.hiss(t + i * 0.055, 0.045, 0.13, 2600 + (i % 2) * 1500, o, 'bandpass'); T(700, 0.3, 0.12, 0.1); break;
      case 'bau': for (let i = 0; i < 3; i++) { T(300 + i * 40, i * 0.13, 0.07, 0.22, 'rechteck', 0.6); this.hiss(t + i * 0.13, 0.04, 0.16, 2200, o); } break;
      case 'greif': T(420, 0, 0.06, 0.12, 'dreieck', 1.5); break;
      case 'klack': T(240, 0, 0.07, 0.3, 'dreieck', 0.6); this.hiss(t, 0.03, 0.16, 2400, o); break;
      case 'schritt': this.hiss(t, 0.035, 0.05, 900, o, 'lowpass'); T(95, 0, 0.05, 0.08, 'sinus', 0.7); break;
      case 'tuer': this.hiss(t, 0.22, 0.09, 1200, o, 'bandpass'); break;
      case 'ding': T(988, 0, 0.5, 0.16, 'sinus'); T(1976, 0, 0.25, 0.05, 'sinus'); break;
      case 'muenze': T(880, 0, 0.07, 0.12); T(1175, 0.07, 0.25, 0.13); break;
      case 'flop': T(330, 0, 0.16, 0.15, 'puls', 0.8); T(262, 0.16, 0.32, 0.15, 'puls', 0.65); break;
      case 'ticker': for (let i = 0; i < 6; i++) this.hiss(t + i * 0.045, 0.02, 0.1, 3800, o, 'bandpass'); break;
      case 'fanfare': [523, 659, 784, 1047, 880, 1175].forEach((f, i) => { T(f, i * 0.1, i > 4 ? 0.5 : 0.13, 0.13); T(f / 2, i * 0.1, i > 4 ? 0.5 : 0.13, 0.1, 'dreieck'); }); break;
      case 'gong': [392, 494, 740].forEach((f, i) => { T(f, i * 0.24, 1.1, 0.16, 'sinus'); T(f * 2.01, i * 0.24, 0.5, 0.05, 'sinus'); }); break;
      case 'papier': this.hiss(t, 0.16, 0.13, 2000, o, 'bandpass'); this.hiss(t + 0.13, 0.24, 0.11, 3200, o, 'bandpass'); break;
      case 'rascheln': for (let i = 0; i < 5; i++) this.hiss(t + i * 0.09, 0.1, 0.07, 2600 + (i % 2) * 1400, o, 'bandpass'); T(1900, 0.2, 0.07, 0.05, 'sinus', 1.4); T(2100, 0.32, 0.07, 0.05, 'sinus', 1.4); break;
      case 'boing': T(190, 0, 0.28, 0.16, 'dreieck', 1.9); break;
      case 'gaehnen': T(300, 0.35, 0.5, 0.07, 'sinus', 1.35); T(400, 0.8, 0.9, 0.07, 'sinus', 0.5); break;
      case 'funkeln': [1047, 1319, 1568, 2093, 2637].forEach((f, i) => T(f, i * 0.07, 0.25, 0.06, 'dreieck')); break;
      case 'knistern': for (let i = 0; i < 9; i++) this.hiss(t + i * 0.11 + (i % 3) * 0.02, 0.03, 0.1, 4200, o); T(90, 0, 1, 0.05, 'rechteck', 1.2); break;
      case 'schnurren': for (let i = 0; i < 22; i++) this.hiss(t + i * 0.09, 0.02, 0.07, 3000, o, 'bandpass'); break;
      case 'rein': T(330, 0, 0.07, 0.12, 'dreieck'); T(495, 0.06, 0.1, 0.13, 'dreieck'); break;
      case 'raus': T(495, 0, 0.07, 0.12, 'dreieck'); T(330, 0.06, 0.1, 0.13, 'dreieck'); break;
    }
  }
  /** Gebrabbel beim Sprechen: eine Silbe in der Tonlage der Figur */
  babble(pitch: number, t: number, i: number) { this.tone(pitch * [1, 1.12, 0.94, 1.2, 1.05][i % 5], t, 0.06, 0.07, 'puls', this.fx, i % 3 ? 1.08 : 0.9); }
}

const KEY = 'sendeschluss-ton', STEPS = 5;
/** Abspielen im Spiel. Browser erlauben Ton erst nach dem ersten Klick oder Tastendruck. */
export class Sound {
  level = { musik: 3, toene: 4 }; private c: AudioContext | null = null; private syn!: Synth; private buses = {} as { musik: GainNode; toene: GainNode; dim: GainNode };
  private track: Track | null = null; private song: GainNode | null = null; private bar = 0; private next = 0; private last = new Map<Sfx, number>(); private syllable = 0; private quiet = false;
  constructor() {
    try { Object.assign(this.level, JSON.parse(localStorage.getItem(KEY) ?? '{}')); } catch { /* Standardwerte */ }
    const wake = () => { if (!this.c) this.start(); else if (this.c.state === 'suspended' && !document.hidden) void this.c.resume(); };
    for (const e of ['pointerdown', 'pointerup', 'touchend', 'keydown']) addEventListener(e, wake, true); // Tablets erlauben Ton erst beim Loslassen
    document.addEventListener('visibilitychange', () => { if (this.c) void (document.hidden ? this.c.suspend() : this.c.resume()); });
  }
  private start() {
    try {
      const c = this.c = new AudioContext(), lim = c.createDynamicsCompressor(), g = () => c.createGain(); lim.threshold.value = -12; lim.ratio.value = 8; lim.connect(c.destination);
      this.buses = { musik: g(), toene: g(), dim: g() }; this.buses.dim.connect(this.buses.musik).connect(lim); this.buses.toene.connect(lim); this.syn = new Synth(c, this.buses.dim, this.buses.toene); this.apply(); setInterval(() => this.pump(), 60);
    } catch { this.c = null; }
  }
  private apply() { if (!this.c) return; const v = (n: number) => (n / STEPS) ** 1.6, t = this.c.currentTime; this.buses.musik.gain.setTargetAtTime(v(this.level.musik) * 2.2, t, 0.03); this.buses.toene.gain.setTargetAtTime(v(this.level.toene) * 1.8, t, 0.03); }
  change(k: 'musik' | 'toene', by: number) { this.level[k] = Math.max(0, Math.min(STEPS, this.level[k] + by)); this.apply(); try { localStorage.setItem(KEY, JSON.stringify(this.level)); } catch { /* ohne Speichern weiter */ } }
  /** Wunschmusik; quiet dämpft sie in Pause, Gesprächen und beim Nickerchen */
  mood(track: Track, quiet: boolean) {
    if (!this.c) return; const t = this.c.currentTime; if (quiet !== this.quiet) { this.quiet = quiet; this.buses.dim.gain.setTargetAtTime(quiet ? 0.4 : 1, t, 0.15); } if (track === this.track) return;
    if (this.song) { const old = this.song; old.gain.setTargetAtTime(0, t, 0.25); setTimeout(() => old.disconnect(), 2500); }
    this.track = track; this.song = this.c.createGain(); this.song.gain.setValueAtTime(0, t); this.song.gain.linearRampToValueAtTime(1, t + 0.8); this.song.connect(this.syn.music); this.bar = 0; this.next = t + 0.15;
  }
  private pump() { if (!this.c || !this.track || this.c.state !== 'running') return; const s = SONGS[this.track], len = 240 / s.bpm; if (this.next < this.c.currentTime - 1) this.next = this.c.currentTime + 0.05; while (this.next < this.c.currentTime + 0.35) { if (this.level.musik) this.syn.bar(s, this.bar, this.next, this.song!); this.bar++; this.next += len; } }
  play(s: Sfx) { if (!this.c || this.c.state !== 'running' || !this.level.toene) return; const t = this.c.currentTime; if (t - (this.last.get(s) ?? -1) < 0.09) return; this.last.set(s, t); this.syn.play(s, t + 0.005); }
  talk(pitch: number) { if (this.c?.state === 'running' && this.level.toene) this.syn.babble(pitch, this.c.currentTime + 0.005, this.syllable++); }
  get state() { return { on: this.c?.state ?? 'aus', track: this.track, bar: this.bar }; }
}
export const sound = new Sound();
