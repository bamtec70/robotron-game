/* Robotron: 2084 arcade remake for the WTP Arcade. Hand-drawn sprites, synthesized sound, no ROM data.
   Rules, tables and timings follow the published 1982 program listing and MAME observation; see NOTES.md. */
(function () {
"use strict";
const W = 292, H = 240, HZ = 60.096;
const XMIN = 7, XMAX = 0x8F, YMIN = 24, YMAX = 234;
const view = document.getElementById("game");
const vctx = view.getContext("2d");
const off = document.createElement("canvas"); off.width = W; off.height = H;
const ctx = off.getContext("2d");
const Q = new URLSearchParams(location.search);
const SPR = window.RTSPR, FONT = window.RTFONT, DIG = window.RTDIGITS;

/* ---------- random (seedable for tests) ---------- */
let rs = (Q.get("seed") | 0) || ((Math.random() * 0x7fffffff) | 0) || 1;
function rand() { rs ^= rs << 13; rs ^= rs >>> 17; rs ^= rs << 5; return ((rs >>> 0) % 1000003) / 1000003; }
function rnd(n) { return 1 + Math.floor(rand() * Math.max(1, n)); }          // 1..n like RMAX
function rsign() { return rand() < 0.5 ? -1 : 1; }
function rb(n) { return Math.floor(rand() * n); }                           // 0..n-1

/* ---------- palette ---------- */
const COL = { R: "#ff0000", G: "#00ff00", Y: "#ffff00", W: "#ffffff", B: "#2a2aff", M: "#ff00ff", O: "#ff5100",
  K: "#8989a0", V: "#7600ff", C: "#00ffff", P: "#ff00a0", N: "#ff8c00", L: "#4f8cff" };
const CYC = ["#ff0000", "#ff5100", "#ffae00", "#ffff00", "#00ff00", "#00ffff", "#2a2aff", "#7600ff", "#ff00ff", "#ff00a0"];
let frame = 0;
function cyc(speed, ofs) { return CYC[(Math.floor(frame / (speed || 4)) + (ofs || 0)) % CYC.length]; }
const PAL = { 0x11: "#ff0000", 0x22: "#ff5100", 0x33: "#ff00ff", 0x55: "#ffff00", 0x66: "#00ffff", 0x77: "#0000ff",
  0x88: "#8989a0", 0x99: "#ff00a0", 0xAA: "#ffffff", 0xBB: "#00ff00", 0xCC: "#ff2600", 0xDD: "#ffff00" };
function pal(i) {
  if (PAL[i]) return PAL[i];
  if (i === 0xFF) return ["#ff0000", "#ff5100", "#ffae00", "#ff5100"][Math.floor(frame / 6) % 4];
  if (i === 0xEE) return ["#2600ff", "#7600ff", "#ff00a0", "#7600ff"][Math.floor(frame / 10) % 4];
  if (i === 0x44) return ["#ff7600", "#ff5100", "#ff2600", "#ff5100"][Math.floor(frame / 8) % 4];
  return cyc(5);                                                            // 0x00 entry cycles
}
const WALCOL = [0x22, 0x55, 0x11, 0xEE, 0x77, 0x33, 0x44, 0x88, 0x00, 0xCC];
const PSTCOL = [0xFF, 0xEE, 0xBB, 0xDD, 0xEE, 0xFF, 0x11, 0xBB, 0xDD, 0xAA];
const PSTSHP = ["star", "snowflake", "square", "triangle", "vbar", "diamond", "spike", "spiral", "star", "p2084"];
const LASCOL = [0x99, 0x00, 0x99, 0x66, 0x99, 0x99, 0x99, 0x11, 0xAA, 0x99];

/* ---------- sprite builder ---------- */
const sprCache = new WeakMap();
function mk(rows, xcol, flip) {
  let m = sprCache.get(rows); if (!m) { m = new Map(); sprCache.set(rows, m); }
  const key = (xcol || "") + (flip ? "f" : ""); let s = m.get(key); if (s) return s;
  const h = rows.length, w = rows[0].length;
  const c = document.createElement("canvas"); c.width = w; c.height = h;
  const g = c.getContext("2d"); const mask = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const ch = rows[y][flip ? w - 1 - x : x]; if (ch === "." || ch === undefined) continue;
    g.fillStyle = ch === "X" ? (xcol || "#fff") : (COL[ch] || "#fff");
    g.fillRect(x, y, 1, 1); mask[y * w + x] = 1;
  }
  s = { c, w, h, m: mask, rows, flip: !!flip }; m.set(key, s); return s;
}
const monoRows = new WeakMap();
function mono(rows, color, flip) {                       // whole sprite in one color (progs, flashing, materialize)
  let r = monoRows.get(rows); if (!r) { r = rows.map(x => x.replace(/[^.]/g, "X")); monoRows.set(rows, r); }
  return mk(r, color, flip);
}

/* ---------- text ---------- */
const glyphCache = {};
function glyph(ch, color, digits) {
  const k = ch + color + (digits ? "d" : ""); if (glyphCache[k]) return glyphCache[k];
  const rows = (digits && DIG[ch]) || FONT[ch] || FONT[" "];
  return (glyphCache[k] = mk(rows, color));
}
function textW(s) { let w = 0; for (const ch of s) w += ((FONT[ch] || FONT[" "])[0].length + 1); return w - 1; }
function text(s, x, y, color) { for (const ch of s) { const g = glyph(ch, color || "#fff"); if (ch !== " ") ctx.drawImage(g.c, x, y); x += g.w + 1; } return x; }
function ctext(s, y, color) { text(s, Math.round((W - textW(s)) / 2), y, color); }
function digits(s, xr, y, color) { let x = xr - s.length * 6 + 1; for (const ch of s) { ctx.drawImage(glyph(ch, color, true).c, x, y); x += 6; } }

/* ---------- audio ---------- */
let AC = null, master = null, muted = false;
const sfx = new window.RTSFX();
try { muted = localStorage.getItem("rt_muted") === "1"; } catch (_) {}
function audio() {
  if (!AC) {
    try {
      const Ctor = window.AudioContext || window.webkitAudioContext; if (!Ctor) return;
      AC = new Ctor(); master = AC.createGain(); master.gain.value = muted ? 0 : 0.5; master.connect(AC.destination);
      sfx.attach(AC, master); setTimeout(() => { try { sfx.warm(); } catch (_) {} }, 0);
    } catch (_) { AC = null; return; }
  }
  if (AC.state !== "running") { try { AC.resume().catch(() => {}); } catch (_) {} }
}
let sndEvents = [], sndCount = {};
function snd(name) { if (demo) return; if (sfx.play(name)) { sndCount[name] = (sndCount[name] || 0) + 1; sndEvents.push({ name, f: frame, wave }); if (sndEvents.length > 3000) sndEvents.splice(0, 1000); } }

/* ---------- high scores (initials survive reload) ---------- */
const HS_KEY = "rt_scores_v1";
const DEF_TABLE = [["WTP", 25000], ["KEL", 22000], ["BAM", 19500], ["ARC", 17000], ["VID", 15000], ["ACE", 12500], ["MAX", 10000], ["JAM", 8500], ["TOP", 7000], ["RUN", 5000]];
let table = [];
try { table = JSON.parse(localStorage.getItem(HS_KEY)) || []; } catch (_) { table = []; }
if (!Array.isArray(table) || !table.length) table = DEF_TABLE.map(e => ({ n: e[0], s: e[1] }));
function hiScore() { return table.length ? table[0].s : 0; }
function qualifies(s) { return s > 0 && (table.length < 10 || s > table[table.length - 1].s); }
function saveScore(n, s) {
  table.push({ n, s }); table.sort((a, b) => b.s - a.s); table = table.slice(0, 10);
  try { localStorage.setItem(HS_KEY, JSON.stringify(table)); } catch (_) {}
}

/* ---------- wave tables (from the 1982 program listing; waves past 40 repeat 21-40) ---------- */
const WVP = {   // [sign/fraction, min, max, values for waves 1-40]
  robSpd: [0x8E, 10, 20, [20,15,15,15,15,15,15,15,15,15,14,14,14,14,14,13,13,13,13,13,14,14,14,14,14,14,13,13,13,13,13,13,12,12,12,12,12,12,15,12]],
  rmxSpd: [0x8E, 3, 10, [9,7,6,5,5,5,5,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,3,3,4,3,3,3,3,3,3,3,3,3,4,3]],
  enfNum: [0x0E, 8, 12, [10,10,10,10,10,10,10,10,10,10,10,10,10,10,10,10,10,10,10,10,11,11,11,11,11,11,11,11,11,11,11,11,11,11,11,11,11,11,11,11]],
  enStim: [0x8E, 13, 40, [30,28,26,24,22,20,18,18,16,14,14,14,14,14,14,14,14,14,14,14,15,15,15,15,15,15,15,15,15,14,14,14,14,14,14,14,14,14,14,14]],
  cdpTim: [0x8E, 12, 40, [30,28,26,24,30,20,18,16,18,25,12,12,12,25,25,12,12,12,18,20,14,14,14,14,14,25,14,14,18,25,12,12,12,12,25,12,12,12,18,20]],
  hlkSpd: [0x8E, 5, 9, [8,8,7,7,7,7,7,6,6,6,6,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5]],
  bshTim: [0x8E, 25, 80, [64,64,64,64,64,40,40,38,38,38,38,38,38,38,38,38,36,36,36,36,32,32,32,32,32,32,32,30,30,30,30,30,25,25,25,25,25,25,25,25]],
  brnSpd: [0x8E, 6, 10, [8,8,8,8,8,7,7,7,7,7,7,7,7,7,7,6,6,6,6,6,6,6,6,6,6,6,6,6,6,6,6,6,6,6,6,6,6,6,6,6]],
  tnkSht: [0x8E, 20, 40, [32,32,32,32,32,32,32,30,30,30,30,30,30,28,28,28,28,28,28,28,30,30,30,30,30,30,28,28,28,28,28,26,26,26,26,26,24,24,24,24]],
  shlSpd: [0x0E, 0xA0, 0xFF, [0xB0,0xB0,0xB0,0xB0,0xB0,0xB0,0xB0,0xB0,0xB0,0xB0,0xB0,0xB0,0xB0,0xB0,0xB0,0xB0,0xB0,0xB0,0xB0,0xB0,0xB8,0xB8,0xB8,0xB8,0xB8,0xB8,0xB8,0xB8,0xB8,0xB8,0xC0,0xC0,0xC0,0xC0,0xC0,0xC0,0xC0,0xC0,0xC0,0xC0]],
  tdpTim: [0x8E, 0x0C, 0x30, [16,16,16,16,16,16,16,16,16,16,16,16,16,16,15,15,15,15,15,15,14,14,14,14,14,14,14,14,14,14,14,14,14,14,14,14,14,14,14,14]],
  sqSpd: [0x0E, 0x28, 0x44, [50,50,50,50,50,50,50,50,50,50,50,50,56,56,56,56,56,56,56,56,56,56,56,56,56,56,56,56,60,60,60,60,60,60,60,60,60,60,60,60]]
};
const WVC = {
  grunt: [15,17,22,34,20,32,0,35,60,25,35,0,35,27,25,35,0,35,70,25,35,0,35,0,25,35,0,35,75,25,35,0,35,30,27,35,0,35,80,30],
  post:  [5,15,25,25,20,25,0,25,0,20,25,0,25,5,20,25,0,25,0,20,25,0,25,0,20,25,0,25,0,20,25,0,25,0,15,25,0,25,0,15],
  mom:   [1,1,2,2,15,3,4,3,3,0,3,3,3,5,0,3,3,3,3,8,3,3,3,3,25,3,3,3,3,0,3,3,3,3,0,3,3,3,3,10],
  dad:   [1,1,2,2,0,3,4,3,3,22,3,3,3,5,0,3,3,3,3,8,3,3,3,3,0,3,3,3,3,25,3,3,3,3,0,3,3,3,3,10],
  kid:   [0,1,2,2,1,3,4,3,3,0,3,3,3,5,22,3,3,3,3,8,3,3,3,3,1,3,3,3,3,0,3,3,3,3,25,3,3,3,3,10],
  hulk:  [0,5,6,7,0,7,12,8,4,0,8,13,8,20,2,3,14,8,3,2,8,15,8,13,1,8,16,8,4,1,8,16,8,25,2,8,16,8,6,2],
  brain: [0,0,0,0,15,0,0,0,0,20,0,0,0,0,20,0,0,0,0,20,0,0,0,0,21,0,0,0,0,22,0,0,0,0,23,0,0,0,0,25],
  sph:   [0,1,3,4,1,4,0,5,5,1,5,0,5,2,1,5,0,5,5,2,5,0,5,6,1,5,0,5,5,1,5,0,5,2,1,5,0,5,5,1],
  quark: [0,0,0,0,0,0,10,0,0,0,0,12,0,0,0,0,12,0,0,0,0,12,0,7,0,0,12,1,1,1,1,13,1,2,2,2,14,2,1,1]
};
const SAFTAB = [[0x40,0xB0,0x1A,0x7A],[0x48,0xA8,0x1A,0x7A],[0x50,0xA0,0x2A,0x6A],[0x54,0x9D,0x30,0x60],[0x5D,0x96,0x35,0x59],[0x62,0x94,0x38,0x5C]];
const BOZO = [[38,96,30,15],[38,96,25,12],[36,48,20,10],[30,30,15,7]];
const DIFFICULTY = 3;                         // factory setting observed in MAME (waves 1-4 slightly easier)
function waveIndex(w) { while (w > 40) w -= 20; return w; }
function waveParams(w, men) {
  let B = DIFFICULTY;
  if (B < 5) { if (w >= 14) B = 5; if (w >= 5 && men >= 3) B = 5; }
  const mag = Math.abs(B - 5), neg = (B - 5) < 0;
  const i = waveIndex(w) - 1, p = {};
  for (const k in WVP) {
    const [sf, mn, mx, vals] = WVP[k]; let v = vals[i];
    const d = Math.floor((v * mag * (sf & 0x1F) + 128) / 256);
    v = (neg !== !!(sf & 0x80)) ? v - d : v + d;
    p[k] = Math.max(mn, Math.min(mx, v));
  }
  return p;
}
function waveCounts(w) { const i = waveIndex(w) - 1, c = {}; for (const k in WVC) c[k] = WVC[k][i]; return c; }

/* ---------- input: keyboard, gamepad, twin touch sticks ---------- */
const keys = {};
const touchMove = { x: 0, y: 0 }, touchFire = { x: 0, y: 0 };
let padMove = { x: 0, y: 0 }, padFire = { x: 0, y: 0 }, padStart = false, padStartPrev = false;
let hookMove = null, hookFire = null;
let startPressed = false;
addEventListener("keydown", e => {
  const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
  if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", " "].includes(k)) e.preventDefault();
  if (!keys[k] && (k === " " || k === "Enter")) startPressed = true;
  keys[k] = true; audio();
  if (mode === "initials") initialsKey(e);
}, { passive: false });
addEventListener("keyup", e => { const k = e.key.length === 1 ? e.key.toLowerCase() : e.key; keys[k] = false; });
addEventListener("blur", () => { for (const k in keys) keys[k] = false; });
function axis(neg, pos) { return (pos ? 1 : 0) - (neg ? 1 : 0); }
function dir8(x, y, dead) {
  dead = dead || 0.35; const m = Math.hypot(x, y); if (m < dead) return { x: 0, y: 0 };
  const a = Math.round(Math.atan2(y, x) / (Math.PI / 4));
  return { x: Math.round(Math.cos(a * Math.PI / 4)), y: Math.round(Math.sin(a * Math.PI / 4)) };
}
function pollPad() {
  padMove = { x: 0, y: 0 }; padFire = { x: 0, y: 0 }; padStart = false;
  const pads = navigator.getGamepads ? navigator.getGamepads() : [];
  for (const p of pads) {
    if (!p) continue; const b = i => p.buttons[i] && p.buttons[i].pressed;
    let mx = p.axes[0] || 0, my = p.axes[1] || 0;
    if (b(14)) mx = -1; if (b(15)) mx = 1; if (b(12)) my = -1; if (b(13)) my = 1;
    const m = dir8(mx, my, 0.4); if (m.x || m.y) padMove = m;
    let fx = p.axes[2] || 0, fy = p.axes[3] || 0;
    if (b(2)) fx = -1; if (b(1)) fx = 1; if (b(3)) fy = -1; if (b(0)) fy = 1;
    const f = dir8(fx, fy, 0.4); if (f.x || f.y) padFire = f;
    if (b(9) || b(8)) padStart = true;
  }
  if (padStart && !padStartPrev) startPressed = true; padStartPrev = padStart;
}
function readMove() {
  if (hookMove) return hookMove;
  const k = { x: axis(keys.a, keys.d), y: axis(keys.w, keys.s) };
  if (k.x || k.y) return k; if (touchMove.x || touchMove.y) return touchMove; return padMove;
}
function readFire() {
  if (hookFire) return hookFire;
  const k = { x: axis(keys.ArrowLeft, keys.ArrowRight), y: axis(keys.ArrowUp, keys.ArrowDown) };
  if (k.x || k.y) return k; if (touchFire.x || touchFire.y) return touchFire; return padFire;
}
function bindStick(id, out) {
  const el = document.getElementById(id); if (!el) return;
  const knob = el.querySelector(".knob"); let tid = null;
  function upd(t) {
    const r = el.getBoundingClientRect(); const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    let dx = t.clientX - cx, dy = t.clientY - cy; const R = r.width / 2;
    const m = Math.hypot(dx, dy); if (m > R) { dx *= R / m; dy *= R / m; }
    knob.style.transform = "translate(" + dx + "px," + dy + "px)";
    const d = dir8(dx / R, dy / R, 0.28); out.x = d.x; out.y = d.y; el.dataset.dir = d.x + "," + d.y;
  }
  function end() { tid = null; out.x = 0; out.y = 0; knob.style.transform = ""; el.dataset.dir = "0,0"; }
  el.addEventListener("touchstart", e => { e.preventDefault(); audio(); const t = e.changedTouches[0]; tid = t.identifier; upd(t);
    if (mode !== "play" && mode !== "materialize" && mode !== "dying" && mode !== "waveEnd" && mode !== "initials" && mode !== "gameover") startPressed = true; }, { passive: false });
  el.addEventListener("touchmove", e => { e.preventDefault(); for (const t of e.changedTouches) if (t.identifier === tid) upd(t); }, { passive: false });
  el.addEventListener("touchend", e => { for (const t of e.changedTouches) if (t.identifier === tid) end(); }, { passive: false });
  el.addEventListener("touchcancel", end);
}
bindStick("stickMove", touchMove); bindStick("stickFire", touchFire);
const startBtn = document.getElementById("startBtn");
if (startBtn) startBtn.addEventListener("click", () => { audio(); startPressed = true; });
view.addEventListener("pointerdown", () => { audio(); if (mode === "attract") startPressed = true; });
const sndBtn = document.getElementById("soundBtn");
function sndLabel() { if (sndBtn) sndBtn.textContent = muted ? "SOUND: OFF" : "SOUND: ON"; }
if (sndBtn) sndBtn.addEventListener("click", () => {
  muted = !muted; try { localStorage.setItem("rt_muted", muted ? "1" : "0"); } catch (_) {}
  audio(); if (master) master.gain.value = muted ? 0 : 0.5; sndLabel();
});
sndLabel();

/* ---------- layout: fit the 292x240 screen in portrait and landscape ---------- */
let lastLayout = "";
function fit() {
  const wrap = document.getElementById("game-wrapper"); if (!wrap) return;
  const touch = matchMedia("(pointer: coarse)").matches || "ontouchstart" in window;
  const vw = window.innerWidth, vh = (window.visualViewport ? window.visualViewport.height : window.innerHeight);
  const land = vw > vh; document.body.classList.toggle("touch", touch); document.body.classList.toggle("land", land && touch);
  const top = document.getElementById("topbar"); const th = top ? top.offsetHeight : 0;
  let availW = Math.min(vw - 16, 900), availH = vh - th - 24;
  if (touch && land) { availW = vw - 2 * Math.min(170, vw * 0.22) - 8; availH = vh - th - 20; }
  else if (touch) { availH = vh - th - Math.min(230, vh * 0.32) - 16; availW = vw - 8; }
  let s = Math.min(availW / W, availH / H); if (s > 1) s = touch ? s : Math.floor(s * 2) / 2 || s;
  s = Math.max(0.5, s);
  const cw = Math.floor(W * s), ch = Math.floor(H * s);
  view.style.width = cw + "px"; view.style.height = ch + "px";
  const dpr = Math.min(3, window.devicePixelRatio || 1);
  const bw = Math.round(cw * dpr), bh = Math.round(ch * dpr);
  if (view.width !== bw || view.height !== bh) { view.width = bw; view.height = bh; }
  lastLayout = vw + "x" + vh + (land ? "L" : "P");
  draw(); present();
}
addEventListener("resize", fit);
addEventListener("orientationchange", () => { setTimeout(fit, 60); setTimeout(fit, 300); setTimeout(fit, 700); });
if (window.visualViewport) visualViewport.addEventListener("resize", fit);

/* ---------- game state ---------- */
let mode = "attract", demo = false;
let score = 0, lives = 3, wave = 1, nextExtra = 25000, savCnt = 0, scrFlg = false;
let P = null, cnt = null, startCnt = null;
let grunts = [], posts = [], hulks = [], humans = [], brains = [], progs = [], missiles = [], sphs = [], enfs = [], sparks = [],
    quarks = [], tanks = [], shells = [], lasers = [], fx = [];
let modeT = 0, gexecT = 0, gruntPass = 0, fireHeld = { x: 0, y: 0 }, fireCnt = 0, fireTimer = 0;
let invincible = Q.get("invincible") === "1", autoplay = Q.get("autoplay") === "1";
let events = [];
let stats = { kills: {}, rescues: [], deaths: 0, extraMen: 0, wavesCleared: [], waveStarts: [] };
function ev(type, d) { const e = Object.assign({ type, f: frame, wave, score }, d || {}); events.push(e); if (events.length > 5000) events.splice(0, 2000); }
function sx(x) { return Math.round(x * 2 - 6); }
function sy(y) { return Math.round(y - 7); }
function wi() { return (waveIndex(wave) - 1) % 10; }

/* ---------- entities ---------- */
function E(kind, x, y, w, h, o) { return Object.assign({ kind, x, y, w, h, alive: true, f: 0 }, o || {}); }
function clampX(e) { return Math.max(XMIN, Math.min(XMAX - e.w / 2, e.x)); }
function clampY(e) { return Math.max(YMIN, Math.min(YMAX - e.h, e.y)); }
function inB(x, y, w, h) { return x >= XMIN && y >= YMIN && x + w / 2 <= XMAX && y + h <= YMAX; }
function randOutside(w, h) {                    // random spot outside the wave's safety box (SAFTAB)
  const s = SAFTAB[wave <= 5 ? wave - 1 : (wave < 10 ? 4 : 5)];
  for (let i = 0; i < 200; i++) {
    const x = XMIN + rand() * (XMAX - XMIN - w / 2), y = YMIN + rand() * (YMAX - YMIN - h);
    if (x + w / 2 > s[2] && x < s[3] && y + h > s[0] && y < s[1]) continue;
    return { x, y };
  }
  return { x: XMIN + 2, y: YMIN + 2 };
}
function randAny(w, h) { return { x: XMIN + rand() * (XMAX - XMIN - w / 2), y: YMIN + rand() * (YMAX - YMIN - h) }; }
const HUMDIR = [[-1, 0], [1, 0], [0, 1], [0, -1], [-1, 1], [1, 1], [-1, -1], [1, -1]];
function mkHuman(type, x, y) {
  const w = type === "kid" ? 5 : 7, h = type === "kid" ? 10 : 13;
  const p = x === undefined ? randAny(w, h) : { x, y };
  return E("human", p.x, p.y, w, h, { type, d: rb(8), nd: rnd(127), t: rb(8), step: 0, prog: 0 });
}
function mkGrunt(p) { p = p || randOutside(9, 12); return E("grunt", p.x, p.y, 9, 12, { t: rnd(cnt.robSpd), af: rb(3) }); }
function mkHulk(p) { p = p || randOutside(13, 15); return E("hulk", p.x, p.y, 13, 15, { t: rnd(8), dx: 0, dy: 0, nd: 1, axis: rb(2), tx: 0, ty: 0, af: 0 }); }
function mkBrain(p) { p = p || randOutside(13, 12); return E("brain", p.x, p.y, 13, 12, { t: rnd(8), shot: rnd(cnt.bshTim), tgt: null, mut: 0 }); }
function mkPost(p) { p = p || randOutside(9, 9); return E("post", p.x, p.y, 9, 9, { die: 0 }); }
function mkSph(p) {
  const x = p ? p.x : (rand() < 0.5 ? XMIN + 2 : XMAX - 8), y = p ? p.y : YMIN + 4 + rand() * (YMAX - YMIN - 20);
  return E("sph", x, y, 9, 9, { vx: 0, vy: 0, ax: 0, ay: 0, nt: 1, drop: rnd(cnt.cdpTim) * 10, left: 0, dt: 0, flee: 0 });
}
function mkQuark(p) {
  const x = p ? p.x : XMIN + 4 + rand() * (XMAX - XMIN - 12), y = p ? p.y : (rand() < 0.5 ? YMIN + 2 : YMAX - 11);
  return E("quark", x, y, 9, 9, { vx: 0, vy: 0, nt: 1, drop: rnd(cnt.tdpTim) * 3 * 10, left: 0, dt: 0, flee: 0 });
}
function mkTank(x, y, grow) { return E("tank", x, y, 13, 15, { grow: grow ? 48 : 0, dx: 0, dy: 0, nd: 1, st: 2, shot: cnt.tnkSht, af: 0 }); }
function mkEnf(x, y) { return E("enf", x, y, 9, 11, { grow: 48, vx: 0, vy: 0, nt: 1, st: 3, shot: rnd(cnt.enStim) }); }

function setupWave(fresh) {
  const wc = waveCounts(wave);
  if (fresh) {
    startCnt = Object.assign({}, wc); startCnt.tank = 0;
    cnt = Object.assign({ tank: 0 }, wc, waveParams(wave, lives));
    savCnt = 0;
  }
  grunts = []; posts = []; hulks = []; humans = []; brains = []; progs = []; missiles = []; sphs = []; enfs = []; sparks = [];
  quarks = []; tanks = []; shells = []; lasers = []; fx = [];
  P = E("player", 0x4A, 0x7C, 7, 11, { d: "D", af: 0, an: 0, mv: 0 });
  for (let i = 0; i < cnt.post; i++) posts.push(mkPost());
  for (let i = 0; i < cnt.mom; i++) humans.push(mkHuman("mom"));
  for (let i = 0; i < cnt.dad; i++) humans.push(mkHuman("dad"));
  for (let i = 0; i < cnt.kid; i++) humans.push(mkHuman("kid"));
  for (let i = 0; i < cnt.grunt; i++) grunts.push(mkGrunt());
  for (let i = 0; i < cnt.hulk; i++) hulks.push(mkHulk());
  for (let i = 0; i < cnt.brain; i++) brains.push(mkBrain());
  for (let i = 0; i < cnt.sph; i++) sphs.push(mkSph());
  for (let i = 0; i < cnt.quark; i++) quarks.push(mkQuark());
  for (let i = 0; i < cnt.tank; i++) { const p = randOutside(13, 15); tanks.push(mkTank(p.x, p.y, false)); }
  gexecT = 18 * 15; gruntPass = 0; fireCnt = 0; fireTimer = 0; scrFlg = false;
}
function syncCounts() {
  cnt.grunt = grunts.length; cnt.post = posts.filter(p => !p.die).length; cnt.hulk = hulks.length; cnt.brain = brains.length;
  cnt.mom = humans.filter(h => h.type === "mom").length; cnt.dad = humans.filter(h => h.type === "dad").length;
  cnt.kid = humans.filter(h => h.type === "kid").length; cnt.sph = sphs.length; cnt.quark = quarks.length; cnt.tank = tanks.length;
}
function killables() { return grunts.length + sphs.length + enfs.length + brains.length + tanks.length + quarks.length; }

/* ---------- scoring ---------- */
function addScore(n) {
  if (demo) return; score += n; scrFlg = true;
  while (score >= nextExtra) { nextExtra += 25000; lives++; stats.extraMen++; snd("extra"); ev("extraMan", { lives }); }
}
function popup(txt, x, y, life, color) { fx.push({ t: "txt", txt, x, y, life, color }); }
function explode(e, img, dir, heavy) { fx.push({ t: "exp", img, x: sx(e.x), y: sy(e.y), dx: dir ? dir.x : 0, dy: dir ? dir.y : 1, life: heavy ? 30 : 18, max: heavy ? 30 : 18 }); }
function kill(kind, pts, e, img, dir, sound, heavy) {
  if (pts) addScore(pts); stats.kills[kind] = (stats.kills[kind] || 0) + 1; ev("kill", { kind, pts });
  if (img) explode(e, img, dir, heavy); if (sound) snd(sound);
}

/* ---------- images ---------- */
function imgPlayer(col) {
  const fr = [0, 1, 0, 2][P.an & 3];
  const d = P.d, rows = d === "U" ? SPR.pU[fr] : d === "D" ? SPR.pD[fr] : SPR.pL[fr];
  return col ? mono(rows, col, d === "R") : mk(rows, null, d === "R");
}
function imgHuman(h) {
  const t = h.type, dd = HUMDIR[h.d], side = dd[0] !== 0;
  const rows = (side ? SPR[t + "L"] : SPR[t + "D"])[h.f & 1];
  return mk(rows, null, dd[0] > 0);
}
function imgOf(e) {
  switch (e.kind) {
    case "grunt": return mk(SPR.grunt[e.af % 3]);
    case "hulk": return e.dx ? mk(SPR.hulkL[e.af % 3], null, e.dx > 0) : mk(SPR.hulkF[e.af % 3]);
    case "human": return imgHuman(e);
    case "brain": return mk(SPR.brain[e.af & 1], null, e.fx > 0);
    case "post": return mk(SPR.posts[PSTSHP[wi()]], pal(PSTCOL[wi()]));
    case "sph": return mk(SPR.sph[e.f % 5], cyc(3, e.f));
    case "enf": return mk(SPR.enf[0], "#ff2600");
    case "spark": return mk(SPR.spark[e.f & 1], cyc(2));
    case "quark": return mk(SPR.quark[e.f % 4], cyc(4, e.f));
    case "tank": return mk(SPR.tank[e.af & 1]);
    case "shell": return mk(SPR.shell[0]);
    case "prog": return mono(e.rows, cyc(3), e.flip);
    case "player": return imgPlayer();
  }
  return null;
}
function rectOf(e) {
  if (e.kind === "missile") return { x: sx(e.x) - 1, y: sy(e.y) - 1, w: 3, h: 3, m: null };
  const im = imgOf(e); if (!im) return null;
  if (e.kind === "enf" && e.grow > 0) { const s = 1 - e.grow / 56; const w = Math.max(1, Math.round(im.w * s)), h = Math.max(1, Math.round(im.h * s)); return { x: sx(e.x) + ((im.w - w) >> 1), y: sy(e.y) + ((im.h - h) >> 1), w, h, m: null }; }
  return { x: sx(e.x), y: sy(e.y), w: im.w, h: im.h, m: im.m };
}
function overlap(a, b) {
  const ra = rectOf(a), rb2 = rectOf(b); if (!ra || !rb2) return false;
  const x0 = Math.max(ra.x, rb2.x), x1 = Math.min(ra.x + ra.w, rb2.x + rb2.w), y0 = Math.max(ra.y, rb2.y), y1 = Math.min(ra.y + ra.h, rb2.y + rb2.h);
  if (x0 >= x1 || y0 >= y1) return false;
  if (!ra.m && !rb2.m) return true;
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
    if ((!ra.m || ra.m[(y - ra.y) * ra.w + (x - ra.x)]) && (!rb2.m || rb2.m[(y - rb2.y) * rb2.w + (x - rb2.x)])) return true;
  }
  return false;
}
function laserHits(L, e) {
  const r = rectOf(e); if (!r) return false;
  for (let i = 0; i < 8; i++) {
    const px = Math.round(L.hx - i * L.dx), py = Math.round(L.hy - i * L.dy);
    if (px < r.x || py < r.y || px >= r.x + r.w || py >= r.y + r.h) continue;
    if (!r.m || r.m[(py - r.y) * r.w + (px - r.x)]) return true;
  }
  return false;
}
function cx(e) { return e.x + e.w / 4; }   // center in arcade bytes
function cy(e) { return e.y + e.h / 2; }

