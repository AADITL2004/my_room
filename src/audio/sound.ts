'use client';
/**
 * Every sound is synthesised in the browser, so nothing is copyrighted and nothing downloads.
 * Sound starts only after the visitor turns it on (browsers require a click anyway).
 */
import { useRoomStore, type TimeOfDay } from '@/store/useRoomStore';

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let ambience: { stop: () => void } | null = null;

function audio() {
  if (!ctx) {
    ctx = new AudioContext();
    master = ctx.createGain();
    master.gain.value = 0.5;
    master.connect(ctx.destination);
  }
  return { ctx, out: master! };
}
const on = () => useRoomStore.getState().sound;

function noiseBuffer(c: AudioContext, seconds: number) {
  const b = c.createBuffer(1, Math.floor(c.sampleRate * seconds), c.sampleRate);
  const d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return b;
}

function tone(freq: number, start: number, dur: number, type: OscillatorType = 'square', vol = 0.08, slideTo?: number) {
  const { ctx: c, out } = audio();
  const o = c.createOscillator(), g = c.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, c.currentTime + start);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, c.currentTime + start + dur);
  g.gain.setValueAtTime(0, c.currentTime + start);
  g.gain.linearRampToValueAtTime(vol, c.currentTime + start + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + start + dur);
  o.connect(g).connect(out);
  o.start(c.currentTime + start);
  o.stop(c.currentTime + start + dur + 0.05);
}

function burst(dur: number, freq: number, q: number, vol: number, start = 0) {
  const { ctx: c, out } = audio();
  const s = c.createBufferSource(); s.buffer = noiseBuffer(c, dur);
  const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q;
  const g = c.createGain();
  g.gain.setValueAtTime(vol, c.currentTime + start);
  g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + start + dur);
  s.connect(f).connect(g).connect(out);
  s.start(c.currentTime + start);
}

export const sfx = {
  /** Light switch or pull cord. */
  click: () => on() && (tone(1800, 0, 0.03, 'square', 0.05), tone(900, 0.04, 0.04, 'square', 0.04)),
  /** Opening a book: two soft paper flicks. */
  page: () => on() && (burst(0.12, 2500, 0.8, 0.25), burst(0.1, 3200, 0.8, 0.18, 0.09)),
  /** Lifting a poster off the wall. */
  rustle: () => on() && burst(0.18, 1800, 0.6, 0.2),
  /** Taking a record off its hook. */
  record: () => on() && (burst(0.08, 900, 1.2, 0.2), tone(220, 0.05, 0.12, 'triangle', 0.05)),
  /** The geese. */
  honk: () => on() && (tone(420, 0, 0.16, 'sawtooth', 0.07, 330), tone(400, 0.2, 0.2, 'sawtooth', 0.07, 300)),
  soft: () => on() && tone(660, 0, 0.08, 'triangle', 0.05),
  /** An original eight-bar chiptune for the karaoke box. Returns its length in seconds. */
  jingle: () => {
    const notes: [number, number][] = [
      [523, 0.25], [659, 0.25], [784, 0.25], [659, 0.25], [698, 0.5], [587, 0.5],
      [523, 0.25], [587, 0.25], [659, 0.25], [784, 0.25], [880, 0.5], [784, 0.5],
      [698, 0.25], [659, 0.25], [587, 0.25], [523, 0.25], [587, 0.5], [659, 0.5], [523, 1],
    ];
    let t = 0;
    if (on()) {
      for (const [f, d] of notes) { tone(f, t, d * 0.9, 'square', 0.06); tone(f / 2, t, d * 0.9, 'triangle', 0.05); t += d; }
      for (let b = 0; b < t; b += 0.5) burst(0.05, 6000, 1, 0.08, b); // little hi-hat
    } else t = notes.reduce((s, [, d]) => s + d, 0);
    return t;
  },
};

/** Soft room hush with birdsong by day or crickets at night. */
export function setAmbience(play: boolean, time: TimeOfDay) {
  ambience?.stop();
  ambience = null;
  if (!play) return;
  const { ctx: c, out } = audio();
  void c.resume();
  const src = c.createBufferSource(); src.buffer = noiseBuffer(c, 4); src.loop = true;
  const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 500;
  const g = c.createGain(); g.gain.value = 0.02;
  src.connect(lp).connect(g).connect(out); src.start();
  const timer = window.setInterval(() => {
    if (time === 'night' || time === 'evening') { for (let i = 0; i < 3; i++) tone(4200, i * 0.06, 0.04, 'sine', 0.012); }
    else if (Math.random() < 0.6) { const f = 2400 + Math.random() * 1200; tone(f, 0, 0.08, 'sine', 0.018, f * 1.3); tone(f * 1.1, 0.12, 0.07, 'sine', 0.014, f * 0.9); }
  }, time === 'night' || time === 'evening' ? 900 : 2600);
  ambience = { stop: () => { window.clearInterval(timer); src.stop(); } };
}

export function unlockAudio() {
  void audio().ctx.resume();
}

/* ------------------------------------------------------------------------------------------------
 * Lo-fi music: an original, endless loop written in code. 74 bpm, swung drums, Rhodes-like chords
 * through a warm low-pass, a round bassline, a lazy melody that comes and goes, and vinyl crackle.
 * ---------------------------------------------------------------------------------------------- */

const BPM = 74;
const BEAT = 60 / BPM;
// Fmaj9 – Em7 – Dm9 – Cmaj7 (ii-iii-IV-I feel), MIDI notes for the voicings and roots.
const CHORDS = [
  { root: 41, notes: [57, 60, 64, 67] },
  { root: 40, notes: [55, 59, 62, 64] },
  { root: 38, notes: [53, 57, 60, 64] },
  { root: 36, notes: [52, 55, 59, 62] },
];
const SCALE = [60, 62, 64, 67, 69, 72, 74, 76]; // C major pentatonic-ish, for the melody
const hz = (m: number) => 440 * Math.pow(2, (m - 69) / 12);

