/* Almanac: one tree through a whole year, inside a round window, for a calendar app. */
(function () {
  const { add, seg, E, rng, cmix, mix, clamp, FONTS, circle, rise, shadow } = Story;

  const C = { x: 960, y: 520 }, R = 360;                 // the window
  const HILL = { x: 960, y: 735 + 760, r: 760 };          // a big circle whose top is the hill
  const hillY = (x) => HILL.y - Math.sqrt(Math.max(0, HILL.r * HILL.r - (x - HILL.x) * (x - HILL.x)));
  const BASE = { x: 960, y: hillY(960) + 4 };
  const INK = '#2a2320', BARK = '#6b4a3a';

  // the year: [start, sky, hill, name, months]
  const SEASONS = [
    { t: 0.6, sky: '#ffd9cf', hill: '#a9d48c', name: 'Spring', months: 'MAR · APR · MAY' },
    { t: 3.0, sky: '#bfe0f2', hill: '#5fae6e', name: 'Summer', months: 'JUN · JUL · AUG' },
    { t: 5.4, sky: '#ffd2a3', hill: '#d9a35a', name: 'Autumn', months: 'SEP · OCT · NOV' },
    { t: 7.8, sky: '#d6ddee', hill: '#fbfaf7', name: 'Winter', months: 'DEC · JAN · FEB' }
  ];
  const END = 9.9, WIPE = 0.75;
  // the sun travels one arc across the year: [time, x, y, r, colour]
  // where the sun sits in each season: [x, y, r, colour] relative to the window centre
  const SUN = [[-205, -95, 42, '#ffb48c'], [190, -200, 58, '#ffd36b'], [-215, 95, 66, '#ff8c5a'], [200, -170, 40, '#ffffff']];
  function sun(t) {
    let [x, y, r] = SUN[0], c = SUN[0][3];
    for (let i = 1; i < 4; i++) {
      const k = E.io(seg(t, SEASONS[i].t - 0.7, SEASONS[i].t + 0.9));
      if (k <= 0) break;
      const a = SUN[i - 1], b = SUN[i];
      // travel along a gentle arc, not a straight line
      x = mix(a[0], b[0], k); y = mix(a[1], b[1], k) - Math.sin(Math.PI * k) * 60; r = mix(a[2], b[2], k); c = cmix(a[3], b[3], k);
    }
    return { x: C.x + x, y: C.y + y, r, c };
  }
  // two clouds drift through spring and summer
  const CLOUDS = [{ x: -150, y: -210, s: 1, v: 26 }, { x: 120, y: -40, s: 0.72, v: 38 }];
  function cloud(g, x, y, s, a) {
    if (a <= 0) return;
    g.save(); g.globalAlpha = a; g.translate(x, y); g.scale(s, s);
    g.beginPath(); g.arc(-40, 10, 30, 0, Math.PI * 2); g.arc(0, -8, 42, 0, Math.PI * 2); g.arc(44, 8, 32, 0, Math.PI * 2);
    g.rect(-40, 10, 84, 30); g.fillStyle = '#ffffff'; g.fill();
    g.restore();
  }

  let branches = [], tips = [], discs = [], flakes = [], growEnd = 1;

  function setup() {
    const r = rng(11);
    branches = []; tips = [];
    const make = (parent, a, len, w, d, t0) => {
      const b = { parent, a, len, w, d, t0, dur: 0.34, id: branches.length, ph: r() * 6.28 };
      branches.push(b);
      if (d < 6) {
        const n = d === 1 ? 3 : r() < 0.25 ? 3 : 2;
        const wide = d === 0 ? 0.55 : 0.34 * (1 - d * 0.04);
        for (let i = 0; i < n; i++) {
          const spread = n === 2 ? (i ? 1 : -1) * wide * (0.85 + r() * 0.4) : (i - 1) * wide * (1.1 + r() * 0.3);
          make(b, spread + (r() - 0.5) * 0.14, len * (0.76 + r() * 0.1), w * 0.68, d + 1, t0 + b.dur * 0.8);
        }
      }
      if (d >= 4) tips.push(b);
    };
    make(null, -Math.PI / 2, 108, 22, 0, 0);
    growEnd = Math.max(...branches.map((b) => b.t0 + b.dur));
    // where every branch ends once fully grown and still
    for (const b of branches) {
      const p = b.parent;
      b.sAng = (p ? p.sAng : 0) + b.a;
      b.sx0 = p ? p.sx1 : BASE.x; b.sy0 = p ? p.sy1 : BASE.y;
      b.sx1 = b.sx0 + Math.cos(b.sAng) * b.len; b.sy1 = b.sy0 + Math.sin(b.sAng) * b.len;
    }
    const R2 = rng(5);
    tips.forEach((tp) => (tp.order = R2()));
    // the crown: discs packed into an ellipse around the tips, each one hung on its nearest tip so it sways with it
    const xs = tips.map((b) => b.sx1), ys = tips.map((b) => b.sy1);
    const cx = (Math.min(...xs) + Math.max(...xs)) / 2, cy = (Math.min(...ys) + Math.max(...ys)) / 2 - 6;
    const rx = (Math.max(...xs) - Math.min(...xs)) / 2 + 26, ry = (Math.max(...ys) - Math.min(...ys)) / 2 + 34;
    discs = [];
    for (let tries = 0; tries < 4000 && discs.length < 64; tries++) {
      const a = R2() * Math.PI * 2, q = Math.sqrt(R2());
      const x = cx + Math.cos(a) * rx * q, y = cy + Math.sin(a) * ry * q;
      if (discs.some((d) => Math.hypot(d.x - x, d.y - y) < 30)) continue;
      let best = tips[0], bd = 1e9;
      for (const tp of tips) { const dd = Math.hypot(tp.sx1 - x, tp.sy1 - y); if (dd < bd) { bd = dd; best = tp; } }
      const edge = Math.hypot((x - cx) / rx, (y - cy) / ry);
      discs.push({ x, y, tip: best, dx: x - best.sx1, dy: y - best.sy1, r: 30 + R2() * 16 - edge * 6, shade: R2(), edge,
        fall: 6.3 + R2() * 1.4, land: R2() });
    }
    // draw the outside first, so the lit inner discs sit on top
    discs.sort((a, b) => b.edge - a.edge);
    const R3 = rng(23);
    flakes = Array.from({ length: 140 }, () => ({ x: C.x + (R3() - 0.5) * 2 * R, y: R3(), v: 60 + R3() * 70, r: 2.5 + R3() * 3.5, sw: R3() * 6.28 }));
  }

  /** world positions of every branch at time t (growth + sway + the autumn gust) */
  function pose(t) {
    const G = seg(t, 0.75, 2.25) * growEnd;
    const gust = E.bump(seg(t, 6.2, 8.0));
    for (const b of branches) {
      const sway = (Math.sin(t * 1.7 + b.ph) * 0.012 + gust * 0.05) * b.d;
      const p = b.parent;
      b.ang = (p ? p.ang : 0) + b.a + sway;
      b.x0 = p ? p.x1 : BASE.x; b.y0 = p ? p.y1 : BASE.y;
      b.k = E.out(clamp((G - b.t0) / b.dur));
      b.x1 = b.x0 + Math.cos(b.ang) * b.len * b.k;
      b.y1 = b.y0 + Math.sin(b.ang) * b.len * b.k;
    }
  }

  /** sky + sun + hill for season i (sun drawn by the caller between layers) */
  function skyLayer(g, i) { g.fillStyle = SEASONS[i].sky; g.fillRect(C.x - R, C.y - R, R * 2, R * 2); }
  function hillLayer(g, i) { circle(g, HILL.x, HILL.y, HILL.r, SEASONS[i].hill); }
  /** season index and wipe progress at t */
  function season(t) {
    let i = 0; while (i < 3 && t >= SEASONS[i + 1].t - WIPE * 0.5) i++;
    const w = i > 0 ? E.io(seg(t, SEASONS[i].t - WIPE * 0.5, SEASONS[i].t + WIPE * 0.5)) : 1;
    return { i, w };
  }
  function layered(g, t, fn) {
    const { i, w } = season(t);
    if (i === 0 || w >= 1) return fn(g, i);
    fn(g, i - 1);
    const o = sun(SEASONS[i].t - WIPE * 0.5);
    g.save(); g.beginPath(); g.arc(o.x, o.y, w * R * 2.3, 0, Math.PI * 2); g.clip(); fn(g, i); g.restore();
  }

  function flower(g, x, y, s, rot) {
    if (s <= 0.01) return;
    g.save(); g.translate(x, y); g.rotate(rot); g.scale(s, s);
    for (let k = 0; k < 5; k++) { const a = (k / 5) * Math.PI * 2; circle(g, Math.cos(a) * 9, Math.sin(a) * 9, 8.5, k % 2 ? '#ffc4d4' : '#ff9cb9'); }
    circle(g, 0, 0, 5, '#ffd36b');
    g.restore();
  }
  function leaf(g, x, y, s, rot, col) {
    g.save(); g.translate(x, y); g.rotate(rot); g.scale(s, s);
    g.beginPath(); g.moveTo(-14, 0); g.quadraticCurveTo(0, -11, 14, 0); g.quadraticCurveTo(0, 11, -14, 0); g.fillStyle = col; g.fill();
    g.restore();
  }

  function scene(g, t) {
    pose(t);
    // the window: pops in at the start
    const open = E.spring(t - 0.12, 13, 6.5);
    g.save();
    g.translate(C.x, C.y); g.scale(open, open); g.translate(-C.x, -C.y);
    shadow(g, C.x, C.y + R + 26, R * 0.9, 34, 0.12);
    g.save();
    g.beginPath(); g.arc(C.x, C.y, R, 0, Math.PI * 2); g.clip();
    layered(g, t, skyLayer);
    const s = sun(t);
    circle(g, s.x, s.y, s.r * 1.9, s.c.replace('rgb', 'rgba').replace(')', ',.18)'));
    circle(g, s.x, s.y, s.r, s.c);
    const cl = seg(t, 0.5, 1.2) * (1 - seg(t, 5.0, 5.6));
    CLOUDS.forEach((c) => cloud(g, C.x + c.x + t * c.v, C.y + c.y, c.s, cl * 0.95));
    // the hill rises into the window
    const rise0 = E.out(seg(t, 0.25, 0.95));
    g.save(); g.translate(0, (1 - rise0) * 260);
    layered(g, t, hillLayer);
    // fallen leaves rest on the hill until the snow covers them
    const covered = seg(t, 8.0, 9.0);
    if (t > 6.4) for (const d of discs) {
      const lt = t - d.fall - 1.25; if (lt < 0) continue;
      const x = C.x + (d.land - 0.5) * 520;
      leaf(g, x, hillY(x) + 6, 1.1 * (1 - covered), d.shade * 3, cmix('#f08a3c', '#e8573c', d.shade));
    }
    g.restore();
    // snow inside the window
    const snow = seg(t, 7.6, 8.2) * (1 - seg(t, END + 0.9, END + 1.5));
    if (snow > 0) for (const f of flakes) {
      const y = C.y - R - 20 + ((f.y * 900 + (t - 7.6) * f.v) % 760);
      circle(g, f.x + Math.sin(t * 1.3 + f.sw) * 14, y, f.r, `rgba(255,255,255,${0.92 * snow})`);
    }
    g.restore();
    // the soft rim of the window
    g.beginPath(); g.arc(C.x, C.y, R, 0, Math.PI * 2); g.lineWidth = 2; g.strokeStyle = 'rgba(42,35,32,.08)'; g.stroke();

    // the tree (drawn over the rim, so the crown pops out of the window)
    const tr = E.out(seg(t, 0.25, 0.95));
    g.save(); g.translate(0, (1 - tr) * 260);
    for (const b of branches) {
      if (b.k <= 0) continue;
      g.beginPath(); g.moveTo(b.x0, b.y0); g.lineTo(b.x1, b.y1);
      g.lineWidth = b.w; g.strokeStyle = BARK; g.stroke();
    }
    // winter: snow settles along the top of each branch
    const capK = E.out(seg(t, 8.1, 9.2));
    if (capK > 0) for (const b of branches) {
      if (b.d < 1) continue;
      g.beginPath(); g.moveTo(b.x0, b.y0 - b.w * 0.42); g.lineTo(mix(b.x0, b.x1, capK), mix(b.y0, b.y1, capK) - b.w * 0.42);
      g.lineWidth = Math.max(3, b.w * 0.55); g.strokeStyle = '#ffffff'; g.stroke();
    }
    // spring blossoms on the branch tips: pop in, then drift off as summer arrives
    for (const tp of tips) {
      const o = tp.order;
      const bIn = t - (1.65 + o * 0.7), bOut = seg(t, 2.7 + o * 0.35, 3.3 + o * 0.35);
      if (bIn > 0 && bOut < 1) {
        const sc = E.spring(bIn, 18, 7) * (1 - E.in(bOut));
        flower(g, tp.x1 + bOut * 70, tp.y1 + E.in(bOut) * 160, sc, o * 6 + bOut * 3);
      }
    }
    // the crown: grows from the middle out in summer, turns from the top down in autumn, then falls leaf by leaf
    const crown = [];
    for (const d of discs) {
      const lIn = t - (3.0 + d.edge * 0.55 + d.shade * 0.15);
      if (lIn <= 0) continue;
      const tp = d.tip, x = tp.x1 + d.dx, y = tp.y1 + d.dy;
      const t0 = 5.25 + (d.y - 200) / 420 * 0.8;
      const turn = E.io(seg(t, t0, t0 + 0.55));
      const f = seg(t, d.fall, d.fall + 0.3);
      crown.push({ d, x, y, turn, r: d.r * E.spring(lIn, 15, 7) * (1 - E.in(f)) });
    }
    // a darker body behind the discs fills the gaps, so the crown reads as one shape
    for (const c of crown) if (c.r > 0.5) circle(g, c.x + 4, c.y + 8, c.r * 1.12, cmix('#2f6f45', '#b8452c', c.turn));
    for (const c of crown) {
      const { d, x, y, r } = c;
      const i3 = Math.floor(d.shade * 3);
      const col = cmix(['#4f9e5f', '#6cbf6e', '#57ad64'][i3], ['#f08a3c', '#e8573c', '#f6c046'][i3], c.turn);
      if (r > 0.5) { circle(g, x, y, r, col); circle(g, x - r * 0.3, y - r * 0.32, r * 0.48, 'rgba(255,255,255,.14)'); }
      // a falling leaf takes the disc's place
      const ft = t - d.fall;
      if (ft > 0 && ft < 1.3) {
        const k = E.io(ft / 1.3), lx = C.x + (d.land - 0.5) * 520;
        const fx = mix(x, lx, k) + Math.sin(ft * 7 + d.shade * 6) * 26 * (1 - k);
        const fy = mix(y, hillY(lx) + 6, k * k);
        leaf(g, fx, fy, 1.15, d.shade * 3 + Math.sin(ft * 6) * 0.9, cmix('#f08a3c', '#e8573c', d.shade));
      }
    }
    g.restore();
    g.restore();
  }

  function captions(g, t) {
    SEASONS.forEach((s, i) => {
      const a = i === 0 ? 0.95 : s.t + 0.25, b = i < 3 ? SEASONS[i + 1].t - 0.35 : END - 0.25;
      const k = seg(t, a, a + 0.8), out = seg(t, b, b + 0.45);
      rise(g, '0' + (i + 1) + ' / 04', 520, 470, { cap: true, font: FONTS.mono(18), color: '#8a7f78', k, out, align: 'right', stagger: 0.03 });
      rise(g, s.name, 520, 580, { cap: true, font: FONTS.serif(112, 300), color: INK, k, out, align: 'right', stagger: 0.05 });
      rise(g, s.months, 1400, 540, { cap: true, font: FONTS.mono(18), color: '#8a7f78', k: seg(t, a + 0.15, a + 0.95), out, stagger: 0.02 });
    });
  }

  add({
    id: 'almanac', title: 'Almanac', dur: 12, bg: '#f1e9dd', accent: '#ff9cb9', poster: 4.2,
    desc: 'A tree lives a whole year inside a round window: blossom, leaves, a gust of autumn, snow. Then the window shrinks into the logo of a calendar app.',
    tech: 'Procedural tree · circular season wipes · spring physics · kinetic type · 12 s spot',
    sound: { bpm: 100, root: 62, scale: 'major', style: 'bells', hits: [
      [0.14, 'pop', 0.7, 0], [1.7, 'pop', 0.5, 1], [1.95, 'pop', 0.5, 2], [2.2, 'pop', 0.5, 3],
      [2.65, 'whoosh', 0.6, 0], [3.2, 'chime', 0.8, 1], [5.05, 'whoosh', 0.6, 1], [5.5, 'chime', 0.7, 0],
      [6.5, 'tick', 0.5], [6.8, 'tick', 0.5], [7.1, 'tick', 0.5], [7.45, 'whoosh', 0.7, 1], [7.9, 'chime', 0.8, 3],
      [9.95, 'whoosh', 0.8, 0], [10.45, 'thock', 0.8, 1], [10.6, 'chime', 0.9, 2], [11.2, 'whoosh', 0.5, 1]] },
    setup,
    draw(g, t) {
      // the end: the whole window shrinks into a logo mark, the name rises beside it, then all of it leaves
      const e = E.io5(seg(t, END, END + 0.8));
      const gone = E.in(seg(t, 11.25, 11.75));
      const mark = { x: 620, y: 540 }, sc = mix(1, 0.34, e) * (1 - gone);
      if (sc > 0.001) {
        g.save();
        g.translate(mix(C.x, mark.x, e), mix(C.y, mark.y, e)); g.scale(sc, sc); g.translate(-C.x, -C.y);
        scene(g, t);
        g.restore();
      }
      if (t < END + 0.2) captions(g, t);
      const k = seg(t, END + 0.55, END + 1.25), out = seg(t, 11.15, 11.6);
      rise(g, 'Almanac', 790, 575, { cap: true, font: FONTS.display(128, 800), color: INK, k, out, stagger: 0.07, track: -0.04 });
      rise(g, 'Every season, beautifully planned.', 796, 650, { cap: true, font: FONTS.serif(40, 300), color: '#5d524c', k: seg(t, END + 0.8, END + 1.5), out, stagger: 0.012 });
    }
  });
})();