/* ---------- player and lasers ---------- */
function updPlayer() {
  const m = readMove();
  if (m.x || m.y) {
    P.x = Math.max(XMIN, Math.min(XMAX - 3, P.x + m.x * 0.5));
    P.y = Math.max(YMIN, Math.min(YMAX - 11, P.y + m.y));
    P.d = m.x < 0 ? "L" : m.x > 0 ? "R" : m.y < 0 ? "U" : "D";
    if (++P.mv % 2 === 0) P.an = (P.an + 1) & 3;
  } else P.an = 0;
  const f = readFire();
  if (f.x || f.y) {
    if (f.x === fireHeld.x && f.y === fireHeld.y) fireCnt++; else { fireHeld = { x: f.x, y: f.y }; fireCnt = 1; }
    if (fireCnt === 2 || (fireCnt > 2 && (fireCnt - 2) % 8 === 0)) shoot(f);
  } else { fireHeld = { x: 0, y: 0 }; fireCnt = 0; }
}
function shoot(f) {
  if (lasers.length >= 4) return;
  const hx = sx(P.x) + 3 + f.x * 4, hy = sy(P.y) + 5 + f.y * 6;
  lasers.push({ hx, hy, dx: f.x, dy: f.y, vx: f.x * 6, vy: f.y * 6, col: pal(LASCOL[wi()]) });
  snd("laser"); ev("shot", {});
}
function laserOut(L) { return L.hx < sx(XMIN) + 2 || L.hx > sx(XMAX) || L.hy < sy(YMIN) + 1 || L.hy > sy(YMAX); }
function updLasers() {
  for (const L of lasers) {
    if (L.dead) continue;
    for (let s = 0; s < 2 && !L.dead; s++) {         // two half steps so nothing is skipped over
      L.hx += L.vx / 2; L.hy += L.vy / 2;
      if (laserOut(L)) { L.dead = true; fx.push({ t: "spk", x: Math.max(sx(XMIN) + 2, Math.min(sx(XMAX), L.hx)), y: Math.max(sy(YMIN) + 1, Math.min(sy(YMAX), L.hy)), life: 6, max: 6 }); break; }
      laserCollide(L);
    }
  }
  lasers = lasers.filter(L => !L.dead);
}
function laserCollide(L) {
  const dir = { x: L.dx, y: L.dy };
  const tryList = (list, fn) => { for (const e of list) { if (!e.alive || e.die) continue; if (laserHits(L, e)) { L.dead = true; fn(e); return true; } } return false; };
  if (tryList(grunts, e => { e.alive = false; kill("grunt", 100, e, imgOf(e), dir, "grunt"); const s = (cnt.robSpd * 0xE0) >> 8; if (s >= cnt.rmxSpd) cnt.robSpd = s; })) return finish();
  if (tryList(hulks, e => { const d = rand() < 0.5 ? 2 : 1; const nx = e.x + L.dx * d, ny = e.y + L.dy * d; if (inB(nx, ny, e.w, e.h)) { e.x = nx; e.y = ny; } snd("hulkHit"); ev("hulkPush", {}); stats.hulkHits = (stats.hulkHits || 0) + 1; })) return finish();
  if (tryList(posts, e => { e.die = 12; kill("post", 0, e, null, null, "post"); })) return finish();
  if (tryList(brains, e => { e.alive = false; if (e.mut) { e.mut.alive = false; e.mut = null; } kill("brain", 500, e, imgOf(e), dir, "brainKill", true); })) return finish();
  if (tryList(progs, e => { e.alive = false; kill("prog", 100, e, imgOf(e), dir, "progKill"); })) return finish();
  if (tryList(missiles, e => { e.alive = false; kill("missile", 25, e, null, null, "cmKill"); fx.push({ t: "spk", x: sx(e.x), y: sy(e.y), life: 8, max: 8 }); })) return finish();
  if (tryList(sphs, e => { e.alive = false; kill("sph", 1000, e, null, null, "sphKill"); fx.push({ t: "ring", x: sx(e.x) + 4, y: sy(e.y) + 4, life: 24, max: 24 }); })) return finish();
  if (tryList(enfs, e => { e.alive = false; kill("enf", 150, e, imgOf(e), dir, "enfKill"); })) return finish();
  if (tryList(sparks, e => { e.alive = false; kill("spark", 25, e, null, null, "sparkKill"); fx.push({ t: "spk", x: sx(e.x) + 2, y: sy(e.y) + 2, life: 8, max: 8 }); })) return finish();
  if (tryList(quarks, e => { e.alive = false; kill("quark", 1000, e, null, null, "quarkKill"); fx.push({ t: "ring", x: sx(e.x) + 4, y: sy(e.y) + 4, life: 30, max: 30, q: 1 }); })) return finish();
  if (tryList(tanks, e => { e.alive = false; kill("tank", 200, e, imgOf(e), dir, "tankKill", true); })) return finish();
  if (tryList(shells, e => { e.alive = false; kill("shell", 25, e, null, null, "shellKill"); fx.push({ t: "spk", x: sx(e.x) + 3, y: sy(e.y) + 3, life: 8, max: 8 }); })) return finish();
  function finish() { prune(); }
}
function prune() {
  grunts = grunts.filter(e => e.alive); hulks = hulks.filter(e => e.alive); brains = brains.filter(e => e.alive);
  progs = progs.filter(e => e.alive); missiles = missiles.filter(e => e.alive); sphs = sphs.filter(e => e.alive);
  enfs = enfs.filter(e => e.alive); sparks = sparks.filter(e => e.alive); quarks = quarks.filter(e => e.alive);
  tanks = tanks.filter(e => e.alive); shells = shells.filter(e => e.alive); humans = humans.filter(e => e.alive);
  posts = posts.filter(e => e.alive);
}