let music: { stop: () => void; bus: GainNode } | null = null;

export function startMusic() {
  if (music) return;
  const { ctx: c, out } = audio();
  void c.resume();
  const bus = c.createGain(); bus.gain.value = 0;
  const tape = c.createBiquadFilter(); tape.type = 'lowpass'; tape.frequency.value = 2600; tape.Q.value = 0.4;
  bus.connect(tape).connect(out);
  bus.gain.linearRampToValueAtTime(0.55, c.currentTime + 2.5); // fade in

  // Vinyl crackle: soft hiss plus sparse clicks, looped.
  const crackle = c.createBuffer(1, c.sampleRate * 3, c.sampleRate);
  const d = crackle.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * 0.012 + (Math.random() < 0.0006 ? (Math.random() - 0.5) * 0.6 : 0);
  const vin = c.createBufferSource(); vin.buffer = crackle; vin.loop = true;
  const vinHp = c.createBiquadFilter(); vinHp.type = 'highpass'; vinHp.frequency.value = 900;
  vin.connect(vinHp).connect(bus); vin.start();

  const voice = (freq: number, t: number, dur: number, vol: number, type: OscillatorType, cutoff: number) => {
    const o = c.createOscillator(), o2 = c.createOscillator(), g = c.createGain(), f = c.createBiquadFilter();
    o.type = type; o2.type = 'sine';
    o.frequency.value = freq; o2.frequency.value = freq * 2.001; // a little bell on top, slightly detuned
    f.type = 'lowpass'; f.frequency.value = cutoff;
    const g2 = c.createGain(); g2.gain.value = 0.18;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.015); g.gain.exponentialRampToValueAtTime(vol * 0.35, t + 0.4); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(f); o2.connect(g2).connect(f); f.connect(g).connect(bus);
    o.start(t); o2.start(t); o.stop(t + dur + 0.05); o2.stop(t + dur + 0.05);
  };
  const noiseHit = (t: number, dur: number, type: BiquadFilterType, freq: number, vol: number) => {
    const s = c.createBufferSource(); s.buffer = noiseBuffer(c, dur);
    const f = c.createBiquadFilter(); f.type = type; f.frequency.value = freq;
    const g = c.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f).connect(g).connect(bus); s.start(t);
  };
  const kick = (t: number) => {
    const o = c.createOscillator(), g = c.createGain();
    o.frequency.setValueAtTime(110, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.18);
    g.gain.setValueAtTime(0.5, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.3);
    o.connect(g).connect(bus); o.start(t); o.stop(t + 0.32);
  };

  // Look-ahead scheduler: every 50 ms, book everything that starts in the next 0.2 s.
  let next = c.currentTime + 0.15, step = 0; // step = 16th note
  const timer = window.setInterval(() => {
    while (next < c.currentTime + 0.2) {
      const bar = Math.floor(step / 16), s16 = step % 16;
      const chord = CHORDS[bar % 4];
      const swing = s16 % 2 === 1 ? BEAT / 4 * 0.18 : 0; // lazy swung 16ths
      const t = next + swing;
      if (s16 === 0) chord.notes.forEach((n, i) => voice(hz(n), t + i * 0.012, BEAT * 3.6, 0.045, 'triangle', 1500));
      if (s16 === 10) chord.notes.slice(1).forEach((n) => voice(hz(n), t, BEAT * 1.4, 0.025, 'triangle', 1200));
      if (s16 === 0 || s16 === 10) voice(hz(chord.root), t, BEAT * (s16 ? 1.2 : 2.2), 0.13, 'sine', 400);
      if (s16 === 0 || s16 === 7 || (s16 === 10 && bar % 2)) kick(t);
      if (s16 === 4 || s16 === 12) { noiseHit(t, 0.16, 'bandpass', 1800, 0.22); voice(180, t, 0.08, 0.05, 'triangle', 800); }
      if (s16 % 2 === 0) noiseHit(t, 0.035, 'highpass', 7000, s16 % 4 === 2 ? 0.05 : 0.08);
      // A lazy melody: some bars hum along, some rest.
      if (bar % 4 !== 3 && (s16 === 2 || s16 === 6 || s16 === 11) && Math.random() < 0.55) {
        const n = SCALE[Math.floor(Math.random() * SCALE.length)];
        voice(hz(n + 12), t, BEAT * 1.1, 0.03, 'sine', 2200);
      }
      next += BEAT / 4;
      step++;
    }
  }, 50);

  music = {
    bus,
    stop: () => {
      window.clearInterval(timer);
      const now = c.currentTime;
      bus.gain.cancelScheduledValues(now);
      bus.gain.setValueAtTime(bus.gain.value, now);
      bus.gain.linearRampToValueAtTime(0, now + 0.8);
      window.setTimeout(() => { vin.stop(); bus.disconnect(); }, 900);
    },
  };
}

export function stopMusic() {
  music?.stop();
  music = null;
}

/** Turn the music down while something else plays (the karaoke song), then back up. */
export function duckMusic(seconds: number) {
  if (!music || !ctx) return;
  const g = music.bus.gain, now = ctx.currentTime;
  g.cancelScheduledValues(now);
  g.setValueAtTime(g.value, now);
  g.linearRampToValueAtTime(0.08, now + 0.3);
  g.setValueAtTime(0.08, now + seconds);
  g.linearRampToValueAtTime(0.55, now + seconds + 1.5);
}
