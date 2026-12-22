/* ==================================================================
   studio/story.js: the 2D engine behind the "Stories" films.

   The loop films (gl.js) are single sculptures on a studio floor.
   Stories are short multi-scene films: three or four acts joined by
   transitions, kinetic type, and an end card. They are drawn with
   Canvas 2D on a fixed 1920×1080 stage, so they render fast and the
   type stays razor sharp.

   House rules, so every story sits on the website the same way:
     · the edges of the frame are always the film's paper colour (bg),
       because the site paints the page in it and melts the frame away;
     · the scene lives near the middle, type sits within ~60% of the width;
     · every story starts and ends on bare paper, so it loops cleanly.

   Captions and end-card type are drawn with rise(…, { cap: true }). The studio also renders a
   "clean plate" of every story without them (Story.clean = true), for places where the website
   sets its own type over the film: the hero reel and the Featured rooms.

   A story:
     Story.add({
       id, title, dur, bg, accent, desc, tech, poster, sound,
       setup() { ... },            // optional, runs once (build geometry)
       draw(g, t) { ... },         // g = 2D context on a 1920×1080 stage
       overlay(g, t) { ... },      // optional: drawn last, never motion-blurred (type, counters)
       blur: { n, shutter },       // optional: motion blur, n exposures across `shutter` frames
       stop: { fps, jitter },      // optional: stop motion (holds poses, nudges each one by hand)
       paper: 0.6,                 // optional: paper fibres multiplied over the picture
       reel: true,                 // optional: also render a 1080×1920 vertical cut; draw(g, t, stage)
                                   // then gets stage = { W: 1080, H: 1920, vertical: true } and must lay out for it
       post(g, t, stage) { ... }   // optional: after the overlay, on the finished frame (Story.fx glitches)
     });

   Story.fx works on the finished pixels, for edit-style films: rgb(g, shift, rect) splits the
   colour channels, slices(g, seed, amount, rect) tears the picture into shifted bands. Both stay
   inside rect (stage units), so the paper colour at the edges of the frame is never touched.
================================================================== */
window.Story = (function () {
  'use strict';
  const W = 1920, H = 1080;

  /* ---------- maths ---------- */
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const mix = (a, b, k) => a + (b - a) * k;
  /** progress of t through [a, b], clamped to 0..1 */
  const seg = (t, a, b) => clamp((t - a) / (b - a));
  const E = {
    io: (x) => { x = clamp(x); return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; },
    io5: (x) => { x = clamp(x); return x < 0.5 ? 16 * Math.pow(x, 5) : 1 - Math.pow(-2 * x + 2, 5) / 2; },
    out: (x) => 1 - Math.pow(1 - clamp(x), 3),
    out5: (x) => 1 - Math.pow(1 - clamp(x), 5),
    in: (x) => Math.pow(clamp(x), 3),
    back: (x, s = 1.70158) => { x = clamp(x) - 1; return 1 + (s + 1) * x * x * x + s * x * x; },
    /** damped spring from 0 to 1; x in seconds since release */
    spring: (x, k = 16, d = 7) => (x <= 0 ? 0 : 1 - Math.exp(-d * x) * Math.cos(k * x)),
    /** 0 → 1 → 0 bump */
    bump: (x) => Math.sin(Math.PI * clamp(x))
  };
  /** deterministic random numbers (mulberry32) */
  function rng(seed) {
    let a = seed >>> 0;
    return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  const hex = (h) => { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
  /** mix two hex colours, returns an rgb() string */
  function cmix(a, b, k) {
    const p = hex(a), q = hex(b); k = clamp(k);
    return `rgb(${Math.round(mix(p[0], q[0], k))},${Math.round(mix(p[1], q[1], k))},${Math.round(mix(p[2], q[2], k))})`;
  }
  /** pick along a list of colours, k in 0..1 */
  function ramp(list, k) {
    k = clamp(k) * (list.length - 1);
    const i = Math.min(list.length - 2, Math.floor(k));
    return cmix(list[i], list[i + 1], k - i);
  }

  /* ---------- drawing helpers ---------- */
  const FONTS = {
    display: (px, w = 800) => `${w} ${px}px Unbounded`,
    sans: (px, w = 700) => `${w} ${px}px Manrope`,
    serif: (px, w = 400) => `italic ${w} ${px}px Fraunces`,
    serifUp: (px, w = 500) => `${w} ${px}px Fraunces`,
    mono: (px, w = 500) => `${w} ${px}px "IBM Plex Mono"`,
    hand: (px, w = 500) => `${w} ${px}px Caveat`
  };
  function circle(g, x, y, r, fill) { if (r <= 0) return; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fillStyle = fill; g.fill(); }
  function rrect(g, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
  }
  /** a soft contact shadow (an ellipse with a blurred edge) */
  function shadow(g, x, y, rx, ry, a = 0.18, col = '0,0,0') {
    if (rx <= 0 || a <= 0) return;
    const gr = g.createRadialGradient(x, y, 0, x, y, rx);
    gr.addColorStop(0, `rgba(${col},${a})`); gr.addColorStop(0.6, `rgba(${col},${a * 0.45})`); gr.addColorStop(1, `rgba(${col},0)`);
    g.save(); g.translate(x, y); g.scale(1, ry / rx); g.translate(-x, -y);
    g.fillStyle = gr; g.beginPath(); g.arc(x, y, rx, 0, Math.PI * 2); g.fill(); g.restore();
  }

  /**
   * Kinetic type: each letter rises out of a mask line with a little overshoot, staggered.
   * k runs 0 → 1 to bring the word in; out runs 0 → 1 to send it up and away.
   */
  function rise(g, str, x, y, { font, color, k = 1, out = 0, stagger = 0.06, align = 'left', track = 0, lineH = 1.25, cap = false }) {
    if (k <= 0 || out >= 1 || (cap && api.clean)) return;
    g.save();
    g.font = font; g.fillStyle = color; g.textBaseline = 'alphabetic';
    const size = parseFloat(/(\d+(\.\d+)?)px/.exec(font)[1]);
    const chars = [...str];
    const widths = chars.map((c) => g.measureText(c).width + track * size);
    const total = widths.reduce((a, b) => a + b, 0) - track * size;
    let cx = align === 'center' ? x - total / 2 : align === 'right' ? x - total : x;
    g.beginPath(); g.rect(cx - size, y - size * lineH, total + size * 2, size * (lineH + 0.38)); g.clip();
    const n = chars.length, span = 1 + stagger * (n - 1);
    chars.forEach((c, i) => {
      const a = clamp(k * span - i * stagger), b = clamp(out * span - i * stagger);
      const dy = (1 - E.back(a, 1.2)) * size * 1.1 - E.in(b) * size * 1.2;
      g.fillText(c, cx, y + dy);
      cx += widths[i];
    });
    g.restore();
  }
  /** plain text with alpha */
  function text(g, str, x, y, font, color, align = 'left', alpha = 1, track = 0) {
    if (alpha <= 0) return;
    g.save(); g.globalAlpha = alpha; g.font = font; g.fillStyle = color; g.textAlign = align; g.textBaseline = 'alphabetic';
    if (track) g.letterSpacing = track + 'px';
    g.fillText(str, x, y); g.restore();
  }

  /* ---------- paper grain (fixed noise tile, shifted every frame) ---------- */
  let grain = null;
  function grainTile() {
    if (grain) return grain;
    const c = document.createElement('canvas'); c.width = c.height = 256;
    const x = c.getContext('2d'), img = x.createImageData(256, 256), r = rng(7);
    for (let i = 0; i < 256 * 256; i++) { const v = 128 + (r() + r() - 1) * 90; img.data[i * 4] = img.data[i * 4 + 1] = img.data[i * 4 + 2] = v; img.data[i * 4 + 3] = 255; }
    x.putImageData(img, 0, 0);
    return (grain = c);
  }

  /* ---------- paper: fibres and a soft mottle, multiplied over the picture ---------- */
  let paper = null;
  function paperTile() {
    if (paper) return paper;
    const S = 512, c = document.createElement('canvas'); c.width = c.height = S;
    const x = c.getContext('2d'), r = rng(31);
    x.fillStyle = '#fff'; x.fillRect(0, 0, S, S);
    // mottle
    for (let i = 0; i < 260; i++) { const gr = x.createRadialGradient(0, 0, 0, 0, 0, 1); const v = 236 + r() * 19; gr.addColorStop(0, `rgba(${v},${v - 3},${v - 8},.5)`); gr.addColorStop(1, 'rgba(255,255,255,0)'); x.save(); x.translate(r() * S, r() * S); x.scale(20 + r() * 60, 20 + r() * 60); x.fillStyle = gr; x.beginPath(); x.arc(0, 0, 1, 0, 6.29); x.fill(); x.restore(); }
    // fibres
    x.lineCap = 'round';
    for (let i = 0; i < 900; i++) {
      const px = r() * S, py = r() * S, a = r() * 6.28, l = 4 + r() * 18;
      x.strokeStyle = `rgba(150,130,110,${(0.05 + r() * 0.12).toFixed(3)})`; x.lineWidth = 0.6 + r() * 0.8;
      x.beginPath(); x.moveTo(px, py); x.quadraticCurveTo(px + Math.cos(a + 1) * l * 0.5, py + Math.sin(a + 1) * l * 0.5, px + Math.cos(a) * l, py + Math.sin(a) * l); x.stroke();
    }
    return (paper = c);
  }
  function paperOver(g, st, amount) {
    g.save(); g.setTransform(g.getTransform());
    g.globalCompositeOperation = 'multiply'; g.globalAlpha = typeof amount === 'number' ? amount : 0.6;
    g.fillStyle = g.createPattern(paperTile(), "repeat"); g.fillRect(-40, -40, st.W + 80, st.H + 80);
    g.restore();
  }

  /* ---------- registration and rendering ---------- */
  function add(f) {
    Studio.add(Object.assign({ cat: 'Stories', kind: '2d', accent: '#ff6a4d', dur: 12 }, f));
  }
  class Renderer {
    constructor(canvas) { this.cv = canvas; this.g = canvas.getContext('2d', { alpha: false }); }
    resize(w, h) { this.cv.width = w; this.cv.height = h; }
    /** one clean exposure of the film at time t into context g */
    expose(g, film, t, st = api.stage) {
      const cv = g.canvas;
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
      g.fillStyle = film.bg; g.fillRect(0, 0, cv.width, cv.height);
      g.setTransform(cv.width / st.W, 0, 0, cv.height / st.H, 0, 0);
      g.lineCap = 'round'; g.lineJoin = 'round';
      t = ((t % film.dur) + film.dur) % film.dur;
      if (film.stop) {
        // stop motion: the picture holds for a few frames at a time and each pose sits slightly off,
        // as if the pieces were moved by hand and the camera nudged
        const fps = film.stop.fps || 12, k = Math.floor(t * fps), r = rng(k * 7919 + 13);
        t = k / fps;
        const j = film.stop.jitter == null ? 2 : film.stop.jitter;
        g.translate(st.W / 2, st.H / 2); g.rotate((r() - 0.5) * 0.0025 * j); g.translate(-st.W / 2 + (r() - 0.5) * j, -st.H / 2 + (r() - 0.5) * j);
      }
      g.save(); film.draw(g, t, st); g.restore();
      if (film.paper) paperOver(g, st, film.paper);
    }
    render(film, t, clean = false, vertical = false) {
      const g = this.g, cv = this.cv;
      api.clean = clean;
      api.stage = vertical ? { W: 1080, H: 1920, vertical: true } : { W, H, vertical: false };
      if (!film._ready) { if (film.setup) film.setup(); film._ready = true; }
      t = ((t % film.dur) + film.dur) % film.dur;
      if (film.blur) {
        // motion blur: average several exposures across the shutter (blur.shutter is in frames at 60 fps)
        const { n = 5, shutter = 0.5 } = film.blur;
        if (!this.off || this.off.width !== cv.width || this.off.height !== cv.height) {
          this.off = document.createElement('canvas'); this.off.width = cv.width; this.off.height = cv.height;
          this.og = this.off.getContext('2d', { alpha: false });
        }
        for (let k = 0; k < n; k++) {
          this.expose(this.og, film, t + ((k + 0.5) / n - 0.5) * (shutter / 60));
          g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-over';
          g.globalAlpha = 1 / (k + 1); g.drawImage(this.off, 0, 0);
        }
        g.globalAlpha = 1;
      } else this.expose(g, film, t);
      // type and counters go on top, sharp, outside the motion blur
      if (film.overlay) {
        g.setTransform(cv.width / api.stage.W, 0, 0, cv.height / api.stage.H, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
        g.save(); film.overlay(g, t, api.stage); g.restore();
      }
      if (film.post) {
        g.setTransform(cv.width / api.stage.W, 0, 0, cv.height / api.stage.H, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
        g.save(); film.post(g, t, api.stage); g.restore();
      }
      // grain: a fixed tile, offset every frame, mixed in very lightly
      g.setTransform(1, 0, 0, 1, 0, 0);
      const tile = grainTile(), f = Math.round(t * 60);
      g.globalAlpha = 0.045; g.globalCompositeOperation = 'overlay';
      g.fillStyle = g.createPattern(tile, 'repeat');
      g.save(); g.translate(-((f * 97) % 256), -((f * 61) % 256)); g.fillRect(0, 0, cv.width + 256, cv.height + 256); g.restore();
      g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
    }
  }

  /* ---------- fx: glitches on the finished frame ---------- */
  let fxA = null, fxB = null;
  function fxCanvas(w, h) {
    if (!fxA) { fxA = document.createElement('canvas'); fxB = document.createElement('canvas'); }
    for (const c of [fxA, fxB]) if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
    return [fxA.getContext('2d'), fxB.getContext('2d')];
  }
  /** rect (stage units) → device pixels */
  function devRect(g, rect) {
    const k = g.canvas.width / api.stage.W;
    const [x, y, w, h] = rect || [0, 0, api.stage.W, api.stage.H];
    const X = Math.max(0, Math.round(x * k)), Y = Math.max(0, Math.round(y * k));
    return [X, Y, Math.max(1, Math.min(g.canvas.width, Math.round((x + w) * k)) - X), Math.max(1, Math.min(g.canvas.height, Math.round((y + h) * k)) - Y), k];
  }
  const fx = {
    /** chromatic split: red shifted by -d, blue by +d (stage px; [dx, dy] for a direction) */
    rgb(g, d, rect) {
      const [x, y, w, h, k] = devRect(g, rect);
      const [dx, dy] = Array.isArray(d) ? d : [d, 0];
      if (Math.abs(dx) + Math.abs(dy) < 0.3) return;
      const [a, b] = fxCanvas(w, h);
      a.setTransform(1, 0, 0, 1, 0, 0); a.globalCompositeOperation = 'copy'; a.drawImage(g.canvas, x, y, w, h, 0, 0, w, h);
      g.save(); g.setTransform(1, 0, 0, 1, 0, 0);
      g.globalCompositeOperation = 'source-over'; g.fillStyle = '#000'; g.fillRect(x, y, w, h);
      g.globalCompositeOperation = 'lighter';
      [[-1, '#ff0000'], [0, '#00ff00'], [1, '#0000ff']].forEach(([s, col]) => {
        b.globalCompositeOperation = 'copy'; b.drawImage(fxA, 0, 0);
        b.globalCompositeOperation = 'source-over'; b.drawImage(fxA, Math.round(s * dx * k), Math.round(s * dy * k));
        b.globalCompositeOperation = 'multiply'; b.fillStyle = col; b.fillRect(0, 0, w, h);
        g.drawImage(fxB, x, y);
      });
      g.restore();
    },
    /** tear the picture into horizontal bands, each shifted sideways */
    slices(g, seed, amount, rect, bands = 9) {
      if (amount <= 0.001) return;
      const [x, y, w, h, k] = devRect(g, rect);
      const [a] = fxCanvas(w, h);
      a.setTransform(1, 0, 0, 1, 0, 0); a.globalCompositeOperation = 'copy'; a.drawImage(g.canvas, x, y, w, h, 0, 0, w, h);
      const r = rng(seed);
      g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.beginPath(); g.rect(x, y, w, h); g.clip();
      for (let i = 0; i < bands; i++) {
        const by = Math.floor(r() * h), bh = Math.max(2, Math.floor((0.01 + r() * 0.09) * h)), sh = Math.round((r() - 0.5) * 2 * amount * 160 * k);
        g.drawImage(fxA, 0, by, w, bh, sh, y + by, w, bh);
        if (r() < 0.35) { g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.25 * amount; g.fillStyle = r() < 0.5 ? '#ff2a6d' : '#05d9e8'; g.fillRect(x, y + by, w, bh); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
        if (sh) g.drawImage(fxA, sh > 0 ? w - sh : 0, by, Math.abs(sh), bh, sh > 0 ? x : x + w + sh, y + by, Math.abs(sh), bh);
      }
      g.restore();
    }
  };
  /** a beat grid: hits at t0 + i*period decaying with rate; returns 0..1 (1 right on the beat) */
  function pulse(t, period, decay = 8, t0 = 0) { const x = (((t - t0) % period) + period) % period; return Math.exp(-x * decay); }
  /** handheld-ish shake, deterministic: returns [dx, dy, rot] scaled by amp */
  function shake(t, amp, speed = 26) {
    const n = (s) => Math.sin(t * speed * s + s * 3.1) * 0.6 + Math.sin(t * speed * s * 2.3 + s) * 0.4;
    return [n(1.0) * amp, n(1.37) * amp, n(0.71) * amp * 0.0012];
  }

  const api = { W, H, add, fx, pulse, shake, Renderer, clamp, mix, seg, E, rng, hex, cmix, ramp, FONTS, circle, rrect, shadow, rise, text, clean: false, stage: { W, H, vertical: false }, pending: [] };   // pending: promises the renderer waits for (images)
  return api;
})();