/* ---------- enemies and family ---------- */
let lastMoveSnd = 0;
function postHit(e) { for (const p of posts) if (!p.die && overlap(e, p)) return p; return null; }
function updGrunts() {
  if (frame % 4) return;
  let moved = false;
  for (const g of grunts) {
    if (--g.t > 0) continue;
    g.t = rnd(cnt.robSpd);
    const dy = cy(P) - cy(g), dx = cx(P) - cx(g);
    if (Math.abs(dy) > 2) g.y += Math.sign(dy) * 4;
    if (Math.abs(dx) > 1) g.x += Math.sign(dx) * 2;
    g.x = clampX(g); g.y = clampY(g); g.af = (g.af + 1) % 3; moved = true;
    const p = postHit(g);
    if (p) { p.die = 12; g.alive = false; kill("grunt", 100, g, imgOf(g), { x: 0, y: 1 }, "grunt"); stats.gruntPost = (stats.gruntPost || 0) + 1; ev("gruntPost", {}); }
  }
  if (moved && frame - lastMoveSnd > 12) { lastMoveSnd = frame; snd("gruntMove"); }
  grunts = grunts.filter(g => g.alive);
}
function hulkNewDir(h) {
  h.nd = rnd(32); h.axis ^= 1;
  let tx = cx(P), ty = cy(P);
  if (humans.length && rand() < 0.75) { const t = humans[rb(humans.length)]; tx = cx(t); ty = cy(t); }
  tx += rb(17) - 8; ty += rb(33) - 16;
  if (h.axis === 0) { h.dx = Math.sign(tx - cx(h)) || rsign(); h.dy = 0; } else { h.dy = Math.sign(ty - cy(h)) || rsign(); h.dx = 0; }
}
function updHulks() {
  for (const h of hulks) {
    if (--h.t > 0) continue;
    h.t = cnt.hlkSpd;
    if (--h.nd <= 0) hulkNewDir(h);
    const step = h.dx ? h.dx * ((h.af & 1) ? 2 : 1.5) : 0;
    const nx = h.x + step, ny = h.y + h.dy * 2;
    if (!inB(nx, ny, h.w, h.h)) { hulkNewDir(h); continue; }
    h.x = nx; h.y = ny; h.af = (h.af + 1) % 3;
    for (const p of posts) if (!p.die && overlap(h, p)) { p.die = 12; ev("hulkPost", {}); stats.hulkPost = (stats.hulkPost || 0) + 1; }
    for (const m of humans) if (m.alive && !m.prog && overlap(h, m)) humanDies(m, "hulk");
  }
  humans = humans.filter(m => m.alive);
}
function humanDies(m, by) {
  m.alive = false; fx.push({ t: "skull", x: sx(m.x), y: sy(m.y) + 2, life: 90 });
  snd("humanDie"); ev("humanDie", { by, who: m.type }); stats.humanDeaths = (stats.humanDeaths || 0) + 1;
}
function updHumans() {
  for (const m of humans) {
    if (m.prog) continue;
    if (++m.t < 8) continue; m.t = 0;
    if (--m.nd <= 0) { m.d = rb(8); m.nd = rnd(127); }
    const d = HUMDIR[m.d]; m.step ^= 1;
    const nx = m.x + d[0] * (m.step ? 1 : 0.5), ny = m.y + d[1];
    if (!inB(nx, ny, m.w, m.h)) { m.d = rb(8); m.nd = rnd(127); continue; }
    const ox = m.x, oy = m.y; m.x = nx; m.y = ny;
    if (postHit(m)) { m.x = ox; m.y = oy; m.d = rb(8); m.nd = rnd(127); continue; }
    m.f ^= 1;
  }
}
function updBrains() {
  for (const b of brains) {
    if (b.mut) {                                     // reprogramming a human: 20 x 4 frames of jitter
      const m = b.mut; if (!m.alive) { b.mut = null; continue; }
      if (--m.prog % 4 === 0) { m.jx = (rb(3) - 1); snd("program"); }
      if (m.prog <= 0) {
        m.alive = false; b.mut = null; snd("progDone"); ev("prog", {}); stats.progs = (stats.progs || 0) + 1;
        const im = imgHuman(m);
        progs.push(E("prog", m.x, m.y, m.w, m.h, { rows: im.rows, flip: im.flip, st: rb(3), seekY: rand() < 0.5, ox: 0, oy: 0, trail: [] }));
        progOffsets(progs[progs.length - 1]);
      }
      continue;
    }
    if (--b.t > 0) continue;
    b.t = cnt.brnSpd; b.af ^= 1;
    let tgt = null, best = 1e9;
    for (const m of humans) { if (m.prog) continue; const d = Math.abs(cx(m) - cx(b)) * 2 + Math.abs(cy(m) - cy(b)); if (d < best) { best = d; tgt = m; } }
    const tx = tgt ? cx(tgt) : cx(P), ty = tgt ? cy(tgt) : cy(P);
    const dx = tx - cx(b), dy = ty - cy(b);
    if (tgt && Math.abs(dx) <= 3 && Math.abs(dy) <= 3) { b.mut = tgt; tgt.prog = 80; tgt.jx = 0; ev("programStart", {}); continue; }
    if (Math.abs(dx) > 2) { b.x += Math.sign(dx); b.fx = Math.sign(dx); }
    if (dy) b.y += Math.sign(dy);
    b.x = clampX(b); b.y = clampY(b);
    if (--b.shot <= 0) {
      b.shot = rnd(cnt.bshTim);
      if (missiles.length < 8) { missiles.push(E("missile", cx(b), cy(b), 2, 2, { dx: 0, dy: 0, nt: 1, trail: [], tt: 0 })); snd("brainShoot"); ev("missile", {}); }
    }
  }
  humans = humans.filter(m => m.alive);
}
function progOffsets(p) { p.ox = (rnd(15) * 4 - 32) / 2; p.oy = rnd(0x12) * 2 - 0x13; }
function updProgs() {
  for (const p of progs) {
    if (++p.st < 3) continue; p.st = 0;
    if (rand() > 0.97) progOffsets(p);
    if (rand() > 0.89) p.seekY = !p.seekY;
    const tx = cx(P) + p.ox, ty = cy(P) + p.oy;
    let nx = p.x, ny = p.y;
    if (p.seekY && Math.abs(ty - cy(p)) > 2) ny += Math.sign(ty - cy(p)) * 4;
    else if (Math.abs(tx - cx(p)) > 1) nx += Math.sign(tx - cx(p)) * 2;
    else ny += Math.sign(ty - cy(p) || 1) * 4;
    if (!inB(nx, ny, p.w, p.h)) { p.seekY = !p.seekY; continue; }
    p.trail.unshift({ x: p.x, y: p.y }); if (p.trail.length > 7) p.trail.length = 7;
    p.x = nx; p.y = ny; p.flip = tx > cx(p);
  }
}
function cmDir(c) {
  c.dx = 0; c.dy = 0;
  if (rand() < 0.5) { c.dx = Math.sign(cx(P) + rb(16) / 2 - 3 - c.x) || 1; if (rand() < 0.5) { c.nt = rnd(7) * 2; return; } }
  c.dy = Math.sign(cy(P) + rb(16) - 6 - c.y) || 1; c.nt = rnd(7) * 2;
}
function updMissiles() {
  for (const c of missiles) {
    if (--c.nt <= 0) cmDir(c);
    let nx = c.x + c.dx, ny = c.y + c.dy;
    if (nx < XMIN + 1 || nx > XMAX - 1) { c.dx = -c.dx; nx = c.x + c.dx; }
    if (ny < YMIN + 1 || ny > YMAX - 2) { c.dy = -c.dy; ny = c.y + c.dy; }
    c.trail.unshift({ x: c.x, y: c.y }); if (c.trail.length > 8) c.trail.length = 8;
    c.x = nx; c.y = ny;
  }
}
function bounce(e) {
  if (e.x < XMIN) { e.x = XMIN; e.vx = Math.abs(e.vx); } if (e.x > XMAX - e.w / 2) { e.x = XMAX - e.w / 2; e.vx = -Math.abs(e.vx); }
  if (e.y < YMIN) { e.y = YMIN; e.vy = Math.abs(e.vy); } if (e.y > YMAX - e.h) { e.y = YMAX - e.h; e.vy = -Math.abs(e.vy); }
}
function updSphs() {
  for (const s of sphs) {
    if (frame % 4 === 0) s.f = (s.f + 1) % 5;
    if (s.flee) {
      s.x += s.flee;
      if (s.x <= XMIN || s.x >= XMAX - s.w / 2) { s.alive = false; ev("sphLeave", {}); }
      continue;
    }
    if (frame % 2 === 0) {
      if (--s.nt <= 0) { s.ax = (rb(32) - 16) / 256; s.ay = (rb(64) - 32) / 256; s.nt = rnd(15); }
      s.vx += s.ax - s.vx / 64; s.vy += s.ay - s.vy / 64;
      s.vx = Math.max(-1, Math.min(1, s.vx)); s.vy = Math.max(-2, Math.min(2, s.vy));
    }
    s.x += s.vx; s.y += s.vy; bounce(s);
    if (s.drop > 0) { if (--s.drop === 0) { s.left = Math.ceil(rnd(cnt.enfNum) / 2); s.dt = 1; } continue; }
    if (s.left > 0 && --s.dt <= 0) {
      if (enfs.length < 8) { enfs.push(mkEnf(s.x, s.y)); s.left--; snd("enfDrop"); ev("enfDrop", {}); }
      s.dt = rnd(Math.max(1, cnt.cdpTim >> 2)) * 16;
      if (s.left <= 0) s.flee = (cx(s) < (XMIN + XMAX) / 2) ? -1 : 1;
    }
  }
  sphs = sphs.filter(s => s.alive);
}
function updEnfs() {
  for (const e of enfs) {
    if (e.grow > 0) { e.grow--; continue; }
    if (--e.st <= 0) {
      e.st = 3;
      if (--e.nt <= 0) {
        e.nt = (rb(32)) + 1;
        let tx = cx(P) + rb(33) - 16, ty = cy(P) + rb(33) - 16;
        tx = Math.max(XMIN, Math.min(XMAX, tx)); ty = Math.max(YMIN, Math.min(YMAX, ty));
        e.vx = (tx - cx(e)) * 2 / 256; e.vy = (ty - cy(e)) * 2 / 256;
      }
      if (--e.shot <= 0) {
        e.shot = rnd(cnt.enStim);
        if (sparks.length < 20) {
          const tx = cx(P) + rb(32) - 16, ty = cy(P) + rb(32) - 16;
          sparks.push(E("spark", cx(e), cy(e), 5, 5, { vx: (tx - cx(e)) * 4 / 256, vy: (ty - cy(e)) * 4 / 256, ax: (rb(32) - 16) / 256, ay: (rb(32) - 16) / 256, life: (rb(16) + 0x14) * 4 }));
          snd("enfShoot"); ev("spark", {});
        }
      }
    }
    e.x += e.vx; e.y += e.vy; bounce(e);
  }
}
function updSparks() {
  for (const k of sparks) {
    if (frame % 4 === 0) { k.f ^= 1; k.vx += k.ax; k.vy += k.ay; }
    k.x += k.vx; k.y += k.vy;
    if (--k.life <= 0 || !inB(k.x, k.y, k.w, k.h)) k.alive = false;
  }
  sparks = sparks.filter(k => k.alive);
}
function updQuarks() {
  for (const q of quarks) {
    if (frame % 4 === 0) q.f = (q.f + 1) % 4;
    if (q.flee) { q.y += q.flee * 2; if (q.y <= YMIN || q.y >= YMAX - q.h) { q.alive = false; ev("quarkLeave", {}); } continue; }
    if (frame % 3 === 0 && --q.nt <= 0) {
      q.nt = rnd(32);
      q.vx = rnd(cnt.sqSpd) * 4 / 256 * rsign(); q.vy = rnd(cnt.sqSpd) * 8 / 256 * rsign();
      if (q.x < XMIN + 10) q.vx = Math.abs(q.vx); if (q.x > XMAX - 14) q.vx = -Math.abs(q.vx);
      if (q.y < YMIN + 20) q.vy = Math.abs(q.vy); if (q.y > YMAX - 30) q.vy = -Math.abs(q.vy);
    }
    q.x += q.vx; q.y += q.vy; bounce(q);
    if (q.drop > 0) { if (--q.drop === 0) { q.left = Math.ceil(rnd(cnt.enfNum) / 2); q.dt = 1; } continue; }
    if (q.left > 0 && --q.dt <= 0) {
      if (tanks.length < 20) { tanks.push(mkTank(Math.max(XMIN, Math.min(XMAX - 7, q.x - 1)), Math.max(YMIN, Math.min(YMAX - 15, q.y - 3)), true)); q.left--; snd("tankDrop"); ev("tankDrop", {}); }
      q.dt = 30 + rb(30);
      if (q.left <= 0) q.flee = cy(q) < (YMIN + YMAX) / 2 ? -1 : 1;
    }
  }
  quarks = quarks.filter(q => q.alive);
}
function tankNewDir(t) {
  let tx, ty;
  if (rand() < 0.375) { tx = cx(P); ty = cy(P); } else { const p = randAny(2, 2); tx = p.x; ty = p.y; }
  t.dy = Math.abs(ty - cy(t)) < 16 ? 0 : Math.sign(ty - cy(t));
  t.dx = tx >= cx(t) ? 1 : -1; t.nd = rnd(32);
}
function updTanks() {
  for (const t of tanks) {
    if (t.grow > 0) { t.grow--; continue; }
    if (--t.st > 0) continue; t.st = 2;
    if (--t.shot <= 0) tankFire(t);
    const nx = t.x + t.dx * 0.5, ny = t.y + t.dy;
    if (!inB(nx, ny, t.w, t.h)) { tankNewDir(t); continue; }
    t.x = nx; t.y = ny; t.af ^= (frame >> 2) & 1;
    if (--t.nd <= 0) tankNewDir(t);
  }
}
function tankFire(t) {
  t.shot = cnt.tnkSht;
  if (shells.length >= 20) return;
  let tx = cx(P) + rb(32) / 2 - 8, ty = cy(P) + rb(32) - 16, rebound = rand() < 0.5;
  if (rebound) {                                   // aim at a wall so the bounce comes back at the player
    const w = rb(4);
    if (w === 0) ty = 2 * YMIN - ty; else if (w === 1) ty = 2 * YMAX - ty; else if (w === 2) tx = 2 * XMIN - tx; else tx = 2 * XMAX - tx;
  }
  const dxp = (tx - cx(t)) * 2, dyp = ty - cy(t), m = Math.hypot(dxp, dyp) || 1;
  const sp = 2.6 * cnt.shlSpd / 0xB0;              // px per 2-frame step
  shells.push(E("shell", cx(t) - 1.5, cy(t) - 3, 7, 7, { vx: dxp / m * sp / 2, vy: dyp / m * sp, life: (rb(32) + 0x30), st: 0, rebound }));
  snd("tankFire"); ev("shell", { rebound });
}
function updShells() {
  for (const s of shells) {
    if (++s.st < 2) continue; s.st = 0;
    s.x += s.vx; s.y += s.vy; let b = false;
    if (s.x < XMIN || s.x > XMAX - 3.5) { s.vx = -s.vx; s.x = Math.max(XMIN, Math.min(XMAX - 3.5, s.x)); b = true; }
    if (s.y < YMIN || s.y > YMAX - 7) { s.vy = -s.vy; s.y = Math.max(YMIN, Math.min(YMAX - 7, s.y)); b = true; }
    if (b) { snd("shellBounce"); ev("shellBounce", {}); stats.shellBounces = (stats.shellBounces || 0) + 1; }
    if (--s.life <= 0) s.alive = false;
  }
  shells = shells.filter(s => s.alive);
}
function updPosts() { for (const p of posts) if (p.die && --p.die <= 0) p.alive = false; posts = posts.filter(p => p.alive); }
function updFx() { for (const f of fx) f.life--; fx = fx.filter(f => f.life > 0); }

