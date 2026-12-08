/* Study Room: greeting, pendulum timer, tea, ambient sounds, bell. Data stays in localStorage on this device. */
const $ = (s) => document.querySelector(s);
const KEY = "studyroom.v1";
const still = matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ---------- Pixel icons (12px grid) ---------- */
const ICONS = {
  play: ["", "...#", "...##", "...###", "...####", "...#####", "...#####", "...####", "...###", "...##", "...#"],
  pause: ["", "", "...##..##", "...##..##", "...##..##", "...##..##", "...##..##", "...##..##", "...##..##", "...##..##"],
  skip: ["", "", "..#.....##", "..##....##", "..###...##", "..####..##", "..####..##", "..###...##", "..##....##", "..#.....##"],
  reset: ["", ".....####", "..#.#....#", "..##......#", "..###.....#", "..........#", "..........#", "..#.......#", "...#.....#", "....#####"],
  tick: ["....####", ".....##", "...######", "..#......#", ".#...#....#", ".#...#....#", ".#...###..#", ".#........#", ".#........#", "..#......#", "...######"],
  rain: ["", "....###", "...#####", ".#########", "###########", "###########", ".#########", "", "..#..#..#", ".#..#..#"],
  wind: ["", "......###", ".........#", "#########", "", "###########", "", "#######", "........#", "......##"],
  cup: ["", "...#..#", "....#..#", "...#..#", "", ".########", ".#######.##", ".#######..#", ".#######.##", "..######", "...####"],
  radio: ["........#", ".........#", "..........#", "############", "#.#.#.##...#", "##.#.###.#.#", "#.#.#.##...#", "##.#.#######", "############", ".#........#"],
  speaker: ["", "......#", ".....##..#", "..#####...#", "..#####.#.#", "..#####.#.#", "..#####.#.#", "..#####...#", ".....##..#", "......#"],
  book: ["", ".####..####", "#....##....#", "#....##....#", "#....##....#", "#....##....#", "#....##....#", "#....##....#", ".####..####", ".....##"],
  dial: ["", "..#", ".###", "############", ".###", "..#.....#", ".......###", "############", ".......###", "........#"],
  close: ["", ".##......##", "..##....##", "...##..##", "....####", ".....##", "....####", "...##..##", "..##....##", ".##......##"],
  sun: [".....#", "..#..#..#", "...#...#", "....###", ".#.#####.#", "...#####", "....###", "...#...#", "..#..#..#", ".....#"],
  leaf: ["", "........###", "......#####", ".....######", "....######", "...######", "...#####", "...####", "....#", "...#", "..#"],
  moon: ["....####", "..###", ".###", ".##", ".##", ".##", ".###", "..###....#", "...#######", ".....###"],
  cloud: ["", "....###", "...#####", ".#########", "###########", "###########", ".#########", "", "..#...#", ".#...#"],
};
function iconSVG(name) {
  let d = "";
  (ICONS[name] || []).forEach((row, y) => row.replace(/#+/g, (m, x) => { d += `M${x} ${y}h${m.length}v1h-${m.length}z`; }));
  return `<svg viewBox="0 0 12 12" aria-hidden="true"><path d="${d}"/></svg>`;
}
const paintIcons = (root = document) => root.querySelectorAll("i[data-icon]").forEach((i) => { i.innerHTML = iconSVG(i.dataset.icon); });
paintIcons();

/* ---------- Storage ---------- */
const SOUNDS = { rain: true, wind: false, cafe: false, white: false };
const store = { settings: { focus: 25, brk: 5 }, tick: true, sounds: { ...SOUNDS }, volume: 70, theme: "dark", log: {}, journal: [], done: 0 };
try {
  const saved = JSON.parse(localStorage.getItem(KEY) || "{}");
  Object.assign(store, saved);
  if (typeof saved.rain === "boolean" && !saved.sounds) store.sounds.rain = saved.rain; // older saves had one rain switch
} catch { /* corrupt data: start fresh */ }
const clamp = (v, lo, hi, d) => (Number.isFinite(+v) ? Math.min(hi, Math.max(lo, Math.round(+v))) : d);
store.settings.focus = clamp(store.settings.focus, 5, 90, 25);
store.settings.brk = clamp(store.settings.brk, 1, 30, 5);
store.volume = clamp(store.volume, 0, 100, 70);
store.sounds = Object.fromEntries(Object.keys(SOUNDS).map((k) => [k, !!(store.sounds || {})[k]]));
if (store.theme !== "light") store.theme = "dark";
delete store.rain;
if (!Array.isArray(store.journal)) store.journal = [];
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(store)); } catch { /* storage full or blocked */ } };
const dayKey = (d = new Date()) => d.toLocaleDateString("en-CA"); // local YYYY-MM-DD, not UTC

