/* Pixel engine + the study room + the pendulum wall clock.
   Everything is drawn at native pixel size; CSS scales it up with image-rendering: pixelated. */
const K = {
  k: "#1b2620", d: "#2b3d31", f: "#3b5a44", m: "#567a52", l: "#7fa36a", s: "#a9c48c", n: "#cfe0b4",
  c: "#f2ead0", p: "#e4d7b0", W: "#5a3b2a", w: "#845838", o: "#b07f52", O: "#c99467", t: "#c88a48",
  T: "#e2b170", b: "#c8665a", B: "#9a4a44", y: "#f6d98a", j: "#8fbf9a", J: "#5e8f6c", r: "#d99a5b", R: "#b8743c",
};

/* ---------- Tiny pixel toolkit ---------- */
function mk(w, h) { const c = document.createElement("canvas"); c.width = w; c.height = h; return [c, c.getContext("2d")]; }
function R(x, X, Y, W, H, col) { x.fillStyle = col; x.fillRect(X, Y, W, H); }
function E(x, cx, cy, rx, ry, col) { // filled pixel ellipse; col null clears
  if (col) x.fillStyle = col;
  for (let y = -ry; y <= ry; y++) {
    const s = Math.round(rx * Math.sqrt(Math.max(0, 1 - (y * y) / (ry * ry || 1))));
    col ? x.fillRect(cx - s, cy + y, s * 2 + 1, 1) : x.clearRect(cx - s, cy + y, s * 2 + 1, 1);
  }
}
function L(x, x0, y0, x1, y1, col, w = 1) { // Bresenham line
  x.fillStyle = col;
  x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
  const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
  let err = dx + dy, o = Math.floor(w / 2);
  for (;;) {
    x.fillRect(x0 - o, y0 - o, w, w);
    if (x0 === x1 && y0 === y1) break;
    const e2 = 2 * err;
    if (e2 >= dy) { err += dy; x0 += sx; }
    if (e2 <= dx) { err += dx; y0 += sy; }
  }
}
function outline(c, col = K.k) { // 1px outline around every opaque shape, the pixel-art way
  const x = c.getContext("2d"), { width: w, height: h } = c, src = x.getImageData(0, 0, w, h), d = src.data;
  const out = new Uint8ClampedArray(d), [r, g, b] = [1, 3, 5].map((i) => parseInt(col.slice(i, i + 2), 16));
  const solid = (X, Y) => X >= 0 && Y >= 0 && X < w && Y < h && d[(Y * w + X) * 4 + 3] > 128;
  for (let Y = 0; Y < h; Y++) for (let X = 0; X < w; X++) {
    const i = (Y * w + X) * 4;
    if (d[i + 3] > 128) continue;
    if (solid(X + 1, Y) || solid(X - 1, Y) || solid(X, Y + 1) || solid(X, Y - 1)) { out[i] = r; out[i + 1] = g; out[i + 2] = b; out[i + 3] = 255; }
  }
  x.putImageData(new ImageData(out, w, h), 0, 0);
  return c;
}
function flip(src) { const [c, x] = mk(src.width, src.height); x.scale(-1, 1); x.drawImage(src, -src.width, 0); return c; }
function rotateNN(src, ang, px, py, W, H) { // nearest-neighbour rotation keeps pixels crisp
  const sx = src.px || (src.px = src.getContext("2d").getImageData(0, 0, src.width, src.height).data); // read the sprite once
  const [c, x] = mk(W, H), img = x.createImageData(W, H), cos = Math.cos(-ang), sin = Math.sin(-ang);
  for (let y = 0; y < H; y++) for (let X = 0; X < W; X++) {
    const vx = X - W / 2, vy = y - H / 2;
    const u = Math.round(px + vx * cos - vy * sin), v = Math.round(py + vx * sin + vy * cos);
    if (u < 0 || v < 0 || u >= src.width || v >= src.height) continue;
    const si = (v * src.width + u) * 4, di = (y * W + X) * 4;
    for (let k = 0; k < 4; k++) img.data[di + k] = sx[si + k];
  }
  x.putImageData(img, 0, 0);
  return c;
}
function mouthOf(spr) { // the spout's mouth: lowest opaque pixel of the leftmost opaque column
  const { width: w, height: h } = spr, d = spr.getContext("2d").getImageData(0, 0, w, h).data;
  for (let X = 0; X < w; X++) { let low = -1; for (let Y = 0; Y < h; Y++) if (d[(Y * w + X) * 4 + 3] > 128) low = Y; if (low >= 0) return [X, low]; }
  return [0, 0];
}
const seeded = (s) => () => ((s = (s * 16807) % 2147483647) / 2147483647); // stable stars and leaves

/* ---------- Sprites ---------- */
function makeTeapot() {
  const [c, x] = mk(36, 26);
  E(x, 29, 14, 5, 6, K.j); E(x, 29, 14, 3, 4, null);            // handle ring
  L(x, 9, 15, 3, 8, K.j, 3); R(x, 1, 6, 3, 2, K.j);               // spout
  E(x, 18, 16, 10, 8, K.J); E(x, 18, 15, 10, 7, K.j);             // body with a shaded underside
  R(x, 8, 17, 21, 1, K.n);                                        // cream band
  E(x, 14, 11, 3, 2, K.n);                                        // glaze highlight
  E(x, 18, 8, 6, 2, K.J); E(x, 18, 7, 5, 1, K.j);                 // lid
  R(x, 17, 3, 3, 3, K.J); R(x, 17, 3, 2, 1, K.n);                 // knob
  return outline(c);
}
const PIVOT = [18, 16], TILT = -1.0; // tipped far enough that the spout points down, as a real pour does