/* ---------- collisions with the player ---------- */
function playerCollide() {
  for (const m of humans) {
    if (m.alive && !m.prog && overlap(P, m)) {
      m.alive = false; savCnt++; const pts = 1000 * Math.min(savCnt, 5);
      addScore(pts); popup(String(pts), sx(m.x) - 4, sy(m.y) + 2, 60); snd("save");
      stats.rescues.push(pts); ev("rescue", { pts, savCnt, kind: m.type });
    }
  }
  humans = humans.filter(m => m.alive);
  if (invincible || demoGod) return;
  const lists = [grunts, hulks, brains, progs, missiles, sphs, enfs, sparks, quarks, tanks, shells];
  for (const L of lists) for (const e of L) {
    if (e.kind === "enf" && e.grow > 0) continue;
    if (e.kind === "tank" && e.grow > 0) continue;
    if (overlap(P, e)) { return playerDie(e.kind); }
  }
  for (const p of posts) if (!p.die && overlap(P, p)) return playerDie("post");
}
let demoGod = false, deathBy = "";
function playerDie(by) {
  deathBy = by; mode = "dying"; modeT = 0; sfx.reset(); snd("death"); stats.deaths++; ev("playerDie", { by, lives });
}

/* ---------- game flow ---------- */
function newGame() {
  audio(); demo = false; score = 0; lives = 3; wave = Q.get("wave") ? Math.max(1, Q.get("wave") | 0) : 1; nextExtra = 25000;
  events = []; stats = { kills: {}, rescues: [], deaths: 0, extraMen: 0, wavesCleared: [], waveStarts: [] };
  sfx.reset(); snd("start1"); startWave(true);
}
function startWave(fresh) {
  setupWave(fresh); mode = "materialize"; modeT = 0;
  if (fresh) { stats.waveStarts.push(wave); ev("waveStart", { counts: Object.assign({}, startCnt), params: waveParams(wave, lives) }); }
}
function respawn() {
  lives--;
  if (lives <= 0) { mode = "gameover"; modeT = 0; sfx.reset(); snd("clear"); ev("gameOver", {}); return; }
  savCnt = 0;
  if (enfs.length) {
    let a = Math.floor(enfs.length / 4); if (a === 0 && sphs.length === 0) a = 1;
    const target = Math.min(sphs.length + a, Math.max(startCnt.sph, sphs.length));
    while (sphs.length < target) sphs.push(mkSph());
  }
  syncCounts();
  const w = waveIndex(wave);
  if ((w <= 4 && lives === 1) || (w <= 2 && lives < 3)) { const b = BOZO[w - 1]; cnt.cdpTim = b[0]; cnt.enStim = b[1]; cnt.robSpd = b[2]; cnt.rmxSpd = b[3]; }
  startWave(false);
}
function gexec() {
  if (--gexecT > 0) return;
  gexecT = 15 * 15;
  if (grunts.length < 30) {
    const a = scrFlg ? -1 : -2, b = scrFlg ? -2 : -4;
    cnt.rmxSpd = Math.max(1, cnt.rmxSpd + a); cnt.robSpd = Math.max(cnt.rmxSpd, cnt.robSpd + b);
  }
  scrFlg = false;
}
function stepPlay() {
  if (autoplay || demo) aiControl(); else { hookMove = hookMoveUser; hookFire = hookFireUser; }
  updPlayer(); updLasers();
  updGrunts(); updHulks(); updHumans(); updBrains(); updProgs(); updMissiles();
  updSphs(); updEnfs(); updSparks(); updQuarks(); updTanks(); updShells(); updPosts();
  prune(); playerCollide(); gexec();
  if (mode === "play" && !demo && killables() === 0) {
    mode = "waveEnd"; modeT = 0; sfx.reset(); snd("waveEnd"); stats.wavesCleared.push(wave); ev("waveClear", {});
  }
}
let hookMoveUser = null, hookFireUser = null;