/* ---------- Sound (all made here, no files) ---------- */
let ac = null, noise = null, master = null;
const gainFor = (v) => (v / 100) ** 2; // ears hear loudness roughly logarithmically; squaring makes the slider feel even
function audio() {
  if (!ac) {
    ac = new (window.AudioContext || window.webkitAudioContext)();
    // A gentle limiter after the volume, so several sounds together never crackle
    const limit = ac.createDynamicsCompressor();
    limit.threshold.value = -10; limit.knee.value = 6; limit.ratio.value = 8; limit.attack.value = 0.005; limit.release.value = 0.25;
    master = ac.createGain(); master.gain.value = gainFor(store.volume); master.connect(limit).connect(ac.destination);
    noise = ac.createBuffer(1, ac.sampleRate * 4, ac.sampleRate);
    const d = noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  if (ac.state === "suspended") ac.resume();
  return ac;
}
function tick(second) { // a soft wooden tick-tock
  const a = audio(), t = a.currentTime;
  const src = a.createBufferSource(); src.buffer = noise;
  const bp = a.createBiquadFilter(); bp.type = "bandpass"; bp.Q.value = 7; bp.frequency.value = second % 2 ? 1700 : 2200;
  const g = a.createGain();
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.45, t + 0.003); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.05);
  src.connect(bp).connect(g).connect(master); src.start(t, Math.random() * 3); src.stop(t + 0.07);
}
// A struck bell: inharmonic partials of a large church bell, each fading at its own rate.
const PARTIALS = [[0.5, 0.45, 9], [1, 1, 7], [1.183, 0.5, 5], [1.506, 0.3, 4], [2, 0.6, 4.5], [2.514, 0.25, 3], [2.662, 0.2, 2.5], [3.011, 0.18, 2], [4.166, 0.12, 1.5], [5.433, 0.08, 1]];
function bell(base = 131, level = 0.34, length = 1.6) {
  const a = audio(), t = a.currentTime + 0.02;
  const out = a.createGain(); out.gain.value = level; out.connect(master);
  for (const [ratio, amp, decay] of PARTIALS) for (const detune of [0, 0.35]) {
    const o = a.createOscillator(), g = a.createGain();
    o.frequency.value = base * ratio + detune;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(amp * 0.5, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + decay * length);
    o.connect(g).connect(out); o.start(t); o.stop(t + decay * length + 0.1);
  }
  const hit = a.createBufferSource(), lp = a.createBiquadFilter(), hg = a.createGain();
  hit.buffer = noise; lp.type = "lowpass"; lp.frequency.value = 900;
  hg.gain.setValueAtTime(0.4, t); hg.gain.exponentialRampToValueAtTime(0.0001, t + 0.12);
  hit.connect(lp).connect(hg).connect(out); hit.start(t); hit.stop(t + 0.15);
}
function chime(up) { // a gentle two-note chime for the change between focus and break
  const a = audio(), t = a.currentTime + 0.02;
  (up ? [523.25, 783.99] : [783.99, 523.25]).forEach((f, i) => {
    const o = a.createOscillator(), g = a.createGain();
    o.type = "triangle"; o.frequency.value = f;
    g.gain.setValueAtTime(0.0001, t + i * 0.22); g.gain.exponentialRampToValueAtTime(0.12, t + i * 0.22 + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + i * 0.22 + 1.2);
    o.connect(g).connect(master); o.start(t + i * 0.22); o.stop(t + i * 0.22 + 1.3);
  });
}

