/* Orbit: one shape that keeps becoming the next, for a music app.
   A record → Saturn's rings → a waveform → a play button → the logo. */
(function () {
  const { add, seg, E, rng, cmix, mix, clamp, FONTS, circle, rise, rrect, shadow } = Story;

  const BG = '#ff7a59', INK = '#1f1a24', CREAM = '#fff1e0', BUTTER = '#ffd36b';
  const C = { x: 960, y: 540 };
  const BAR_N = 44, BAR_X0 = 420, BAR_X1 = 1500;
  let bars = [];
  function setup() {
    const r = rng(9);
    bars = Array.from({ length: BAR_N }, (_, i) => ({ a: 0.35 + r() * 0.65, ph: r() * 6.28, f: 2 + r() * 3, env: Math.sin(Math.PI * (i + 0.5) / BAR_N) }));
  }

  /** text set around a circle */
  function ringText(g, str, x, y, r, ang, font, col) {
    g.save(); g.translate(x, y); g.rotate(ang); g.font = font; g.fillStyle = col; g.textAlign = 'center'; g.textBaseline = 'middle';
    const chars = [...str], step = (Math.PI * 2) / chars.length;
    chars.forEach((c, i) => { g.save(); g.rotate(i * step); g.translate(0, -r); g.fillText(c, 0, 0); g.restore(); });
    g.restore();
  }

  function record(g, t, R, spin, a) {
    if (R <= 1 || a <= 0) return;
    g.save(); g.globalAlpha = a;
    circle(g, C.x, C.y, R, INK);
    // grooves and a slow sheen
    g.lineWidth = 1.5; g.strokeStyle = 'rgba(255,255,255,.07)';
    for (let r = R * 0.4; r < R * 0.97; r += 9) { g.beginPath(); g.arc(C.x, C.y, r, 0, Math.PI * 2); g.stroke(); }
    const sheen = g.createConicGradient(spin * 0.15 + 0.6, C.x, C.y);
    [[0, 0], [0.08, 0.13], [0.16, 0], [0.5, 0], [0.58, 0.1], [0.66, 0], [1, 0]].forEach(([o, v]) => sheen.addColorStop(o, `rgba(255,255,255,${v})`));
    g.fillStyle = sheen; g.beginPath(); g.arc(C.x, C.y, R * 0.97, 0, Math.PI * 2); g.arc(C.x, C.y, R * 0.36, 0, Math.PI * 2, true); g.fill();
    // label
    circle(g, C.x, C.y, R * 0.34, BUTTER);
    ringText(g, 'ORBIT · SIDE A · ORBIT · SIDE A · ', C.x, C.y, R * 0.25, spin, FONTS.mono(Math.max(1, R * 0.05)), INK);
    circle(g, C.x, C.y, R * 0.03, BG);
    g.restore();
  }

  function tonearm(g, t) {
    if (t < 0.85) return;
    const inK = E.back(seg(t, 0.95, 1.55), 1.3), outK = E.in(seg(t, 2.25, 2.7));
    if (outK >= 1) return;
    const px = 1390, py = 215;
    const rest = 1.75, play = 2.28;                     // angles of the arm (radians, from the pivot)
    const ang = mix(rest, play, inK) - outK * 0.9;
    g.save(); g.globalAlpha = Math.min(seg(t, 0.85, 1.1), 1 - outK);
    shadow(g, px + 10, py + 16, 60, 24, 0.12);
    const L = 330, hx = px + Math.cos(ang) * L, hy = py + Math.sin(ang) * L;
    g.lineWidth = 14; g.strokeStyle = CREAM; g.beginPath(); g.moveTo(px, py); g.lineTo(hx, hy); g.stroke();
    g.save(); g.translate(hx, hy); g.rotate(ang + 0.5); rrect(g, -18, -12, 52, 26, 7); g.fillStyle = CREAM; g.fill(); g.restore();
    circle(g, px, py, 34, CREAM); circle(g, px, py, 14, INK);
    g.restore();
  }

  /** Saturn: rings at tilt `k` (1 = flat disc, 0 = a line), drawn in two halves around the planet */
  function saturn(g, t, ringR, k, rot, planetR, ringA, dash) {
    const band = (half) => {
      g.save(); g.translate(C.x, C.y); g.rotate(rot);
      g.beginPath(); g.rect(-2000, half < 0 ? -2000 : 0, 4000, 2000); g.clip();
      g.scale(1, Math.max(0.002, k));
      [[1.0, 18, CREAM], [0.86, 10, BUTTER], [0.74, 6, CREAM]].forEach(([f, w, c], i) => {
        g.beginPath(); g.ellipse(0, 0, ringR * f, ringR * f, 0, 0, Math.PI * 2);
        g.lineWidth = w / Math.max(0.15, k); g.strokeStyle = c; g.globalAlpha = ringA;
        if (dash && i === 2) { g.setLineDash([30, 22]); g.lineDashOffset = -t * 120; } else g.setLineDash([]);
        g.stroke();
      });
      g.restore();
    };
    band(-1);
    if (planetR > 0.5) {
      circle(g, C.x, C.y, planetR, BUTTER);
      g.save(); g.beginPath(); g.arc(C.x, C.y, planetR, 0, Math.PI * 2); g.clip();
      circle(g, C.x + planetR * 0.35, C.y + planetR * 0.3, planetR * 0.95, 'rgba(255,122,89,.28)');
      g.lineWidth = planetR * 0.12; g.strokeStyle = 'rgba(255,255,255,.35)';
      g.beginPath(); g.ellipse(C.x, C.y - planetR * 0.25, planetR * 1.2, planetR * 0.18, -0.25, 0, Math.PI * 2); g.stroke();
      g.restore();
    }
    band(1);
  }

  function play(g, x, y, s, rot) {
    if (s <= 0.01) return;
    g.save(); g.translate(x, y); g.rotate(rot); g.scale(s, s);
    g.beginPath(); g.moveTo(-26, -38); g.lineTo(44, 0); g.lineTo(-26, 38); g.closePath();
    g.lineJoin = 'round'; g.lineWidth = 16; g.strokeStyle = BG; g.fillStyle = BG; g.fill(); g.stroke();
    g.restore();
  }

  add({
    id: 'orbit', title: 'Orbit', dur: 12, bg: BG, accent: BUTTER, poster: 3.4,
    desc: 'One shape keeps becoming the next: a spinning record tilts into Saturn, its rings flatten into a waveform, the waveform folds into a play button, and the button becomes the logo of a music app.',
    tech: 'Shape morphs · conic sheen · split-depth rings · beat-locked waveform · 12 s spot',
    sound: { bpm: 120, root: 57, scale: 'dorian', style: 'pulse', hits: [
      [0.3, 'pop', 0.7, 1], [1.5, 'tick', 0.8], [1.55, 'thock', 0.5, 2], [2.5, 'whoosh', 0.7, 0], [3.0, 'chime', 0.7, 2],
      [4.5, 'whoosh', 0.6, 1], [5.0, 'tick', 0.6], [6.6, 'whoosh', 0.6, 0], [7.35, 'pop', 0.8, 2], [7.95, 'thock', 0.9, 0],
      [8.5, 'whoosh', 0.6, 1], [9.0, 'chime', 0.9, 3], [11.15, 'whoosh', 0.5, 1]] },
    setup,
    draw(g, t) {
      const beat = (x) => Math.pow(1 - ((x * 2) % 1), 3);   // 0..1 kick on every beat at 120 bpm
      const spin = t * 2.4;

      /* act 1 — the record (0 → 2.5) */
      const R = 300 * E.spring(t - 0.25, 11, 6);
      const tilt = E.io5(seg(t, 2.5, 3.4));               // record → rings
      if (t < 3.5) {
        g.save(); g.translate(C.x, C.y); g.rotate(-0.28 * tilt); g.scale(1, mix(1, 0.3, tilt)); g.translate(-C.x, -C.y);
        record(g, t, R, spin, 1 - E.in(seg(t, 2.7, 3.3)));
        g.restore();
        if (t < 0.6) circle(g, C.x, C.y, 14 * E.spring(t, 18, 7) * (1 - seg(t, 0.25, 0.4)), INK);
      }
      tonearm(g, t);

      /* act 2 — Saturn (2.5 → 4.6), act 3 — the rings become a line, then a waveform (4.6 → 6.6) */
      const flat = E.io5(seg(t, 4.5, 5.2));
      const ringIn = seg(t, 2.6, 3.2), ringOut = seg(t, 5.0, 5.3);
      const planetR = 125 * E.spring(t - 2.75, 12, 6) * (1 - E.io(seg(t, 4.55, 5.1)));
      if (ringIn > 0 && ringOut < 1) {
        saturn(g, t, mix(R * 0.95, 330, flat), mix(0.3, 0, flat), -0.28 * (1 - flat), planetR, E.out(ringIn) * (1 - ringOut), true);
      } else if (planetR > 0.5 && t < 5.2) circle(g, C.x, C.y, planetR, BUTTER);
      // the waveform
      const grow = E.out(seg(t, 5.05, 5.6)), fold = E.io5(seg(t, 6.55, 7.25));
      const head = E.io(seg(t, 5.2, 6.6));               // the playhead sweeps left to right
      if (grow > 0 && fold < 1) {
        const w = (BAR_X1 - BAR_X0) / BAR_N;
        bars.forEach((b, i) => {
          const x0 = BAR_X0 + (i + 0.5) * w;
          const amp = 36 + 300 * b.a * b.env * (0.45 + 0.55 * beat(t + i * 0.004)) * (0.8 + 0.2 * Math.sin(t * b.f + b.ph));
          // folding: bars gather into a circle of radius 150
          const ang = (i / BAR_N) * Math.PI * 2 - Math.PI / 2;
          const x = mix(x0, C.x + Math.cos(ang) * 150, fold), y = mix(C.y, C.y + Math.sin(ang) * 150, fold);
          const h = mix(amp * grow, 34, fold), played = x0 < mix(BAR_X0, BAR_X1, head);
          g.save(); g.translate(x, y); g.rotate(fold * (ang + Math.PI / 2));
          rrect(g, -w * 0.3, -h / 2, w * 0.6, h, w * 0.3); g.fillStyle = played ? CREAM : 'rgba(31,26,36,.55)'; g.fill();
          g.restore();
        });
        // the line the rings became, and the playhead (the shrunken planet) riding it
        const line = 1 - grow;
        if (line > 0) { g.fillStyle = CREAM; rrect(g, mix(C.x - 330, BAR_X0, E.io(seg(t, 4.9, 5.3))), C.y - 4, mix(660, BAR_X1 - BAR_X0, E.io(seg(t, 4.9, 5.3))), 8, 4); g.globalAlpha = line; g.fill(); g.globalAlpha = 1; }
        if (fold < 0.3) circle(g, mix(BAR_X0, BAR_X1, head), C.y, 22 * E.spring(t - 5.0, 14, 6) * (1 - fold / 0.3), BUTTER);
      }

      /* act 4 — a play button (7.0 → 8.5), act 5 — the logo */
      const btn = E.spring(t - 7.05, 12, 6);
      const press = t > 7.9 ? Math.exp(-6 * (t - 7.9)) * Math.sin((t - 7.9) * 18) * 0.12 : 0;
      const toLogo = E.io5(seg(t, 8.4, 9.2));
      const gone = E.in(seg(t, 11.2, 11.65));
      if (btn > 0 && gone < 1) {
        const bx = mix(C.x, 760, toLogo), br = mix(160, 112, toLogo) * btn * (1 - press) * (1 - gone);
        // ripples from the press
        [0, 0.18].forEach((d) => { const rk = seg(t, 7.9 + d, 8.8 + d); if (rk > 0 && rk < 1) { g.beginPath(); g.arc(bx, C.y, br + E.out(rk) * 260, 0, Math.PI * 2); g.lineWidth = 6 * (1 - rk); g.strokeStyle = CREAM; g.globalAlpha = 1 - rk; g.stroke(); g.globalAlpha = 1; } });
        shadow(g, bx, C.y + br + 22, br * 0.9, 20, 0.14 * btn);
        circle(g, bx, C.y, br, CREAM);
        play(g, bx + 6 * (1 - toLogo), C.y, E.spring(t - 7.3, 16, 6) * (1 - E.in(seg(t, 8.4, 8.8))) * (br / 160), 0);
        // the logo: a little planet with its ring drawn on
        const lp = E.spring(t - 8.75, 13, 6);
        if (lp > 0) {
          circle(g, bx, C.y, 44 * lp * (1 - gone), BG);
          const rk = E.io(seg(t, 8.9, 9.5));
          g.save(); g.translate(bx, C.y); g.rotate(-0.4); g.scale(1, 0.32);
          g.beginPath(); g.ellipse(0, 0, 82, 82, 0, Math.PI * 0.05, Math.PI * 0.05 + Math.PI * 1.9 * rk); g.lineWidth = 12 / 0.32 * 0.6; g.strokeStyle = BG; g.stroke();
          g.restore();
        }
      }

      /* captions */
      const cap = (str, a, b, x = 590, y = 560, align = 'right') => rise(g, str, x, y, { cap: true, font: FONTS.serif(92, 300), color: INK, k: seg(t, a, a + 0.7), out: seg(t, b, b + 0.4), align, stagger: 0.045 });
      cap('Press play.', 0.7, 2.25);
      cap('Drift off.', 2.9, 4.35);
      cap('Feel every beat.', 5.0, 6.45, 960, 300, 'center');
      rise(g, 'Orbit', 920, 585, { cap: true, font: FONTS.display(150, 800), color: INK, k: seg(t, 9.0, 9.7), out: seg(t, 11.05, 11.5), stagger: 0.08, track: -0.03 });
      rise(g, 'Music that comes back around.', 926, 650, { cap: true, font: FONTS.serif(40, 300), color: INK, k: seg(t, 9.25, 9.95), out: seg(t, 11.05, 11.5), stagger: 0.012 });
    }
  });
})();