/* ---------- autoplay (test hook / ?autoplay=1, also drives the attract demo) ---------- */
function aiControl() {
  const pcx = sx(P.x) + 3, pcy = sy(P.y) + 5;
  const all = [];
  const add = (L, kill, danger) => { for (const e of L) { const r = rectOf(e); if (r) all.push({ e, x: r.x + r.w / 2, y: r.y + r.h / 2, kill, danger }); } };
  add(grunts, 1, 1); add(brains, 1, 1); add(progs, 1, 1.5); add(missiles, 1, 2); add(sphs, 1, 1); add(enfs.filter(e => !e.grow), 1, 1.2);
  add(sparks, 1, 2.2); add(quarks, 1, 1); add(tanks.filter(t => !t.grow), 1, 1.2); add(shells, 1, 2.2); add(hulks, 0, 1.6);
  add(posts.filter(p => !p.die), 0.3, 0.9);
  let rx = 0, ry = 0;
  for (const o of all) {
    const dx = pcx - o.x, dy = pcy - o.y, d = Math.hypot(dx, dy) || 1;
    const R = o.danger > 2 ? 34 : o.e.kind === "post" ? 16 : 30;
    if (d < R) { const k = o.danger * (R - d) / R / d; rx += dx * k * 3; ry += dy * k * 3; }
  }
  let gx = 0, gy = 0;
  let near = null, nd = 1e9;
  for (const m of humans) { const r = rectOf(m), d = Math.hypot(r.x + 3 - pcx, r.y + 6 - pcy); if (d < nd) { nd = d; near = r; } }
  if (near && !demoGod) { gx = (near.x + 3 - pcx) / nd; gy = (near.y + 6 - pcy) / nd; }
  let tgt = null, td = 1e9;
  for (const o of all) if (o.kill === 1) { const d = Math.hypot(o.x - pcx, o.y - pcy); if (d < td) { td = d; tgt = o; } }
  if (tgt) {
    const dx = tgt.x - pcx, dy = tgt.y - pcy;
    if (!near) { const want = 60; const s = (td - want) / td; gx += dx * s / 40; gy += dy * s / 40; }
    if (Math.abs(dx) < Math.abs(dy)) gx += Math.sign(dx) * 0.6; else gy += Math.sign(dy) * 0.6;
  }
  const cxp = (sx(XMIN) + sx(XMAX)) / 2, cyp = (sy(YMIN) + sy(YMAX)) / 2;
  gx += (cxp - pcx) / 400; gy += (cyp - pcy) / 400;
  let mx = rx + gx, my = ry + gy;
  const mv = dir8(mx, my, 0.15);
  let best = null, bd = 1e9;
  for (const o of all) {
    if (o.kill !== 1 && o.e.kind !== "post") continue;
    if (o.e.kind === "post" && Math.hypot(o.x - pcx, o.y - pcy) > 26) continue;
    const dx = o.x - pcx, dy = o.y - pcy;
    for (const [fxd, fyd] of HUMDIR) {
      const len = fxd * dx + fyd * dy; if (len <= 0) continue;
      const nrm = Math.hypot(fxd, fyd), along = len / nrm, perp = Math.abs(fxd * dy - fyd * dx) / nrm;
      if (perp < 5 + along * 0.03 && along < bd) { bd = along; best = { x: fxd, y: fyd }; }
    }
  }
  if (!best && tgt) best = dir8(tgt.x - pcx, tgt.y - pcy, 0.01);
  if (best && fireHeld.x === best.x && fireHeld.y === best.y && fireCnt > 40 && lasers.length >= 4) best = { x: 0, y: 0 };
  hookMove = mv; hookFire = best || { x: 0, y: 0 };
}