function makeCat(breath, awake) { // loaf pose, head on the left
  const [c, x] = mk(32, 18);
  E(x, 24, 15, 6, 2, K.r);                                        // tail curled in front
  E(x, 17, 11 - breath, 11, 5 + breath, K.r);                     // loaf body
  E(x, 17, 14, 8, 2, "#ecc08f");                                  // belly
  for (const sx of [15, 18, 21]) R(x, sx, 7 - breath, 1, 3, K.R); // stripes
  E(x, 7, 9, 5, 4, K.r);                                          // head
  R(x, 3, 4, 2, 2, K.r); R(x, 3, 3, 1, 1, K.r); R(x, 9, 4, 2, 2, K.r); R(x, 10, 3, 1, 1, K.r); // ears
  R(x, 4, 5, 1, 1, K.b); R(x, 9, 5, 1, 1, K.b);                   // inner ears
  if (awake) { R(x, 5, 8, 1, 2, K.k); R(x, 9, 8, 1, 2, K.k); R(x, 5, 8, 1, 1, K.l); R(x, 9, 8, 1, 1, K.l); }
  else { R(x, 4, 9, 2, 1, K.k); R(x, 8, 9, 2, 1, K.k); }          // sleepy eyes
  R(x, 7, 10, 1, 1, K.b);                                         // nose
  return outline(c);
}

function makeWalker(step) { // standing cat mid-stride, head on the left
  const [c, x] = mk(32, 18);
  L(x, 25, 10, 28, 4, K.r, 2); R(x, 28, 2, 2, 2, K.R);            // tail held up
  const legs = step ? [9, 12, 20, 23] : [10, 14, 18, 22];
  for (const lx of legs) { R(x, lx, 12, 2, 5, K.r); R(x, lx, 16, 2, 1, "#ecc08f"); }
  E(x, 16, 9, 9, 4, K.r); E(x, 16, 12, 6, 1, "#ecc08f");           // body and belly
  for (const sx of [14, 17, 20]) R(x, sx, 5, 1, 3, K.R);
  E(x, 6, 7 + (step ? 1 : 0), 4, 4, K.r);                          // head bobs with the stride
  const hy = step ? 1 : 0;
  R(x, 3, 1 + hy, 2, 2, K.r); R(x, 8, 1 + hy, 2, 2, K.r); R(x, 3, 2 + hy, 1, 1, K.b); R(x, 9, 2 + hy, 1, 1, K.b);
  R(x, 4, 6 + hy, 1, 2, K.k); R(x, 7, 6 + hy, 1, 2, K.k); R(x, 5, 9 + hy, 1, 1, K.b);
  return outline(c);
}

function makePlant(sway) {
  const [c, x] = mk(22, 28);
  const leaf = (x0, y0, x1, y1, col) => { L(x, x0, y0, x1, y1, K.f); E(x, x1, y1, 2, 1, col); };
  leaf(11, 16, 5 + sway, 6, K.l); leaf(11, 16, 17 + sway, 5, K.m); leaf(11, 16, 11 + sway, 2, K.l);
  leaf(11, 16, 3 + sway, 12, K.m); leaf(11, 16, 19 + sway, 11, K.l);
  R(x, 5, 17, 13, 2, K.B); R(x, 6, 19, 11, 8, K.b); R(x, 7, 19, 2, 7, "#d98274"); // terracotta pot
  return outline(c);
}

function makeRadio() { // little wooden radio that sits on the books
  const [c, x] = mk(24, 18);
  L(x, 17, 6, 22, 0, K.W);                                        // antenna
  R(x, 1, 6, 22, 11, K.w); R(x, 1, 6, 22, 1, K.O); R(x, 1, 16, 22, 1, K.W);
  R(x, 3, 8, 11, 7, K.p);                                         // speaker cloth
  for (let Y = 9; Y < 15; Y += 2) for (let X = 4 + ((Y / 2) % 2); X < 14; X += 2) R(x, X, Y, 1, 1, "#cbbd94");
  E(x, 18, 11, 2, 2, K.c); R(x, 18, 10, 1, 2, K.k);                // tuning dial
  R(x, 3, 17, 2, 1, K.W); R(x, 19, 17, 2, 1, K.W);                // feet
  return outline(c);
}

/* ---------- Window geometry ---------- */
const WX0 = 172, WX1 = 292, WCX = 232, WRX = 60, WY0 = 18, WY1 = 110, ARCH = 26, WCY = WY0 + ARCH;
const inShape = (X, Y, g) => X >= WX0 - g && X <= WX1 + g && Y <= WY1 + g && Y >= WY0 - g &&
  (Y >= WCY || ((X - WCX) / (WRX + g)) ** 2 + ((Y - WCY) / (ARCH + g)) ** 2 <= 1);