/* Ambient beds. Each builds its graph into `out` and returns the sources to stop later. */
function loopNoise(a) { const s = a.createBufferSource(); s.buffer = noise; s.loop = true; s.start(0, Math.random() * 4); return s; }
function filt(a, type, f, Q = 0.7) { const b = a.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = Q; return b; }
function lfo(a, rate, depth, param) { const o = a.createOscillator(), g = a.createGain(); o.frequency.value = rate; g.gain.value = depth; o.connect(g).connect(param); o.start(); return o; }
const AMBIENT = {
  rain(a, out) { const s = loopNoise(a); s.connect(filt(a, "highpass", 350)).connect(filt(a, "lowpass", 2600)).connect(out); return [s]; },
  wind(a, out) { // a slow gusting whoosh: the band of noise drifts up and down and swells
    const s = loopNoise(a), bp = filt(a, "bandpass", 420, 0.9), amp = a.createGain(); amp.gain.value = 0.7;
    s.connect(bp).connect(filt(a, "lowpass", 1500)).connect(amp).connect(out);
    return [s, lfo(a, 0.07, 260, bp.frequency), lfo(a, 0.11, 0.35, amp.gain), lfo(a, 0.023, 120, bp.frequency)];
  },
  white(a, out) { const s = loopNoise(a); s.connect(filt(a, "lowpass", 5200)).connect(out); return [s]; },
  cafe(a, out) { // murmur of voices in a few speech bands, a low room hum, and cups now and then
    const nodes = [];
    for (const [f, rate] of [[420, 0.53], [760, 0.87], [1250, 0.31]]) {
      const s = loopNoise(a), amp = a.createGain(); amp.gain.value = 0.5;
      s.connect(filt(a, "bandpass", f, 3.5)).connect(amp).connect(out);
      nodes.push(s, lfo(a, rate, 0.4, amp.gain), lfo(a, rate * 2.7, 0.15, amp.gain));
    }
    const hum = loopNoise(a), hg = a.createGain(); hg.gain.value = 0.6; hum.connect(filt(a, "lowpass", 180)).connect(hg).connect(out); nodes.push(hum);
    return nodes;
  },
};
function syllable(out) { // one short voiced burst; many overlapping ones read as people talking across the room
  const a = audio(), t = a.currentTime, len = 0.08 + Math.random() * 0.2;
  const s = a.createBufferSource(); s.buffer = noise;
  const bp = filt(a, "bandpass", 300 + Math.random() * 1100, 6), g = a.createGain();
  const pan = a.createStereoPanner ? a.createStereoPanner() : a.createGain();
  if (pan.pan) pan.pan.value = Math.random() * 1.6 - 0.8;
  const peak = 0.25 + Math.random() * 0.5;
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + len * 0.3); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  s.connect(bp).connect(g).connect(pan).connect(out); s.start(t, Math.random() * 3.5); s.stop(t + len + 0.05);
}
// Measured so each sound alone comes out at about the same loudness (measured with an analyser on the master output).
const LEVEL = { rain: 0.5, wind: 1.2, white: 0.38, cafe: 1.3 };
const live = {};
function clink(out) { // a spoon against a cup, somewhere across the room
  const a = audio(), t = a.currentTime, f = 2400 + Math.random() * 1600, pan = a.createStereoPanner ? a.createStereoPanner() : a.createGain();
  if (pan.pan) pan.pan.value = Math.random() * 1.4 - 0.7;
  pan.connect(out);
  for (const [r, v] of [[1, 0.5], [2.76, 0.25]]) {
    const o = a.createOscillator(), g = a.createGain(); o.frequency.value = f * r;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.35);
    o.connect(g).connect(pan); o.start(t); o.stop(t + 0.4);
  }
}
function ambient(name, on) {
  if (!on) {
    const n = live[name]; if (!n) return;
    delete live[name]; clearTimeout(n.timer); clearInterval(n.chatter);
    n.g.gain.setTargetAtTime(0, ac.currentTime, 0.4);
    setTimeout(() => n.nodes.forEach((s) => s.stop()), 2500);
    return;
  }
  if (live[name]) return;
  const a = audio(), g = a.createGain(); g.gain.value = 0; g.connect(master);
  g.gain.setTargetAtTime(LEVEL[name], a.currentTime, 0.8);
  const n = (live[name] = { g, nodes: AMBIENT[name](a, g) });
  if (name === "cafe") {
    (function next() { n.timer = setTimeout(() => { if (live.cafe === n) { clink(g); next(); } }, 1500 + Math.random() * 4500); })();
    n.chatter = setInterval(() => { if (Math.random() < 0.7) syllable(g); }, 70);
  }
}
// A real purr, looped. Recording: "Purr (10 sec loopable)" by Insanejeff, public domain, Wikimedia Commons.
let purring = null, purrBuf = null, purrLoading = false;
function loadPurr(a) {
  purrLoading = true;
  const get = (f) => fetch(f).then((r) => r.arrayBuffer()).then((b) => a.decodeAudioData(b));
  get("sounds/purr.ogg").catch(() => get("sounds/purr.mp3")).then((b) => { purrBuf = b; }).catch(() => {}); // mp3 for Safari, which can't decode Ogg
}
function purr(on) {
  if (!on) {
    if (!purring) return;
    const p = purring; purring = null;
    const gn = p.g.gain, t = ac.currentTime; // drop the pending fade-in so a quick hover can't swell after you leave
    if (gn.cancelAndHoldAtTime) gn.cancelAndHoldAtTime(t); else { gn.cancelScheduledValues(t); gn.setValueAtTime(gn.value, t); }
    gn.setTargetAtTime(0, t, 0.4); // trails off rather than cutting out
    setTimeout(() => p.nodes.forEach((n) => n.stop()), 3000);
    return;
  }
  if (purring || !ac) return; // no sound before the first click: browsers block audio until then
  if (!purrBuf) { if (!purrLoading) loadPurr(ac); return; } // called every frame, so it starts once loaded if she's still hovered
  const a = audio(), s = a.createBufferSource(), g = a.createGain();
  s.buffer = purrBuf; s.loop = true; g.gain.value = 0;
  s.playbackRate.value = 0.94 + Math.random() * 0.1; // each purr a touch different in pitch and pace
  // Soften the recording's hiss and close-mic edge so it sounds like a cat on the sill, not in your ear
  s.connect(filt(a, "lowpass", 1800)).connect(g).connect(master); s.start(0, Math.random() * purrBuf.duration);
  g.gain.setValueAtTime(0, a.currentTime + 0.25); // a beat before she reacts
  g.gain.setTargetAtTime(0.45, a.currentTime + 0.25, 0.5); // builds up gently, like a purr starting
  purring = { g, nodes: [s] };
}
const syncAmbient =() => { for (const k of Object.keys(SOUNDS)) ambient(k, store.sounds[k]); };