/* ---------- drawing ---------- */
function drawImg(im, x, y) { ctx.drawImage(im.c, x, y); }
function drawEnt(e) {
  if (e.kind === "missile") {
    for (let i = e.trail.length - 1; i >= 0; i--) { ctx.fillStyle = CYC[(i + (frame >> 1)) % CYC.length]; ctx.fillRect(sx(e.trail[i].x), sy(e.trail[i].y), 2, 1); }
    ctx.fillStyle = "#fff"; ctx.fillRect(sx(e.x) - 1, sy(e.y) - 1, 3, 2); return;
  }
  if (e.kind === "prog") {
    for (let i = e.trail.length - 1; i >= 0; i--) drawImg(mono(e.rows, CYC[(i * 2 + (frame >> 1)) % CYC.length], e.flip), sx(e.trail[i].x), sy(e.trail[i].y));
  }
  const im = imgOf(e); if (!im) return;
  if ((e.kind === "enf" || e.kind === "tank") && e.grow > 0) {
    const s = 1 - e.grow / 56, w = Math.max(1, Math.round(im.w * s)), h = Math.max(1, Math.round(im.h * s));
    ctx.drawImage(im.c, sx(e.x) + ((im.w - w) >> 1), sy(e.y) + ((im.h - h) >> 1), w, h); return;
  }
  if (e.kind === "post" && e.die) {
    const k = e.die > 6 ? 1 : e.die > 3 ? 2 : 3;
    if (k === 1) { ctx.globalAlpha = 0.6; drawImg(im, sx(e.x), sy(e.y)); ctx.globalAlpha = 1; }
    else if (k === 2) { ctx.fillStyle = cyc(1); ctx.fillRect(sx(e.x) + 2, sy(e.y) + 2, 5, 5); }
    else { ctx.fillStyle = "#fff"; ctx.fillRect(sx(e.x) + 4, sy(e.y) + 4, 1, 1); }
    return;
  }
  let x = sx(e.x), y = sy(e.y);
  if (e.kind === "human" && e.prog) { x += e.jx || 0; drawImg(mono(im.rows, cyc(1), im.flip), x, y); return; }
  drawImg(im, x, y);
}
function drawFx(f) {
  if (f.t === "exp") {
    const k = 1 - f.life / f.max, im = f.img, s = 1 + k * 5;
    for (let r = 0; r < im.h; r++) for (let c = 0; c < im.w; c++) {
      if (!im.m[r * im.w + c]) continue;
      const ox = f.dx ? (c - im.w / 2) * s * Math.abs(f.dx) + im.w / 2 : c;
      const oy = f.dy ? (r - im.h / 2) * s * Math.abs(f.dy) + im.h / 2 : r;
      if (f.dx && f.dy) { if ((r + c) & 1) continue; }
      ctx.drawImage(im.c, c, r, 1, 1, Math.round(f.x + (f.dx ? ox : c)), Math.round(f.y + (f.dy ? oy : r)), 1, 1);
    }
  } else if (f.t === "txt") { text(f.txt, f.x, f.y, cyc(2)); }
  else if (f.t === "skull") { drawImg(mk(SPR.skull[0]), f.x, f.y); }
  else if (f.t === "spk") { ctx.fillStyle = cyc(1); const r = (f.max - f.life) >> 1; ctx.fillRect(f.x - r, f.y, 1 + 2 * r, 1); ctx.fillRect(f.x, f.y - r, 1, 1 + 2 * r); }
  else if (f.t === "ring") {
    const k = 1 - f.life / f.max, r = 2 + k * (f.q ? 18 : 12);
    ctx.strokeStyle = cyc(1); ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(f.x, f.y, r, 0, 7); ctx.stroke();
    ctx.strokeStyle = cyc(1, 3); ctx.beginPath(); ctx.arc(f.x, f.y, r * 0.6, 0, 7); ctx.stroke();
  }
}
function drawBorder(col) {
  ctx.fillStyle = col; ctx.fillRect(6, 15, 278, 2); ctx.fillRect(6, 228, 278, 2); ctx.fillRect(6, 15, 2, 215); ctx.fillRect(282, 15, 2, 215);
}
function drawHUD() {
  digits(String(score), 84, 5, "#00ffff");
  const men = Math.min(lives - 1, 20); const life = mk(SPR.life[0]);
  for (let i = 0; i < men; i++) drawImg(life, 90 + i * 8, 5);
  const s = wave + " WAVE"; const x = Math.round((W - textW(s)) / 2);
  const x2 = text(wave + " ", x, 231, "#00ffff"); text("WAVE", x2, 231, "#00ff00");
}
function materializeImg(im, x, y, t) {
  const spread = 1 + 26 * (1 - t) * (1 - t);
  for (let r = 0; r < im.h; r++) {
    const yy = Math.round(y + im.h / 2 + (r - im.h / 2) * spread);
    if (yy < 17 || yy > 227) continue;
    ctx.drawImage(im.c, 0, r, im.w, 1, x, yy, im.w, 1);
  }
}
function drawPlay() {
  ctx.fillStyle = "#000"; ctx.fillRect(0, 0, W, H);
  drawBorder(pal(WALCOL[wi()]));
  if (mode === "dying" && modeT > 70) { drawHUD(); return; }
  const mat = mode === "materialize", tE = Math.min(1, modeT / 60);
  for (const p of posts) mat ? materializeImg(imgOf(p), sx(p.x), sy(p.y), tE) : drawEnt(p);
  for (const m of humans) drawEnt(m);
  for (const f of fx) if (f.t === "skull" || f.t === "txt") drawFx(f);
  const groups = [grunts, hulks, brains, progs, missiles, sphs, enfs, sparks, quarks, tanks, shells];
  for (const L of groups) for (const e of L) {
    if (mat && e.kind !== "missile") materializeImg(imgOf(e), sx(e.x), sy(e.y), tE); else drawEnt(e);
  }
  for (const f of fx) if (f.t !== "skull" && f.t !== "txt") drawFx(f);
  if (mat) {
    if (modeT >= 60) {
      const t = Math.min(1, (modeT - 60) / 36), d = (1 - t) * 70, im = imgPlayer();
      if (t < 1) for (const [a, b] of HUMDIR) drawImg(mono(im.rows, cyc(1, a + b), im.flip), Math.round(sx(P.x) + a * d), Math.round(sy(P.y) + b * d));
      else drawImg(im, sx(P.x), sy(P.y));
    }
  } else if (mode === "dying") {
    drawImg(imgPlayer(cyc(1)), sx(P.x), sy(P.y));
  } else drawImg(imgPlayer(), sx(P.x), sy(P.y));
  for (const L of lasers) {
    ctx.fillStyle = L.col;
    for (let i = 0; i < 8; i++) ctx.fillRect(Math.round(L.hx - i * L.dx), Math.round(L.hy - i * L.dy), 1, 1);
  }
  drawHUD();
  if (mode === "gameover") { ctx.fillStyle = "#000"; ctx.fillRect(110, 112, 72, 15); ctext("GAME OVER", 116, "#ffffff"); }
}
function drawWaveEnd() {
  ctx.fillStyle = "#000"; ctx.fillRect(0, 0, W, H);
  const cxp = 145, cyp = 122, t = modeT;
  const grow = Math.min(1, t / 48);
  const maxR = 140;
  for (let k = 0; k < 48; k++) {
    const r = grow * maxR - k * 3; if (r < 1) break;
    ctx.strokeStyle = CYC[(k + (frame >> 1)) % CYC.length]; ctx.lineWidth = 1;
    ctx.strokeRect(Math.round(cxp - r) + 0.5, Math.round(cyp - r * 0.82) + 0.5, Math.round(2 * r), Math.round(2 * r * 0.82));
  }
  if (t > 48) { const r = (t - 48) / 30 * maxR; ctx.fillStyle = "#000"; ctx.fillRect(cxp - r, cyp - r * 0.82, 2 * r, 2 * r * 0.82); }
  drawHUD();
}

