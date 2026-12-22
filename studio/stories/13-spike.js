/* Spike: analytics as an action sequence. The camera rides the head of a revenue line as it draws
   itself, peak after peak, until it spikes straight up. It whips out to the whole dashboard, which
   assembles tile by tile: counters roll, bars spring up on the beat, the donut sweeps round, cities
   ping on the map. Hard cuts punch into each widget, then every tile is sucked into the middle and
   the result slams in: +312%. "Kite" is the made-up product from Launch; every number is invented. */
(function () {
  const { add, seg, E, rng, cmix, mix, clamp, FONTS, circle, rrect, rise, fx, pulse, shake } = Story;

  const BG = '#0a0e1a', PANEL = '#121829', LINE = '#1f2742', TEXT = '#e9ecf8', DIM = '#6b7392';
  const LIME = '#c6ff3d', BLUE = '#4d7cff', PINK = '#ff4d8d', CYAN = '#3de0ff';
  const DW = 1680, DH = 900;                       // the dashboard, in world units
  const T = { ride: [0.3, 3.0], whip: [3.0, 3.6], build: 3.05, cuts: [5.0, 5.5, 6.0, 6.5], back: [7.0, 7.4], suck: [7.45, 8.15], slam: 8.2, drop: [9.55, 10.3], dot: [10.3, 10.7] };

  // tiles: x, y, w, h, kind
  const TILES = [
    { k: 'kpi', x: 0, y: 70, w: 405, h: 160, i: 0, label: 'REVENUE', val: 1.28e6, fmt: (v) => '$' + (v / 1e6).toFixed(2) + 'M', delta: '+312%', col: LIME },
    { k: 'kpi', x: 425, y: 70, w: 405, h: 160, i: 1, label: 'ACTIVE USERS', val: 84200, fmt: (v) => (v / 1e3).toFixed(1) + 'K', delta: '+188%', col: BLUE },
    { k: 'kpi', x: 850, y: 70, w: 405, h: 160, i: 2, label: 'CONVERSION', val: 6.4, fmt: (v) => v.toFixed(1) + '%', delta: '+2.1 pt', col: CYAN },
    { k: 'kpi', x: 1275, y: 70, w: 405, h: 160, i: 3, label: 'CHURN', val: 1.2, fmt: (v) => v.toFixed(1) + '%', delta: '\u22120.8 pt', col: PINK },
    { k: 'line', x: 0, y: 250, w: 1100, h: 400 },
    { k: 'donut', x: 1120, y: 250, w: 560, h: 400 },
    { k: 'bars', x: 0, y: 670, w: 540, h: 230 },
    { k: 'map', x: 560, y: 670, w: 540, h: 230 },
    { k: 'feed', x: 1120, y: 670, w: 560, h: 230 }
  ];
  const LT = TILES[4];
  const CUTS = [[TILES[0], 2.4], [TILES[5], 2.0], [TILES[6], 2.6], [TILES[7], 2.6]];

  /* ---------- the revenue line: steady growth with peaks, then the spike ---------- */
  const N = 64;
  const VALS = (() => { const r = rng(12); const v = []; for (let i = 0; i < N; i++) { const u = i / (N - 1); v.push(0.12 + 0.26 * u + 0.07 * Math.sin(u * 23) + 0.05 * (r() - 0.5) + (u > 0.84 ? Math.pow((u - 0.84) / 0.16, 2) * 0.52 : 0)); } return v; })();
  const PEAKS = [[17, '+18%'], [30, '+42%'], [44, '+97%']];
  function chartBox() { return { x: LT.x + 70, y: LT.y + 80, w: LT.w - 110, h: LT.h - 130 }; }
  function ptAt(f) {
    const B = chartBox(), i = clamp(f, 0, 1) * (N - 1), a = Math.floor(i), b = Math.min(N - 1, a + 1), k = i - a;
    const v = mix(VALS[a], VALS[b], k);
    return [B.x + (i / (N - 1)) * B.w, B.y + B.h - v * B.h];
  }
  const rideK = (t) => { const x = seg(t, ...T.ride); return x < 0.8 ? E.io(x / 0.8) * 0.82 : 0.82 + E.in((x - 0.8) / 0.2) * 0.18; };

  /** when the head of the line passes fraction f */
  function passTime(f) { let a = T.ride[0], b = T.ride[1]; for (let i = 0; i < 24; i++) { const m = (a + b) / 2; if (rideK(m) < f) a = m; else b = m; } return a; }

  /* ---------- tiles ---------- */
  function panel(g, tl, title) {
    rrect(g, tl.x, tl.y, tl.w, tl.h, 20); g.fillStyle = PANEL; g.fill();
    g.strokeStyle = LINE; g.lineWidth = 1.5; g.stroke();
    if (title) { g.font = FONTS.mono(15, 500); g.fillStyle = DIM; g.textBaseline = 'alphabetic'; g.textAlign = 'left'; g.fillText(title, tl.x + 26, tl.y + 40); }
  }
  function drawTile(g, tl, t, d) {
    // d: seconds since the dashboard went live (data animations)
    switch (tl.k) {
      case 'kpi': {
        panel(g, tl, tl.label);
        const v = tl.val * E.out5(seg(d, 0.15 + tl.i * 0.1, 1.4 + tl.i * 0.1));
        g.font = FONTS.display(50, 800); g.fillStyle = TEXT; g.textBaseline = 'alphabetic'; g.fillText(tl.fmt(v), tl.x + 26, tl.y + 108);
        g.font = FONTS.mono(15, 500); const w = g.measureText(tl.delta).width + 24;
        rrect(g, tl.x + 26, tl.y + 122, w, 28, 14); g.fillStyle = cmix(PANEL, tl.col, 0.18); g.fill(); g.fillStyle = tl.col; g.fillText(tl.delta, tl.x + 38, tl.y + 141);
        // sparkline
        g.strokeStyle = tl.col; g.lineWidth = 3; g.beginPath();
        const p = E.io(seg(d, 0.2, 1.2));
        for (let i = 0; i <= 20 * p; i++) { const x = tl.x + tl.w - 170 + i * 7.5, y = tl.y + 130 - (tl.i === 3 ? 1 - i / 20 : i / 20) * 50 - Math.sin(i * 1.3 + tl.i) * 8; i ? g.lineTo(x, y) : g.moveTo(x, y); }
        g.stroke();
        break;
      }
      case 'line': {
        panel(g, tl, 'REVENUE \u00b7 LAUNCH WEEK');
        const B = chartBox();
        g.strokeStyle = LINE; g.lineWidth = 1; g.font = FONTS.mono(13, 500); g.fillStyle = DIM; g.textAlign = 'right';
        for (let i = 0; i <= 4; i++) { const y = B.y + B.h - (i / 4) * B.h; g.beginPath(); g.moveTo(B.x, y); g.lineTo(B.x + B.w, y); g.stroke(); g.fillText('$' + i * 50 + 'K', B.x - 12, y + 4); }
        g.textAlign = 'center'; ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'].forEach((s, i) => g.fillText(s, B.x + (i / 6) * B.w, B.y + B.h + 30));
        g.textAlign = 'left';
        const f = t < T.ride[1] ? rideK(t) : 1;
        if (f <= 0) break;
        // area under the line
        const steps = Math.ceil(f * (N - 1) * 3);
        g.beginPath(); g.moveTo(B.x, B.y + B.h);
        for (let i = 0; i <= steps; i++) { const [x, y] = ptAt((i / steps) * f); g.lineTo(x, y); }
        const [hx, hy] = ptAt(f);
        g.lineTo(hx, B.y + B.h); g.closePath();
        const gr = g.createLinearGradient(0, B.y, 0, B.y + B.h); gr.addColorStop(0, 'rgba(198,255,61,.28)'); gr.addColorStop(1, 'rgba(198,255,61,0)'); g.fillStyle = gr; g.fill();
        // the line, with a glow
        g.beginPath(); for (let i = 0; i <= steps; i++) { const [x, y] = ptAt((i / steps) * f); i ? g.lineTo(x, y) : g.moveTo(x, y); }
        g.save(); g.strokeStyle = 'rgba(198,255,61,.25)'; g.lineWidth = 12; g.stroke(); g.restore();
        g.strokeStyle = LIME; g.lineWidth = 4; g.stroke();
        // peaks get a label as the head passes them
        PEAKS.forEach(([i, lab]) => {
          const at = i / (N - 1); if (f < at) return;
          const [x, y] = ptAt(at), s = t >= T.ride[1] ? 1 : E.spring(t - passTime(at), 20, 8);
          circle(g, x, y, 7, LIME);
          g.save(); g.translate(x, y - 34); g.scale(s, s);
          g.font = FONTS.display(20, 800); const w = g.measureText(lab).width + 24;
          rrect(g, -w / 2, -18, w, 36, 18); g.fillStyle = LIME; g.fill(); g.fillStyle = BG; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(lab, 0, 1);
          g.restore();
        });
        // the head
        const pr = (t * 2.2) % 1;
        circle(g, hx, hy, 9, '#ffffff');
        g.strokeStyle = `rgba(198,255,61,${(1 - pr).toFixed(3)})`; g.lineWidth = 3; g.beginPath(); g.arc(hx, hy, 10 + pr * 26, 0, 7); g.stroke();
        if (t < T.ride[1] + 0.6) {
          const val = 20 + (1 - (hy - B.y) / B.h) * 180;
          g.font = FONTS.mono(16, 500); g.fillStyle = TEXT; g.fillText('$' + val.toFixed(1) + 'K', hx + 18, hy - 14);
        }
        break;
      }
      case 'donut': {
        panel(g, tl, 'USERS BY REGION');
        const cx = tl.x + 170, cy = tl.y + 220, R = 118, segs = [[0.42, BLUE, 'India'], [0.27, LIME, 'United States'], [0.18, PINK, 'Europe'], [0.13, CYAN, 'Rest of world']];
        const p = E.io(seg(d, 0.4, 1.6));
        let a0 = -Math.PI / 2;
        g.lineWidth = 34; g.lineCap = 'butt';
        segs.forEach(([v, c], i) => { const a1 = a0 + v * Math.PI * 2 * p; g.strokeStyle = c; g.beginPath(); g.arc(cx, cy, R, a0 + 0.03, Math.max(a0 + 0.03, a1 - 0.03)); g.stroke(); a0 = a0 + v * Math.PI * 2 * p; });
        g.lineCap = 'round';
        g.textAlign = 'center'; g.font = FONTS.display(38, 800); g.fillStyle = TEXT; g.fillText((84.2 * E.out5(seg(d, 0.4, 1.6))).toFixed(1) + 'K', cx, cy + 8);
        g.font = FONTS.mono(13, 500); g.fillStyle = DIM; g.fillText('USERS', cx, cy + 34);
        g.textAlign = 'left';
        segs.forEach(([v, c, n], i) => {
          const a = E.out(seg(d, 0.8 + i * 0.12, 1.3 + i * 0.12)), y = tl.y + 120 + i * 58;
          g.save(); g.globalAlpha = a; g.translate((1 - a) * 30, 0);
          circle(g, tl.x + 340, y, 7, c); g.font = FONTS.sans(18, 700); g.fillStyle = TEXT; g.fillText(n, tl.x + 358, y + 6);
          g.font = FONTS.mono(15, 500); g.fillStyle = DIM; g.fillText(Math.round(v * 100) + '%', tl.x + 358, y + 28);
          g.restore();
        });
        break;
      }
      case 'bars': {
        panel(g, tl, 'SIGNUPS / HOUR');
        const n = 14, bw = (tl.w - 60) / n;
        for (let i = 0; i < n; i++) {
          const hgt = (0.25 + 0.6 * Math.abs(Math.sin(i * 1.9 + 0.5)) + (i === 10 ? 0.25 : 0)) * 140;
          const at = 0.3 + i * 0.07, s = E.spring(d - at, 16, 7.5) * (1 + 0.06 * pulse(t, 0.5, 9) * (d > 2 ? 1 : 0));
          const h = Math.max(0, hgt * s);
          rrect(g, tl.x + 30 + i * bw + 4, tl.y + tl.h - 24 - h, bw - 8, h, 6); g.fillStyle = i === 10 ? LIME : cmix('#2a3560', BLUE, i / n); g.fill();
        }
        break;
      }
      case 'map': {
        panel(g, tl, 'LIVE \u00b7 BOOKINGS');
        g.save(); rrect(g, tl.x, tl.y, tl.w, tl.h, 20); g.clip();
        for (let yy = tl.y + 60; yy < tl.y + tl.h - 12; yy += 11) for (let xx = tl.x + 20; xx < tl.x + tl.w - 14; xx += 11) {
          const u = (xx - tl.x) / tl.w, v = (yy - tl.y) / tl.h;
          const land = Math.sin(u * 9.1 + 1.3) * Math.cos(v * 5.3 - 0.9) + Math.sin(u * 23 + v * 7) * 0.35 + 0.3;
          if (land > 0.35) circle(g, xx, yy, 2, '#28325a');
        }
        const r = rng(5);
        for (let i = 0; i < 9; i++) {
          const x = tl.x + 60 + r() * (tl.w - 120), y = tl.y + 80 + r() * (tl.h - 110), ph = r(), col = [LIME, PINK, CYAN][i % 3];
          if (d < 0.5 + i * 0.15) continue;
          const p = ((d - i * 0.15) * 0.9 + ph) % 1;
          circle(g, x, y, 5, col);
          g.strokeStyle = col; g.globalAlpha = 1 - p; g.lineWidth = 2; g.beginPath(); g.arc(x, y, 6 + p * 30, 0, 7); g.stroke(); g.globalAlpha = 1;
        }
        g.restore();
        break;
      }
      case 'feed': {
        panel(g, tl, 'EVENTS');
        const ev = [['New crew', 'Lisbon \u2192 Kyoto', '$412', LIME], ['Upgrade', 'Crew plan', '$4', BLUE], ['New crew', 'Goa \u2192 Bali', '$268', LIME], ['Invite', '5 friends joined', '', CYAN], ['New crew', 'Oslo \u2192 Rome', '$530', LIME], ['Review', '\u2605\u2605\u2605\u2605\u2605', '', PINK]];
        g.save(); g.beginPath(); g.rect(tl.x, tl.y + 56, tl.w, tl.h - 66); g.clip();
        const sp = Math.max(0, d - 0.6) / 0.42, base = Math.floor(sp), fr = E.out5(sp - base);
        for (let j = -1; j < 4; j++) {
          const idx = ((base - j) % ev.length + ev.length) % ev.length, [a, b, c, col] = ev[idx];
          const y = tl.y + 72 + (j + fr) * 48;
          if (d < 0.6 && j >= 0) continue;
          circle(g, tl.x + 40, y + 14, 12, cmix(PANEL, col, 0.35)); circle(g, tl.x + 40, y + 14, 5, col);
          g.font = FONTS.sans(17, 700); g.fillStyle = TEXT; g.textBaseline = 'middle'; g.fillText(a, tl.x + 66, y + 7);
          g.font = FONTS.sans(14, 500); g.fillStyle = DIM; g.fillText(b, tl.x + 66, y + 26);
          g.font = FONTS.mono(16, 500); g.fillStyle = col; g.textAlign = 'right'; g.fillText(c, tl.x + tl.w - 26, y + 15); g.textAlign = 'left';
        }
        g.restore();
        break;
      }
    }
  }

  /* ---------- camera ---------- */
  const WIDE = [DW / 2, DH / 2, 1.04, 0];
  function rideCam(t) {
    const f = rideK(Math.min(t, T.ride[1])), [hx, hy] = ptAt(f);
    const z = mix(3.3, 2.5, seg(t, T.ride[0], T.ride[1]));
    return [hx + 60, hy + 10, z, -0.06 + 0.04 * Math.sin(t * 1.3)];
  }
  function camera(t) {
    if (t < T.whip[0]) return rideCam(t);
    if (t < T.whip[1]) { const k = E.io5(seg(t, ...T.whip)), a = rideCam(T.whip[0]); return [mix(a[0], WIDE[0], k), mix(a[1], WIDE[1], k), Math.exp(mix(Math.log(a[2]), Math.log(WIDE[2]), k)), mix(a[3], 0, k)]; }
    if (t < T.cuts[0]) return [WIDE[0] + (t - T.whip[1]) * 10, WIDE[1], WIDE[2] + (t - T.whip[1]) * 0.03, 0];
    if (t < T.back[0]) {
      const i = Math.min(3, Math.floor((t - T.cuts[0]) / 0.5)), lt = t - T.cuts[i], [tl, z] = CUTS[i];
      return [tl.x + tl.w / 2 + lt * 40 * (i % 2 ? -1 : 1), tl.y + tl.h / 2 + lt * 10, z * (1 + lt * 0.12), (i % 2 ? 0.02 : -0.02)];
    }
    const k = E.io5(seg(t, ...T.back)), [tl, z] = CUTS[3], from = [tl.x + tl.w / 2 + 20, tl.y + tl.h / 2 + 5, z * 1.06, 0];
    return [mix(from[0], WIDE[0], k), mix(from[1], WIDE[1], k), Math.exp(mix(Math.log(from[2]), Math.log(WIDE[2]), k)), 0];
  }

  function drawFilm(g, t) {
    const d = t - T.build;
    const amp = (t > T.slam ? 16 * Math.exp(-(t - T.slam) * 3.5) : 0) + (t > T.ride[1] && t < T.ride[1] + 0.4 ? 10 * Math.exp(-(t - T.ride[1]) * 8) : 0);
    const [sx, sy, sr] = shake(t, amp);
    g.translate(960 + sx, 540 + sy); g.rotate(sr); g.translate(-960, -540);

    if (t < T.suck[1]) {
      const [cx, cy, z, r] = camera(t);
      g.save(); g.translate(960, 540); g.scale(z, z); g.rotate(r); g.translate(-cx, -cy);
      // the opening ride starts from a single point on bare paper
      const lineIn = E.out(seg(t, T.ride[0] - 0.25, T.ride[0] + 0.25));
      TILES.forEach((tl, i) => {
        const isLine = tl === LT;
        let s = isLine ? lineIn : E.spring(t - T.build - 0.05 * i, 14, 7);
        if (s <= 0.001) return;
        // sucked into the middle at the end: spiralling in, smaller and smaller
        const sk = E.in(seg(t, T.suck[0] + 0.03 * (8 - i), T.suck[1] - 0.25 + 0.03 * (8 - i)));
        const cx0 = tl.x + tl.w / 2, cy0 = tl.y + tl.h / 2;
        g.save();
        g.translate(mix(cx0, DW / 2, sk), mix(cy0, DH / 2, sk)); g.rotate(sk * (i % 2 ? 2.2 : -2.2) + (1 - Math.min(1, s)) * (i % 2 ? 0.2 : -0.2));
        g.scale(s * (1 - sk), s * (1 - sk)); g.translate(-cx0, -cy0 + (isLine ? 0 : (1 - Math.min(1, s)) * 120));
        g.globalAlpha = clamp(s * 1.5) * (1 - seg(sk, 0.8, 1));
        drawTile(g, tl, t, d);
        g.restore();
      });
      // dashboard header
      const ha = E.out(seg(t, T.build + 0.2, T.build + 0.7)) * (1 - seg(t, T.suck[0], T.suck[0] + 0.2));
      if (ha > 0) {
        g.save(); g.globalAlpha = ha;
        g.font = FONTS.display(30, 800); g.fillStyle = TEXT; g.textBaseline = 'alphabetic'; g.fillText('kite', 0, 38);
        g.font = FONTS.sans(18, 600); g.fillStyle = DIM; g.fillText('Launch week \u00b7 Dec 14 \u2013 21', 90, 36);
        const lx = DW - 110; circle(g, lx, 30, 7, Math.floor(t * 2) % 2 ? LIME : '#5f7a1f'); g.font = FONTS.mono(16, 500); g.fillStyle = LIME; g.fillText('LIVE', lx + 18, 36);
        g.restore();
      }
      g.restore();
    }
    // the result slams in
    if (t >= T.suck[1] - 0.05) slam(g, t);
  }

  function slam(g, t) {
    const lt = t - T.slam;
    // a flash of light where the tiles vanished
    const fl = Math.exp(-Math.max(0, t - (T.suck[1] - 0.05)) * 10);
    if (lt < 0) { const gr = g.createRadialGradient(960, 540, 0, 960, 540, 260); gr.addColorStop(0, `rgba(198,255,61,${(0.7 * fl).toFixed(3)})`); gr.addColorStop(1, 'rgba(198,255,61,0)'); g.fillStyle = gr; g.fillRect(560, 140, 800, 800); circle(g, 960, 540, 14, LIME); return; }
    // particles burst
    const r = rng(31);
    for (let i = 0; i < 140; i++) {
      const a = r() * 6.283, sp = 300 + r() * 900, life = 0.8 + r() * 1.2, k = lt / life, col = [LIME, BLUE, PINK, CYAN, TEXT][i % 5], sz = 3 + r() * 6;
      if (k >= 1) continue;
      const dist = sp * (1 - Math.pow(1 - k, 3)) * life * 0.6;
      g.globalAlpha = 1 - k; g.fillStyle = col;
      const x = 960 + Math.cos(a) * dist, y = 520 + Math.sin(a) * dist * 0.75 + 80 * k * k;
      if (i % 3) g.fillRect(x - sz / 2, y - sz / 2, sz, sz); else circle(g, x, y, sz * 0.6, col);
    }
    g.globalAlpha = 1;
    // shockwave
    const sw = E.out(seg(lt, 0, 0.7)); if (sw < 1) { g.strokeStyle = `rgba(198,255,61,${(1 - sw).toFixed(3)})`; g.lineWidth = 6 * (1 - sw) + 1; g.beginPath(); g.arc(960, 520, 60 + sw * 700, 0, 7); g.stroke(); }
    // the number: slams in from huge, later its characters drop away
    const s = 1 + 2.2 * (1 - E.spring(lt, 17, 8));
    const str = '+312%';
    g.save(); g.translate(960, 560); g.scale(s, s);
    g.font = FONTS.display(250, 800); g.textBaseline = 'alphabetic';
    const ws = [...str].map((c) => g.measureText(c).width), tot = ws.reduce((a, b) => a + b, 0);
    let x = -tot / 2;
    [...str].forEach((c, i) => {
      const dk = seg(t, T.drop[0] + i * 0.07, T.drop[0] + 0.45 + i * 0.07), fall = E.in(dk);
      if (fall < 1) {
        g.save(); g.translate(x + ws[i] / 2, fall * 700); g.rotate(fall * (i % 2 ? 0.9 : -0.9)); g.globalAlpha = 1 - seg(dk, 0.6, 1);
        g.fillStyle = i === 0 || i === 4 ? LIME : TEXT; g.fillText(c, -ws[i] / 2, 0); g.restore();
      }
      x += ws[i];
    });
    g.restore();
    // the arrow and the label
    const la = E.out(seg(lt, 0.25, 0.6)) * (1 - E.in(seg(t, T.drop[0], T.drop[0] + 0.3)));
    if (la > 0) {
      g.save(); g.globalAlpha = la;
      g.font = FONTS.mono(26, 500); g.fillStyle = DIM; g.textAlign = 'center'; g.fillText('REVENUE \u00b7 LAUNCH WEEK VS. THE WEEK BEFORE', 960, 650 + (1 - la) * 20);
      g.restore();
    }
    // a line draws through where the number was, then shrinks to a dot
    const lk = E.io(seg(t, T.drop[0] + 0.25, T.drop[1])), dk = E.in(seg(t, ...T.dot));
    if (lk > 0 && dk < 1) {
      const x0 = mix(560, 960, dk), x1 = mix(560 + 800 * lk, 960, dk);
      g.strokeStyle = LIME; g.lineWidth = 6; g.beginPath(); g.moveTo(x0, 540); g.lineTo(x1, 540); g.stroke();
      circle(g, x1, 540, 10 * (1 - dk * 0.3), '#ffffff');
    }
    const pop = seg(t, T.dot[1] - 0.05, T.dot[1] + 0.25);
    if (pop > 0 && pop < 1) { circle(g, 960, 540, 10 * (1 - E.in(pop)), LIME); g.strokeStyle = `rgba(198,255,61,${(1 - pop).toFixed(3)})`; g.lineWidth = 3; g.beginPath(); g.arc(960, 540, 10 + pop * 80, 0, 7); g.stroke(); }
  }

  function overlay(g, t) {
    // HUD in the corners while the dashboard is up
    const a = E.out(seg(t, 0.4, 0.8)) * (1 - E.in(seg(t, T.suck[0], T.suck[0] + 0.3)));
    if (a > 0 && !Story.clean) {
      g.save(); g.globalAlpha = a; g.font = FONTS.mono(18, 500); g.textBaseline = 'alphabetic';
      g.fillStyle = Math.floor(t * 2) % 2 ? LIME : DIM; circle(g, 76, 1004, 6, g.fillStyle);
      g.fillStyle = TEXT; g.fillText('LIVE  ' + new Date(Date.UTC(2026, 11, 21, 21, 0, Math.floor(t * 9))).toISOString().slice(11, 19), 92, 1010);
      g.fillStyle = DIM; g.textAlign = 'right';
      g.fillText(Math.round(2481 + Math.max(0, t - 3) * 173).toLocaleString('en-US') + ' events', 1850, 1010);
      g.restore();
    }
    const e1 = seg(t, 11.55, 11.9);
    rise(g, 'launch week, in numbers', 960, 560, { cap: true, font: FONTS.display(64, 800), color: TEXT, k: seg(t, 10.7, 11.2), out: e1, align: 'center', stagger: 0.025 });
    rise(g, 'every number invented, every frame drawn in code', 960, 625, { cap: true, font: FONTS.serif(32, 300), color: LIME, k: seg(t, 10.85, 11.35), out: e1, align: 'center', stagger: 0.01 });
  }

  function post(g, t) {
    const near = (c, w) => E.bump(seg(t, c - w, c + w));
    let d = 0, sl = 0;
    T.cuts.concat([T.back[0]]).forEach((c) => { d += 16 * near(c, 0.06); sl = Math.max(sl, near(c, 0.05)); });
    d += 20 * near(T.ride[1], 0.08) + (t > T.slam ? 26 * Math.exp(-(t - T.slam) * 5) : 0) + 2.5 * pulse(t, 0.5, 14) * (t > T.build && t < T.suck[0] ? 1 : 0);
    if (d > 0.4) fx.rgb(g, d);
    if (sl > 0.05) fx.slices(g, Math.floor(t * 30) + 3, sl * 0.8, null, 10);
    if (t > T.slam && t < T.slam + 0.2) fx.slices(g, Math.floor(t * 30) + 41, 0.6 * (1 - (t - T.slam) / 0.2), null, 8);
  }

  add({
    id: 'spike', title: 'Spike', cat: 'Edits', dur: 12, bg: BG, accent: LIME, poster: 4.75,
    desc: 'Analytics as an action sequence. The camera rides the head of a revenue line, peak after peak, until it spikes straight up; then it whips out to the whole dashboard as it assembles: counters roll, bars spring up on the beat, the donut sweeps round, cities ping. Hard cuts punch into each widget before every tile is sucked into the middle and the result slams in.',
    tech: 'Edit · a live dashboard drawn in code · tracking camera on the data · hard cuts on the beat · RGB split and slice glitches · particle burst · 12 s',
    blur: { n: 4, shutter: 0.9 },
    sound: { bpm: 120, root: 43, scale: 'minor', style: 'hype', hits: [
      [0.3, 'whoosh', 0.6, 0], [0.95, 'pop', 0.6, 0], [1.45, 'pop', 0.6, 1], [2.05, 'pop', 0.7, 2], [2.0, 'riser', 1.0],
      [3.0, 'impact', 0.9], [3.05, 'whoosh', 1.0, 1], [3.1, 'clack', 0.6, 0], [3.15, 'clack', 0.5, 1], [3.2, 'clack', 0.5, 2], [3.25, 'clack', 0.5, 3], [3.4, 'tick', 0.6],
      [5.0, 'glitch', 0.9, 0], [5.5, 'glitch', 0.9, 1], [6.0, 'glitch', 0.9, 2], [6.5, 'glitch', 0.9, 3], [7.0, 'whoosh', 0.9, 1],
      [7.2, 'riser', 1.0], [7.5, 'whoosh', 0.8, 0], [T.slam, 'impact', 1.1], [T.slam, 'glitch', 0.7, 1],
      [9.55, 'tapestop', 0.8], [10.0, 'whoosh', 0.6, 0], [10.65, 'pop', 0.9, 3], [10.75, 'chime', 0.8, 1], [11.55, 'whoosh', 0.4, 1]] },
    draw: drawFilm,
    overlay,
    post
  });
})();