/* ---------- Session state ---------- */
let phases = buildPhases(store.settings), total = totalSec(phases);
let elapsed = 0, since = null, lastWhole = -1, lastIndex = 0, savedFocus = 0;
const now = () => elapsed + (since ? (performance.now() - since) / 1000 : 0);
const running = () => since !== null;

function flush() {
  const f = focusSec(phases, now()), add = f - savedFocus;
  if (add > 0) { const k = dayKey(); store.log[k] = (store.log[k] || 0) + add; save(); }
  savedFocus = f;
}

const PHASE = ["Focus 1 of 2", "Break", "Focus 2 of 2"];
const mmss = (s) => `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

/* Session track: one row of pixel cells, each phase given cells in proportion to its length */
let cells = [];
function buildTrack() {
  const N = 36, el = $("#track"); el.textContent = ""; cells = [];
  let acc = 0;
  for (const p of phases) {
    const n = Math.max(2, Math.round((p.sec / total) * N));
    for (let i = 0; i < n; i++) {
      const b = document.createElement("b");
      if (p.kind === "break") b.className = "brk";
      b.dataset.mid = (acc + ((i + 0.5) / n) * p.sec) / total;
      el.append(b); cells.push(b);
    }
    acc += p.sec;
  }
}

function render(e = now()) {
  const pos = locate(phases, e), s = store.settings;
  const left = pos.done ? 0 : Math.ceil(pos.left - 1e-6);
  $("#timeText").textContent = mmss(left);
  $("#phaseText").textContent = PHASE[pos.index] || "All done";
  $("#upNext").textContent = [
    `Then: a ${s.brk} minute break`,
    `Then: ${s.focus} more minutes of focus`,
    "Then: the bell, and you're done",
  ][pos.index] || `Today so far: ${Math.floor((store.log[dayKey()] || 0) / 60)} minutes of study`;
  const frac = e / total;
  let nowSet = false;
  for (const c of cells) {
    const lit = +c.dataset.mid < frac;
    c.classList.toggle("lit", lit);
    const isNow = !lit && !nowSet && running() && !pos.done;
    c.classList.toggle("now", isNow);
    if (isNow) nowSet = true;
  }
  document.body.classList.toggle("focusing", running() && pos.kind === "focus");
  $("#goIcon").innerHTML = iconSVG(running() ? "pause" : "play");
  $("#goText").textContent = running() ? "Pause" : pos.done ? "Again" : e > 0 ? "Continue" : "Begin";
  document.title = running() ? `${mmss(left)} · Study Room` : "Study Room";
}

function notify(text) { $("#noticeText").textContent = text; $("#notice").hidden = false; }

function onPhaseChange(pos) {
  flush();
  if (pos.done) {
    elapsed = total; since = null;
    store.done++; save();
    bell();
    Room.celebrate();
    notify("Session complete. Well studied, Aayushma. Your tea is ready.");
  } else if (pos.kind === "break") {
    chime(false);
    notify("Break time. Stretch, sip your tea, and say hi to the cat.");
  } else {
    chime(true);
    notify("Back to it. This is the second half.");
  }
}

function step() {
  const e = now(), pos = locate(phases, e);
  if (pos.index !== lastIndex) { lastIndex = pos.index; onPhaseChange(pos); }
  const w = Math.floor(e);
  if (w !== lastWhole) {
    lastWhole = w;
    if (running() && store.tick) tick(w);
    render();
  }
}
// shortcut: a hidden tab may delay the bell by up to a minute; the clock itself never drifts.
setInterval(step, 200);

function reset() {
  flush();
  elapsed = 0; since = null; lastIndex = 0; lastWhole = -1; savedFocus = 0;
  $("#notice").hidden = true;
  render();
}

$("#goBtn").addEventListener("click", () => {
  audio();
  if (running()) { elapsed = now(); since = null; flush(); render(); return; }
  if (locate(phases, now()).done) reset();
  since = performance.now();
  $("#notice").hidden = true;
  render();
});
$("#resetBtn").addEventListener("click", reset);
$("#skipBtn").addEventListener("click", () => {
  const pos = locate(phases, now());
  if (pos.done) return;
  elapsed = pos.start + phases[pos.index].sec;
  if (running()) since = performance.now();
  step();
});
$("#noticeOk").addEventListener("click", () => { $("#notice").hidden = true; });
addEventListener("pagehide", flush);

/* ---------- Tick, theme ---------- */
const syncTick = () => $("#tickBtn").setAttribute("aria-pressed", store.tick);
$("#tickBtn").addEventListener("click", () => { store.tick = !store.tick; save(); syncTick(); });

function syncTheme() {
  const dark = store.theme === "dark";
  document.documentElement.dataset.theme = store.theme;
  document.querySelector('meta[name="theme-color"]').content = dark ? "#1b2620" : "#dfe8c8";
  const b = $("#themeBtn");
  b.querySelector("i").innerHTML = iconSVG(dark ? "sun" : "moon");
  b.querySelector("span").textContent = dark ? "Day" : "Evening";
  b.title = dark ? "Switch to the daytime room (light)" : "Switch to the evening room (dark)";
}
$("#themeBtn").addEventListener("click", () => { store.theme = store.theme === "dark" ? "light" : "dark"; save(); syncTheme(); });

/* ---------- Sounds panel ---------- */
function syncSounds() {
  document.querySelectorAll("[data-sound]").forEach((b) => b.setAttribute("aria-pressed", store.sounds[b.dataset.sound]));
  const v = store.volume, vol = $("#vol");
  vol.value = v; vol.style.setProperty("--fill", `${v}%`);
  $("#volOut").textContent = v ? `${v}%` : "Muted";
  $("#volIcon").innerHTML = iconSVG(v ? "speaker" : "close");
}
document.querySelectorAll("[data-sound]").forEach((b) => b.addEventListener("click", () => {
  const k = b.dataset.sound;
  store.sounds[k] = !store.sounds[k]; save(); syncSounds();
  ambient(k, store.sounds[k]);
}));
$("#vol").addEventListener("input", (e) => {
  store.volume = clamp(e.target.value, 0, 100, 70); syncSounds();
  if (master) master.gain.setTargetAtTime(gainFor(store.volume), ac.currentTime, 0.05);
});
$("#vol").addEventListener("change", save);

/* ---------- Drawers ---------- */
const drawers = { soundBtn: $("#sounds"), dialBtn: $("#settings"), bookBtn: $("#notebook") };
function openDrawer(id) {
  for (const [btn, d] of Object.entries(drawers)) {
    const open = btn === id && d.hidden;
    d.hidden = !open; $("#" + btn).setAttribute("aria-expanded", open);
  }
  if (id === "bookBtn" && !drawers.bookBtn.hidden) fillNotebook();
}
for (const btn of Object.keys(drawers)) $("#" + btn).addEventListener("click", () => openDrawer(btn));
document.querySelectorAll("[data-close]").forEach((b) => b.addEventListener("click", () => openDrawer(null)));
addEventListener("keydown", (e) => {
  if (e.key === "Escape") openDrawer(null);
  if (e.code === "Space" && !e.target.closest("button, textarea, input") && $("#greeting").hidden) { e.preventDefault(); $("#goBtn").click(); }
});

/* ---------- Lengths ---------- */
const LIMITS = { focus: [5, 90, 5], brk: [1, 30, 1] };
function syncSettings() {
  const s = store.settings;
  $("#focusOut").innerHTML = `${s.focus}<small> min</small>`; $("#brkOut").innerHTML = `${s.brk}<small> min</small>`; // numbers are clamped ints
  $("#totalOut").textContent = `Whole session: ${s.focus * 2 + s.brk} minutes`;
}
document.querySelectorAll("[data-step]").forEach((b) => b.addEventListener("click", () => {
  const key = b.dataset.step, [lo, hi, st] = LIMITS[key];
  const next = clamp(store.settings[key] + st * +b.dataset.dir, lo, hi, store.settings[key]);
  if (next === store.settings[key]) return;
  flush();
  store.settings[key] = next; save();
  phases = buildPhases(store.settings); total = totalSec(phases);
  savedFocus = focusSec(phases, now());
  lastIndex = locate(phases, now()).index;
  syncSettings(); buildTrack(); render();
}));

/* ---------- Notebook ---------- */
const MOOD = { lovely: "Lovely", calm: "Calm", tired: "Tired", heavy: "Heavy" };
function fillNotebook() {
  flush();
  const mins = (k) => Math.floor((store.log[k] || 0) / 60);
  let week = 0;
  for (let i = 0; i < 7; i++) { const d = new Date(); d.setDate(d.getDate() - i); week += mins(dayKey(d)); }
  $("#todayMin").textContent = `${mins(dayKey())} min`;
  $("#weekMin").textContent = `${week} min`;
  $("#doneCount").textContent = store.done;
  const list = $("#journal"); list.textContent = "";
  if (!store.journal.length) {
    const li = document.createElement("li"); li.className = "empty";
    li.textContent = "Nothing written yet. Your answers to \"How was your day?\" will gather here.";
    list.append(li); return;
  }
  for (const j of store.journal.slice().reverse().slice(0, 40)) {
    const li = document.createElement("li");
    const when = document.createElement("span"); when.className = "when";
    when.textContent = new Date(j.t).toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "short" });
    li.append(when);
    if (j.mood) { const m = document.createElement("span"); m.className = "mood"; m.textContent = MOOD[j.mood] || ""; li.append(m); }
    if (j.note) { const p = document.createElement("p"); p.textContent = j.note; li.append(p); }
    list.append(li);
  }
}

/* ---------- Greeting: typewriter, mood, note, pixel dissolve ---------- */
let mood = null, typing = true;
document.querySelectorAll(".chip").forEach((b) => b.addEventListener("click", () => {
  mood = mood === b.dataset.mood ? null : b.dataset.mood;
  document.querySelectorAll(".chip").forEach((x) => x.setAttribute("aria-checked", x.dataset.mood === mood));
}));
const REPLY = {
  lovely: "A lovely day! Let's keep that glow going.",
  calm: "Calm is a good place to begin. The tea is ready.",
  tired: "Tired is allowed. We'll go gently, one cup at a time.",
  heavy: "I'm sorry it was heavy. Sit a while; nothing here is in a hurry.",
};

async function typewrite() {
  const spans = document.querySelectorAll("[data-type]");
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  for (const s of spans) {
    const text = s.dataset.type;
    for (let i = 1; i <= text.length; i++) {
      if (!typing || still) { s.textContent = text; continue; }
      s.textContent = text.slice(0, i);
      await wait(text[i - 1] === "." ? 260 : 45);
    }
    if (typing && !still) await wait(300);
  }
  typing = false;
  $("#after").classList.add("show");
}
$(".dialog").addEventListener("click", () => { if (typing) typing = false; }); // click to skip the typing, as in old games

function dissolve() { // the greeting breaks into pixels that blink away, revealing the room
  const c = $("#dissolve"), x = c.getContext("2d"), B = 24;
  c.width = Math.ceil(innerWidth / B); c.height = Math.ceil(innerHeight / B);
  x.fillStyle = getComputedStyle(document.body).backgroundColor; x.fillRect(0, 0, c.width, c.height);
  const order = [];
  for (let y = 0; y < c.height; y++) for (let X = 0; X < c.width; X++) order.push([X, y]);
  for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
  const steps = 10, per = Math.ceil(order.length / steps);
  let k = 0;
  const id = setInterval(() => {
    for (let i = 0; i < per && order.length; i++) { const [X, y] = order.pop(); x.clearRect(X, y, 1, 1); }
    if (++k >= steps) { clearInterval(id); c.remove(); }
  }, 45);
}

$("#enter").addEventListener("click", () => {
  const note = $("#dayNote").value.trim().slice(0, 400);
  if (mood || note) { store.journal.push({ t: Date.now(), mood, note }); save(); }
  notify(REPLY[mood] || "Welcome in. The tea is warm.");
  $("#greeting").hidden = true;
  if (!still) dissolve(); else $("#dissolve").remove();
  audio();
  syncAmbient();
  $("#goBtn").focus();
});

/* ---------- Canvas sizing: whole-number pixel scales only, so pixels stay square ---------- */
const roomCanvas = $("#room"), clockCanvas = $("#clock");
const narrow = matchMedia("(max-width: 999px)");
function size() {
  if (narrow.matches) { roomCanvas.style.width = ""; roomCanvas.style.height = ""; }
  else {
    const s = Math.max(Math.ceil(innerWidth / 320), Math.ceil(innerHeight / 180));
    roomCanvas.style.width = `${320 * s}px`; roomCanvas.style.height = `${180 * s}px`;
  }
  const cs = narrow.matches || innerHeight < 860 ? 2 : 3;
  clockCanvas.style.width = `${96 * cs}px`; clockCanvas.style.height = `${142 * cs}px`;
}
addEventListener("resize", size);

/* ---------- Motion: the window view drifts gently with the mouse ---------- */
let tx = 0, ty = 0, mx = 0, my = 0, px = -1, py = -1;
addEventListener("pointermove", (e) => { if (e.pointerType === "mouse") { px = e.clientX; py = e.clientY; tx = (px / innerWidth) * 2 - 1; ty = (py / innerHeight) * 2 - 1; } });
document.addEventListener("mouseleave", () => { px = py = -1; });
function catHovered() { // pointer mapped into the room's 320x180 pixels; checked every frame since she walks
  if (px < 0) return false;
  const r = roomCanvas.getBoundingClientRect();
  return Room.catAt((px - r.left) * 320 / r.width, (py - r.top) * 180 / r.height);
}

let lastDraw = 0;
function loop(t) {
  requestAnimationFrame(loop);
  if (t - lastDraw < 50) return; // 20 fps suits pixel art and keeps the laptop cool
  lastDraw = t;
  mx += (tx - mx) * 0.12; my += (ty - my) * 0.12;
  Room.setMouse(mx, my);
  purr(catHovered());
  const e = now(), pos = locate(phases, e);
  const teaFrac = Math.min(1, focusSec(phases, e) / (store.settings.focus * 120));
  Room.draw({ running: running(), kind: pos.kind, done: pos.done, teaFrac, sounds: store.sounds, night: store.theme === "dark" }, still);
  Clock.draw({ e: Math.min(e, total), total, phases, left: pos.done ? 0 : pos.left, kind: pos.kind, running: running() }, still);
}

/* ---------- Start ---------- */
Room.init(roomCanvas); Clock.init(clockCanvas); drawPortrait($("#portrait"));
size(); syncTick(); syncTheme(); syncSounds(); syncSettings(); buildTrack(); render();
requestAnimationFrame(loop);
typewrite();