/* ---------- attract mode (own wording; the arcade's screen flow) ---------- */
const ATTRACT = [
  { id: "scores", d: 480 }, { id: "logo", d: 480 },
  { id: "story", d: 420, lines: ["THE YEAR IS 2084.", "", "THE MACHINES BUILT TO SERVE", "HAVE DECIDED THAT PEOPLE", "ARE THE PROBLEM.", "", "THEIR ANSWER: REMOVE US."] },
  { id: "story", d: 420, lines: ["A LAB ACCIDENT HAS LEFT YOU", "WITH ONE CHANCE TO FIGHT BACK.", "", "YOU MAY BE THE LAST", "HERO HUMANITY HAS."] },
  { id: "family", d: 420 },
  { id: "enemy", d: 360, show: ["grunt"], lines: ["GRUNTS", "MARCH STRAIGHT AT YOU", "AND SPEED UP OVER TIME"] },
  { id: "enemy", d: 360, show: ["hulk"], lines: ["HULKS", "CANNOT BE DESTROYED.", "THEY HUNT THE FAMILY.", "LASERS ONLY SLOW THEM."] },
  { id: "enemy", d: 360, show: ["sph", "enf", "quark", "tank"], lines: ["SPHEROIDS BUILD ENFORCERS.", "QUARKS BUILD TANKS.", "STOP THEM EARLY."] },
  { id: "enemy", d: 360, show: ["brain", "prog"], lines: ["BRAINS TURN PEOPLE INTO PROGS", "AND LAUNCH CRUISE MISSILES."] },
  { id: "enemy", d: 360, show: ["post"], lines: ["ELECTRODES ARE DEADLY.", "STEER AROUND THEM", "OR BLAST THEM AWAY."] },
  { id: "demo", d: 1500 }
];
let attIdx = 0, attT = 0, attLoops = 0, attSeen = {};
function enterAttract() { sfx.reset(); mode = "attract"; demo = false; demoGod = false; attIdx = 0; attT = 0; hookMove = null; hookFire = null; }
function stepAttract() {
  const pg = ATTRACT[attIdx];
  if (attT === 0) { attSeen[pg.id] = (attSeen[pg.id] || 0) + 1; ev("attract", { page: pg.id, idx: attIdx }); if (pg.id === "demo" && !demo) setupDemo(); }
  attT++;
  if (pg.id === "demo") {
    if (dmode === "materialize") { if (++dT > 96) dmode = "play"; }
    else { const sv = mode; mode = "play"; stepPlay(); mode = sv; if (killables() === 0) { attT = pg.d; } }
  }
  if (attT >= pg.d) {
    if (pg.id === "demo") { demo = false; demoGod = false; hookMove = null; hookFire = null; score = 0; }
    attT = 0; attIdx = (attIdx + 1) % ATTRACT.length; if (attIdx === 0) { attLoops++; ev("attractLoop", {}); }
    if (ATTRACT[attIdx].id === "demo") setupDemo();
  }
}
function setupDemo() {
  demo = true; demoGod = true; wave = 1; score = 0; lives = 3;
  cnt = Object.assign({ tank: 0 }, waveCounts(1), waveParams(1, 3)); startCnt = Object.assign({}, cnt); setupWave(false); dmode = "materialize"; dT = 0;
}
let dmode = "play", dT = 0;
function checkerBorder() {
  for (let x = 0; x < W; x += 4) { ctx.fillStyle = cyc(3, x >> 2); ctx.fillRect(x, 0, 4, 4); ctx.fillRect(x, H - 4, 4, 4); }
  for (let y = 0; y < H; y += 4) { ctx.fillStyle = cyc(3, y >> 2); ctx.fillRect(0, y, 4, 4); ctx.fillRect(W - 4, y, 4, 4); }
}
function bigLogo(y) {
  const s = "ROBOTRON", s2 = "2084";
  const scale = 3; let x = Math.round((W - (textW(s) * scale)) / 2);
  for (const ch of s) { const g = glyph(ch, "#ffffff"); for (let r = 0; r < 7; r++) for (let c = 0; c < g.w; c++) if (g.m[r * g.w + c]) { ctx.fillStyle = CYC[(r + (frame >> 2)) % CYC.length]; ctx.fillRect(x + c * scale, y + r * scale, scale, scale); } x += (g.w + 1) * scale; }
  x = Math.round((W - textW(s2) * 2) / 2);
  for (const ch of s2) { const g = glyph(ch, "#ff0000"); for (let r = 0; r < 7; r++) for (let c = 0; c < g.w; c++) if (g.m[r * g.w + c]) { ctx.fillStyle = "#ff2600"; ctx.fillRect(x + c * 2, y + 28 + r * 2, 2, 2); } x += (g.w + 1) * 2; }
}
function drawAttract() {
  const pg = ATTRACT[attIdx];
  ctx.fillStyle = "#000"; ctx.fillRect(0, 0, W, H);
  if (pg.id === "demo") {
    if (!P) setupDemo();
    const sv = mode; mode = dmode === "materialize" ? "materialize" : "play"; const smt = modeT; modeT = dT; drawPlay(); mode = sv; modeT = smt;
    ctx.fillStyle = "#000"; ctx.fillRect(100, 0, 100, 14); ctext("DEMO PLAY", 4, cyc(4)); ctext("PRESS START", 220, "#ffffff"); return;
  }
  if (pg.id === "scores") {
    checkerBorder(); ctext("ROBOTRON HEROES", 14, "#ffff00");
    for (let i = 0; i < 10; i++) {
      const e = table[i]; if (!e) break;
      const col = i < 5 ? 0 : 1, row = i % 5, x = col ? 152 : 22, y = 40 + row * 14;
      text(String(i + 1).padStart(2, " ") + " " + e.n, x, y, "#00ffff"); const sv = String(e.s); text(sv, x + 116 - textW(sv), y, "#ffffff");
    }
    ctext("GREATEST", 122, "#ff00ff");
    if (table[0]) { ctext(table[0].n, 140, cyc(4)); ctext(String(table[0].s), 154, "#ffffff"); }
    ctext("HIGH SCORES ARE SAVED ON THIS DEVICE", 184, "#8989a0");
    ctext("PRESS START", 210, "#00ff00"); return;
  }
  if (pg.id === "logo") {
    for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2 + frame / 80, x = 146 + Math.cos(a) * 118, y = 118 + Math.sin(a) * 92; ctx.strokeStyle = CYC[(i + (frame >> 3)) % CYC.length]; ctx.beginPath(); ctx.arc(x, y, 7, 0, 7); ctx.stroke(); }
    bigLogo(78); ctext("A WE THE PEOPLE PRESS", 140, "#00ffff"); ctext("ARCADE REMAKE", 150, "#00ffff");
    ctext("PRESS START", 200, "#ffffff"); return;
  }
  drawBorder(CYC[attIdx % CYC.length]);
  ctext("ROBOTRON: 2084", 24, "#ff0000");
  if (pg.id === "story") {
    const chars = Math.floor(attT * 0.9); let n = 0;
    pg.lines.forEach((l, i) => { const s = l.slice(0, Math.max(0, chars - n)); n += l.length; if (s) text(s, Math.round((W - textW(l)) / 2), 56 + i * 14, "#ffffff"); });
  } else if (pg.id === "family") {
    ctext("SAVE THE LAST HUMAN FAMILY", 50, "#ffff00");
    const anim = (frame >> 4) & 1;
    [["mom", "MOM", 70], ["dad", "DAD", 140], ["kid", "CHILD", 210]].forEach(([t, n, x]) => { drawImg(mk(SPR[t + "D"][anim]), x, 92); text(n, x + 3 - (textW(n) >> 1), 112, "#00ffff"); });
    ctext("EACH RESCUE IN A ROW IS WORTH MORE", 140, "#ffffff"); ctext("1000  2000  3000  4000  5000", 156, cyc(3));
  } else if (pg.id === "enemy") {
    pg.lines.forEach((l, i) => ctext(l, 44 + i * 12, i === 0 ? "#ffff00" : "#ffffff"));
    const n = pg.show.length, a = (frame >> 3);
    pg.show.forEach((k, i) => {
      const x = Math.round(146 + (i - (n - 1) / 2) * 48), y = 150;
      let im;
      if (k === "grunt") im = mk(SPR.grunt[a % 3]); else if (k === "hulk") im = mk(SPR.hulkF[a % 3]); else if (k === "sph") im = mk(SPR.sph[a % 5], cyc(3));
      else if (k === "enf") im = mk(SPR.enf[0], "#ff2600"); else if (k === "quark") im = mk(SPR.quark[a % 4], cyc(4)); else if (k === "tank") im = mk(SPR.tank[a & 1]);
      else if (k === "brain") im = mk(SPR.brain[a & 1]); else if (k === "prog") im = mono(SPR.momD[0], cyc(2)); else im = mk(SPR.posts[PSTSHP[(a >> 3) % 10]], pal(PSTCOL[(a >> 3) % 10]));
      ctx.drawImage(im.c, x - im.w, y - im.h, im.w * 2, im.h * 2);
    });
  }
  ctext("PRESS START", 214, "#00ff00");
}