/* ---------- Static layers ---------- */
function makeRoom() {
  const [c, x] = mk(320, 180);
  R(x, 0, 0, 320, 180, "#4a6a4b");
  for (let y = 6; y < 136; y += 12) for (let X = (y / 12) % 2 ? 6 : 0; X < 320; X += 12) { // leaf-sprig wallpaper
    R(x, X + 1, y, 1, 1, "#5a7d5a"); R(x, X, y + 1, 3, 1, "#5a7d5a"); R(x, X + 1, y + 2, 1, 1, "#527452");
  }
  R(x, 0, 0, 320, 3, "#3c573d"); R(x, 0, 3, 320, 1, "#557856");
  R(x, 0, 134, 320, 2, "#3a5139");                                  // shadow where wall meets desk
  R(x, 0, 136, 320, 2, K.O); R(x, 0, 138, 320, 3, K.o); R(x, 0, 141, 320, 1, K.W); // desk top
  R(x, 0, 142, 320, 38, K.w);
  for (let X = 40; X < 320; X += 64) R(x, X, 142, 1, 38, K.W);
  for (let y = 160; y < 180; y++) for (let X = (y % 2); X < 320; X += 2) if (y > 168 || X % 4 === 0) R(x, X, y, 1, 1, "#6e4a30");
  return c;
}

function makeFrame() {
  const [c, x] = mk(320, 180);
  for (let Y = WY0 - 6; Y <= WY1 + 6; Y++) for (let X = WX0 - 6; X <= WX1 + 6; X++) {
    if (!inShape(X, Y, 5) || inShape(X, Y, 0)) continue;
    R(x, X, Y, 1, 1, !inShape(X, Y, 4) ? K.k : !inShape(X, Y, 1) ? K.o : K.W);
  }
  for (let Y = WY0; Y <= WY1; Y++) if (inShape(WCX, Y, 0)) { R(x, WCX - 1, Y, 3, 1, K.o); R(x, WCX - 2, Y, 1, 1, K.W); R(x, WCX + 2, Y, 1, 1, K.W); }
  for (let X = WX0; X <= WX1; X++) { R(x, X, 70, 1, 3, K.o); R(x, X, 69, 1, 1, K.W); R(x, X, 73, 1, 1, K.W); }
  R(x, 164, 109, 136, 1, K.k); R(x, 164, 110, 136, 1, K.O); R(x, 164, 111, 136, 3, K.o); R(x, 164, 114, 136, 1, K.W);
  R(x, 164, 109, 1, 6, K.k); R(x, 299, 109, 1, 6, K.k);
  R(x, 168, 115, 128, 2, "rgba(20,30,22,0.25)");
  return c;
}

const OUT = { // daytime greens, and the same hills by moonlight
  day: { sky: ["#cfe0cf", "#c3d8c4", "#b6cfb9", "#a9c6ae"], far: "#93b394", near: "#719a73", tree: "#41694a", lit: "#4f7b56", trunk: "#4a3424", ground: "#557d55", grass: "#62895f", cloud: ["#b8cdbb", "#c9dbcb"] },
  // night: blue-black sky fading to a teal glow at the horizon, hills still green under the moon
  night: { sky: ["#0a1020", "#0e172b", "#122233", "#173037"], far: "#22403a", near: "#1b3529", tree: "#142a20", lit: "#1c3828", trunk: "#141c17", ground: "#172c21", grass: "#21402b", cloud: ["#1c2738", "#253246"] },
};
const MOON = [104, 34]; // in the outside view's own pixels
function makeOutside(night) { // wider than the window so it can drift with the mouse
  const P = OUT[night ? "night" : "day"], [c, x] = mk(140, 104);
  for (let y = 0; y < 104; y++) {
    const t = y / 70, a = P.sky, i = Math.min(3, Math.floor(t * 4)), frac = t * 4 - i;
    for (let X = 0; X < 140; X++) R(x, X, y, 1, 1, i < 3 && frac > 0.6 && (X + y) % 2 ? a[i + 1] : a[i]);
  }
  if (night) {
    const rnd = seeded(7);
    for (let i = 0; i < 44; i++) R(x, Math.floor(rnd() * 140), Math.floor(rnd() * 48), 1, 1, rnd() < 0.3 ? K.y : "#b9c9e2");
    E(x, MOON[0], MOON[1], 11, 11, "#141f36"); E(x, MOON[0], MOON[1], 9, 9, "#1c2a46"); // halo
    E(x, MOON[0], MOON[1], 7, 7, "#fff5d8"); E(x, MOON[0] + 2, MOON[1] - 2, 2, 2, "#ece2be"); E(x, MOON[0] - 3, MOON[1] + 2, 1, 1, "#ece2be"); // full moon, two faint craters
  }
  const ridge = (base, amp, f, ph, col) => { for (let X = 0; X < 140; X++) { const h = Math.round(base + amp * Math.sin(X / f + ph) + amp * 0.5 * Math.sin(X / (f * 0.4) + ph)); R(x, X, h, 1, 104 - h, col); } };
  ridge(56, 5, 16, 0.4, P.far);
  ridge(66, 4, 11, 1.7, P.near);
  for (const [X, s] of [[8, 6], [22, 8], [40, 5], [58, 7], [76, 9], [97, 6], [112, 8], [130, 6]]) {
    const top = 70 - s;
    R(x, X, top + s * 2 - 2, 1, 6, P.trunk);
    E(x, X, top + s, Math.round(s * 0.75), s, P.tree); E(x, X - 1, top + s - 2, Math.round(s * 0.4), Math.round(s * 0.5), P.lit);
  }
  R(x, 0, 80, 140, 24, P.ground);
  for (let X = 0; X < 140; X += 3) R(x, X, 80 + (X % 2), 1, 1, P.grass);
  if (night) for (const [X, Y] of [[18, 84], [61, 88], [93, 83], [121, 90]]) R(x, X, Y, 1, 1, K.y); // a few lit cottage windows far away
  return c;
}

