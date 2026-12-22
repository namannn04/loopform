/* Launch: a website showcase. A browser window flies in and a landing page builds itself; the cursor
   clicks the call to action and the page scrolls, every section sliding in as it arrives. Then the
   page tips over into an exploded 3D view, its layers lifting off one by one, falls back together,
   flips to dark mode with a circular reveal, and squeezes from desktop to tablet to phone, reflowing
   as it goes. The phone turns into the kite from the logo and flies away.
   "Kite" is a made-up product, drawn entirely in code. */
(function () {
  const { add, seg, E, cmix, mix, clamp, FONTS, circle, rrect, rise, shadow, pulse, rng } = Story;

  const BG = '#ebe7ff', INK = '#15122b', INDIGO = '#5b4cf0', CORAL = '#ff6b5a', SUN = '#ffc44d';
  const LIGHT = { bg: '#ffffff', ink: '#15122b', sub: '#6f6b88', card: '#f4f2ff', line: '#e6e3f5', btn: INK, btnInk: '#ffffff' };
  const DARK = { bg: '#0f0d1d', ink: '#f4f2ff', sub: '#a39fc4', card: '#1c1932', line: '#2a2645', btn: '#f4f2ff', btnInk: INK };

  /* ---------------- timeline ---------------- */
  const T = {
    winIn: [0.2, 1.0], intro: 0.7, cursorIn: 1.45, click1: 2.3, scrollA: [2.55, 4.0], scrollB: [4.0, 4.42],
    iso: [4.5, 5.0], lift: [4.85, 5.45], drop: [5.75, 6.1], isoOut: [6.0, 6.4],
    click2: 6.95, dark: [6.95, 7.5], tab: [7.8, 8.25], phone: [8.6, 9.05], phScroll: [9.2, 10.0], fly: [10.2, 11.2]
  };
  const SIZES = { desk: [1440, 860], tab: [900, 860], phone: [390, 800] };

  /* ---------------- the page, laid out for a width ---------------- */
  function page(vw) {
    const m = vw < 600 ? 'm' : vw < 1000 ? 't' : 'd';
    const pad = m === 'm' ? 22 : m === 't' ? 44 : 64, P = { m, vw, pad, els: [] };
    const el = (o) => (P.els.push(o), o);
    const navH = m === 'm' ? 64 : 76;
    el({ kind: 'nav', x: 0, y: 0, w: vw, h: navH, layer: 1 });
    let y = navH + (m === 'd' ? 70 : 40);
    const hs = m === 'd' ? 84 : m === 't' ? 66 : 42;
    const tw = m === 'd' ? vw * 0.47 : vw - pad * 2;
    el({ kind: 'head', x: pad, y, w: tw, h: hs * 2.4, size: hs, layer: 3 });
    el({ kind: 'sub', x: pad, y: y + hs * 2.45, w: tw, h: 60, size: m === 'm' ? 15 : 19, layer: 3 });
    const by = y + hs * 2.45 + (m === 'm' ? 70 : 84);
    el({ kind: 'cta', x: pad, y: by, w: m === 'm' ? 150 : 190, h: m === 'm' ? 48 : 58, layer: 4 });
    el({ kind: 'ghost', x: pad + (m === 'm' ? 162 : 206), y: by, w: m === 'm' ? 130 : 170, h: m === 'm' ? 48 : 58, layer: 4 });
    let heroEnd = by + 60;
    if (m === 'd') el({ kind: 'visual', x: vw * 0.54, y: navH + 34, w: vw * 0.46 - pad, h: 470, layer: 2 }), (heroEnd = Math.max(heroEnd, navH + 34 + 470));
    else { const vy = by + (m === 'm' ? 72 : 90), vh = m === 'm' ? 230 : 320; el({ kind: 'visual', x: pad, y: vy, w: vw - pad * 2, h: vh, layer: 2 }); heroEnd = vy + vh; }
    y = heroEnd + (m === 'm' ? 60 : 90);
    el({ kind: 'title', x: pad, y, w: vw - pad * 2, h: 50, text: 'Everything in one place', size: m === 'm' ? 26 : 38, layer: 2 });
    y += m === 'm' ? 60 : 80;
    const cols = m === 'd' ? 3 : m === 't' ? 2 : 1, gap = m === 'm' ? 14 : 22, cw = (vw - pad * 2 - gap * (cols - 1)) / cols, ch = m === 'm' ? 150 : 210;
    ['Shared plans', 'Split costs', 'Live map'].forEach((name, i) => el({ kind: 'feat', i, name, x: pad + (i % cols) * (cw + gap), y: y + Math.floor(i / cols) * (ch + gap), w: cw, h: ch, layer: 5 }));
    y += Math.ceil(3 / cols) * (ch + gap) + (m === 'm' ? 40 : 70);
    el({ kind: 'map', x: pad, y, w: vw - pad * 2, h: m === 'm' ? 280 : 380, layer: 2 });
    y += (m === 'm' ? 280 : 380) + (m === 'm' ? 40 : 70);
    const pc = m === 'm' ? 1 : 2, pw = (vw - pad * 2 - gap * (pc - 1)) / pc, phh = m === 'm' ? 190 : 230;
    [['Solo', 'Free'], ['Crew', '$4/mo']].forEach(([n, pr], i) => el({ kind: 'price', i, name: n, price: pr, x: pad + (i % pc) * (pw + gap), y: y + Math.floor(i / pc) * (phh + gap), w: pw, h: phh, layer: 3 }));
    y += Math.ceil(2 / pc) * (phh + gap) + 60;
    P.H = y;
    return P;
  }

  function kite(g, x, y, s, rot, col1 = CORAL, col2 = INDIGO) {
    g.save(); g.translate(x, y); g.rotate(rot); g.scale(s, s);
    g.beginPath(); g.moveTo(0, -1); g.lineTo(0.62, -0.2); g.lineTo(0, 1); g.closePath(); g.fillStyle = col1; g.fill();
    g.beginPath(); g.moveTo(0, -1); g.lineTo(-0.62, -0.2); g.lineTo(0, 1); g.closePath(); g.fillStyle = col2; g.fill();
    g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = 0.04; g.beginPath(); g.moveTo(-0.62, -0.2); g.lineTo(0.62, -0.2); g.stroke();
    g.restore();
  }

  /** draw one element of the page. k = its entrance (0..1), th = theme, S = extra state */
  function drawEl(g, e, P, th, k, S) {
    if (k <= 0) return;
    const m = P.m;
    g.save();
    const dy = (1 - E.out(k)) * 40; g.globalAlpha *= clamp(k * 1.6); g.translate(0, dy);
    switch (e.kind) {
      case 'nav': {
        g.fillStyle = th.bg; g.fillRect(0, 0, e.w, e.h);
        g.fillStyle = th.line; g.fillRect(0, e.h - 1, e.w, 1);
        kite(g, P.pad + 14, e.h / 2, 15, 0.5);
        g.font = FONTS.sans(m === 'm' ? 22 : 24, 800); g.fillStyle = th.ink; g.textBaseline = 'middle'; g.fillText('kite', P.pad + 36, e.h / 2 + 1);
        if (m !== 'm') { g.font = FONTS.sans(16, 600); g.fillStyle = th.sub; ['Trips', 'Groups', 'Pricing'].forEach((s, i) => g.fillText(s, e.w * (m === 'd' ? 0.36 : 0.3) + i * (m === 'd' ? 110 : 90), e.h / 2 + 1)); }
        // the dark mode toggle
        const tx = e.w - P.pad - (m === 'm' ? 66 : 196), ty = e.h / 2;
        S.toggle = [tx, ty];
        rrect(g, tx - 26, ty - 15, 52, 30, 15); g.fillStyle = th.card; g.fill();
        circle(g, tx - 11 + 22 * S.darkK, ty, 11, th.ink);
        if (m === 'm') { g.fillStyle = th.ink; for (let i = 0; i < 3; i++) g.fillRect(e.w - P.pad - 24, ty - 8 + i * 8, 24, 3); }
        else { rrect(g, e.w - P.pad - 150, ty - 22, 150, 44, 22); g.fillStyle = th.btn; g.fill(); g.font = FONTS.sans(16, 700); g.fillStyle = th.btnInk; g.textAlign = 'center'; g.fillText('Get the app', e.w - P.pad - 75, ty + 1); }
        break;
      }
      case 'head': {
        g.textBaseline = 'alphabetic';
        const lines = [['Trips, planned', 'sans'], ['together.', 'serif']];
        lines.forEach(([s, f], i) => {
          const kk = E.out(clamp(k * 1.6 - i * 0.35));
          g.save(); g.beginPath(); g.rect(e.x - 10, e.y + i * e.size * 1.12, e.w + 400, e.size * 1.25); g.clip();
          g.font = f === 'sans' ? FONTS.sans(e.size, 800) : FONTS.serif(e.size * 1.05, 400);
          g.fillStyle = f === 'serif' ? INDIGO : th.ink; if (f === 'serif' && th === DARK) g.fillStyle = '#a99cff';
          g.fillText(s, e.x, e.y + e.size * (1 + i * 1.12) + (1 - kk) * e.size * 1.2);
          g.restore();
        });
        break;
      }
      case 'sub':
        g.font = FONTS.sans(e.size, 500); g.fillStyle = th.sub; g.textBaseline = 'top';
        g.fillText(m === 'm' ? 'One plan for the whole group.' : 'One plan, one budget, one map for the whole group.', e.x, e.y);
        if (m !== 'm') g.fillText('No more 200-message chats.', e.x, e.y + e.size * 1.5);
        break;
      case 'cta': {
        const hv = S.hover || 0, s = 1 + hv * 0.06 - (S.press || 0) * 0.05;
        g.translate(e.x + e.w / 2, e.y + e.h / 2); g.scale(s, s);
        rrect(g, -e.w / 2, -e.h / 2, e.w, e.h, e.h / 2); g.fillStyle = cmix(th === DARK ? '#f4f2ff' : INK, INDIGO, hv); g.fill();
        if (S.ripple > 0 && S.ripple < 1) { g.save(); rrect(g, -e.w / 2, -e.h / 2, e.w, e.h, e.h / 2); g.clip(); circle(g, 0, 0, e.w * 0.9 * E.out(S.ripple), `rgba(255,255,255,${(0.45 * (1 - S.ripple)).toFixed(3)})`); g.restore(); }
        g.font = FONTS.sans(m === 'm' ? 15 : 18, 800); g.fillStyle = hv > 0.5 || th !== DARK ? '#ffffff' : INK; g.textAlign = 'center'; g.textBaseline = 'middle';
        g.fillText('Plan a trip  \u2192', 0, 1);
        break;
      }
      case 'ghost':
        rrect(g, e.x, e.y, e.w, e.h, e.h / 2); g.strokeStyle = th.line; g.lineWidth = 2; g.stroke();
        g.font = FONTS.sans(m === 'm' ? 15 : 18, 700); g.fillStyle = th.ink; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('See a demo', e.x + e.w / 2, e.y + e.h / 2 + 1);
        break;
      case 'visual': {
        rrect(g, e.x, e.y, e.w, e.h, m === 'm' ? 18 : 28); g.save(); g.clip();
        const gr = g.createLinearGradient(e.x, e.y, e.x, e.y + e.h); gr.addColorStop(0, '#7c6cff'); gr.addColorStop(0.6, '#ff8a7a'); gr.addColorStop(1, '#ffc78a'); g.fillStyle = gr; g.fillRect(e.x, e.y, e.w, e.h);
        circle(g, e.x + e.w * 0.7, e.y + e.h * 0.62, e.h * 0.2, '#fff1c9');
        g.fillStyle = 'rgba(255,255,255,.55)'; [[0.2, 0.25, 1], [0.62, 0.18, 0.7]].forEach(([cx, cy, sc]) => { const x = e.x + e.w * cx + S.t * 18 * sc, y = e.y + e.h * cy; circle(g, x, y, 22 * sc, 'rgba(255,255,255,.6)'); circle(g, x + 26 * sc, y - 8 * sc, 28 * sc, 'rgba(255,255,255,.6)'); circle(g, x + 56 * sc, y, 20 * sc, 'rgba(255,255,255,.6)'); });
        g.fillStyle = '#3b2d8a'; g.beginPath(); g.moveTo(e.x, e.y + e.h); g.lineTo(e.x, e.y + e.h * 0.78); g.quadraticCurveTo(e.x + e.w * 0.3, e.y + e.h * 0.6, e.x + e.w * 0.6, e.y + e.h * 0.8); g.quadraticCurveTo(e.x + e.w * 0.85, e.y + e.h * 0.9, e.x + e.w, e.y + e.h * 0.74); g.lineTo(e.x + e.w, e.y + e.h); g.fill();
        // a kite on its string, bobbing
        const kx = e.x + e.w * 0.38 + Math.sin(S.t * 1.7) * 14, ky = e.y + e.h * 0.32 + Math.cos(S.t * 2.1) * 10;
        g.strokeStyle = 'rgba(255,255,255,.8)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(kx, ky + 30); g.quadraticCurveTo(kx + e.w * 0.1, ky + e.h * 0.4, e.x + e.w * 0.55, e.y + e.h); g.stroke();
        g.beginPath(); g.moveTo(kx, ky + 30); for (let i = 1; i <= 8; i++) g.lineTo(kx - i * 7 + Math.sin(S.t * 6 + i) * 5, ky + 30 + i * 9); g.stroke();
        kite(g, kx, ky, 34, 0.15 + Math.sin(S.t * 1.3) * 0.12, '#ffffff', SUN);
        // a floating booking chip
        if (m !== 'm') {
          const cx = e.x + 26, cy = e.y + e.h - 96;
          rrect(g, cx, cy, 250, 70, 16); g.fillStyle = 'rgba(255,255,255,.92)'; g.fill();
          circle(g, cx + 35, cy + 35, 18, INDIGO); g.font = FONTS.sans(15, 800); g.fillStyle = INK; g.textBaseline = 'middle'; g.fillText('Lisbon \u2192 Kyoto', cx + 64, cy + 26);
          g.font = FONTS.sans(13, 600); g.fillStyle = '#6f6b88'; g.fillText('6 friends \u00b7 12 days', cx + 64, cy + 47);
        }
        g.restore();
        break;
      }
      case 'title':
        g.font = FONTS.sans(e.size, 800); g.fillStyle = th.ink; g.textBaseline = 'top'; g.fillText(e.text, e.x, e.y);
        break;
      case 'feat': {
        rrect(g, e.x, e.y, e.w, e.h, 22); g.fillStyle = th.card; g.fill();
        const ix = e.x + 26, iy = e.y + 28, col = [INDIGO, CORAL, '#22b07d'][e.i];
        rrect(g, ix, iy, 54, 54, 16); g.fillStyle = col; g.fill();
        g.strokeStyle = '#fff'; g.fillStyle = '#fff'; g.lineWidth = 3;
        if (e.i === 0) { g.strokeRect(ix + 14, iy + 16, 26, 24); g.fillRect(ix + 14, iy + 16, 26, 6); }
        if (e.i === 1) { circle(g, ix + 22, iy + 30, 9, '#fff'); circle(g, ix + 33, iy + 24, 9, 'rgba(255,255,255,.7)'); }
        if (e.i === 2) { g.beginPath(); g.arc(ix + 27, iy + 23, 10, Math.PI, 0); g.lineTo(ix + 27, iy + 42); g.closePath(); g.fill(); circle(g, ix + 27, iy + 23, 4, col); }
        g.font = FONTS.sans(m === 'm' ? 19 : 22, 800); g.fillStyle = th.ink; g.textBaseline = 'alphabetic'; g.fillText(e.name, e.x + 26, e.y + (m === 'm' ? 116 : 122));
        g.font = FONTS.sans(15, 500); g.fillStyle = th.sub; g.fillText(['Everyone edits, nobody loses track.', 'Who paid what, settled in a tap.', 'See where the crew is, live.'][e.i], e.x + 26, e.y + (m === 'm' ? 140 : 152));
        if (m !== 'm') { rrect(g, e.x + 26, e.y + 172, e.w * 0.5, 8, 4); g.fillStyle = th.line; g.fill(); rrect(g, e.x + 26, e.y + 172, e.w * 0.5 * (0.4 + 0.2 * e.i) * k, 8, 4); g.fillStyle = col; g.fill(); }
        break;
      }
      case 'map': {
        rrect(g, e.x, e.y, e.w, e.h, 26); g.fillStyle = '#17133a'; g.fill();
        g.save(); rrect(g, e.x, e.y, e.w, e.h, 26); g.clip();
        const step = m === 'm' ? 11 : 14;
        for (let yy = e.y + 20; yy < e.y + e.h - 10; yy += step) for (let xx = e.x + 20; xx < e.x + e.w - 10; xx += step) {
          const u = (xx - e.x) / e.w, v = (yy - e.y) / e.h;
          const land = Math.sin(u * 9.1 + 1.3) * Math.cos(v * 6.3 - 0.4) + Math.sin(u * 23 + v * 7) * 0.35 + (v > 0.15 && v < 0.85 ? 0.35 : -0.6);
          if (land > 0.3) circle(g, xx, yy, 2.4, 'rgba(164,150,255,.45)');
        }
        const ax = e.x + e.w * 0.16, ay = e.y + e.h * 0.4, bx = e.x + e.w * 0.84, by = e.y + e.h * 0.48, p = E.io(k);
        g.strokeStyle = CORAL; g.lineWidth = 3; g.setLineDash([2, 9]); g.beginPath();
        const qx = (ax + bx) / 2, qy = Math.min(ay, by) - e.h * 0.4;
        for (let i = 0; i <= 40 * p; i++) { const s = i / 40, x = (1 - s) * (1 - s) * ax + 2 * (1 - s) * s * qx + s * s * bx, y = (1 - s) * (1 - s) * ay + 2 * (1 - s) * s * qy + s * s * by; i ? g.lineTo(x, y) : g.moveTo(x, y); }
        g.stroke(); g.setLineDash([]);
        circle(g, ax, ay, 8, CORAL); circle(g, bx, by, 8 * E.back(seg(p, 0.9, 1)), SUN);
        const s = p, hx = (1 - s) * (1 - s) * ax + 2 * (1 - s) * s * qx + s * s * bx, hy = (1 - s) * (1 - s) * ay + 2 * (1 - s) * s * qy + s * s * by;
        if (p > 0 && p < 1) kite(g, hx, hy, 14, Math.atan2(by - qy, bx - qx) * s + Math.atan2(qy - ay, qx - ax) * (1 - s) + Math.PI / 2, '#fff', CORAL);
        g.font = FONTS.sans(m === 'm' ? 15 : 18, 800); g.fillStyle = '#fff'; g.textBaseline = 'alphabetic';
        g.fillText('Lisbon', ax - 20, ay + 34); g.textAlign = 'right'; g.fillText('Kyoto', bx + 20, by + 34);
        g.restore();
        break;
      }
      case 'price': {
        const hl = e.i === 1;
        rrect(g, e.x, e.y, e.w, e.h, 24); g.fillStyle = hl ? INDIGO : th.card; g.fill();
        g.font = FONTS.sans(18, 700); g.fillStyle = hl ? '#d9d4ff' : th.sub; g.textBaseline = 'alphabetic'; g.fillText(e.name, e.x + 28, e.y + 46);
        g.font = FONTS.sans(m === 'm' ? 38 : 48, 800); g.fillStyle = hl ? '#fff' : th.ink; g.fillText(e.price, e.x + 28, e.y + (m === 'm' ? 100 : 112));
        rrect(g, e.x + 28, e.y + e.h - 70, m === 'm' ? e.w - 56 : 170, 46, 23); g.fillStyle = hl ? '#fff' : th.btn; g.fill();
        g.font = FONTS.sans(15, 800); g.fillStyle = hl ? INDIGO : th.btnInk; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(hl ? 'Start the crew' : 'Start free', e.x + 28 + (m === 'm' ? e.w - 56 : 170) / 2, e.y + e.h - 46);
        break;
      }
    }
    g.restore();
  }

  /** the whole page into a vw×vh viewport at the given scroll */
  function drawPage(g, P, vh, scroll, th, S, only) {
    if (only == null) { g.fillStyle = th.bg; g.fillRect(0, 0, P.vw, vh); }
    g.save(); g.beginPath(); g.rect(0, 0, P.vw, vh); g.clip();
    for (const e of P.els) {
      if (only != null && e.layer !== only) continue;
      const isNav = e.kind === 'nav';
      const top = isNav ? 0 : e.y - scroll;
      if (top > vh || top + e.h < -40) continue;
      // hero: timed entrance; below the fold: revealed as it scrolls into view
      const timed = E.out(seg(S.t, T.intro + (e.layer - 1) * 0.12, T.intro + 0.55 + (e.layer - 1) * 0.12));
      const k = e.y < 560 || isNav ? timed : Math.min(clamp((scroll + vh * 0.98 - e.y) / 220), E.out(seg(S.t, T.intro + 0.5, T.intro + 1.1)));
      g.save(); if (!isNav) g.translate(0, -scroll);
      drawEl(g, e, P, th, k, S);
      g.restore();
    }
    g.restore();
  }

  /* ---------------- state over time ---------------- */
  function winSize(t) {
    const a = E.spring(t - T.tab[0], 13, 7), b = E.spring(t - T.phone[0], 13, 7);
    const w = mix(mix(SIZES.desk[0], SIZES.tab[0], a), SIZES.phone[0], b), h = mix(mix(SIZES.desk[1], SIZES.tab[1], a), SIZES.phone[1], b);
    return [w, h, clamp(b)];
  }
  function scrollAt(t, P, vh) {
    const max = Math.max(0, P.H - vh);
    if (t < T.scrollA[0]) return 0;
    if (t < T.scrollA[1]) return E.io(seg(t, ...T.scrollA)) * max * 0.82;
    if (t < T.phScroll[0]) return (1 - E.io(seg(t, ...T.scrollB))) * max * 0.82;
    return E.io5(seg(t, T.phScroll[0], T.phScroll[1] - 0.3)) * max * (1 - E.io(seg(t, T.phScroll[1] - 0.25, T.fly[0] + 0.1)));
  }
  /** cursor keyframes in viewport coordinates */
  function cursor(t, P, S) {
    const cta = P.els.find((e) => e.kind === 'cta'), tg = S.toggle || [P.vw - 260, 38];
    const K = [[T.cursorIn, P.vw + 60, 700], [T.click1 - 0.25, cta.x + cta.w * 0.6, cta.y + cta.h * 0.6], [T.click1 + 0.35, cta.x + cta.w * 0.6, cta.y + cta.h * 0.6], [T.scrollA[1], P.vw * 0.72, 520],
      [T.click2 - 0.45, P.vw * 0.6, 300], [T.click2 - 0.1, tg[0] + 4, tg[1] + 2], [T.dark[1] + 0.2, tg[0] + 4, tg[1] + 2], [T.tab[0], P.vw + 80, 300]];
    if (t < K[0][0] || t > K[K.length - 1][0]) return null;
    for (let i = 0; i < K.length - 1; i++) if (t <= K[i + 1][0]) { const k = E.io(seg(t, K[i][0], K[i + 1][0])); return [mix(K[i][1], K[i + 1][1], k), mix(K[i][2], K[i + 1][2], k)]; }
    return null;
  }
  function drawCursor(g, x, y, press) {
    g.save(); g.translate(x, y); g.scale(1.5 - press * 0.2, 1.5 - press * 0.2);
    g.beginPath(); g.moveTo(0, 0); g.lineTo(0, 22); g.lineTo(6, 17); g.lineTo(10, 26); g.lineTo(14, 24); g.lineTo(10, 15.5); g.lineTo(17, 15.5); g.closePath();
    g.fillStyle = INK; g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 1.8; g.stroke();
    g.restore();
  }

  /* ---------------- the film ---------------- */
  function drawFilm(g, t) {
    const [vw, vhTot, phoneK] = winSize(t);
    const bar = 46 * (1 - phoneK), vh = vhTot - bar;
    const P = page(vw);
    const darkK = E.io(seg(t, T.dark[0], T.dark[1]));
    const S = { t, darkK, hover: E.out(seg(t, T.click1 - 0.3, T.click1 - 0.1)) * (1 - E.in(seg(t, T.click1 + 0.4, T.click1 + 0.6))), press: E.bump(seg(t, T.click1 - 0.04, T.click1 + 0.1)), ripple: seg(t, T.click1, T.click1 + 0.5) };
    const scroll = scrollAt(t, P, vh);

    // the window's own motion: in, exploded, out
    const inK = E.spring(t - T.winIn[0], 11, 6.2), isoK = E.io(seg(t, ...T.iso)) * (1 - E.io(seg(t, ...T.isoOut)));
    const flyK = E.in(seg(t, T.fly[0], T.fly[0] + 0.45));
    if (inK <= 0.001) return;
    const W0 = vw + 20, H0 = vhTot;
    g.save();
    // camera: zoom on clicks, push in a touch while it scrolls
    const cam = 1 + 0.035 * Math.exp(-Math.max(0, t - T.click1) * 7) * (t > T.click1 ? 1 : 0) + 0.035 * Math.exp(-Math.max(0, t - T.click2) * 7) * (t > T.click2 ? 1 : 0)
      + 0.07 * E.bump(seg(t, T.scrollA[0], T.scrollB[1])) + (phoneK > 0 ? 0.12 * phoneK : 0);
    g.translate(960, 540 - flyK * 40 + isoK * 70); g.scale(cam, cam);
    // flying in: from tilted and small; flying out as a kite
    const rot = (1 - E.out(seg(t, T.winIn[0], T.winIn[1] + 0.3))) * -0.5 + E.io(seg(t, T.phScroll[1], T.fly[0] + 0.3)) * 0.18;
    const sc = inK * (1 - flyK * 0.9);
    g.rotate(rot); g.scale(sc, sc);
    // isometric tilt for the exploded view
    if (isoK > 0) { const s = mix(1, 0.74, isoK); g.transform(mix(1, 0.866 * s, isoK), mix(0, 0.5 * s, isoK), mix(0, -0.866 * s, isoK), mix(1, 0.5 * s, isoK), 0, 0); }
    g.translate(-W0 / 2, -H0 / 2);

    // the device morphs into the kite at the end
    if (flyK > 0.6) { g.restore(); kiteOut(g, t); return; }
    const fade = 1 - seg(flyK, 0.3, 0.6);
    g.globalAlpha = fade;
    const rad = mix(16, 54, phoneK);
    // drop shadow
    if (isoK < 0.5) { g.save(); g.shadowColor = 'rgba(40,20,120,.28)'; g.shadowBlur = 80; g.shadowOffsetY = 30; rrect(g, 0, 0, W0, H0 + phoneK * 20, rad); g.fillStyle = '#fff'; g.fill(); g.restore(); }
    else { g.fillStyle = 'rgba(40,20,120,.16)'; rrect(g, 30, 40, W0, H0, rad); g.fill(); }
    // frame: browser chrome, or a phone bezel
    rrect(g, 0, 0, W0, H0 + phoneK * 20, rad); g.fillStyle = cmix('#f4f3f9', '#111018', phoneK); g.fill();
    if (bar > 2) {
      g.save(); g.globalAlpha *= 1 - phoneK;
      ['#ff5f57', '#febc2e', '#28c840'].forEach((c, i) => circle(g, 26 + i * 22, bar / 2, 7, c));
      const uw = Math.min(460, vw * 0.45); rrect(g, W0 / 2 - uw / 2, bar / 2 - 15, uw, 30, 15); g.fillStyle = '#e6e4ef'; g.fill();
      g.font = FONTS.sans(15, 600); g.fillStyle = '#6f6b88'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('\u25cf  kite.trips', W0 / 2, bar / 2 + 1);
      g.restore();
    }
    const ox = 10, oy = bar + phoneK * 10;
    g.save(); g.translate(ox, oy);
    if (isoK <= 0.02) { rrect(g, 0, 0, vw, vh, phoneK * 42); g.clip(); }
    if (isoK > 0.02) exploded(g, P, vh, t, S, isoK);
    else {
      drawPage(g, P, vh, scroll, LIGHT, S);
      if (darkK > 0) {
        // dark mode spreads out from the toggle in a circle
        const [tx, ty] = S.toggle || [vw - 200, 38];
        g.save(); g.beginPath(); g.arc(tx, ty, darkK * Math.hypot(vw, vh) * 1.05, 0, 7); g.clip();
        drawPage(g, P, vh, scroll, DARK, S); g.restore();
      }
    }
    // phone notch
    if (phoneK > 0.05) { rrect(g, vw / 2 - 60, 8, 120, 30 * phoneK, 15); g.fillStyle = '#111018'; g.fill(); }
    // the cursor
    const c = cursor(t, P, S);
    if (c && isoK < 0.02) drawCursor(g, c[0], c[1], S.press + E.bump(seg(t, T.click2 - 0.04, T.click2 + 0.1)));
    if (S.ripple > 0 && S.ripple < 1 && c) { g.strokeStyle = `rgba(91,76,240,${(1 - S.ripple).toFixed(3)})`; g.lineWidth = 3; g.beginPath(); g.arc(c[0], c[1], 10 + 50 * E.out(S.ripple), 0, 7); g.stroke(); }
    const r2 = seg(t, T.click2, T.click2 + 0.5); if (r2 > 0 && r2 < 1 && c) { g.strokeStyle = `rgba(255,107,90,${(1 - r2).toFixed(3)})`; g.lineWidth = 3; g.beginPath(); g.arc(c[0], c[1], 10 + 50 * E.out(r2), 0, 7); g.stroke(); }
    g.restore();
    g.restore();
  }

  /** the exploded view: page layers lift off the plane one after another */
  function exploded(g, P, vh, t, S, isoK) {
    const th = LIGHT;
    g.fillStyle = th.bg; g.fillRect(0, 0, P.vw, vh);
    // a faint grid on the base plane
    g.strokeStyle = 'rgba(91,76,240,.12)'; g.lineWidth = 1;
    for (let x = 0; x < P.vw; x += 40) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, vh); g.stroke(); }
    for (let y = 0; y < vh; y += 40) { g.beginPath(); g.moveTo(0, y); g.lineTo(P.vw, y); g.stroke(); }
    const S2 = Object.assign({}, S, { t: Math.max(t, 2) });
    for (let L = 1; L <= 5; L++) {
      const lift = E.spring(t - T.lift[0] - (L - 1) * 0.1, 14, 7) * (1 - E.io(seg(t, ...T.drop))) * isoK;
      const z = lift * (30 + L * 30) + Math.sin(t * 3 + L) * 6 * lift;
      // shadow on the plane, then the layer lifted straight up (towards the viewer's up = -x-y in page space)
      g.save(); g.globalAlpha *= 0.07 * lift; g.translate(z * 0.15, z * 0.15); drawPage(g, P, vh, 0, { ...th, bg: 'transparent' }, S2, L); g.restore();
      g.save(); g.translate(-z, -z);
      if (L > 1 && lift > 0.05) { g.fillStyle = `rgba(255,255,255,${(0.1 * lift).toFixed(3)})`; g.fillRect(0, 0, P.vw, vh); }
      drawPage(g, P, vh, 0, th, S2, L);
      // an outline on each layer so it reads as a sheet of glass
      if (lift > 0.05) { g.strokeStyle = `rgba(91,76,240,${(0.5 * lift).toFixed(3)})`; g.lineWidth = 2; g.setLineDash([8, 8]); g.strokeRect(2, 2, P.vw - 4, vh - 4); g.setLineDash([]); }
      g.restore();
    }
  }

  /** the phone shrinks into the kite from the logo, which flies off up and to the right */
  function kiteOut(g, t) {
    const k = seg(t, T.fly[0] + 0.4, T.fly[1] + 0.3), p = E.in(k);
    const x = mix(960, 1500, p) + Math.sin(k * 9) * 30 * (1 - p), y = mix(500, -220, p);
    const s = mix(150, 90, p) * E.back(seg(t, T.fly[0] + 0.36, T.fly[0] + 0.62), 2);
    // the string and tail trail behind it
    g.strokeStyle = INK; g.lineWidth = 3;
    g.beginPath(); g.moveTo(x, y + s);
    for (let i = 1; i <= 12; i++) g.lineTo(x - i * 9 * (1 + p) + Math.sin(t * 9 + i * 0.8) * 10, y + s + i * 18);
    g.stroke();
    for (let i = 2; i <= 12; i += 3) { const bx = x - i * 9 * (1 + p) + Math.sin(t * 9 + i * 0.8) * 10, by = y + s + i * 18; g.fillStyle = i % 2 ? CORAL : INDIGO; g.save(); g.translate(bx, by); g.rotate(0.8); g.fillRect(-7, -4, 14, 8); g.restore(); }
    kite(g, x, y, s, 0.35 + Math.sin(t * 5) * 0.1);
  }

  function overlay(g, t) {
    // chapter tag, top left
    const CH = [[0.8, 'Hero'], [T.scrollA[0], 'Scroll'], [T.iso[0], 'Layers'], [T.click2 - 0.4, 'Dark mode'], [T.tab[0], 'Responsive']];
    let i = -1; CH.forEach(([ct], j) => { if (t >= ct) i = j; });
    if (i >= 0 && t < T.fly[0]) {
      const k = seg(t, CH[i][0], CH[i][0] + 0.4), out = seg(t, T.fly[0] - 0.3, T.fly[0]);
      rise(g, `0${i + 1}`, 70, 92, { cap: true, font: FONTS.mono(22, 500), color: INDIGO, k, out });
      rise(g, CH[i][1].toUpperCase(), 116, 92, { cap: true, font: FONTS.mono(22, 500), color: INK, k, out, stagger: 0.02 });
    }
    // width readout while it squeezes
    const [vw] = winSize(t);
    const ra = seg(t, T.tab[0] - 0.2, T.tab[0]) * (1 - seg(t, T.phScroll[0], T.phScroll[0] + 0.3));
    if (ra > 0) {
      g.save(); g.globalAlpha = ra; g.font = FONTS.mono(24, 500); g.fillStyle = INK; g.textAlign = 'center';
      const cam = 1 + 0.12 * clamp(winSize(t)[2]);
      const half = (vw / 2 + 10) * cam;
      g.fillText(Math.round(vw) + ' px', 960, 1060);
      g.strokeStyle = INK; g.lineWidth = 2; g.beginPath(); g.moveTo(960 - half, 1036); g.lineTo(960 - 80, 1036); g.moveTo(960 + 80, 1036); g.lineTo(960 + half, 1036);
      g.moveTo(960 - half, 1026); g.lineTo(960 - half, 1046); g.moveTo(960 + half, 1026); g.lineTo(960 + half, 1046); g.stroke();
      g.restore();
    }
    // end card
    const e1 = seg(t, 11.55, 11.9);
    rise(g, 'kite.trips', 960, 560, { cap: true, font: FONTS.display(96, 800), color: INK, k: seg(t, 10.95, 11.4), out: e1, align: 'center', stagger: 0.04 });
    rise(g, 'landing page \u00b7 designed and animated', 960, 630, { cap: true, font: FONTS.serif(40, 400), color: INDIGO, k: seg(t, 11.05, 11.5), out: e1, align: 'center', stagger: 0.015 });
  }

  add({
    id: 'launch', title: 'Launch', cat: 'Edits', dur: 12, bg: BG, accent: INDIGO, poster: 5.3,
    desc: 'A website showcase. A browser flies in and a landing page builds itself; the cursor clicks, the page scrolls and every section slides in as it arrives. Then it tips into an exploded 3D view, layer by layer, falls back together, flips to dark mode and squeezes from desktop to phone, reflowing as it goes, before it flies off as the kite from its logo.',
    tech: 'Edit · a responsive page laid out in code at every width · scroll-linked reveals · isometric exploded view · circular dark-mode reveal · motion blur · 12 s',
    blur: { n: 4, shutter: 0.8 },
    sound: { bpm: 120, root: 50, scale: 'major', style: 'pulse', hits: [
      [0.2, 'whoosh', 0.8, 0], [0.75, 'pop', 0.6, 0], [0.87, 'pop', 0.5, 1], [0.99, 'pop', 0.5, 2], [1.11, 'pop', 0.5, 3],
      [2.3, 'click', 1.0], [2.55, 'whoosh', 0.6, 1], [4.0, 'whoosh', 0.9, 0], [3.9, 'riser', 0.8],
      [4.9, 'thock', 0.7, 0], [5.0, 'thock', 0.6, 1], [5.1, 'thock', 0.6, 2], [5.2, 'thock', 0.6, 3], [5.3, 'chime', 0.6, 1], [5.85, 'whoosh', 0.7, 1], [6.1, 'impact', 0.6],
      [6.95, 'click', 1.0], [7.0, 'whoosh', 0.6, 1], [7.05, 'chime', 0.7, 2], [7.8, 'squish', 0.8], [8.6, 'squish', 0.8], [8.65, 'chime', 0.6, 3],
      [9.2, 'whoosh', 0.7, 1], [10.3, 'whoosh', 0.8, 0], [10.55, 'pop', 0.8, 2], [10.8, 'chime', 0.8, 0], [11.55, 'whoosh', 0.5, 1]] },
    draw: drawFilm,
    overlay
  });
})();
