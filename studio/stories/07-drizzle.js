/* Drizzle: rain → ripples → the sun → a rainbow, and back to rain.
   The last raindrop's ripples lift off the puddle and become the sun's rings; at the end the rainbow
   winds back, the clouds gather again and the first drop of the next shower falls. */
(function () {
  const { add, seg, E, rng, cmix, mix, clamp, FONTS, circle, rise, rrect, shadow } = Story;

  const BG = '#dfe8f2', INK = '#1f2a3d', DIM = '#5d6b82';
  const CLOUD = { x: 960, y: 300 }, PUD = { x: 960, y: 830 }, SUN = { x: 960, y: 470 };
  const BIG = { t0: 3.55, hit: 4.15 };
  const BANDS = ['#ff8a7a', '#ffc94a', '#7fd3a8', '#7fb6ff'];

  let drops = [];
  function setup() {
    const r = rng(12);
    drops = Array.from({ length: 80 }, (_, i) => ({ t: 0.95 + (i / 80) * 2.35 + r() * 0.06, x: (r() - 0.5) * 460, len: 26 + r() * 16 }));
  }

  function cloud(g, x, y, s, col, shade, squash = 0) {
    if (s <= 0.01) return;
    g.save(); g.translate(x, y); g.scale(s * (1 + squash * 0.12), s * (1 - squash * 0.16));
    g.beginPath(); g.arc(-110, 20, 70, 0, Math.PI * 2); g.arc(-20, -30, 100, 0, Math.PI * 2); g.arc(95, 5, 82, 0, Math.PI * 2); g.rect(-110, 20, 205, 70);
    g.fillStyle = shade; g.fill();
    g.translate(0, -12);
    g.beginPath(); g.arc(-110, 20, 66, 0, Math.PI * 2); g.arc(-20, -30, 96, 0, Math.PI * 2); g.arc(95, 5, 78, 0, Math.PI * 2); g.rect(-110, 20, 205, 62);
    g.fillStyle = col; g.fill();
    g.restore();
  }
  function ripple(g, x, y, k, rmax, a, col = '255,255,255') {
    if (k <= 0 || k >= 1) return;
    g.beginPath(); g.ellipse(x, y, rmax * E.out(k), rmax * E.out(k) * 0.24, 0, 0, Math.PI * 2);
    g.lineWidth = 4 * (1 - k) + 1; g.strokeStyle = `rgba(${col},${(a * (1 - k)).toFixed(3)})`; g.stroke();
  }

  function scene(g, t) {
    // the puddle collects the rain, then drains into the sun
    const pud = E.out(seg(t, 1.2, 3.4)) * (1 - E.in(seg(t, 4.3, 5.0)));
    if (pud > 0) {
      g.beginPath(); g.ellipse(PUD.x, PUD.y, 330 * pud, 330 * pud * 0.2, 0, 0, Math.PI * 2); g.fillStyle = '#a9bfdc'; g.fill();
      g.beginPath(); g.ellipse(PUD.x - 60 * pud, PUD.y - 12 * pud, 160 * pud, 16 * pud, 0, 0, Math.PI * 2); g.fillStyle = 'rgba(255,255,255,.35)'; g.fill();
    }
    // rain: each drop falls and leaves a ripple
    for (const d of drops) {
      const k = seg(t, d.t, d.t + 0.42);
      const x = CLOUD.x + d.x;
      if (k > 0 && k < 1) {
        const y = mix(CLOUD.y + 125, PUD.y, k * k);
        g.lineWidth = 6; g.strokeStyle = '#7f9fd0';
        g.beginPath(); g.moveTo(x, y - d.len * (0.4 + k)); g.lineTo(x, y); g.stroke();
      }
      const rk = seg(t, d.t + 0.42, d.t + 1.1);
      ripple(g, x * 0.75 + PUD.x * 0.25, PUD.y, rk, 70, 0.9);
    }
    // the last, big drop
    const bk = seg(t, BIG.t0, BIG.hit);
    if (bk > 0 && bk < 1) {
      const y = mix(CLOUD.y + 120, PUD.y, bk * bk);
      g.save(); g.translate(PUD.x, y); g.scale(1 - bk * 0.15, 1 + bk * 0.35);
      g.beginPath(); g.moveTo(0, -34); g.bezierCurveTo(16, -10, 22, 4, 22, 12); g.arc(0, 12, 22, 0, Math.PI); g.bezierCurveTo(-22, 4, -16, -10, 0, -34); g.fillStyle = '#7f9fd0'; g.fill();
      g.restore();
    }
    // its ripples lift off the puddle and become the sun's rings
    const lift = E.io5(seg(t, 4.45, 5.35));
    const rings = [[0, 140], [0.15, 200], [0.3, 262]];
    rings.forEach(([d, rFinal], i) => {
      const grow = E.out(seg(t, BIG.hit + d, BIG.hit + d + 0.6));
      if (grow <= 0) return;
      const rx = mix(40 + grow * 260, rFinal, lift), ry = rx * mix(0.24, 1, lift);
      const cy = mix(PUD.y, SUN.y, lift);
      const col = cmix('#ffffff', ['#ffb347', '#ffc94a', '#ffd98a'][i], lift);
      const sunMove = E.io(seg(t, 6.6, 7.3));
      const sx = mix(PUD.x, mix(SUN.x, 1290, sunMove), lift), sy = mix(cy, mix(SUN.y, 330, sunMove), lift);
      const sc = mix(1, 0.55, sunMove);
      g.save(); g.translate(sx, sy); g.scale(sc, sc);
      if (i === 1 && lift > 0.6) {
        // the middle ring breaks into turning rays
        const rays = E.io(seg(t, 5.2, 5.8));
        g.rotate(t * 0.6);
        g.setLineDash([mix(2 * Math.PI * rx, 34, rays), mix(0.01, 2 * Math.PI * rx / 12 - 34, rays)]);
        g.lineWidth = mix(6, 18, rays);
      } else g.lineWidth = i === 2 ? 4 : 6;
      g.beginPath(); g.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2); g.strokeStyle = col; g.globalAlpha = i === 2 ? 0.6 : 1; g.stroke();
      g.restore();
    });
    // the sun itself
    const core = E.spring(t - 5.0, 12, 6);
    if (core > 0) {
      const sunMove = E.io(seg(t, 6.6, 7.3));
      const sx = mix(SUN.x, 1290, sunMove), sy = mix(SUN.y, 330, sunMove), sc = mix(1, 0.55, sunMove) * (1 + 0.03 * Math.sin(t * 4));
      circle(g, sx, sy, 100 * core * sc, '#ffc94a');
      circle(g, sx - 30 * sc, sy - 32 * sc, 34 * core * sc, 'rgba(255,255,255,.35)');
    }
  }

  function rainbow(g, t) {
    const k = E.io(seg(t, 7.0, 8.0)), back = E.io(seg(t, 9.0, 9.9));
    if (k <= 0 || back >= 1) return;
    g.lineCap = 'butt';
    BANDS.forEach((c, i) => {
      const r = 420 - i * 40, b = E.io(seg(back, i * 0.08, i * 0.08 + 0.76));
      g.beginPath(); g.arc(960, 800, r, Math.PI + Math.PI * b, Math.PI + Math.PI * E.io(seg(k, i * 0.08, i * 0.08 + 0.76))); g.lineWidth = 40; g.strokeStyle = c; g.stroke();
    });
    g.lineCap = 'round';
  }

  add({
    id: 'drizzle', title: 'Drizzle', dur: 12, bg: BG, accent: '#ffc94a', poster: 7.9,
    desc: 'Rain fills a puddle drop by drop. The last big drop lands, its ripples lift off the water and become the rings of the sun, and a rainbow draws itself. Then the rainbow winds back, the clouds gather, and the first drop of the next shower falls.',
    tech: 'Ripples into rings · ellipse-to-circle morph · rays from a dash pattern · drawn-on rainbow · forecast card · 12 s',
    blur: { n: 4, shutter: 0.5 },
    sound: { bpm: 96, root: 62, scale: 'major', style: 'marimba', hits: [
      [0.15, 'squish', 0.4], ...Array.from({ length: 12 }, (_, i) => [1.4 + i * 0.18, 'tick', 0.35]),
      [3.4, 'squish', 0.6], [BIG.hit, 'pop', 1.0, 0], [4.5, 'whoosh', 0.7, 0], [5.0, 'chime', 0.9, 1], [5.3, 'chime', 0.6, 2],
      [7.0, 'whoosh', 0.5, 0], [7.4, 'chime', 0.6, 0], [7.6, 'chime', 0.6, 1], [7.8, 'chime', 0.6, 2], [9.0, 'whoosh', 0.5, 1], [9.4, 'whoosh', 0.4, 0], [10.25, 'squish', 0.5], [10.8, 'pop', 0.7, 0]] },
    setup,
    draw(g, t) {
      const gone = E.in(seg(t, 11.3, 11.8));
      g.save();
      rainbow(g, t);
      // the sun sinks away as the rainbow winds back
      const set = E.in(seg(t, 9.0, 9.8));
      if (set < 1) { g.save(); g.translate(0, set * 950); scene(g, Math.min(t, 9.8)); g.restore(); }
      // and the next shower begins: one drop, one ripple
      const dk = seg(t, 10.35, 10.8);
      if (dk > 0 && dk < 1) { const y = mix(CLOUD.y + 125, PUD.y, dk * dk); g.lineWidth = 6; g.strokeStyle = '#7f9fd0'; g.beginPath(); g.moveTo(CLOUD.x, y - 30); g.lineTo(CLOUD.x, y); g.stroke(); }
      ripple(g, CLOUD.x, PUD.y, seg(t, 10.8, 11.6), 120, 0.9, '127,159,208');
      // the cloud: rains, squeezes out the last drop, drifts off, and comes back to sit on the rainbow
      const inK = E.spring(t - 0.1, 12, 6);
      const away = E.io(seg(t, 4.3, 5.0)), back = E.io(seg(t, 7.55, 8.2)), home = E.io5(seg(t, 9.3, 10.2));
      const sq = E.bump(seg(t, 3.3, 3.7)) + E.bump(seg(t, 10.2, 10.45));
      let cx = mix(mix(CLOUD.x, 1500, away), 600, back), cy = mix(mix(CLOUD.y, 220, away), 760, back);
      let cs = inK * mix(mix(1.45, 0.7, away), 0.55, back) * (away > 0.99 && back <= 0 ? 0 : 1);
      // both little clouds drift back to the middle and merge into the rain cloud again
      cx = mix(cx, CLOUD.x - 40, home); cy = mix(cy, CLOUD.y, home); cs = mix(cs, 1.45, home) * (1 - gone);
      const grey = Math.max(1 - seg(t, 3.8, 4.6), seg(t, 9.6, 10.2));
      if (back > 0) cloud(g, mix(mix(1500, 1330, back), CLOUD.x + 60, home), mix(770, CLOUD.y + 10, home), mix(0.5 * back, 1.3, home) * (1 - gone), cmix('#ffffff', '#c3cfe0', grey), cmix('#d6e0ee', '#9fb0c8', grey));
      cloud(g, cx, cy, cs, cmix('#ffffff', '#c3cfe0', grey), cmix('#d6e0ee', '#9fb0c8', grey), sq);
      g.restore();
    },
    overlay(g, t) {
      // the forecast card on the right tells the story: the hour lines light up as they happen
      const cIn = seg(t, 1.0, 1.6), cOut = seg(t, 10.6, 11.0);
      if (!Story.clean && cIn > 0 && cOut < 1) {
        const rows = [['16:00', 'rain', 0.8, 4.4], ['18:00', 'sun', 4.4, 6.9], ['19:00', 'rainbow', 6.9, 9.0], ['21:00', 'rain again', 9.0, 99]];
        g.save(); g.globalAlpha = E.out(cIn) * (1 - E.in(cOut)); g.font = FONTS.mono(22, 500);
        rows.forEach(([h, w, a, b], i) => {
          const on = t >= a && t < b, y = 660 + i * 38;
          g.fillStyle = on ? INK : 'rgba(31,42,61,.35)';
          g.fillText((on ? '\u25b8 ' : '  ') + h + '   ' + w, 1406, y);
        });
        g.restore();
      }
      rise(g, 'TODAY \u00b7 4 PM \u2192 7 PM', 1420, 470, { cap: true, font: FONTS.mono(18), color: DIM, k: cIn, out: cOut, stagger: 0.02 });
      if (!Story.clean && cIn > 0 && cOut < 1) {
        const temp = Math.round(mix(16, 27, E.io(seg(t, 4.9, 6.6))));
        g.save(); g.beginPath(); g.rect(1410, 470, 400, 130); g.clip();
        g.font = FONTS.display(96, 800); g.fillStyle = INK; g.fillText(temp + '\u00b0', 1416, 580 + (1 - E.out(cIn)) * 120 - E.in(cOut) * 130);
        g.restore();
      }

    }
  });
})();