function makeClouds(night) {
  const [c, x] = mk(200, 30), [a, b] = OUT[night ? "night" : "day"].cloud;
  for (const [X, Y, s] of [[20, 12, 9], [34, 9, 7], [46, 13, 8], [110, 10, 10], [126, 7, 7], [140, 12, 8], [170, 14, 6]]) {
    E(x, X, Y, s + 4, Math.round(s * 0.6), a); E(x, X - 2, Y - 2, s, Math.round(s * 0.45), b);
  }
  return c;
}

/* ---------- The room ---------- */
const Room = (() => {
  let ctx, room, frame, outside, clouds, teapot, pourSpr, mouth, sleepCat, awakeCat, walkCat, plants, radio, glass, gx, glow, lx, mask;
  let mx = 0, my = 0, tilt = 0, frameNo = 0, cloudX = 0, leaves = [], pourT = 0, tailT = -1, wasPouring = false;
  const drops = Array.from({ length: 46 }, () => ({ x: WX0 + Math.random() * 130, y: WY0 + Math.random() * 92, v: 3 + Math.random() * 2 }));
  const beads = Array.from({ length: 10 }, () => ({ x: WX0 + 3 + Math.random() * 114, y: WY0 + 30 + Math.random() * 60, v: Math.random() < 0.4 ? 0.15 : 0 }));
  const gusts = Array.from({ length: 9 }, () => ({ x: WX1 + Math.random() * 120, y: WY0 + 10 + Math.random() * 80, v: 1.2 + Math.random(), ph: Math.random() * 6 }));
  const bulbs = Array.from({ length: 32 }, (_, i) => ({ x: 5 + i * 10, on: true }));
  const sag = (X) => { const s = (X % 80) / 80; return 4 + Math.round(9 * 4 * s * (1 - s)); };

  // The cat's day: sleep a while, wake, wander a few steps along the sill, sit, curl up again.
  const cat = { x: 176, face: -1, state: "sleep", t: 0, len: 420, to: 176 };
  const SILL = [168, 232];
  function catStep(st, still) {
    if (still) return;
    cat.t++;
    if (cat.state === "walk") {
      if (cat.t % 2 === 0) cat.x += Math.sign(cat.to - cat.x);
      if (cat.x === cat.to) { cat.state = "sit"; cat.t = 0; cat.len = 50 + Math.floor(Math.random() * 60); }
      return;
    }
    if (cat.t < cat.len) return;
    cat.t = 0;
    if (cat.state === "sleep") { cat.state = "wake"; cat.len = 40; }
    else if (cat.state === "wake") {
      let to;
      do to = SILL[0] + Math.floor(Math.random() * (SILL[1] - SILL[0])); while (Math.abs(to - cat.x) < 14);
      cat.to = to; cat.face = to > cat.x ? 1 : -1; cat.state = "walk";
    } else { cat.state = "sleep"; cat.len = 360 + Math.floor(Math.random() * 360); } // after sitting: 18–36 s of sleep
  }
  function drawCat(x, st, still) {
    const breath = still ? 0 : Math.floor(frameNo / 28) % 2, i = cat.face > 0 ? 1 : 0;
    const restless = st.kind === "break" || st.done; // on breaks she keeps you company with her eyes open
    let spr;
    if (cat.state === "walk") spr = walkCat[Math.floor(cat.t / 5) % 2][i];
    else if (cat.state === "sleep" && !restless) spr = sleepCat[breath][i];
    else spr = awakeCat[cat.state === "wake" && cat.t % 30 > 26 ? 0 : 1][i]; // a slow blink while waking
    x.drawImage(spr, cat.x, 93);
    if (!still && cat.state === "sleep" && !restless) { // drifting z's above her head
      const zt = (frameNo % 90) / 90, hx = cat.face > 0 ? cat.x + 24 : cat.x + 4;
      if (zt < 0.7) { x.globalAlpha = 1 - zt / 0.7; const zx = hx + Math.round(zt * 6), zy = 90 - Math.round(zt * 14); R(x, zx, zy, 3, 1, K.c); R(x, zx + 1, zy + 1, 1, 1, K.c); R(x, zx, zy + 2, 3, 1, K.c); x.globalAlpha = 1; }
    }
  }

  let views = {};
  function init(canvas) {
    ctx = canvas.getContext("2d");
    room = makeRoom(); frame = makeFrame(); teapot = makeTeapot(); radio = makeRadio();
    views = { day: [makeOutside(false), makeClouds(false)], night: [makeOutside(true), makeClouds(true)] };
    pourSpr = rotateNN(teapot, TILT, PIVOT[0], PIVOT[1], 48, 44); mouth = mouthOf(pourSpr);
    const both = (s) => [s, flip(s)];
    sleepCat = [both(makeCat(0, false)), both(makeCat(1, false))];
    awakeCat = [both(makeCat(0, false)), both(makeCat(0, true))];
    walkCat = [both(makeWalker(0)), both(makeWalker(1))];
    plants = [makePlant(0), makePlant(1), makePlant(2)];
    [glass, gx] = mk(WX1 - WX0 + 1, WY1 - WY0 + 1);
    [glow, lx] = mk(glass.width, glass.height);
    let m; [mask, m] = mk(glass.width, glass.height); // the glass shape, drawn once
    for (let Y = 0; Y < glass.height; Y++) for (let X = 0; X < glass.width; X++) if (inShape(X + WX0, Y + WY0, 0)) R(m, X, Y, 1, 1, "#000");
  }

  function setMouse(nx, ny) { mx = nx; my = ny; }
  const catAt = (px, py) => px >= cat.x + 2 && px < cat.x + 30 && py >= 95 && py < 111; // her body inside the 32x18 sprite
  function celebrate() {
    leaves = Array.from({ length: 40 }, () => ({ x: Math.random() * 320, y: -Math.random() * 120, v: 0.6 + Math.random() * 0.8, ph: Math.random() * 6, col: [K.l, K.s, K.T, K.n][Math.floor(Math.random() * 4)] }));
  }

  function draw(st, still) {
    frameNo++;
    const x = ctx, snd = st.sounds, night = st.night, windy = snd.wind && !still;
    [outside, clouds] = views[night ? "night" : "day"];
    x.drawImage(room, 0, 0);

    // Outside, masked to the window glass
    gx.globalCompositeOperation = "source-over";
    gx.clearRect(0, 0, glass.width, glass.height);
    const ox = still ? 0 : Math.round(mx * 4), oy = still ? 0 : Math.round(my * 2);
    gx.drawImage(outside, -10 + ox, -4 + oy);
    if (!still) cloudX = (cloudX + (windy ? 0.3 : 0.05)) % 200;
    gx.globalAlpha = 0.85; gx.drawImage(clouds, -Math.floor(cloudX) + Math.round(ox * 1.6), 4 + oy); gx.drawImage(clouds, 200 - Math.floor(cloudX) + Math.round(ox * 1.6), 4 + oy); gx.globalAlpha = 1;
    if (snd.wind) { // leaves tumbling past on the wind
      for (const g of gusts) {
        const X = Math.round(g.x - WX0), Y = Math.round(g.y - WY0 + Math.sin(g.ph) * 3);
        R(gx, X, Y, 2, 1, night ? "#5d7a4f" : K.l); R(gx, X + 1, Y - 1, 1, 1, night ? "#6f8a5a" : K.s);
        if (!still) { g.x -= g.v * 1.6; g.ph += 0.2; if (g.x < WX0 - 6) { g.x = WX1 + Math.random() * 60; g.y = WY0 + 10 + Math.random() * 80; } }
      }
    }
    if (snd.rain) {
      const slant = windy ? 1.8 : 0.6;
      gx.fillStyle = night ? "rgba(180,206,196,0.55)" : "rgba(236,244,232,0.75)";
      for (const d of drops) {
        gx.fillRect(Math.round(d.x - WX0), Math.round(d.y - WY0), 1, 3);
        if (!still) { d.y += d.v; d.x -= slant; if (d.y > WY1) { d.y = WY0 - Math.random() * 20; d.x = WX0 + Math.random() * 150; } }
      }
      gx.fillStyle = night ? "rgba(190,214,204,0.6)" : "rgba(240,248,238,0.8)";
      for (const b of beads) {
        gx.fillRect(Math.round(b.x - WX0), Math.round(b.y - WY0), 1, 2);
        if (!still && b.v) { b.y += b.v; if (b.y > WY1) { b.y = WY0 + 24; b.x = WX0 + 3 + Math.random() * 114; } }
      }
    }
    gx.globalCompositeOperation = "destination-in";
    gx.drawImage(mask, 0, 0);
    gx.globalCompositeOperation = "source-over";
    x.drawImage(glass, WX0, WY0);
    if (!night) { x.fillStyle = "rgba(220,238,214,0.05)"; x.fillRect(168, 118, 130, 18); } // daylight on the desk
    x.drawImage(frame, 0, 0);

    catStep(st, still);
    drawCat(x, st, still);

    // Books
    R(x, 186, 128, 30, 8, K.b); R(x, 186, 128, 30, 1, "#da7f72"); R(x, 190, 129, 1, 6, K.B); R(x, 211, 129, 1, 6, K.B);
    R(x, 189, 121, 25, 7, K.J); R(x, 189, 121, 25, 1, K.j); R(x, 194, 122, 14, 1, K.T);
    x.strokeStyle = K.k; x.lineWidth = 1;
    for (const [X, Y, Wd, H] of [[186, 128, 30, 8], [189, 121, 25, 7]]) x.strokeRect(X - 0.5, Y - 0.5, Wd + 1, H + 1);

    // Radio on the books: it plays the café and the soft static
    const playing = snd.cafe || snd.white;
    x.drawImage(radio, 189, 103);
    if (playing && !still) { // little sound waves pulsing out of the speaker
      const p = Math.floor(frameNo / 6) % 3;
      for (let i = 0; i <= p; i++) { const o = 3 + i * 3; R(x, 189 - o, 112 - i, 1, 3 + i * 2, K.n); }
    }

    // Candle body (the flame is drawn last so it glows through the evening dim)
    R(x, 159, 119, 6, 15, K.c); R(x, 159, 119, 1, 15, K.p); R(x, 164, 121, 1, 4, K.p); x.strokeRect(158.5, 118.5, 7, 16);
    R(x, 161, 116, 1, 3, K.k);
    E(x, 162, 135, 6, 1, K.T); R(x, 156, 134, 13, 1, K.k); R(x, 156, 136, 13, 1, K.k);

    // Plant, swaying harder when the wind is up
    x.drawImage(plants[still ? 0 : windy ? [0, 1, 2, 1][Math.floor(frameNo / 6) % 4] : Math.floor(frameNo / 22) % 2], 297, 109);

    // Teacup (glass, so the tea level shows) on its saucer
    const cx0 = 268, cy0 = 122, h = Math.round(st.teaFrac * 11), surf = cy0 + 12 - h;
    R(x, cx0 - 4, 135, 20, 2, K.j); R(x, cx0 - 5, 134, 22, 1, K.k); R(x, cx0 - 5, 137, 22, 1, K.k); R(x, cx0 - 5, 135, 1, 2, K.k); R(x, cx0 + 16, 135, 1, 2, K.k);
    x.fillStyle = "rgba(214,234,208,0.5)"; x.fillRect(cx0, cy0, 12, 12);
    if (h > 0) { R(x, cx0, surf, 12, h, K.t); R(x, cx0, surf, 12, 1, K.T); }
    R(x, cx0 + 2, cy0 + 2, 1, 7, "rgba(255,255,255,0.65)");
    R(x, cx0 - 1, cy0, 1, 12, K.k); R(x, cx0 + 12, cy0, 1, 12, K.k); R(x, cx0, cy0 + 12, 12, 1, K.k); R(x, cx0 - 1, cy0 - 1, 14, 1, K.n);
    R(x, cx0 + 13, cy0 + 3, 3, 1, K.k); R(x, cx0 + 15, cy0 + 4, 1, 4, K.k); R(x, cx0 + 13, cy0 + 8, 3, 1, K.k); R(x, cx0 + 13, cy0 + 4, 2, 4, K.j);

    // Teapot: rests on the desk, lifts and tilts to pour while you focus
    const pour = st.running && st.kind === "focus" && st.teaFrac < 1;
    const target = pour ? TILT : 0;
    tilt += still ? target - tilt : Math.sign(target - tilt) * Math.min(0.05, Math.abs(target - tilt));
    const k = tilt / TILT; // 0 resting … 1 pouring
    // At full tilt the mouth sits above the cup's right side, so the arcing stream lands in the middle.
    const restX = 238, restY = 121, pourX = 282 - (mouth[0] - 24), pourY = 104 - (mouth[1] - 22);
    const px = Math.round(restX + (pourX - restX) * k), py = Math.round(restY + (pourY - restY) * k);
    if (k > 0.999) x.drawImage(pourSpr, px - 24, py - 22);
    else if (Math.abs(tilt) > 0.01) x.drawImage(rotateNN(teapot, tilt, PIVOT[0], PIVOT[1], 48, 44), px - 24, py - 22);
    else x.drawImage(teapot, px - PIVOT[0], py - PIVOT[1]);

    // The pour: tea leaves the spout mouth and falls in a gentle arc, thinning as it speeds up
    const flowing = pour && k > 0.999;
    if (flowing) { pourT = still ? 99 : pourT + 1; tailT = -1; } else if (wasPouring) tailT = 0;
    wasPouring = flowing;
    if (flowing || tailT >= 0) {
      const x0 = pourX - 24 + mouth[0], y0 = pourY - 22 + mouth[1], fall = surf - 1 - y0;
      const head = flowing ? Math.min(fall, pourT * 4) : fall;   // the stream reaches down on the first frames
      const tail = flowing ? 0 : tailT * 5;                        // and the last of it falls away when the pot lifts
      const arc = (i) => x0 - Math.round(1.7 * Math.sqrt(i)); // leaves the spout sideways, then gravity bends it down
      R(x, x0, y0, 1, 1, K.t);                                     // tea filling the mouth joins pot and stream
      for (let i = Math.max(1, tail); i <= head; i++) {
        let X = arc(i);
        if (i > 6 && Math.sin(i * 0.8 - frameNo * 1.1) > 0.92) X -= 1;                  // ripples travelling down
        const shine = ((i - frameNo * 2) % 7 + 7) % 7 === 0;                              // glints sliding down the stream
        R(x, X, y0 + i, 1, 1, shine ? K.y : K.T);                                         // bright core
        if (i < fall * 0.65 || (i + frameNo) % 3 === 0) R(x, X + 1, y0 + i, 1, 1, K.t);  // body, thinning as it speeds up
      }
      if (head >= fall && !still) { // splash and ripples where it lands
        const lx = arc(fall);
        R(x, lx - 2, surf, 1, 1, frameNo % 2 ? K.T : K.y); R(x, lx + 2, surf, 1, 1, frameNo % 2 ? K.y : K.T);
        if (frameNo % 3 === 0) R(x, lx + (frameNo % 6 ? 1 : -1), surf - 1 - (frameNo % 2), 1, 1, K.T);
      }
      if (tailT >= 0 && ++tailT * 5 > fall) tailT = -1;
      if (!flowing && tailT < 0) pourT = 0;
    }

    // Steam on breaks, after the bell, or when the café is open
    if (st.kind === "break" || st.done || snd.cafe) {
      for (const [i, sx] of [[0, cx0 + 3], [1, cx0 + 7], [2, cx0 + 10]]) {
        for (let s = 0; s < 6; s++) {
          const t = ((frameNo * (still ? 0 : 0.35) + i * 9 + s * 3) % 18) / 18;
          const Y = cy0 - 2 - Math.round(t * 16), X = sx + Math.round(Math.sin(t * 6 + i) * 1.5) - (windy ? Math.round(t * 4) : 0);
          x.fillStyle = `rgba(242,234,208,${0.65 * (1 - t)})`; x.fillRect(X, Y, 1, 1);
        }
      }
    }

    // Evening: the room dims and only the candle, the lights and the radio lamp glow
    if (night) {
      x.fillStyle = "rgba(6,12,38,0.58)"; x.fillRect(0, 0, 320, 180); // a deep blue dusk over the room
      // Moonlight isn't dimmed by the room: add the moon and a soft glow back, kept inside the glass
      const mx0 = -10 + ox + MOON[0], my0 = -4 + oy + MOON[1];
      lx.globalCompositeOperation = "source-over"; lx.clearRect(0, 0, glow.width, glow.height);
      const gr = lx.createRadialGradient(mx0, my0, 6, mx0, my0, 22);
      gr.addColorStop(0, "rgba(170,195,235,0.22)"); gr.addColorStop(1, "rgba(170,195,235,0)");
      lx.fillStyle = gr; lx.fillRect(0, 0, glow.width, glow.height);
      E(lx, mx0, my0, 7, 7, "rgba(255,245,216,0.5)");
      lx.globalCompositeOperation = "destination-in"; lx.drawImage(mask, 0, 0);
      x.globalCompositeOperation = "lighter"; x.drawImage(glow, WX0, WY0); x.globalCompositeOperation = "source-over";
    }
    if (night) { // the candle is lit only in the evening; by day just the wick shows
      const fl = still ? 0 : (Math.random() < 0.3 ? 1 : 0);
      x.globalCompositeOperation = "lighter";
      for (const [r, a] of [[40, 0.03], [30, 0.04], [20, 0.06], [10, 0.09]]) E(x, 162, 114, r, r, `rgba(255,200,120,${a * (fl ? 0.8 : 1)})`);
      x.globalCompositeOperation = "source-over";
      R(x, 160 + fl, 110 + fl, 3, 5 - fl, K.y); R(x, 161, 112, 1, 3, "#fff6d8"); R(x, 160, 114, 3, 1, K.t);
    }
    R(x, 209, 111, 1, 1, playing ? K.l : K.W);                     // radio lamp

    // Fairy lights
    for (let X = 0; X < 320; X++) R(x, X, sag(X), 1, 1, night ? "#1f3022" : "#2c422e");
    const cols = [K.y, K.n, K.T, "#e8a49a"];
    bulbs.forEach((b, i) => {
      if (!still && Math.random() < 0.012) b.on = !b.on;
      const y = sag(b.x) + 1, col = cols[i % 4], on = b.on || still;
      R(x, b.x, y, 2, 2, on ? col : "#6f7d63");
      if (on) { x.fillStyle = `rgba(255,230,170,${night ? 0.2 : 0.1})`; x.fillRect(b.x - 1, y - 1, 4, 4); x.fillRect(b.x - 2, y, 6, 2); x.fillRect(b.x, y - 2, 2, 6); }
    });

    // Celebration: leaves drift down when a session completes
    if (leaves.length) {
      for (const lf of leaves) {
        lf.y += lf.v; lf.ph += 0.08;
        R(x, Math.round(lf.x + Math.sin(lf.ph) * 3), Math.round(lf.y), 2, 1, lf.col);
      }
      leaves = leaves.filter((lf) => lf.y < 182);
    }
  }

  return { init, draw, setMouse, celebrate, catAt };
})();

