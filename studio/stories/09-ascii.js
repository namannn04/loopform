/* ASCII: a gyroscope ray-marched in JavaScript and printed as characters in a terminal.
   The column count doubles twice, then the characters melt into pixels and the render comes out smooth.
   Code-art look. Also renders as a vertical reel. */
(function () {
  const { add, seg, E, mix, clamp, FONTS, circle, rise, rrect } = Story;

  const BG = '#07080c', WHITE = '#f3eee6', DIM = '#6b7080', TEAL = '#5ef2c9', PINK = '#ff7eb6', BUTTER = '#ffd36b';
  const RAMP = ' .:-=+*#%@';
  const MATS = [[94, 242, 201], [255, 126, 182], [255, 211, 107], [243, 238, 230]];   // outer, middle, inner ring, core
  const CHAR = 0.56;                                    // a monospace cell's width / height
  // timeline
  const T_OPEN = 0.2, T_RUN = 1.9, T_160 = 5.0, T_320 = 7.3, T_PIX = 9.0, T_END = 10.9, T_OUT = 12.7;
  const LAYOUT = {
    land: { small: { x: 360, y: 170, w: 1200, h: 700 }, big: { x: 160, y: 120, w: 1600, h: 840 }, hud: { x: 160, y: 1010 } },
    vert: { small: { x: 90, y: 330, w: 900, h: 1180 }, big: { x: 40, y: 250, w: 1000, h: 1420 }, hud: { x: 70, y: 150 } }
  };

  /* ---------- the scene: three gimbal rings and a core, as a signed distance ---------- */
  let M1, M2, M3, mat = 0;
  const rx = (a) => [1, 0, 0, 0, Math.cos(a), -Math.sin(a), 0, Math.sin(a), Math.cos(a)];
  const ry = (a) => [Math.cos(a), 0, Math.sin(a), 0, 1, 0, -Math.sin(a), 0, Math.cos(a)];
  const rz = (a) => [Math.cos(a), -Math.sin(a), 0, Math.sin(a), Math.cos(a), 0, 0, 0, 1];
  const mul = (a, b) => { const o = new Array(9); for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) o[i * 3 + j] = a[i * 3] * b[j] + a[i * 3 + 1] * b[3 + j] + a[i * 3 + 2] * b[6 + j]; return o; };
  function pose(t) {
    const base = mul(rx(0.55), rz(0.2));
    M1 = mul(base, ry(t * 0.9));
    M2 = mul(M1, rx(t * 1.4 + 0.6));
    M3 = mul(M2, rz(t * 2.1 + 1.2));
  }
  // torus lying in the ring's local XZ plane; local = Mᵀ p
  function torus(M, x, y, z, R, r) {
    const qx = M[0] * x + M[3] * y + M[6] * z, qy = M[1] * x + M[4] * y + M[7] * z, qz = M[2] * x + M[5] * y + M[8] * z;
    const a = Math.sqrt(qx * qx + qz * qz) - R; return Math.sqrt(a * a + qy * qy) - r;
  }
  function sdf(x, y, z) {
    let d = torus(M1, x, y, z, 1.0, 0.075); mat = 0;
    let e = torus(M2, x, y, z, 0.78, 0.07); if (e < d) { d = e; mat = 1; }
    e = torus(M3, x, y, z, 0.57, 0.065); if (e < d) { d = e; mat = 2; }
    e = Math.sqrt(x * x + y * y + z * z) - 0.2; if (e < d) { d = e; mat = 3; }
    return d;
  }
  const L = (() => { const v = [-0.5, 0.75, 0.6], n = Math.hypot(...v); return v.map((c) => c / n); })();
  /** ray-march a C×R grid for a panel of aspect `asp`; returns brightness (0…1, −1 = miss) and material per cell */
  function march(C, R, asp, zoom) {
    const B = new Float32Array(C * R), Mt = new Uint8Array(C * R);
    const ro = 2.15 / zoom, fl = 1.6;
    for (let j = 0; j < R; j++) for (let i = 0; i < C; i++) {
      const u = ((i + 0.5) / C - 0.5) * 2 * asp, v = -((j + 0.5) / R - 0.5) * 2;
      let dx = u, dy = v, dz = -fl; const n = Math.hypot(dx, dy, dz); dx /= n; dy /= n; dz /= n;
      let t = ro - 1.25, hit = false, px = 0, py = 0, pz = 0;
      for (let k = 0; k < 56; k++) {
        px = dx * t; py = dy * t; pz = ro + dz * t;
        const d = sdf(px, py, pz);
        if (d < 0.0025) { hit = true; break; }
        t += d; if (t > ro + 1.6) break;
      }
      const idx = j * C + i;
      if (!hit) { B[idx] = -1; continue; }
      const m = mat, h = 0.003;
      const nx = sdf(px + h, py, pz) - sdf(px - h, py, pz), ny = sdf(px, py + h, pz) - sdf(px, py - h, pz), nz = sdf(px, py, pz + h) - sdf(px, py, pz - h);
      const nl = Math.hypot(nx, ny, nz) || 1;
      const dif = Math.max(0, (nx * L[0] + ny * L[1] + nz * L[2]) / nl);
      const rim = Math.pow(1 - Math.max(0, -(nx * dx + ny * dy + nz * dz) / nl), 3);
      B[idx] = clamp(0.12 + 0.78 * dif + 0.35 * rim); Mt[idx] = m;
    }
    return { B, Mt };
  }

  /* ---------- drawing ---------- */
  let pixCanvas = null;
  function panelAt(t, st) {
    const Lt = LAYOUT[st.vertical ? 'vert' : 'land'];
    const k = E.io5(seg(t, T_320 - 0.3, T_320 + 0.5));
    const a = Lt.small, b = Lt.big;
    return { x: mix(a.x, b.x, k), y: mix(a.y, b.y, k), w: mix(a.w, b.w, k), h: mix(a.h, b.h, k) };
  }
  function colsAt(t) { return t < T_160 ? 80 : t < T_320 ? 160 : 320; }

  function drawFilm(g, t, st) {
    const open = E.spring(t - T_OPEN, 13, 7) * (1 - E.in(seg(t, T_END, T_END + 0.45)));
    if (open <= 0.01) return;
    const P = panelAt(t, st);
    const cx = P.x + P.w / 2, cy = P.y + P.h / 2;
    g.save(); g.translate(cx, cy); g.scale(open, open); g.translate(-cx, -cy);
    // the window
    rrect(g, P.x, P.y, P.w, P.h, 20); g.fillStyle = '#0e1017'; g.fill(); g.lineWidth = 1.5; g.strokeStyle = 'rgba(255,255,255,.09)'; g.stroke();
    ['#ff5f57', '#febc2e', '#28c840'].forEach((c, i) => circle(g, P.x + 30 + i * 22, P.y + 28, 6, c));
    g.font = FONTS.mono(15); g.fillStyle = DIM; g.textAlign = 'center'; g.fillText('ascii.py \u2014 zsh', cx, P.y + 33); g.textAlign = 'left';
    // the prompt and its log
    const head = 60;
    const cmd = 'python3 ascii.py --scene gyroscope';
    const typed = cmd.slice(0, Math.floor(clamp((t - 0.55) / 1.0) * cmd.length));
    g.font = FONTS.mono(st.vertical ? 22 : 19, 500);
    g.fillStyle = TEAL; g.fillText('~ $', P.x + 28, P.y + head + 26);
    g.fillStyle = WHITE; g.fillText(typed + (t < T_RUN && Math.floor(t * 2.5) % 2 ? '\u258d' : ''), P.x + 78, P.y + head + 26);
    const area = { x: P.x + 24, y: P.y + head + 52, w: P.w - 48, h: P.h - head - 76 };
    if (t > T_RUN - 0.2 && t < T_RUN + 0.1) { g.fillStyle = DIM; g.fillText('ray-marching 4 shapes\u2026', area.x + 4, area.y + 30); }
    // the render
    if (t >= T_RUN) {
      pose(t);
      const C = colsAt(t), cw = area.w / C, ch = cw / CHAR, R = Math.floor(area.h / ch);
      const reveal = E.out(seg(t, T_RUN, T_RUN + 0.5));                  // rows print top to bottom
      const { B, Mt } = march(C, R, (C * cw) / (R * ch), 1);
      const ox = area.x, oy = area.y + (area.h - R * ch) / 2;
      const pix = E.io(seg(t, T_PIX, T_PIX + 0.9));
      // a short glitch where the resolution changes
      const glitch = [T_160, T_320].some((tt) => t >= tt && t < tt + 0.12);
      if (pix < 1) {
        g.save(); g.globalAlpha = 1 - pix;
        g.font = `500 ${(ch * 0.92).toFixed(2)}px "IBM Plex Mono", monospace`; g.textBaseline = 'top';
        // bucket cells by colour so each bucket is one fillStyle
        const buckets = new Map();
        const rows = Math.floor(R * reveal);
        for (let j = 0; j < rows; j++) for (let i = 0; i < C; i++) {
          const b = B[j * C + i]; if (b < 0) continue;
          const lv = Math.min(9, Math.max(1, Math.round(b * 9)));
          const key = Mt[j * C + i] * 10 + lv;
          let arr = buckets.get(key); if (!arr) buckets.set(key, (arr = []));
          arr.push(i, j);
        }
        buckets.forEach((arr, key) => {
          const m = MATS[Math.floor(key / 10)], lv = key % 10, k = 0.35 + 0.65 * (lv / 9);
          g.fillStyle = `rgb(${Math.round(m[0] * k)},${Math.round(m[1] * k)},${Math.round(m[2] * k)})`;
          const c = RAMP[lv];
          for (let q = 0; q < arr.length; q += 2) g.fillText(c, ox + arr[q] * cw + (glitch && arr[q + 1] % 7 === 0 ? 14 : 0), oy + arr[q + 1] * ch);
        });
        g.restore();
      }
      if (pix > 0) {
        // the same render as pixels, smoothed up to the panel: the characters melt into an image
        if (!pixCanvas) pixCanvas = document.createElement('canvas');
        pixCanvas.width = C; pixCanvas.height = R;
        const pg = pixCanvas.getContext('2d'), img = pg.createImageData(C, R);
        for (let q = 0; q < C * R; q++) {
          const b = B[q], o = q * 4;
          if (b < 0) { img.data[o] = 14; img.data[o + 1] = 16; img.data[o + 2] = 23; img.data[o + 3] = 255; continue; }
          const m = MATS[Mt[q]], k = 0.18 + 0.95 * b;
          img.data[o] = Math.min(255, m[0] * k); img.data[o + 1] = Math.min(255, m[1] * k); img.data[o + 2] = Math.min(255, m[2] * k); img.data[o + 3] = 255;
        }
        pg.putImageData(img, 0, 0);
        g.save(); g.globalAlpha = pix; g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
        g.drawImage(pixCanvas, ox, oy, C * cw, R * ch); g.restore();
      }
    }
    g.restore();
  }

  /** "ascii" written in characters, for the end */
  let wordMask = null;
  function endCard(g, t, st) {
    const k = seg(t, T_END + 0.45, T_END + 1.25), out = E.in(seg(t, T_OUT - 0.1, T_OUT + 0.4));
    if (k <= 0 || out >= 1) return;
    const W = st.vertical ? 1080 : 1920, H = st.vertical ? 1920 : 1080;
    const C = st.vertical ? 80 : 130, cw = (W * 0.84) / C, ch = cw / CHAR;
    if (!wordMask || wordMask.C !== C) {
      const R = Math.round(C * (st.vertical ? 0.22 : 0.14)), c = document.createElement('canvas'); c.width = C; c.height = R;
      const x = c.getContext('2d'); x.fillStyle = '#fff'; x.font = `800 ${Math.round(R * 1.0)}px Unbounded`; x.letterSpacing = '1px'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('ascii', C / 2, R / 2 + 1);
      const d = x.getImageData(0, 0, C, R).data;
      wordMask = { C, R, a: Array.from({ length: C * R }, (_, q) => d[q * 4 + 3] / 255) };
    }
    const { R, a } = wordMask, ox = (W - C * cw) / 2, oy = H * (st.vertical ? 0.4 : 0.38) - (R * ch) / 2;
    g.save(); g.font = `500 ${(ch * 0.92).toFixed(2)}px "IBM Plex Mono", monospace`; g.textBaseline = 'top';
    for (let j = 0; j < R; j++) for (let i = 0; i < C; i++) {
      const v = a[j * C + i]; if (v < 0.08) continue;
      const sweep = clamp(k * 1.6 - (i / C) * 0.6);                    // types in left to right
      if (sweep <= 0) continue;
      const lv = Math.min(9, Math.max(1, Math.round(v * 9)));
      const flick = sweep < 1 ? RAMP[1 + ((i * 7 + j * 3 + Math.floor(t * 30)) % 9)] : RAMP[lv];
      g.globalAlpha = (1 - out) * clamp(sweep * 2);
      g.fillStyle = j / R < 0.5 ? TEAL : PINK;
      g.fillText(flick, ox + i * cw, oy + j * ch - out * 40);
    }
    g.restore();
  }

  function hud(g, t, st) {
    const Lt = LAYOUT[st.vertical ? 'vert' : 'land'], H0 = Lt.hud;
    const on = seg(t, T_RUN, T_RUN + 0.4) * (1 - seg(t, T_END - 0.3, T_END));
    if (!Story.clean && on > 0) {
      const C = colsAt(t), P = panelAt(t, st), cw = (P.w - 48) / C, R = Math.floor((P.h - 136) / (cw / CHAR));
      const pix = t > T_PIX;
      g.save(); g.globalAlpha = on; g.font = FONTS.mono(st.vertical ? 20 : 17, 500);
      const items = [['COLS', pix ? '\u2014' : String(C)], ['ROWS', pix ? '\u2014' : String(R)], ['RAYS / FRAME', (C * R).toLocaleString('en-US')], ['MODE', pix ? 'pixels' : 'characters']];
      let x = H0.x;
      const y = st.vertical ? H0.y : P.y + P.h + 52;
      items.forEach(([k, v]) => { g.fillStyle = DIM; g.fillText(k, x, y); g.fillStyle = WHITE; g.fillText(v, x, y + 26); x += st.vertical ? 230 : 250; });
      g.restore();
    }
    const capY = st.vertical ? 1740 : 1040;
    const cap = (str, a, b) => rise(g, str, st.vertical ? 540 : 960, capY, { cap: true, font: FONTS.serif(st.vertical ? 46 : 40, 300), color: WHITE, k: seg(t, a, a + 0.6), out: seg(t, b, b + 0.35), align: 'center', stagger: 0.015 });
    if (st.vertical) { cap('A gyroscope, drawn in ten characters.', 2.3, 6.9); cap('More columns. More detail.', 7.3, 8.8); cap('Until the characters disappear.', 9.0, 10.7); }
    rise(g, 'Every frame is ray-marched, one character at a time.', st.vertical ? 540 : 960, st.vertical ? 1100 : 760, { cap: true, font: FONTS.serif(st.vertical ? 42 : 40, 300), color: WHITE, k: seg(t, T_END + 0.9, T_END + 1.6), out: seg(t, T_OUT - 0.1, T_OUT + 0.3), align: 'center', stagger: 0.008 });
  }

  add({
    id: 'ascii', title: 'ASCII', dur: 14, bg: BG, accent: TEAL, poster: 6.2, reel: true, crf: 26,
    desc: 'A gyroscope ray-marched in plain JavaScript and printed as characters in a terminal. The columns double, then double again, and finally the characters melt into pixels and the render comes out smooth.',
    tech: 'Code art · JS ray-marching (signed distances) · 10-step character ramp · 80 → 160 → 320 columns · characters to pixels · 14 s, also 9:16',
    sound: { bpm: 100, root: 52, scale: 'minor', style: 'pulse', hits: [
      ...Array.from({ length: 22 }, (_, i) => [0.56 + i * 0.045, 'key', 0.35, i % 3]), [1.62, 'clack', 0.7, 0], [T_RUN, 'whoosh', 0.6, 0],
      [T_160, 'tick', 1.0], [T_160 + 0.06, 'clack', 0.6, 2], [T_320, 'tick', 1.0], [T_320 + 0.06, 'clack', 0.6, 2], [T_320, 'whoosh', 0.6, 0],
      [T_PIX, 'whoosh', 0.8, 1], [T_PIX + 0.5, 'chime', 0.9, 2], [T_END + 0.3, 'boom', 0.6], [T_END + 0.4, 'chime', 0.8, 3], [T_OUT, 'whoosh', 0.5, 1]] },
    draw(g, t, st) { drawFilm(g, t, st); endCard(g, t, st); },
    overlay: hud
  });
})();
