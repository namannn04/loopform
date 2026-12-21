/* Portrait: a photo of you, broken into thousands of 3D particles that swirl in, turn, get scanned,
   and resolve into the real photo with your name behind it. Code-art look; also renders as a vertical reel.

   The photo comes from studio/assets/portrait.js (window.PORTRAIT = { src: 'data:image/jpeg;base64,…', name, role, handle }),
   embedded as a data URL so the headless renderer may read its pixels. Without that file, this film is skipped.
   Best photo: head and shoulders, facing the camera, on a plain background. */
(function () {
  if (!window.PORTRAIT) return;
  const { add, seg, E, rng, mix, clamp, FONTS, circle, rise, rrect } = Story;
  const PT = window.PORTRAIT;

  const BG = '#07080c', WHITE = '#f3eee6', DIM = '#6b7080', CORAL = '#ff5a4a', PINK = '#ff7eb6';
  const GW = 190;                                   // sampling grid width (height follows the photo)
  const LAYOUT = {
    land: Object.assign({ cx: 1180, cy: 560, h: 900, name: { x: 960, y: 560, size: 300 }, hud: { x: 120, y: 150 }, tag: { x: 120, y: 900 } }, (PT.layout || {}).land),
    vert: Object.assign({ cx: 540, cy: 900, h: 1180, name: { x: 540, y: 760, size: 210 }, hud: { x: 70, y: 150 }, tag: { x: 70, y: 1660 } }, (PT.layout || {}).vert)
  };

  const img = new Image();
  let ready = false, pts = [], gridH = 0, aspect = 1, silhouette = null, photo = null, cutout = true;
  img.onload = () => { ready = true; };
  img.src = PT.src;
  // an exact silhouette, if the subject comes with one (white = subject); otherwise the background is guessed
  const maskImg = PT.mask ? new Image() : null;
  if (maskImg) { maskImg.src = PT.mask; Story.pending.push(maskImg.decode().catch(() => {})); }
  const maskData = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.drawImage(maskImg, 0, 0, w, h); return x.getImageData(0, 0, w, h).data; };
  // the renderer waits for the photo before drawing frames
  Story.pending.push(img.decode().catch(() => {}));

  function setup() {
    aspect = img.naturalHeight / img.naturalWidth;
    gridH = Math.round(GW * aspect);
    const c = document.createElement('canvas'); c.width = GW; c.height = gridH;
    const x = c.getContext('2d'); x.drawImage(img, 0, 0, GW, gridH);
    const d = x.getImageData(0, 0, GW, gridH).data;
    // background colour: the median of the border pixels
    const border = [];
    for (let i = 0; i < GW; i++) border.push(i, i + (gridH - 1) * GW);
    for (let j = 0; j < gridH; j++) border.push(j * GW, j * GW + GW - 1);
    const med = [0, 1, 2].map((k) => border.map((q) => d[q * 4 + k]).sort((a, b) => a - b)[border.length >> 1]);
    const mask = new Uint8Array(GW * gridH);
    const md0 = maskImg ? maskData(GW, gridH) : null;
    for (let q = 0; q < GW * gridH; q++) {
      if (md0) { mask[q] = md0[q * 4] > 127 ? 1 : 0; continue; }
      const dist = Math.hypot(d[q * 4] - med[0], d[q * 4 + 1] - med[1], d[q * 4 + 2] - med[2]);
      mask[q] = dist > (PT.threshold || 38) ? 1 : 0;
    }
    // keep the largest blob roughly: drop isolated pixels
    const keep = (q) => mask[q] && (mask[q - 1] + mask[q + 1] + mask[q - GW] + mask[q + GW] >= 2);
    const r = rng(4);
    pts = [];
    for (let j = 1; j < gridH - 1; j++) for (let i = 1; i < GW - 1; i++) {
      const q = j * GW + i; if (!keep(q)) continue;
      const R0 = d[q * 4], G0 = d[q * 4 + 1], B0 = d[q * 4 + 2], lum = (0.3 * R0 + 0.59 * G0 + 0.11 * B0) / 255;
      for (let s = 0; s < 2; s++) {
        const u = (i + r() - 0.5) / GW - 0.5, v = (j + r() - 0.5) / gridH - 0.5;
        const rr = Math.min(1, Math.hypot(u * 1.6, v * 1.1));
        // fake relief: a dome for the head plus a little from the brightness
        const z = Math.sqrt(Math.max(0, 1 - rr * rr)) * 0.28 + (lum - 0.5) * 0.1;
        pts.push({ u, v, z, col: [R0, G0, B0], lum, from: [(r() - 0.5) * 3, (r() - 0.5) * 3, (r() - 0.5) * 2], t0: 0.6 + r() * 1.2, ph: r() * 6.28 });
      }
    }
    // the silhouette (to hide the name behind the head) and the photo itself, cut out, from a finer mask
    const S = 720, SH = Math.round(S * aspect), MW = 360, MH = Math.round(MW * aspect);
    const mc = document.createElement('canvas'); mc.width = MW; mc.height = MH;
    const mx = mc.getContext('2d'); mx.drawImage(img, 0, 0, MW, MH);
    const md = mx.getImageData(0, 0, MW, MH);
    let inside = 0;
    const mm = maskImg ? maskData(MW, MH) : null;
    for (let q = 0; q < MW * MH; q++) {
      const o = q * 4, on = mm ? mm[o] > 127 : Math.hypot(md.data[o] - med[0], md.data[o + 1] - med[1], md.data[o + 2] - med[2]) > (PT.threshold || 38);
      md.data[o + 3] = on ? 255 : 0; inside += on;
    }
    // a busy background defeats the cut-out: then use the whole photo
    cutout = inside / (MW * MH) < 0.8;
    if (!cutout) for (let q = 0; q < MW * MH; q++) md.data[q * 4 + 3] = 255;
    mx.putImageData(md, 0, 0);
    silhouette = document.createElement('canvas'); silhouette.width = S; silhouette.height = SH;
    const sg = silhouette.getContext('2d'); sg.filter = 'blur(1.5px)'; sg.drawImage(mc, 0, 0, S, SH); sg.filter = 'none';
    sg.globalCompositeOperation = 'source-in'; sg.fillStyle = BG; sg.fillRect(0, 0, S, SH);
    photo = document.createElement('canvas'); photo.width = S; photo.height = SH;
    const pg = photo.getContext('2d'); pg.drawImage(img, 0, 0, S, SH);
    pg.globalCompositeOperation = 'destination-in'; pg.drawImage(silhouette, 0, 0);
    if (!cutout) pts.forEach((p) => (p.z *= 0.5));
  }

  function project(p, t, L, yaw, burst) {
    const H = L.h, W = H / aspect;
    let x = p.u, y = p.v, z = p.z;
    const cy = Math.cos(yaw), sy = Math.sin(yaw);
    [x, z] = [x * cy + z * sy, -x * sy + z * cy];
    const a = E.io(seg(t, p.t0, p.t0 + 1.3));
    // swirl in: from far away, around the vertical axis
    const sw = (1 - a) * 2.4;
    const fx = p.from[0] * Math.cos(sw) - p.from[2] * Math.sin(sw), fz = p.from[0] * Math.sin(sw) + p.from[2] * Math.cos(sw);
    x = mix(fx, x, a); y = mix(p.from[1], y, a); z = mix(fz, z, a);
    if (burst > 0) { x += p.from[0] * burst * 1.4; y += p.from[1] * burst * 1.4; z += p.from[2] * burst; }
    const k = 2.4 / (2.4 - z);
    return { x: L.cx + x * W * k, y: L.cy + y * H * k, k, a };
  }

  function draw(g, t, st) {
    if (!ready) return;
    const L = LAYOUT[st.vertical ? 'vert' : 'land'];
    const yaw = Math.sin(t * 0.55) * 0.42 * (1 - E.io(seg(t, 6.0, 7.0))) + 0.0;
    const scan = seg(t, 3.6, 5.6);                       // a scan line passes over the cloud
    const reveal = E.io(seg(t, 6.2, 7.6));               // the photo comes through
    const burst = E.in(seg(t, 11.0, 12.4));
    const fade = 1 - E.in(seg(t, 12.2, 12.9));
    const H = L.h, W = H / aspect;

    // the name behind the head
    const nameK = seg(t, 2.2, 3.2), nameOut = seg(t, 11.0, 11.6);
    if (nameK > 0 && nameOut < 1) {
      g.save();
      const gr = g.createLinearGradient(0, L.name.y - L.name.size * 0.5, 0, L.name.y + L.name.size * 0.5);
      gr.addColorStop(0, reveal > 0 ? `rgba(255,90,74,${0.25 + 0.75 * reveal})` : 'rgba(243,238,230,.16)'); gr.addColorStop(1, 'rgba(243,238,230,0.04)');
      rise(g, (PT.name || 'YOUR NAME').toUpperCase(), L.name.x, L.name.y + L.name.size * 0.36, { font: FONTS.display(L.name.size, 900), color: gr, k: nameK, out: nameOut, align: 'center', stagger: 0.05, track: -0.02 });
      g.restore();
      // the head hides the middle of the name (the silhouette is filled with the background colour)
      g.save(); g.globalAlpha = fade * clamp(seg(t, 1.6, 2.6)) * (1 - burst);
      g.drawImage(silhouette, L.cx - W / 2, L.cy - H / 2, W, H);
      g.restore();
    }

    // the cloud
    const sy = L.cy - H / 2 + scan * H;
    g.save(); g.globalAlpha = fade;
    for (const p of pts) {
      const q = project(p, t, L, yaw, burst);
      if (q.a <= 0.001) continue;
      const scanned = scan > 0 && q.y < sy;
      const near = Math.abs(q.y - sy) < 12 && scan > 0 && scan < 1;
      const s = (scanned ? 2.6 : 1.9) * q.k;
      let col;
      if (near) col = '#ffffff';
      else if (scanned || reveal > 0) {
        const k = 0.35 + 0.65 * reveal;
        col = `rgb(${Math.round(mix(255 * (0.25 + p.lum * 0.75), p.col[0], k))},${Math.round(mix(90 * p.lum, p.col[1], k))},${Math.round(mix(74 * p.lum, p.col[2], k))})`;
      } else col = `rgba(255,${Math.round(70 + 120 * p.lum)},${Math.round(60 + 80 * p.lum)},${(0.55 + 0.45 * p.lum).toFixed(2)})`;
      g.globalAlpha = fade * clamp(q.a * 2) * (1 - reveal * 0.85) * (1 - burst * 0.6);
      g.fillStyle = col; g.fillRect(q.x - s / 2, q.y - s / 2, s, s);
    }
    g.restore();
    // scan line glow
    if (scan > 0 && scan < 1) { const gl = g.createLinearGradient(0, sy - 40, 0, sy + 4); gl.addColorStop(0, 'rgba(255,90,74,0)'); gl.addColorStop(1, 'rgba(255,90,74,.5)'); g.fillStyle = gl; g.fillRect(L.cx - W * 0.6, sy - 40, W * 1.2, 44); }
    // the photo, revealed top to bottom
    if (reveal > 0 && burst < 1) {
      g.save(); g.globalAlpha = fade * (1 - burst);
      g.beginPath(); g.rect(L.cx - W, L.cy - H / 2, W * 2, H * reveal); g.clip();
      const sc = 1 + 0.03 * seg(t, 7.6, 11);
      g.drawImage(photo, L.cx - (W * sc) / 2, L.cy - (H * sc) / 2, W * sc, H * sc);
      g.restore();
    }
  }

  function overlay(g, t, st) {
    if (!ready) return;
    const L = LAYOUT[st.vertical ? 'vert' : 'land'];
    const on = seg(t, 0.4, 1.0) * (1 - seg(t, 11.0, 11.5));
    if (!Story.clean && on > 0) {
      const n = pts.filter((p) => t > p.t0 + 1.0).length;
      g.save(); g.globalAlpha = on; g.font = FONTS.mono(st.vertical ? 20 : 17, 500);
      [['POINTS', n.toLocaleString('en-US')], ['DEPTH', (0.28 + 0.1 * Math.sin(t)).toFixed(2)], ['MODE', t > 6.2 ? 'photo' : t > 3.6 ? 'scan' : 'cloud']].forEach(([k, v], i) => {
        g.fillStyle = DIM; g.fillText(k, L.hud.x + i * 220, L.hud.y); g.fillStyle = WHITE; g.fillText(v, L.hud.x + i * 220, L.hud.y + 26);
      });
      g.restore();
    }
    rise(g, PT.role || 'developer \u00b7 motion designer', L.tag.x, L.tag.y, { cap: true, font: FONTS.serif(st.vertical ? 52 : 46, 300), color: WHITE, k: seg(t, 7.8, 8.6), out: seg(t, 10.9, 11.3), stagger: 0.015 });
    if (PT.handle) rise(g, PT.handle, L.tag.x, L.tag.y + 50, { cap: true, font: FONTS.mono(st.vertical ? 24 : 20, 500), color: CORAL, k: seg(t, 8.1, 8.8), out: seg(t, 10.9, 11.3), stagger: 0.02 });
  }

  add({
    id: PT.id || 'portrait', title: PT.title || 'Portrait', dur: 13.5, bg: BG, accent: CORAL, poster: 8.6, reel: true, crf: 26,
    desc: PT.desc || 'A photo broken into thousands of particles with depth. They swirl in and turn, a scan line passes, the real photo comes through and the name stands behind it. Then it all blows apart.',
    tech: 'Code art · photo to point cloud · background cut-out · fake relief depth · scan reveal · 13.5 s, also 9:16',
    sound: { bpm: 96, root: 50, scale: 'minor', style: 'pulse', hits: [
      [0.5, 'whoosh', 0.7, 0], [1.9, 'chime', 0.6, 0], [2.3, 'boom', 0.5], [3.6, 'whoosh', 0.6, 1], [5.6, 'tick', 0.8],
      [6.2, 'chime', 0.8, 2], [7.6, 'chime', 0.7, 3], [11.0, 'whoosh', 0.9, 0], [11.1, 'boom', 0.6]] },
    setup, draw, overlay
  });
})();