/* ---------- The pendulum wall clock ---------- */
const Clock = (() => {
  let ctx, caseImg, ring = [], face = [], swing = 0;
  const CX = 48, CY = 45;

  function init(canvas) {
    ctx = canvas.getContext("2d");
    const [c, x] = mk(96, 142);
    for (let y = 0; y < 11; y++) { const half = 10 + y * 3; R(x, 48 - half, y + 2, half * 2, 1, y < 2 ? K.O : K.w); }
    E(x, 48, 2, 3, 2, K.T);
    R(x, 12, 12, 72, 68, K.w); R(x, 12, 12, 72, 2, K.O); R(x, 14, 76, 68, 2, K.W);
    R(x, 22, 80, 52, 52, K.w); R(x, 22, 80, 2, 52, K.O);
    R(x, 28, 86, 40, 40, "#22322a");
    for (let y = 86; y < 126; y++) for (let X = 28; X < 68; X++) if ((X + y) % 4 === 0 && y > 110) R(x, X, y, 1, 1, "#2a3c31");
    for (let i = 0; i < 18; i++) R(x, 32 + i, 120 - i * 2, 1, 2, "rgba(255,255,255,0.06)");
    R(x, 16, 132, 64, 8, K.W); R(x, 16, 132, 64, 2, K.w);
    E(x, CX, CY, 33, 33, K.W); E(x, CX, CY, 28, 28, K.c); E(x, CX, CY + 2, 26, 26, "#ede4c6"); E(x, CX, CY - 1, 25, 25, K.c);
    for (let i = 0; i < 60; i++) {
      const a = (i * Math.PI) / 30, r = i % 5 ? 25 : 24, X = Math.round(CX + r * Math.sin(a)), Y = Math.round(CY - r * Math.cos(a));
      R(x, X, Y, i % 5 ? 1 : 2, i % 5 ? 1 : 2, i % 5 ? K.s : K.d);
    }
    R(x, CX - 1, CY - 25, 2, 4, K.d);
    outline(c);
    caseImg = c;
    for (let y = -22; y <= 22; y++) for (let X = -22; X <= 22; X++) { // dial pixels, with their angle from 12 o'clock
      if (Math.hypot(X, y) <= 22.4) face.push([CX + X, CY + y, ((Math.atan2(X, -y) / (2 * Math.PI)) + 1) % 1]);
    }
    for (let y = -32; y <= 32; y++) for (let X = -32; X <= 32; X++) { // progress ring pixels
      const d = Math.hypot(X, y);
      if (d >= 29.2 && d < 32.2) ring.push([CX + X, CY + y, ((Math.atan2(X, -y) / (2 * Math.PI)) + 1) % 1]);
    }
  }

  function draw(st, still) {
    const x = ctx;
    x.clearRect(0, 0, 96, 142);
    x.drawImage(caseImg, 0, 0);
    // Ring: each phase in its colour, lit up as time passes
    const done = st.total ? Math.min(st.e / st.total, 1) : 0;
    let acc = 0; const bounds = st.phases.map((p) => { const b = [acc / st.total, (acc + p.sec) / st.total, p.kind]; acc += p.sec; return b; });
    for (const [X, Y, f] of ring) {
      const ph = bounds.find((b) => f >= b[0] && f < b[1]) || bounds[bounds.length - 1];
      const lit = f < done, focus = ph[2] === "focus";
      R(x, X, Y, 1, 1, lit ? (focus ? K.l : K.T) : (focus ? "#3f5a40" : "#6b5236"));
    }
    // Countdown dial, like a kitchen timer: a wedge from 12 covers the minutes left in this part
    // and shrinks back toward 12 as time runs out, so the face always agrees with the digits.
    const shown = Math.ceil(st.left - 1e-6);                       // the same whole seconds the digits show
    const frac = Math.min(st.left / 3600, 1);                      // a 60-minute dial; longer parts show a full disc
    const wedge = st.kind === "break" ? "#efd3a0" : "#c3d9a6";
    if (frac > 0) for (const [X, Y, f] of face) if (f < frac) R(x, X, Y, 1, 1, wedge);
    const am = frac * Math.PI * 2;
    if (frac > 0 && frac < 1) L(x, CX, CY, CX + 21 * Math.sin(am), CY - 21 * Math.cos(am), K.k, 2); // the wedge's edge
    else L(x, CX, CY, CX, CY - 21, K.k, 2);
    // The red second hand ticks forward once a second and reaches 12 exactly when the minute digits roll over
    const sec = (60 - (shown % 60)) % 60, as = (sec / 60) * Math.PI * 2;
    L(x, CX - 5 * Math.sin(as), CY + 5 * Math.cos(as), CX + 22 * Math.sin(as), CY - 22 * Math.cos(as), K.b);
    E(x, CX, CY, 2, 2, K.k); R(x, CX, CY, 1, 1, K.T);
    // Pendulum: one swing per second, damping to rest when paused
    const A = st.running && !still ? 0.34 : 0;
    swing += (A - swing) * 0.08;
    const ang = swing * Math.cos(Math.PI * (st.e % 2));
    const bx = 48 + 30 * Math.sin(ang), by = 87 + 30 * Math.cos(ang);
    L(x, 48, 87, bx, by, K.t);
    E(x, Math.round(bx), Math.round(by), 5, 5, K.k); E(x, Math.round(bx), Math.round(by), 4, 4, K.T); R(x, Math.round(bx) - 2, Math.round(by) - 2, 2, 2, K.y);
    R(x, 47, 86, 3, 2, K.T);
  }
  return { init, draw };
})();

/* ---------- Portrait for the greeting ---------- */
function drawPortrait(canvas) {
  const x = canvas.getContext("2d");
  R(x, 0, 0, canvas.width, canvas.height, K.d);
  for (let y = 0; y < canvas.height; y++) for (let X = (y % 2); X < canvas.width; X += 2) if (y > 20) R(x, X, y, 1, 1, "#33493a");
  x.drawImage(makeCat(0, true), 4, 6);
}