/* ---------- initials ---------- */
const ALPHA = "ABCDEFGHIJKLMNOPQRSTUVWXYZ ";
let ini = { s: "", ch: 0, rep: 0, lastMove: 0, lastFire: false };
function enterInitials() { mode = "initials"; ini = { s: "", ch: 0, rep: 0, lastMove: 0, lastFire: true }; ev("initials", {}); }
function initialsKey(e) {
  const k = e.key;
  if (/^[a-zA-Z]$/.test(k) && ini.s.length < 3) { ini.s += k.toUpperCase(); if (ini.s.length === 3) finishInitials(); }
  else if (k === "Backspace") ini.s = ini.s.slice(0, -1);
  else if (k === "Enter" && ini.s.length) finishInitials();
}
function stepInitials() {
  const m = hookMove || (keys.w || keys.s ? { x: 0, y: axis(keys.w, keys.s) } : (touchMove.y ? touchMove : padMove));
  if (m.y) { if (ini.lastMove !== m.y || ++ini.rep > 12) { ini.ch = (ini.ch + (m.y > 0 ? 1 : ALPHA.length - 1)) % ALPHA.length; ini.rep = 0; } ini.lastMove = m.y; } else { ini.lastMove = 0; ini.rep = 0; }
  const f = hookFire || (touchFire.x || touchFire.y ? touchFire : padFire);
  const fire = !!(f.x || f.y);
  if (fire && !ini.lastFire) { ini.s += ALPHA[ini.ch]; if (ini.s.length >= 3) finishInitials(); }
  ini.lastFire = fire;
}
function finishInitials() {
  if (mode !== "initials") return;
  const n = (ini.s.trim() || "AAA").slice(0, 3).padEnd(3, " "); saveScore(n, score); ev("scoreSaved", { n, s: score }); enterAttract();
}
function drawInitials() {
  ctx.fillStyle = "#000"; ctx.fillRect(0, 0, W, H); checkerBorder();
  ctext("GREAT SCORE!", 30, "#ffff00"); ctext(String(score), 46, "#ffffff");
  ctext("ENTER YOUR INITIALS", 74, "#00ffff");
  const cur = ini.s + (ini.s.length < 3 ? ALPHA[ini.ch] : "");
  const show = cur.padEnd(3, "-");
  const scale = 3; let x = Math.round((W - (textW("WWW") * scale)) / 2);
  for (let i = 0; i < 3; i++) { const g = glyph(show[i] === " " ? "-" : show[i], "#fff"); ctx.drawImage(g.c, x, 100, g.w * scale, g.h * scale); if (i === ini.s.length && (frame >> 4) & 1) { ctx.fillStyle = "#ff0000"; ctx.fillRect(x, 125, g.w * scale, 2); } x += (6) * scale; }
  ctext("MOVE UP OR DOWN TO PICK A LETTER", 150, "#ffffff"); ctext("FIRE TO ACCEPT", 162, "#ffffff"); ctext("OR TYPE ON A KEYBOARD", 174, "#8989a0");
}

/* ---------- main step ---------- */
let stepCount = 0;
function step() {
  frame++; stepCount++; sfx.tick(); pollPad();
  const sp = startPressed; startPressed = false;
  switch (mode) {
    case "attract": stepAttract(); if (sp) { demo = false; demoGod = false; newGame(); } break;
    case "materialize": if (++modeT > 96) { mode = "play"; modeT = 0; } break;
    case "play": modeT++; stepPlay(); break;
    case "dying": if (++modeT > 100) respawn(); break;
    case "waveEnd": if (++modeT > 80) { wave++; startWave(true); } break;
    case "gameover": if (++modeT > 150) { if (qualifies(score) && !autoplay) enterInitials(); else { if (qualifies(score)) { saveScore("BOT", score); } enterAttract(); } } break;
    case "initials": stepInitials(); break;
  }
  updFx();
}
function draw() {
  if (mode === "attract") drawAttract();
  else if (mode === "waveEnd") drawWaveEnd();
  else if (mode === "initials") drawInitials();
  else if (P) drawPlay();
  else { ctx.fillStyle = "#000"; ctx.fillRect(0, 0, W, H); }
}
function present() {
  vctx.imageSmoothingEnabled = false; vctx.fillStyle = "#000"; vctx.fillRect(0, 0, view.width, view.height);
  vctx.drawImage(off, 0, 0, view.width, view.height);
}

/* ---------- loop ---------- */
let reported = 0;
function report(e) { if (reported++ < 3) console.error(e); }
let acc = 0, last = performance.now(), speed = 1, paused = false, rafFrames = 0, fpsT0 = performance.now(), fps = 0, renders = 0;
function loop(now) {
  const dt = Math.min(100, now - last); last = now;
  if (!paused) {
    acc += dt * speed; const stepMs = 1000 / HZ; let n = 0;
    const maxN = speed > 1 ? Math.ceil(speed * 6) : 5;
    while (acc >= stepMs && n < maxN) { try { step(); } catch (e) { report(e); } acc -= stepMs; n++; }
    if (n >= maxN) acc = 0;
  }
  try { draw(); present(); } catch (e) { report(e); } renders++;
  rafFrames++; if (now - fpsT0 >= 1000) { fps = rafFrames * 1000 / (now - fpsT0); rafFrames = 0; fpsT0 = now; }
  requestAnimationFrame(loop);
}

/* ---------- test hook (inert unless called) ---------- */
window.__rt = {
  get state() {
    return { mode, wave, score, lives, nextExtra, savCnt, frame, steps: stepCount, fps, autoplay, invincible, demo, layout: lastLayout,
      counts: { grunt: grunts.length, post: posts.length, hulk: hulks.length, human: humans.length, brain: brains.length, prog: progs.length,
        missile: missiles.length, sph: sphs.length, enf: enfs.length, spark: sparks.length, quark: quarks.length, tank: tanks.length, shell: shells.length, laser: lasers.length },
      params: cnt ? Object.assign({}, cnt) : null, attIdx, attPage: ATTRACT[attIdx].id, attLoops, canvas: { w: view.width, h: view.height, cssW: view.clientWidth, cssH: view.clientHeight } };
  },
  events: () => events, sounds: () => sndEvents, soundCounts: () => sndCount, board: () => sfx.log, stats: () => stats, table: () => table, attSeen: () => attSeen,
  waveTable: (w) => ({ counts: waveCounts(w), params: waveParams(w, 3), index: waveIndex(w) }),
  setAutoplay(v) { autoplay = !!v; if (!v) { hookMove = null; hookFire = null; } },
  setInvincible(v) { invincible = !!v; }, setSpeed(v) { speed = Math.max(0.1, +v || 1); }, setPaused(v) { paused = !!v; },
  setLives(n) { lives = n; }, setScore(n) { score = n; nextExtra = (Math.floor(n / 25000) + 1) * 25000; },
  start() { startPressed = true; }, newGame() { newGame(); },
  jumpWave(n) { if (mode === "attract" || mode === "initials" || mode === "gameover") newGame(); wave = n; startWave(true); },
  setInput(m, f) { hookMoveUser = m; hookFireUser = f; hookMove = m; hookFire = f; },
  clearInput() { hookMoveUser = null; hookFireUser = null; hookMove = null; hookFire = null; },
  player: () => P && { x: P.x, y: P.y, sx: sx(P.x), sy: sy(P.y) },
  spawn(kind, x, y) {                      // place one object at arcade coords for collision tests
    const p = { x, y }; let e;
    if (kind === "grunt") grunts.push(e = mkGrunt(p)); else if (kind === "hulk") hulks.push(e = mkHulk(p)); else if (kind === "brain") brains.push(e = mkBrain(p));
    else if (kind === "post") posts.push(e = mkPost(p)); else if (kind === "sph") { sphs.push(e = mkSph(p)); e.drop = 99999; }
    else if (kind === "quark") { quarks.push(e = mkQuark(p)); e.drop = 99999; } else if (kind === "enf") { enfs.push(e = mkEnf(x, y)); e.grow = 0; }
    else if (kind === "tank") { tanks.push(e = mkTank(x, y, false)); } else if (kind === "spark") sparks.push(e = E("spark", x, y, 5, 5, { vx: 0, vy: 0, ax: 0, ay: 0, life: 9999 }));
    else if (kind === "shell") shells.push(e = E("shell", x, y, 7, 7, { vx: 0, vy: 0, life: 9999, st: 0 }));
    else if (kind === "missile") missiles.push(e = E("missile", x, y, 2, 2, { dx: 0, dy: 0, nt: 9999, trail: [] }));
    else if (kind === "prog") { const im = mk(SPR.momD[0]); progs.push(e = E("prog", x, y, 7, 13, { rows: im.rows, flip: false, st: -99999, seekY: true, ox: 0, oy: 0, trail: [] })); }
    else if (kind === "mom" || kind === "dad" || kind === "kid") humans.push(e = mkHuman(kind, x, y));
    if (e) { e.frozen = true; } return !!e;
  },
  freeze(v) { frozenTest = !!v; },
  clearField() { grunts = []; posts = []; hulks = []; humans = []; brains = []; progs = []; missiles = []; sphs = []; enfs = []; sparks = []; quarks = []; tanks = []; shells = []; lasers = []; },
  placePlayer(x, y) { if (P) { P.x = x; P.y = y; } },
  killAllButHulks() { for (const L of [grunts, brains, sphs, enfs, quarks, tanks]) for (const e of L) e.alive = false; prune(); },
  step(n) { for (let i = 0; i < (n || 1); i++) step(); draw(); present(); },
  fitNow() { fit(); }, layout: () => lastLayout, frameData: () => off.toDataURL("image/png"),
  forceAttractPage(i) { enterAttract(); attIdx = i; attT = 0; }
};
let frozenTest = false;
const _stepPlay = stepPlay;
stepPlay = function () {
  if (!frozenTest) return _stepPlay();
  if (autoplay || demo) aiControl(); else { hookMove = hookMoveUser; hookFire = hookFireUser; }
  updPlayer(); updLasers(); updPosts(); prune(); playerCollide();
};

/* ---------- boot ---------- */
if (Q.get("wave") || autoplay) setTimeout(() => newGame(), 50);
fit(); requestAnimationFrame(loop);
})();
