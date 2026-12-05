/* Robotron remake sound. Every effect is synthesized at runtime from a short recipe (oscillator,
   pitch sweep, noise, envelope) and played through a one-voice priority sequencer like the arcade's.
   No sampled or traced audio. */
(function () {
"use strict";
/* Each effect is a short recipe: waveform, pitch sweep, vibrato or arpeggio, noise and envelope.
   Recipes were tuned by ear against the arcade's character; nothing is sampled or traced from recordings. */
const DESIGN = {
  "01": { d: 0.14, w: "sq", f0: 1900, f1: 260, n: 0.05, nf0: 3000, nf1: 900 },                 // laser
  "04": { d: 0.45, w: "sq", f0: 420, f1: 70, n: 0.35, nf0: 900, nf1: 200 },                  // tank fire
  "06": { d: 0.07, w: "sq", f0: 140, f1: 90, n: 0.1, nf0: 600, nf1: 300 },                   // grunt step, hulk hit
  "08": { d: 0.4, w: "tri", f0: 180, f1: 2200, vib: [24, 0.08], n: 0.15, nf0: 2500, nf1: 5000 }, // spheroid pop
  "0C": { d: 0.5, w: "sq", arp: [0, 7, 12, 19], ad: 0.11, f0: 660 },                          // coin
  "0D": { d: 0.7, w: "sq", arp: [0, 4, 7, 12, 16, 19, 24, 28], ad: 0.08, f0: 520 },           // rescue
  "0E": { d: 0.075, w: "saw", f0: 320, f1: 1700, flat: 1 },                                   // wave end chirp
  "11": { d: 0.55, w: "sq", f0: 260, f1: 45, n: 0.7, nf0: 1800, nf1: 150 },                  // big explosion
  "12": { d: 0.11, w: "sq", f0: 640, f1: 560, vib: [32, 0.25], flat: 1 },                    // programming warble
  "14": { d: 0.32, n: 1, nf0: 2600, nf1: 500 },                                               // crunch
  "15": { d: 0.16, n: 1, nf0: 6000, nf1: 2500 },                                              // crackle
  "17": { d: 0.65, w: "sq", f0: 110, f1: 40, n: 0.9, nf0: 1200, nf1: 120 },                  // explosion
  "18": { d: 0.5, w: "tri", f0: 2100, f1: 380, vib: [18, 0.05] },                            // enforcer drop
  "19": { d: 0.5, w: "sq", f0: 620, f1: 95, n: 0.25, nf0: 900, nf1: 200 },                   // tank drop
  "1A": { d: 0.85, w: "sq", f0: 900, f1: 90, vib: [9, 0.18] },                                // human dies
  "1D": { d: 0.11, w: "saw", f0: 3200, f1: 750 },                                             // enforcer shot
  "1E": { d: 1.1, w: "sq", arp: [0, 5, 9, 12, 0, 5, 9, 12, 0, 5, 9, 12, 17, 21, 24], ad: 0.07, f0: 440 }, // extra man
  "25": { d: 0.6, w: "sq", f0: 110, f1: 1400, am: 22 },                                       // start 2
  "28": { d: 0.6, w: "sq", f0: 90, f1: 1200, am: 18 }                                         // start 1
};
const cache = {};
function osc(w, ph) {
  const p = ph - Math.floor(ph);
  if (w === "tri") return 4 * Math.abs(p - 0.5) - 1;
  if (w === "saw") return 2 * p - 1;
  if (w === "sin") return Math.sin(6.283185307 * p);
  return p < 0.5 ? 1 : -1;
}
function render(code, sr) {
  const D = DESIGN[code]; if (!D) return null;
  const len = Math.ceil(D.d * sr), out = new Float32Array(len);
  let ph = 0, lp = 0, bp = 0, seed = 12345 + parseInt(code, 16) * 7;
  for (let n = 0; n < len; n++) {
    const t = n / sr, u = t / D.d;
    let s = 0;
    if (D.w) {
      let f;
      if (D.arp) { const i = Math.min(D.arp.length - 1, Math.floor(t / D.ad)); f = D.f0 * Math.pow(2, D.arp[i] / 12); }
      else f = D.f0 * Math.pow(D.f1 / D.f0, u);
      if (D.vib) f *= 1 + D.vib[1] * Math.sin(6.283185307 * D.vib[0] * t);
      ph += f / sr; s = osc(D.w, ph) * 0.35;
      if (D.am) s *= 0.55 + 0.45 * Math.sin(6.283185307 * D.am * t);
      if (D.arp) { const lt = (t % D.ad) / D.ad; s *= 1 - 0.6 * lt; }
    }
    if (D.n) {
      seed = (seed * 1103515245 + 12345) & 0x7fffffff; const w = seed / 0x3fffffff - 1;
      const nf = D.nf0 * Math.pow(D.nf1 / D.nf0, u);
      const fc = 2 * Math.sin(Math.PI * Math.min(nf, sr * 0.12) / sr);
      lp += fc * bp; const hp = w - lp - 1.1 * bp; bp += fc * hp;
      s += D.n * bp * 0.5;
    }
    const env = D.flat ? 1 : D.arp ? (u < 0.9 ? 1 : (1 - u) * 10) : Math.pow(1 - u, 1.3);
    out[n] = s * env;
  }
  const fade = Math.min(len, Math.floor(sr * 0.004));
  for (let n = 0; n < fade; n++) { out[n] *= n / fade; out[len - 1 - n] *= n / fade; }
  let pk = 0; for (let n = 0; n < len; n++) pk = Math.max(pk, Math.abs(out[n]));
  if (pk > 0.45) { const g = 0.45 / pk; for (let n = 0; n < len; n++) out[n] *= g; }
  return out;
}
const decode = null;
/* sound tables: priority, then [repeat, frames, sound] steps (the arcade's sound sequencer format) */
const T = {
  laser: [0xD0, [1, 8, 0x01]], grunt: [0xD0, [1, 12, 0x14], [1, 8, 0x17]], gruntMove: [0xC0, [1, 10, 0x06]],
  post: [0xD0, [1, 8, 0x17]], death: [0xEE, [2, 8, 0x11], [1, 32, 0x17]], start1: [0xF0, [1, 16, 0x28]],
  waveEnd: [0xE0, [29, 4, 0x0E]], brainKill: [0xD0, [1, 4, 0x14], [1, 8, 0x11]], cmKill: [0xD0, [2, 4, 0x17]],
  progKill: [0xD0, [1, 4, 0x14], [2, 4, 0x17]], brainShoot: [0xC8, [1, 8, 0x15], [1, 8, 0x14]], program: [0xD0, [2, 3, 0x12]],
  progDone: [0xD8, [1, 8, 0x11]], enfDrop: [0xD8, [1, 8, 0x18]], sphKill: [0xD1, [1, 8, 0x08]], enfShoot: [0xD0, [1, 8, 0x1D]],
  enfKill: [0xD0, [3, 4, 0x17]], sparkKill: [0xD0, [1, 4, 0x15], [1, 8, 0x14]], hulkHit: [0xD0, [1, 16, 0x06]],
  save: [0xE0, [1, 32, 0x0D]], humanDie: [0xE0, [1, 24, 0x1A]], extra: [0xEF, [1, 32, 0x1E]], coin: [0xFF, [1, 32, 0x0C]],
  clear: [0xFF, [1, 1, 0x13]], tankKill: [0xD0, [1, 8, 0x11]], tankFire: [0xC8, [1, 8, 0x04]],
  shellBounce: [0xC8, [1, 4, 0x14], [1, 1, 0x13]], shellKill: [0xD0, [1, 3, 0x01], [1, 4, 0x15], [1, 4, 0x13]],
  quarkKill: [0xD0, [1, 4, 0x15], [1, 8, 0x11]], tankDrop: [0xD0, [1, 8, 0x19]]
};
const MAXLEN = {};
/* commands the board keeps playing until the next command arrives (the game ends some tables with 13 to stop them) */
const LOOP = { 0x04: 1, 0x0E: 1, 0x14: 1, 0x18: 1, 0x1A: 1, 0x1E: 1 };
function SFX() {
  this.ac = null; this.out = null; this.voice = null; this.pri = 0; this.seq = null; this.step = 0; this.rep = 0; this.tmr = 0;
  this.log = []; this.enabled = true; this.bufs = {};
}
SFX.prototype.attach = function (ac, out) { this.ac = ac; this.out = out; };
SFX.prototype.buffer = function (code) {
  if (this.bufs[code]) return this.bufs[code];
  const sr = this.ac.sampleRate > 30000 ? 24000 : this.ac.sampleRate;
  let pcm = render(("0" + code.toString(16).toUpperCase()).slice(-2), sr); if (!pcm) return null;
  const lim = MAXLEN[code]; if (lim && pcm.length > lim * sr) { const n = Math.floor(lim * sr); const f = Math.floor(sr * 0.25); pcm = pcm.subarray(0, n); for (let i = 0; i < f; i++) pcm[n - 1 - i] *= i / f; }
  const b = this.ac.createBuffer(1, pcm.length, sr); b.copyToChannel ? b.copyToChannel(pcm, 0) : b.getChannelData(0).set(pcm);
  return (this.bufs[code] = b);
};
SFX.prototype.warm = function () { if (!this.ac) return; const codes = [0x01, 0x06, 0x14, 0x17, 0x11, 0x28, 0x0E, 0x0D]; for (const c of codes) this.buffer(c); };
SFX.prototype.cut = function () { if (this.voice) { try { const t = this.ac.currentTime; this.voice.g.gain.setTargetAtTime(0, t, 0.003); this.voice.s.stop(t + 0.03); } catch (_) {} this.voice = null; } };
SFX.prototype.board = function (code) {
  this.log.push({ code, t: performance.now() }); if (this.log.length > 400) this.log.splice(0, 200);
  this.cut(); if (code === 0x13 || !this.ac || !this.enabled || this.ac.state !== "running") return;
  const b = this.buffer(code); if (!b) return;
  const s = this.ac.createBufferSource(), g = this.ac.createGain(); s.buffer = b; g.gain.value = 1.6;
  if (LOOP[code]) s.loop = true;
  s.connect(g); g.connect(this.out); s.start(); this.voice = { s, g, code };
  s.onended = () => { if (this.voice && this.voice.s === s) this.voice = null; };
};
SFX.prototype.play = function (name) {
  const t = T[name]; if (!t) return false;
  if (t[0] < this.pri) return false;
  this.pri = t[0]; this.seq = t; this.step = 0; this.rep = 1; this.tmr = 1; this.name = name;
  this.log.push({ name, t: performance.now() });
  return true;
};
SFX.prototype.tick = function () {   /* once per game frame, like the arcade sound sequencer */
  if (!this.tmr) return;
  if (--this.tmr) return;
  if (--this.rep <= 0) {
    this.step++;
    const e = this.seq[this.step];
    if (!e) { this.pri = 0; this.seq = null; return; }
    this.rep = e[0];
  }
  const e = this.seq[this.step]; this.tmr = e[1]; this.board(e[2]);
};
SFX.prototype.reset = function () { this.pri = 0; this.seq = null; this.tmr = 0; this.cut(); };
SFX.LOOP = LOOP; SFX.TABLES = T; SFX.render = render; SFX.decode = decode; SFX.codes = Object.keys(DESIGN);
window.RTSFX = SFX;
})();
