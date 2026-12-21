/* Hush: counting sheep on a tiny planet, for a sleep app. Each sheep that clears the fence becomes a star. */
(function () {
  const { add, seg, E, rng, cmix, mix, clamp, FONTS, circle, rise, rrect } = Story;

  const BG = '#1b1c35', CREAM = '#f3eee4', DIM = '#9d9bbb', STAR = '#fff4d6';
  const P = { x: 960, y: 735, r: 185 };                 // the little planet
  const MOON = { x: 1410, y: 250 };
  const END = 9.7;
  // three sheep: when each appears, and when it is over the fence
  const SHEEP = [{ t0: 2.5, jump: 3.5 }, { t0: 3.7, jump: 4.6 }, { t0: 4.8, jump: 5.7 }];
  const RUN = 1.0;                                       // seconds from appearing to the top of the jump
  // where each sheep ends up as a star, and the rest of the constellation
  const SLOTS = [[720, 250], [905, 175], [1085, 230]];
  const EXTRA = [[560, 330], [1225, 150], [1300, 330], [640, 150]];
  const LINES = [[3, 0], [0, 1], [1, 2], [2, 5], [2, 4], [6, 0]];   // indices into SLOTS ++ EXTRA

  let stars = [];
  function setup() {
    const r = rng(42);
    stars = [];
    while (stars.length < 90) {
      const x = 260 + r() * 1400, y = 70 + r() * 640;
      if (Math.hypot(x - P.x, y - P.y) < P.r + 60) continue;
      stars.push({ x, y, s: 1 + r() * 2.4, ph: r() * 6.28, sp: 1.5 + r() * 2.5, t0: r() * 0.9 });
    }
  }

  /** a point on the planet's surface at angle a (radians, -π/2 is the top), lifted by h */
  const onPlanet = (a, h = 0) => ({ x: P.x + Math.cos(a) * (P.r + h), y: P.y + Math.sin(a) * (P.r + h) });

  function sheep(g, x, y, rot, s, run, squash) {
    if (s <= 0.01) return;
    g.save(); g.translate(x, y); g.rotate(rot); g.scale(s * (1 + squash * 0.18), s * (1 - squash * 0.22));
    // legs, swinging while it runs
    g.lineWidth = 7; g.strokeStyle = '#3b3656';
    [-22, -8, 10, 24].forEach((lx, i) => {
      const sw = Math.sin(run * 14 + (i % 2) * Math.PI) * 0.5;
      g.beginPath(); g.moveTo(lx, -24); g.lineTo(lx + Math.sin(sw) * 16, -24 + Math.cos(sw) * 22); g.stroke();
    });
    // fleece
    [[-28, -44, 22], [-8, -54, 25], [14, -50, 24], [28, -40, 20], [-16, -34, 22], [8, -32, 22]].forEach(([cx, cy, r]) => circle(g, cx, cy, r, '#f6f2ea'));
    [[-12, -60, 12], [12, -58, 10]].forEach(([cx, cy, r]) => circle(g, cx, cy, r, '#ffffff'));
    // head
    g.save(); g.translate(42, -50); g.rotate(0.35);
    g.beginPath(); g.ellipse(0, 0, 15, 20, 0, 0, Math.PI * 2); g.fillStyle = '#3b3656'; g.fill();
    g.beginPath(); g.ellipse(-12, -12, 9, 5, -0.6, 0, Math.PI * 2); g.fill();
    circle(g, 4, -4, 3, '#f6f2ea');
    g.restore();
    circle(g, 22, -66, 12, '#f6f2ea');   // the tuft between the ears
    g.restore();
  }

  function star(g, x, y, r, a, glow = 1) {
    if (a <= 0 || r <= 0) return;
    g.save(); g.globalAlpha = a;
    if (glow > 0) {
      const gr = g.createRadialGradient(x, y, 0, x, y, r * 6);
      gr.addColorStop(0, 'rgba(255,236,190,.35)'); gr.addColorStop(1, 'rgba(255,236,190,0)');
      g.fillStyle = gr; g.globalAlpha = a * glow; g.fillRect(x - r * 6, y - r * 6, r * 12, r * 12); g.globalAlpha = a;
    }
    // a soft four-point sparkle
    g.beginPath();
    for (let i = 0; i < 8; i++) { const ang = (i / 8) * Math.PI * 2 - Math.PI / 2, rr = i % 2 ? r * 0.38 : r * 1.6; g.lineTo(x + Math.cos(ang) * rr, y + Math.sin(ang) * rr); }
    g.closePath(); g.fillStyle = STAR; g.fill();
    g.restore();
  }

  function moon(g, x, y, r, a) {
    if (a <= 0) return;
    g.save(); g.globalAlpha = a;
    const gr = g.createRadialGradient(x, y, r * 0.6, x, y, r * 3.2);
    gr.addColorStop(0, 'rgba(255,226,160,.22)'); gr.addColorStop(1, 'rgba(255,226,160,0)');
    g.fillStyle = gr; g.fillRect(x - r * 3.2, y - r * 3.2, r * 6.4, r * 6.4);
    // a true crescent: the part of the disc outside a second, offset disc
    const qx = r * 0.42, qy = -r * 0.28, r2 = r * 0.86, d = Math.hypot(qx, qy), ux = qx / d, uy = qy / d;
    const aa = (r * r - r2 * r2 + d * d) / (2 * d), hh = Math.sqrt(r * r - aa * aa);
    const p1 = [aa * ux - hh * uy, aa * uy + hh * ux], p2 = [aa * ux + hh * uy, aa * uy - hh * ux];
    const away = Math.atan2(-uy, -ux);
    const sweep = (cx, cy, rr, A, B, steps) => {
      const a0 = Math.atan2(A[1] - cy, A[0] - cx), a1 = Math.atan2(B[1] - cy, B[0] - cx);
      let dl = a1 - a0; while (dl < 0) dl += Math.PI * 2;
      const mid = a0 + dl / 2, off = Math.abs(Math.atan2(Math.sin(mid - away), Math.cos(mid - away)));
      if (off > Math.PI / 2) dl -= Math.PI * 2;        // go the other way round, through the side facing away
      for (let i = 0; i <= steps; i++) { const an = a0 + (dl * i) / steps; g.lineTo(x + cx + Math.cos(an) * rr, y + cy + Math.sin(an) * rr); }
    };
    g.beginPath(); sweep(0, 0, r, p1, p2, 48); sweep(qx, qy, r2, p2, p1, 48); g.closePath();
    g.fillStyle = '#ffe2a0'; g.fill();
    g.restore();
  }

  function scene(g, t, conv) {
    // background stars twinkle in; they rush to the centre at the end
    for (const s of stars) {
      const a = E.out(seg(t, s.t0, s.t0 + 0.8)) * (0.45 + 0.55 * (0.5 + 0.5 * Math.sin(t * s.sp + s.ph)));
      circle(g, mix(s.x, 960, conv), mix(s.y, 520, conv), s.s * (1 - conv * 0.6), `rgba(255,244,214,${(a * (1 - conv)).toFixed(3)})`);
    }
    // the moon swings in on a spring
    const mIn = E.spring(t - 0.25, 9, 4.5);
    g.save(); g.translate(MOON.x, MOON.y - 40); g.rotate((1 - mIn) * 0.9 + Math.sin(t * 1.1) * 0.03); g.translate(-MOON.x, -(MOON.y - 40));
    moon(g, MOON.x, MOON.y + Math.sin(t * 1.4) * 6, 54, clamp(mIn * 1.5) * (1 - conv));
    g.restore();

    // the planet rises, the fence pops up
    const up = E.out(seg(t, 0.4, 1.3)) * (1 - E.in(conv));
    g.save(); g.translate(0, (1 - up) * 460);
    const glow = g.createRadialGradient(P.x, P.y, P.r * 0.95, P.x, P.y, P.r * 1.35);
    glow.addColorStop(0, 'rgba(120,200,190,.16)'); glow.addColorStop(1, 'rgba(120,200,190,0)');
    g.fillStyle = glow; g.fillRect(P.x - P.r * 1.4, P.y - P.r * 1.4, P.r * 2.8, P.r * 2.8);
    circle(g, P.x, P.y, P.r, '#2f6b66');
    // moonlight from the upper right, and a few tufts of grass and flowers
    g.save(); g.beginPath(); g.arc(P.x, P.y, P.r, 0, Math.PI * 2); g.clip();
    circle(g, P.x - 40, P.y + 46, P.r * 1.02, 'rgba(10,30,40,.22)');
    [[-0.9, 0], [-1.9, 1], [-2.6, 0], [0.5, 1], [1.4, 0], [2.3, 1]].forEach(([a, k]) => {
      const q = onPlanet(a - Math.PI / 2, -P.r * 0.45);
      circle(g, q.x, q.y, k ? 5 : 4, k ? '#ffd36b' : '#ff9cb9');
    });
    g.restore();
    // grass tufts along the top
    g.lineWidth = 4; g.strokeStyle = '#4c958b';
    [-0.55, -0.3, 0.28, 0.5, -0.8, 0.78].forEach((a) => {
      const q = onPlanet(a - Math.PI / 2, -2), n = { x: Math.cos(a - Math.PI / 2), y: Math.sin(a - Math.PI / 2) };
      [-6, 0, 6].forEach((o, j) => { g.beginPath(); g.moveTo(q.x + n.y * o, q.y - n.x * o); g.lineTo(q.x + n.y * o * 1.6 + n.x * (12 + j * 4), q.y - n.x * o * 1.6 + n.y * (12 + j * 4)); g.stroke(); });
    });
    // the fence on top
    const fx = P.x, fy = P.y - P.r;
    [-34, 34].forEach((dx, i) => {
      const k = E.spring(t - (1.0 + i * 0.12), 16, 7);
      if (k <= 0) return;
      g.save(); g.translate(fx + dx * 1.25, fy + 8); g.scale(1, k);
      rrect(g, -10, -112, 20, 120, 8); g.fillStyle = '#d9c7b4'; g.fill();
      g.restore();
    });
    const rails = E.out(seg(t, 1.25, 1.6));
    if (rails > 0) { g.fillStyle = '#c2ae9a'; [-82, -44].forEach((dy) => { rrect(g, fx - 70 * rails, fy + dy, 140 * rails, 15, 7); g.fill(); }); }

    // the sheep: pop in on the left, run up and over the fence, land, then float up and turn into a star
    SHEEP.forEach((sh, i) => {
      const a0 = -Math.PI / 2 - 1.05, a1 = -Math.PI / 2 + 0.85;
      const tt = t - sh.t0;
      if (tt < 0) return;
      const total = (sh.jump - sh.t0) * 1.6;               // arrival at the landing spot
      const p = clamp(tt / total);
      const ang = mix(a0, a1, E.io(p) * 0.35 + p * 0.65);
      const jx = clamp((t - (sh.jump - 0.38)) / 0.76);       // the jump itself
      const h = Math.sin(Math.PI * jx) * 175;
      const land = t - (sh.jump + 0.38);
      const squash = land > 0 ? Math.exp(-7 * land) * Math.sin(land * 20) * 0.9 : 0;
      const pop = E.spring(tt, 15, 6.5);
      // float away
      const fl = seg(t, sh.jump + 0.75, sh.jump + 1.75);
      const pos = onPlanet(ang, h);
      const slot = { x: SLOTS[i][0], y: SLOTS[i][1] + (1 - up) * -460 };
      const fk = E.io(fl);
      const x = mix(pos.x, slot.x, fk), y = mix(pos.y, slot.y, fk) - Math.sin(Math.PI * fk) * 60;
      sheep(g, x, y, (ang + Math.PI / 2) * (1 - fk) + Math.sin(tt * 2) * 0.05 * fk, pop * (1 - E.in(seg(fl, 0.2, 0.75))) * 1.35, tt, squash);
      // the star it becomes
      const sk = E.spring(t - (sh.jump + 1.35), 14, 6);
      if (sk > 0) star(g, x, y, 13 * sk, 1 - conv);
    });
    g.restore();
  }

  add({
    id: 'hush', title: 'Hush', dur: 12, bg: BG, accent: '#ffd36b', poster: 5.0,
    desc: 'Counting sheep on a tiny planet. Each one clears the fence, floats up and becomes a star, until the sky draws a constellation and folds into the icon of a sleep app.',
    tech: 'Planet-surface motion · squash on landing · constellation lines · odometer counter · 12 s spot',
    sound: { bpm: 80, root: 57, scale: 'major', style: 'ambient', hits: [
      [0.3, 'chime', 0.6, 0], [1.05, 'thock', 0.35, 2], [1.17, 'thock', 0.35, 3],
      [2.5, 'pop', 0.5, 0], [3.5, 'tick', 0.7], [3.9, 'thock', 0.45, 1], [4.85, 'chime', 0.7, 1],
      [3.7, 'pop', 0.5, 1], [4.6, 'tick', 0.7], [5.0, 'thock', 0.45, 1], [5.95, 'chime', 0.7, 2],
      [4.8, 'pop', 0.5, 2], [5.7, 'tick', 0.7], [6.1, 'thock', 0.45, 1], [7.05, 'chime', 0.7, 3],
      [7.6, 'chime', 0.5, 0], [8.7, 'whoosh', 0.7, 0], [9.25, 'boom', 0.5], [9.35, 'chime', 0.9, 2], [11.15, 'whoosh', 0.5, 1]] },
    setup,
    draw(g, t) {
      const conv = E.in(seg(t, 8.55, 9.25));
      if (t < 9.3) scene(g, t, conv);

      // the constellation: lines draw between the sheep-stars and a few more
      const pts = SLOTS.concat(EXTRA);
      const cl = seg(t, 7.1, 8.3) * (1 - conv);
      if (cl > 0) {
        g.save(); g.lineWidth = 2; g.strokeStyle = 'rgba(255,244,214,.55)'; g.setLineDash([2, 9]);
        LINES.forEach(([a, b], i) => {
          const k = E.io(seg(cl, i / LINES.length * 0.7, i / LINES.length * 0.7 + 0.3));
          if (k <= 0) return;
          const A = pts[a], B = pts[b];
          g.beginPath(); g.moveTo(A[0], A[1]); g.lineTo(mix(A[0], B[0], k), mix(A[1], B[1], k)); g.stroke();
        });
        g.restore();
        EXTRA.forEach(([x, y], i) => star(g, x, y, 8 * E.spring(t - (7.2 + i * 0.12), 14, 6), 1 - conv, 0.6));
      }
      if (conv > 0 && conv < 1) pts.forEach(([x, y]) => star(g, mix(x, 960, conv), mix(y, 520, conv), 10, 1));
      // flash where everything meets
      const fl = E.bump(seg(t, 9.1, 9.6));
      if (fl > 0) { const gr = g.createRadialGradient(960, 520, 0, 960, 520, 420); gr.addColorStop(0, `rgba(255,236,190,${0.5 * fl})`); gr.addColorStop(1, 'rgba(255,236,190,0)'); g.fillStyle = gr; g.fillRect(540, 100, 840, 840); }

      // captions and the counter
      const c1 = seg(t, 0.8, 1.6), c1o = seg(t, 2.2, 2.6);
      rise(g, 'Can\u2019t sleep?', 600, 500, { cap: true, font: FONTS.serif(92, 300), color: CREAM, k: c1, out: c1o, align: 'right', stagger: 0.04 });
      const c2 = seg(t, 2.5, 3.3), c2o = seg(t, 6.7, 7.1);
      rise(g, 'Count with us.', 600, 500, { cap: true, font: FONTS.serif(92, 300), color: CREAM, k: c2, out: c2o, align: 'right', stagger: 0.04 });
      const c3 = seg(t, 7.2, 8.0), c3o = seg(t, 8.45, 8.8);
      rise(g, 'Out like a light.', 600, 500, { cap: true, font: FONTS.serif(92, 300), color: CREAM, k: c3, out: c3o, align: 'right', stagger: 0.035 });
      // odometer: each digit rolls up when a sheep is over the fence
      const cIn = seg(t, 2.6, 3.2), cOut = seg(t, 6.7, 7.1);
      if (cIn > 0 && cOut < 1 && !Story.clean) {
        g.save();
        const x = 1330, y = 540, size = 150;
        g.beginPath(); g.rect(x - 20, y - size * 0.95, size * 1.2, size * 1.15); g.clip();
        const n = SHEEP.reduce((acc, sh) => acc + E.back(seg(t, sh.jump - 0.1, sh.jump + 0.35), 1.4), 0);
        const yIn = (1 - E.out(cIn)) * size + E.in(cOut) * -size * 1.2;
        g.font = FONTS.display(size, 800); g.fillStyle = CREAM; g.textBaseline = 'alphabetic';
        for (let d = 0; d <= 3; d++) g.fillText(String(d), x, y + (d - n) * size * 1.05 + yIn);
        g.restore();
        rise(g, 'SHEEP COUNTED', 1334, 590, { cap: true, font: FONTS.mono(18), color: DIM, k: seg(t, 2.8, 3.4), out: cOut, stagger: 0.02 });
      }

      // end card: the app icon and the name
      const ik = E.spring(t - 9.2, 12, 6) * (1 - E.in(seg(t, 11.25, 11.7)));
      if (ik > 0) {
        const ix = mix(960, 735, E.io5(seg(t, 9.7, 10.4))), iy = 530, s = 220 * ik;
        g.save(); g.translate(ix, iy); g.rotate((1 - Math.min(1, ik)) * -0.3);
        rrect(g, -s / 2, -s / 2, s, s, s * 0.26); g.fillStyle = '#2d2f5e'; g.fill();
        g.lineWidth = 2; g.strokeStyle = 'rgba(255,255,255,.08)'; g.stroke();
        moon(g, -s * 0.06, -s * 0.04, s * 0.24, 1);
        star(g, s * 0.24, -s * 0.22, s * 0.045, 1, 0);
        star(g, s * 0.2, s * 0.2, s * 0.03, 1, 0);
        g.restore();
      }
      const k = seg(t, END + 0.3, END + 1.0), out = seg(t, 11.1, 11.55);
      rise(g, 'Hush', 900, 585, { cap: true, font: FONTS.display(150, 800), color: CREAM, k, out, stagger: 0.08, track: -0.03 });
      rise(g, 'Sleep comes easier.', 906, 650, { cap: true, font: FONTS.serif(40, 300), color: DIM, k: seg(t, END + 0.55, END + 1.25), out, stagger: 0.015 });
    }
  });
})();
