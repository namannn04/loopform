/* Viral: a creator-style edit, cut on the beat. A 9:16 video sits in the middle of the frame and the
   day plays out inside it, one shot per beat: alarm, coffee, code, run, edit, post. Every cut is a
   different move (whip pan, punch-in, glitch, spin, impact) and the captions pop word by word.
   Then the post blows up: views count to 1.2M, hearts burst out of the frame, notifications stack,
   and the camera pulls back to the whole feed before it folds away. Also renders as a vertical reel. */
(function () {
  const { add, seg, E, rng, cmix, mix, clamp, FONTS, circle, rrect, rise, fx, pulse, shake } = Story;

  const BG = '#ffd400', INK = '#121212', PINK = '#ff2e63', CYAN = '#08d9d6', WHITE = '#ffffff', PURPLE = '#6c2bd9';
  const BEAT = 0.5;
  // shot k starts at CUTS[k]; how the cut into it moves
  const CUTS = [0.5, 2.0, 3.0, 4.0, 5.0, 6.5, 7.5, 9.5];
  const MOVE = [null, 'whipL', 'punch', 'glitch', 'whipU', 'spin', 'impact', 'grid'];
  const WHIP = 0.13;
  const STICKERS = ['05:00 AM', 'coffee no. 3', 'git push', '5.2 km', 'cut 47', 'uploading…'];
  const PHRASES = [
    { from: 0.55, to: 1.95, words: [[0.55, 'POV:'], [0.85, 'you'], [1.1, 'finally'], [1.4, 'started']] },
    { from: 2.05, to: 2.95, words: [[2.05, 'coffee'], [2.35, 'first.']] },
    { from: 3.05, to: 3.95, words: [[3.05, 'then'], [3.3, 'code']] },
    { from: 4.05, to: 4.95, words: [[4.05, 'then'], [4.3, 'run']] },
    { from: 5.05, to: 6.4, words: [[5.05, 'edit'], [5.3, 'it'], [5.55, 'like'], [5.85, 'crazy']] },
    { from: 6.6, to: 7.45, words: [[6.6, 'hit'], [6.85, 'post']] },
    { from: 7.55, to: 9.4, words: [[7.55, 'and'], [7.8, 'then…']] }
  ];
  const NOTES = [[7.7, '+1,204 followers', PINK], [8.0, 'your reel is trending', CYAN], [8.3, '48K shares', PURPLE], [8.6, 'you\u2019re on the explore page', INK]];
  const fmt = (n) => (n >= 1e6 ? (n / 1e6).toFixed(1) + 'M' : n >= 1e3 ? (n / 1e3).toFixed(n >= 1e5 ? 0 : 1) + 'K' : String(Math.round(n)));

  function heart(g, x, y, s, col, rot = 0) {
    g.save(); g.translate(x, y); g.rotate(rot); g.scale(s / 32, s / 32);
    g.beginPath(); g.moveTo(0, 10);
    g.bezierCurveTo(-22, -6, -14, -26, 0, -14); g.bezierCurveTo(14, -26, 22, -6, 0, 10);
    g.fillStyle = col; g.fill(); g.restore();
  }

  /* ---------------- the shots, each drawn into a w×h card at local time lt ---------------- */
  const SHOTS = [
    // 0 · alarm: the clock flips to 5:00 and the phone rings
    function alarm(g, lt, w, h) {
      const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#120c2e'); gr.addColorStop(1, '#3a1c71'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
      const r = rng(4);
      for (let i = 0; i < 40; i++) circle(g, r() * w, r() * h * 0.7, 1 + r() * 1.6, `rgba(255,255,255,${(0.3 + 0.5 * Math.abs(Math.sin(lt * 3 + i))).toFixed(2)})`);
      const ring = lt > 0.35, buzz = ring ? Math.sin(lt * 90) * w * 0.008 : 0;
      for (let k = 0; k < 3; k++) {
        const p = ((lt - 0.35) * 1.4 + k / 3) % 1;
        if (ring) { g.strokeStyle = `rgba(255,46,99,${(1 - p) * 0.8})`; g.lineWidth = w * 0.01; g.beginPath(); g.arc(w / 2, h * 0.45, w * (0.28 + p * 0.3), 0, 7); g.stroke(); }
      }
      g.save(); g.translate(w / 2 + buzz, h * 0.45);
      g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = WHITE;
      const flip = E.out(seg(lt, 0.25, 0.4));
      g.font = FONTS.display(w * 0.27, 800);
      g.save(); g.scale(1, Math.abs(Math.cos(flip * Math.PI)) * 0.9 + 0.1); g.fillText(flip < 0.5 ? '4:59' : '5:00', 0, 0); g.restore();
      g.font = FONTS.mono(w * 0.05, 500); g.fillStyle = ring ? PINK : 'rgba(255,255,255,.6)'; g.fillText(ring ? 'ALARM \u00b7 RISE' : 'AM', 0, w * 0.2);
      g.restore();
    },
    // 1 · coffee from above, latte heart turning, steam
    function coffee(g, lt, w, h) {
      g.fillStyle = '#d9a46c'; g.fillRect(0, 0, w, h);
      g.strokeStyle = 'rgba(120,70,30,.18)'; g.lineWidth = 3;
      for (let i = 0; i < 14; i++) { g.beginPath(); g.moveTo(0, i * h / 13 + Math.sin(i) * 20); g.bezierCurveTo(w * 0.3, i * h / 13 + 30, w * 0.7, i * h / 13 - 30, w, i * h / 13 + Math.cos(i) * 20); g.stroke(); }
      const cx = w / 2, cy = h * 0.46, R = w * 0.36;
      Story.shadow(g, cx + R * 0.15, cy + R * 0.2, R * 1.5, R * 1.3, 0.3);
      circle(g, cx, cy, R * 1.28, '#f7f3ee'); circle(g, cx, cy, R * 1.12, '#e9e2d8');
      // handle
      g.save(); g.translate(cx, cy); g.rotate(-0.5); rrect(g, R * 0.95, -R * 0.16, R * 0.5, R * 0.32, R * 0.16); g.fillStyle = '#f7f3ee'; g.fill(); g.restore();
      circle(g, cx, cy, R, '#ffffff'); circle(g, cx, cy, R * 0.9, '#6b3a1f');
      const cg = g.createRadialGradient(cx, cy, 0, cx, cy, R * 0.9); cg.addColorStop(0, '#a0643a'); cg.addColorStop(1, 'rgba(107,58,31,0)'); circle(g, cx, cy, R * 0.9, cg);
      g.save(); g.translate(cx, cy); g.rotate(lt * 1.6);
      heart(g, 0, 0, R * 1.1, '#f4e6d4'); heart(g, 0, R * 0.04, R * 0.7, '#c98a5c'); heart(g, 0, R * 0.08, R * 0.38, '#f4e6d4');
      g.restore();
      g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = w * 0.018;
      for (let k = 0; k < 3; k++) {
        g.beginPath();
        for (let i = 0; i <= 20; i++) { const y = cy - R * 0.4 - i * h * 0.018, x = cx + (k - 1) * R * 0.45 + Math.sin(i * 0.5 - lt * 6 + k) * w * 0.04; i ? g.lineTo(x, y) : g.moveTo(x, y); }
        g.globalAlpha = 0.6; g.stroke(); g.globalAlpha = 1;
      }
    },
    // 2 · code typing itself
    function code(g, lt, w, h) {
      g.fillStyle = '#10121b'; g.fillRect(0, 0, w, h);
      g.fillStyle = '#1b1e2c'; g.fillRect(0, 0, w, h * 0.07);
      ['#ff5f57', '#febc2e', '#28c840'].forEach((c, i) => circle(g, w * (0.07 + i * 0.06), h * 0.035, w * 0.018, c));
      g.font = FONTS.mono(w * 0.04, 500); g.fillStyle = '#8a90a8'; g.textBaseline = 'middle'; g.fillText('day.js', w * 0.28, h * 0.036);
      const L = [
        [['#c678dd', 'const '], ['#e5c07b', 'day'], ['#abb2bf', ' = '], ['#61afef', 'wake'], ['#abb2bf', '()']],
        [['#e5c07b', 'day'], ['#abb2bf', '.'], ['#61afef', 'coffee'], ['#abb2bf', '('], ['#d19a66', '3'], ['#abb2bf', ')']],
        [['#c678dd', 'while '], ['#abb2bf', '(!'], ['#e06c75', 'viral'], ['#abb2bf', ') {']],
        [['#abb2bf', '  '], ['#61afef', 'create'], ['#abb2bf', '()']],
        [['#abb2bf', '  '], ['#61afef', 'post'], ['#abb2bf', '({ '], ['#e06c75', 'edit'], ['#abb2bf', ': '], ['#98c379', "'crazy'"], ['#abb2bf', ' })']],
        [['#abb2bf', '}']],
        [['#5c6370', '// ship it \u2728']]
      ];
      const fs = w * 0.052; g.font = FONTS.mono(fs, 500);
      let budget = Math.floor(lt * 70), y = h * 0.16, last = [w * 0.15, y];
      L.forEach((line, li) => {
        g.fillStyle = '#4b5063'; g.textAlign = 'right'; g.fillText(String(li + 1), w * 0.1, y); g.textAlign = 'left';
        let x = w * 0.15;
        line.forEach(([c, s]) => {
          if (budget <= 0) return;
          const part = s.slice(0, budget); budget -= s.length;
          g.fillStyle = c; g.fillText(part, x, y); x += g.measureText(part).width; last = [x, y];
        });
        y += fs * 1.75;
      });
      if (Math.floor(lt * 4) % 2 === 0) { g.fillStyle = PINK; g.fillRect(last[0] + 2, last[1] - fs * 0.6, fs * 0.55, fs * 1.2); }
      // a tiny graph of commits at the bottom
      for (let i = 0; i < 20; i++) { const v = 0.2 + 0.8 * Math.abs(Math.sin(i * 1.7)); g.fillStyle = cmix('#1f3a2b', '#3ddc84', v); rrect(g, w * 0.1 + i * w * 0.04, h * 0.86, w * 0.03, w * 0.03, 3); g.fill(); }
    },
    // 3 · the run: city at sunrise rushing past
    function run(g, lt, w, h) {
      const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#ff7a59'); gr.addColorStop(0.55, '#ffb36b'); gr.addColorStop(1, '#ffd9a0'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
      circle(g, w * 0.5, h * 0.42, w * 0.22, '#fff1c9');
      [[0.25, '#e0566b', 0.5, 0.62], [0.6, '#a8325e', 0.8, 0.7], [1.4, '#4a1942', 1.1, 0.8]].forEach(([sp, col, sc, base], li) => {
        const r = rng(li + 10), off = (lt * w * sp * 2.2) % (w * 1.2);
        g.fillStyle = col;
        for (let i = -1; i < 12; i++) {
          const bw = w * (0.12 + r() * 0.12) * sc, bh = h * (0.12 + r() * 0.22) * sc, x = i * w * 0.2 * sc * 1.1 - off;
          g.fillRect(x, h * base - bh, bw, bh + h);
          if (li === 1) { g.fillStyle = 'rgba(255,230,160,.6)'; for (let k = 0; k < 6; k++) g.fillRect(x + bw * 0.2 + (k % 2) * bw * 0.4, h * base - bh + bh * 0.15 + Math.floor(k / 2) * bh * 0.25, bw * 0.15, bh * 0.08); g.fillStyle = col; }
        }
      });
      g.fillStyle = '#2b0f2a'; g.fillRect(0, h * 0.8, w, h * 0.2);
      g.fillStyle = '#ffd400';
      for (let i = -1; i < 6; i++) g.fillRect(i * w * 0.32 - ((lt * w * 3) % (w * 0.32)), h * 0.88, w * 0.16, h * 0.012);
      g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = 2;
      const r = rng(3);
      for (let i = 0; i < 14; i++) { const y = r() * h, x = ((r() * w * 2 - lt * w * 5) % (w * 2) + w * 2) % (w * 2) - w * 0.3; g.beginPath(); g.moveTo(x, y); g.lineTo(x + w * 0.3, y); g.stroke(); }
      g.font = FONTS.display(w * 0.075, 800); g.fillStyle = WHITE; g.textAlign = 'left'; g.textBaseline = 'alphabetic';
      g.fillText((3.1 + lt * 2.1).toFixed(1) + ' km', w * 0.08, h * 0.25);
      g.font = FONTS.mono(w * 0.036, 500); g.fillText('4\u201912\u201d /km \u00b7 \u2665 162', w * 0.08, h * 0.29);
    },
    // 4 · the edit: clips slam onto a timeline on every beat
    function edit(g, lt, w, h) {
      g.fillStyle = '#0e0f14'; g.fillRect(0, 0, w, h);
      const vx = w * 0.06, vy = h * 0.08, vw = w * 0.88, vh = vw * 0.75;
      rrect(g, vx, vy, vw, vh, w * 0.03); g.save(); g.clip();
      const pal = [['#3a1c71', '#ff2e63'], ['#d9a46c', '#6b3a1f'], ['#10121b', '#61afef'], ['#ff7a59', '#4a1942']][(Math.floor(lt / BEAT * 2) % 4 + 4) % 4];
      const gr = g.createLinearGradient(vx, vy, vx + vw, vy + vh); gr.addColorStop(0, pal[0]); gr.addColorStop(1, pal[1]); g.fillStyle = gr; g.fillRect(vx, vy, vw, vh);
      g.restore();
      // focus brackets snapping
      const s = 1 + 0.25 * (1 - E.spring((lt % BEAT), 22, 10));
      g.strokeStyle = WHITE; g.lineWidth = w * 0.008;
      const bx = vx + vw / 2, by = vy + vh / 2, bw = vw * 0.22 * s, bh = vh * 0.22 * s, k = w * 0.05;
      [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([sx, sy]) => { g.beginPath(); g.moveTo(bx + sx * bw, by + sy * bh - sy * k); g.lineTo(bx + sx * bw, by + sy * bh); g.lineTo(bx + sx * bw - sx * k, by + sy * bh); g.stroke(); });
      if (Math.floor(lt * 3) % 2 === 0) circle(g, vx + w * 0.07, vy + w * 0.07, w * 0.022, '#ff3b30');
      g.font = FONTS.mono(w * 0.04, 500); g.fillStyle = WHITE; g.textBaseline = 'middle';
      const fr = Math.floor(lt * 30);
      g.fillText(`REC 00:00:${String(7 + Math.floor(lt)).padStart(2, '0')}:${String(fr % 30).padStart(2, '0')}`, vx + w * 0.12, vy + w * 0.072);
      // timeline
      const ty = vy + vh + h * 0.05, tw = w * 0.88, rowH = h * 0.055;
      g.fillStyle = '#191b24'; rrect(g, vx, ty, tw, rowH * 3 + h * 0.06, w * 0.02); g.fill();
      const clips = [[0, 0, 0.3, PINK], [1, 0.05, 0.22, CYAN], [0, 0.32, 0.25, '#ffd400'], [2, 0.1, 0.5, PURPLE], [1, 0.3, 0.3, '#3ddc84'], [0, 0.6, 0.35, '#ff7a59'], [2, 0.62, 0.3, PINK], [1, 0.63, 0.32, WHITE]];
      clips.forEach(([row, x0, cw, col], i) => {
        const at = i * BEAT * 0.38, a = E.spring(lt - at, 20, 9);
        if (lt < at) return;
        const x = vx + h * 0.02 + x0 * (tw - h * 0.04), y = ty + h * 0.02 + row * (rowH + h * 0.01);
        g.save(); g.translate(x, y - (1 - a) * h * 0.08); rrect(g, 0, 0, cw * (tw - h * 0.04), rowH, w * 0.012); g.fillStyle = col; g.globalAlpha = clamp(a * 2); g.fill(); g.restore();
      });
      const ph = vx + h * 0.02 + ((lt / 1.5) % 1) * (tw - h * 0.04);
      g.fillStyle = PINK; g.fillRect(ph - 1.5, ty, 3, rowH * 3 + h * 0.06); circle(g, ph, ty, w * 0.015, PINK);
    },
    // 5 · upload: a ring fills (speed ramp), then posted
    function upload(g, lt, w, h) {
      const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, '#ff2e63'); gr.addColorStop(1, '#ff9a3d'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
      const p = E.in(seg(lt, 0.0, 0.62)), done = seg(lt, 0.62, 0.8);
      const cx = w / 2, cy = h * 0.45, R = w * 0.3;
      g.lineWidth = w * 0.045; g.strokeStyle = 'rgba(255,255,255,.25)'; g.beginPath(); g.arc(cx, cy, R, 0, 7); g.stroke();
      g.strokeStyle = WHITE; g.beginPath(); g.arc(cx, cy, R, -Math.PI / 2, -Math.PI / 2 + p * Math.PI * 2); g.stroke();
      g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = WHITE;
      if (done <= 0) { g.font = FONTS.display(w * 0.14, 800); g.fillText(Math.round(p * 100) + '%', cx, cy); }
      else {
        const s = E.spring(lt - 0.62, 18, 8);
        circle(g, cx, cy, R * 0.8 * s, WHITE);
        g.strokeStyle = PINK; g.lineWidth = w * 0.05; g.beginPath(); g.moveTo(cx - R * 0.35 * s, cy); g.lineTo(cx - R * 0.08 * s, cy + R * 0.28 * s); g.lineTo(cx + R * 0.4 * s, cy - R * 0.25 * s); g.stroke();
      }
      g.font = FONTS.display(w * 0.07, 800); g.fillText(done > 0 ? 'POSTED' : 'UPLOADING', cx, h * 0.78);
    },
    // 6 · it blows up: views count up, shockwaves
    function boom(g, lt, w, h) {
      const gr = g.createRadialGradient(w / 2, h * 0.42, 0, w / 2, h * 0.42, h * 0.8); gr.addColorStop(0, '#7b2ff7'); gr.addColorStop(1, '#14052e'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
      for (let k = 0; k < 4; k++) {
        const p = ((lt * 0.9 + k / 4) % 1);
        g.strokeStyle = `rgba(255,255,255,${(1 - p) * 0.35})`; g.lineWidth = w * 0.006; g.beginPath(); g.arc(w / 2, h * 0.42, w * (0.1 + p * 0.9), 0, 7); g.stroke();
      }
      const r = rng(8);
      for (let i = 0; i < 26; i++) { const a = r() * 6.28, d = (lt * (0.3 + r()) * w * 0.8 + r() * w) % (w * 0.9); g.fillStyle = [PINK, CYAN, '#ffd400', WHITE][i % 4]; g.save(); g.translate(w / 2 + Math.cos(a) * d, h * 0.42 + Math.sin(a) * d); g.rotate(a + lt * 4); g.fillRect(-w * 0.012, -w * 0.006, w * 0.024, w * 0.012); g.restore(); }
      const n = 1.2e6 * E.out5(seg(lt, 0.1, 1.4));
      g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = WHITE;
      g.font = FONTS.display(w * 0.2, 800); g.fillText(fmt(n), w / 2, h * 0.42);
      g.font = FONTS.mono(w * 0.05, 500); g.fillStyle = 'rgba(255,255,255,.75)'; g.fillText('VIEWS', w / 2, h * 0.42 + w * 0.17);
      [['\u2665', fmt(248e3 * E.out(seg(lt, 0.3, 1.6))), PINK], ['\u21bb', fmt(48e3 * E.out(seg(lt, 0.45, 1.7))), CYAN]].forEach(([ic, v, c], i) => {
        const a = E.spring(lt - 0.5 - i * 0.15, 16, 8), y = h * 0.68 + i * h * 0.075;
        g.save(); g.globalAlpha = clamp(a); g.translate((1 - a) * w * 0.5, 0);
        rrect(g, w * 0.2, y - h * 0.03, w * 0.6, h * 0.06, h * 0.03); g.fillStyle = 'rgba(255,255,255,.12)'; g.fill();
        g.fillStyle = c; g.font = FONTS.sans(w * 0.06, 800); g.fillText(ic, w * 0.3, y + 2); g.fillStyle = WHITE; g.fillText(v, w * 0.58, y + 2);
        g.restore();
      });
    }
  ];

  /** the content of the 9:16 video at time t */
  function content(g, t, w, h) {
    let k = 0; for (let i = 0; i < CUTS.length; i++) if (t >= CUTS[i]) k = i;
    if (k === 7) return grid(g, t, w, h);
    // whip pans straddle the cut: both shots slide through the frame
    for (const j of [1, 4]) {
      const c = CUTS[j];
      if (t > c - WHIP && t < c + WHIP) {
        const p = E.io(seg(t, c - WHIP, c + WHIP)), [dx, dy] = MOVE[j] === 'whipL' ? [-w, 0] : [0, -h];
        g.save(); g.translate(dx * p, dy * p); SHOTS[j - 1](g, t - CUTS[j - 1], w, h); g.restore();
        g.save(); g.translate(dx * (p - 1), dy * (p - 1)); SHOTS[j](g, t - c, w, h); g.restore();
        return;
      }
    }
    // the glitch cut flickers between the two shots for a few frames
    if (Math.abs(t - CUTS[3]) < 0.08) k = Math.floor(t * 30) % 2 ? 3 : 2;
    const lt = t - CUTS[k];
    g.save();
    if (MOVE[k] === 'punch' || MOVE[k] === 'impact') {
      const s = 1 + (MOVE[k] === 'impact' ? 0.5 : 0.3) * (1 - E.spring(lt, 18, 9));
      g.translate(w / 2, h / 2); g.scale(s, s); g.translate(-w / 2, -h / 2);
    }
    SHOTS[k](g, lt, w, h);
    g.restore();
    const flash = MOVE[k] === 'impact' ? Math.exp(-lt * 9) : MOVE[k] === 'punch' || MOVE[k] === 'spin' ? 0.6 * Math.exp(-lt * 14) : 0;
    if (flash > 0.01) { g.fillStyle = `rgba(255,255,255,${flash.toFixed(3)})`; g.fillRect(0, 0, w, h); }
  }

  /** the pull-back to the feed: a 3×3 grid of posts, the viral one in the middle */
  function grid(g, t, w, h) {
    const z = mix(3, 1, E.io5(seg(t, 9.5, 10.15)));
    g.fillStyle = cmix('#0d0d0d', BG, seg(t, 10.3, 10.6)); g.fillRect(0, 0, w, h);
    g.save(); g.translate(w / 2, h / 2); g.scale(z, z); g.translate(-w / 2, -h / 2);
    const gap = w * 0.012, cw = (w - gap * 2) / 3, chh = (h - gap * 2) / 3;
    const order = [4, 0, 1, 2, 6, 3, 5, 2, 0];
    for (let i = 0; i < 9; i++) {
      const cx = (i % 3) * (cw + gap), cy = Math.floor(i / 3) * (chh + gap);
      const ring = Math.max(Math.abs((i % 3) - 1), Math.abs(Math.floor(i / 3) - 1)) + (i % 2) * 0.3;
      const out = E.in(seg(t, 10.3 + (2 - ring) * 0.09, 10.58 + (2 - ring) * 0.09));
      if (out >= 1) continue;
      g.save(); g.translate(cx + cw / 2, cy + chh / 2); g.scale(1 - out, 1 - out); g.rotate(out * (i % 2 ? 0.6 : -0.6)); g.translate(-cw / 2, -chh / 2);
      rrect(g, 0, 0, cw, chh, w * 0.02 * (1 / z + 0.2)); g.clip();
      g.scale(cw / w, chh / h);
      const sh = order[i];
      SHOTS[sh](g, i === 4 ? t - CUTS[6] : 0.9 + ((t * 0.6 + i * 0.37) % 0.8), w, h);
      g.restore();
    }
    g.restore();
  }

  function layout(st) {
    if (st.vertical) { const cw = 940; return { cx: 540, cy: 960, cw, ch: cw * 16 / 9, r: 54, cap: 92 }; }
    const ch = 880; return { cx: 960, cy: 540, cw: ch * 9 / 16, ch, r: 40, cap: 50 };
  }

  /** the card: the 9:16 video in the middle of the frame */
  function card(t, L) {
    const inK = E.spring(t - 0.12, 13, 6.5), outK = E.in(seg(t, 10.62, 10.95));
    let s = inK * (1 - outK), rot = (1 - E.out(seg(t, 0.12, 0.7))) * -0.35 + outK * 0.5;
    rot += Math.PI * 2 * E.io5(seg(t, 6.28, 6.72));                          // the spin cut
    s *= 1 + 0.06 * Math.exp(-Math.max(0, t - 7.5) * 6) * (t >= 7.5 ? 1 : 0); // the impact
    s *= 1 + 0.02 * pulse(t, BEAT, 9) * (t > 0.5 && t < 10.5 ? 1 : 0);        // punch on every beat
    return { s, rot };
  }

  function drawFilm(g, t, st) {
    const L = layout(st);
    // the shake after the impact, and a lighter one on each kick of the run
    const amp = (t > 7.5 ? 14 * Math.exp(-(t - 7.5) * 3.2) : 0) + (t > 4 && t < 5 ? 3 : 0);
    const [sx, sy, sr] = shake(t, amp);
    g.translate(st.W / 2 + sx, st.H / 2 + sy); g.rotate(sr); g.translate(-st.W / 2, -st.H / 2);

    if (!st.vertical) marquee(g, t, st);

    const { s, rot } = card(t, L);
    if (s > 0.002) {
      g.save(); g.translate(L.cx, L.cy); g.rotate(rot); g.scale(s, s);
      g.save(); g.shadowColor = 'rgba(0,0,0,.35)'; g.shadowBlur = 60; g.shadowOffsetY = 24;
      rrect(g, -L.cw / 2, -L.ch / 2, L.cw, L.ch, L.r); g.fillStyle = cmix(INK, BG, seg(t, 10.3, 10.6)); g.globalAlpha = 1 - seg(t, 10.3, 10.6) * 0.8; g.fill(); g.restore();
      g.save(); rrect(g, -L.cw / 2, -L.ch / 2, L.cw, L.ch, L.r); g.clip(); g.translate(-L.cw / 2, -L.ch / 2);
      content(g, t, L.cw, L.ch);
      // the progress bar of the video
      g.fillStyle = 'rgba(255,255,255,.3)'; g.fillRect(0, L.ch - 8, L.cw, 8);
      g.fillStyle = WHITE; g.fillRect(0, L.ch - 8, L.cw * seg(t, 0.5, 10.7), 8);
      g.restore();
      captions(g, t, L);
      g.restore();
    }
    hearts(g, t, L, st);
  }

  /** giant outlined words running behind the video */
  function marquee(g, t, st) {
    const viral = t >= 7.5, txt = viral ? 'GOING VIRAL \u00b7 ' : 'STOP SCROLLING \u00b7 ';
    const a = E.out(seg(t, 0.2, 0.8)) * (1 - E.in(seg(t, 10.6, 11.1)));
    if (a <= 0) return;
    g.save(); g.globalAlpha = a; g.font = FONTS.display(170, 800); g.textBaseline = 'middle';
    const tw = g.measureText(txt).width;
    [[260, 1, false], [820, -1, true]].forEach(([y, dir, fill]) => {
      const off = ((t * 380 + (viral ? t * 300 : 0)) * dir % tw + tw) % tw;
      for (let x = -off - tw; x < st.W + tw; x += tw) {
        if (fill) { g.fillStyle = INK; g.fillText(txt, x, y); }
        else { g.lineWidth = 3; g.strokeStyle = INK; g.strokeText(txt, x, y); }
      }
    });
    g.restore();
  }

  /** word-by-word captions, the newest word boxed */
  function captions(g, t, L) {
    const ph = PHRASES.find((p) => t >= p.from && t < p.to);
    if (!ph) return;
    const size = ph.words.length === 2 && ph === PHRASES[6] ? L.cap * 1.1 : L.cap;
    g.font = FONTS.display(size, 800); g.textBaseline = 'middle'; g.textAlign = 'left';
    const shown = ph.words.filter(([wt]) => t >= wt);
    const widths = shown.map(([, w]) => g.measureText(w).width), gap = size * 0.32;
    // wrap into lines that fit the card
    const lines = [[]], lw = [0], maxW = L.cw * 0.84;
    shown.forEach((w, i) => { const cur = lines.length - 1; if (lw[cur] && lw[cur] + gap + widths[i] > maxW) { lines.push([]); lw.push(0); } const c = lines.length - 1; lines[c].push(i); lw[c] += (lw[c] ? gap : 0) + widths[i]; });
    const y0 = L.ch * 0.2 - (lines.length - 1) * size * 0.62;
    const out = E.in(seg(t, ph.to - 0.08, ph.to));
    lines.forEach((ln, li) => {
      let x = -lw[li] / 2;
      const y = y0 + li * size * 1.24;
      ln.forEach((i) => {
        const [wt, word] = shown[i], pop = E.spring(t - wt, 22, 9), last = i === shown.length - 1;
        g.save(); g.translate(x + widths[i] / 2, y); g.scale(pop * (1 - out), pop * (1 - out)); g.rotate(last ? -0.04 : 0);
        if (last) { rrect(g, -widths[i] / 2 - size * 0.2, -size * 0.62, widths[i] + size * 0.4, size * 1.24, size * 0.2); g.fillStyle = PINK; g.fill(); }
        g.lineWidth = size * 0.16; g.strokeStyle = INK; g.fillStyle = WHITE;
        if (!last) g.strokeText(word, -widths[i] / 2, 0);
        g.fillText(word, -widths[i] / 2, 0);
        g.restore();
        x += widths[i] + gap;
      });
    });
  }

  /** hearts bursting out of the video after the impact */
  function hearts(g, t, L, st) {
    if (t < 7.5 || t > 10.6) return;
    const r = rng(77);
    for (let i = 0; i < 46; i++) {
      const t0 = 7.5 + r() * 1.8, life = 1.3 + r() * 0.9, k = (t - t0) / life;
      const ang = -Math.PI / 2 + (r() - 0.5) * 2.4, sp = (st.vertical ? 900 : 700) * (0.5 + r()), size = 26 + r() * 46, col = [PINK, '#ff5c8a', '#ff1744', WHITE][i % 4], spin = (r() - 0.5) * 3;
      if (k <= 0 || k >= 1) continue;
      const x = L.cx + L.cw * 0.32 + Math.cos(ang) * sp * k * life, y = L.cy + L.ch * 0.3 + Math.sin(ang) * sp * k * life + 300 * k * k;
      g.save(); g.globalAlpha = 1 - E.in(k); heart(g, x, y, size * E.back(seg(k, 0, 0.2), 2.5), col, spin * k); g.restore();
    }
  }

  /** stickers, the counter and notifications: sharp, on top */
  function overlay(g, t, st) {
    const L = layout(st);
    // a sticker for each shot, slapped on at the cut
    for (let k = 0; k < 6; k++) {
      const a = CUTS[k] + 0.08, b = CUTS[k + 1] - 0.05;
      if (t < a || t > b) continue;
      const pop = E.spring(t - a, 20, 8), out = E.in(seg(t, b - 0.08, b));
      const x = st.vertical ? 150 : L.cx - L.cw / 2 - 60, y = st.vertical ? 230 : 420 + (k % 3) * 90, rot = (k % 2 ? 0.08 : -0.1);
      g.save(); g.translate(x, y); g.rotate(rot); g.scale(pop * (1 - out), pop * (1 - out));
      g.font = FONTS.display(st.vertical ? 46 : 40, 800); const w = g.measureText(STICKERS[k]).width + 56;
      const x0 = st.vertical ? 0 : -w;
      rrect(g, x0, -36, w, 72, 14); g.fillStyle = INK; g.fill();
      g.fillStyle = BG; g.textBaseline = 'middle'; g.fillText(STICKERS[k], x0 + 28, 2);
      g.restore();
    }
    // REC timecode on the right before the drop (landscape)
    if (!st.vertical && t > 0.6 && t < 7.4) {
      const x = L.cx + L.cw / 2 + 60, a = E.out(seg(t, 0.6, 1.0)) * (1 - E.in(seg(t, 7.2, 7.4)));
      g.save(); g.globalAlpha = a; g.font = FONTS.mono(26, 500); g.fillStyle = INK; g.textBaseline = 'middle';
      if (Math.floor(t * 2) % 2 === 0) circle(g, x + 10, 300, 10, '#ff3b30');
      g.fillText('REC  ' + (t - 0.5).toFixed(2).padStart(5, '0') + 's', x + 32, 301);
      g.fillText('120 BPM \u00b7 9:16', x + 32, 341);
      for (let i = 0; i < 6; i++) { g.fillStyle = t >= CUTS[i] ? INK : 'rgba(18,18,18,.18)'; rrect(g, x + 32 + i * 34, 380, 26, 8, 4); g.fill(); }
      g.restore();
    }
    // notifications stacking in after the drop
    NOTES.forEach(([nt, txt, col], i) => {
      const a = E.spring(t - nt, 15, 7.5), out = E.in(seg(t, 10.3 + i * 0.05, 10.6 + i * 0.05));
      if (t < nt || out >= 1) return;
      const w = st.vertical ? 760 : 520, hgt = st.vertical ? 104 : 86;
      const x = st.vertical ? 160 : L.cx + L.cw / 2 + 50, y = st.vertical ? 170 + i * (hgt + 18) : 330 + i * (hgt + 16);
      g.save(); g.translate(x + (1 - a) * 700 + out * 900, y);
      g.shadowColor = 'rgba(0,0,0,.18)'; g.shadowBlur = 24; g.shadowOffsetY = 8;
      rrect(g, 0, 0, w, hgt, hgt / 2); g.fillStyle = WHITE; g.fill(); g.shadowColor = 'transparent';
      circle(g, hgt / 2, hgt / 2, hgt * 0.32, col);
      heart(g, hgt / 2, hgt / 2 + 2, hgt * 0.34, WHITE);
      g.fillStyle = INK; g.font = FONTS.sans(st.vertical ? 34 : 28, 800); g.textBaseline = 'middle'; g.fillText(txt, hgt + 6, hgt / 2 - (st.vertical ? 14 : 12));
      g.fillStyle = '#8a8a8a'; g.font = FONTS.sans(st.vertical ? 24 : 20, 600); g.fillText('now \u00b7 @namannn04', hgt + 6, hgt / 2 + (st.vertical ? 22 : 17));
      g.restore();
    });
    // the views counter (landscape: big, left of the video)
    if (!st.vertical && t > 7.55 && t < 10.7) {
      const a = E.spring(t - 7.55, 14, 7), out = E.in(seg(t, 10.35, 10.65)), n = 1.2e6 * E.out5(seg(t, 7.6, 8.9));
      g.save(); g.translate(L.cx - L.cw / 2 - 60, 600); g.scale(a * (1 - out), a * (1 - out)); g.textAlign = 'right';
      g.font = FONTS.display(150, 800); g.fillStyle = INK; g.fillText(fmt(n), 0, 0);
      g.font = FONTS.mono(30, 500); g.fillText('VIEWS IN 24H', -4, 52);
      g.restore();
    }
    // end card
    const e0 = seg(t, 11.0, 11.6), e1 = seg(t, 11.62, 11.92);
    rise(g, '@namannn04', st.W / 2, st.H / 2 + (st.vertical ? 0 : 10), { cap: true, font: FONTS.display(st.vertical ? 110 : 120, 800), color: INK, k: e0, out: e1, align: 'center', stagger: 0.03 });
    rise(g, 'follow for part 2', st.W / 2, st.H / 2 + (st.vertical ? 110 : 110), { cap: true, font: FONTS.serif(st.vertical ? 62 : 56, 400), color: INK, k: seg(t, 11.1, 11.6), out: e1, align: 'center', stagger: 0.02 });
  }

  /** glitches on the finished frame: on the glitch cut, the impact and a little on every beat */
  function post(g, t, st) {
    const L = layout(st);
    const rect = [L.cx - L.cw * 0.75, L.cy - L.ch * 0.62, L.cw * 1.5, L.ch * 1.24];
    const gl = E.bump(seg(t, 3.9, 4.12)), hit = t > 7.5 ? Math.exp(-(t - 7.5) * 5) : 0, beat = t > 0.5 && t < 10.5 ? pulse(t, BEAT, 16) : 0;
    const d = 22 * gl + 30 * hit + 3 * beat + 14 * E.bump(seg(t, 6.3, 6.7));
    if (d > 0.4) fx.rgb(g, st.vertical ? [0, d] : d, st.vertical ? null : rect);
    if (gl > 0.02) fx.slices(g, Math.floor(t * 30), gl, st.vertical ? null : rect, 12);
    if (hit > 0.2) fx.slices(g, Math.floor(t * 30) + 99, hit * 0.7, st.vertical ? null : rect, 8);
  }

  add({
    id: 'viral', title: 'Viral', cat: 'Edits', dur: 12, bg: BG, accent: PINK, poster: 8.35, reel: true, crf: 24,
    desc: 'A creator-style edit cut on the beat. The day plays inside a 9:16 video, one shot per beat, and every cut is a different move: whip pan, punch-in, glitch, spin, impact. Then the post blows up: views count to 1.2M, hearts burst out of the frame, notifications stack, and the camera pulls back to the feed.',
    tech: 'Edit · beat-locked cuts at 120 BPM · whip pans with motion blur · RGB split and slice glitches · word-by-word captions · 12 s, also 9:16',
    blur: { n: 4, shutter: 0.9 },
    sound: { bpm: 120, root: 45, scale: 'minor', style: 'hype', hits: [
      [0.12, 'whoosh', 0.7, 0], [0.5, 'pop', 0.8, 2], [0.85, 'notif', 0.7, 0],
      [1.9, 'whoosh', 0.9, 1], [2.05, 'pop', 0.6, 1], [3.0, 'impact', 0.45], [3.9, 'glitch', 1.0, 0], [4.0, 'glitch', 0.8, 1],
      [4.9, 'whoosh', 0.9, 0], [5.0, 'click', 0.8], [5.38, 'click', 0.6], [5.76, 'click', 0.6], [6.14, 'click', 0.6],
      [5.4, 'riser', 0.9], [6.3, 'whoosh', 0.9, 1], [6.5, 'pop', 0.9, 3], [6.95, 'tapestop', 0.8], [6.5, 'riser', 0.8],
      [7.5, 'impact', 1.0], [7.5, 'glitch', 0.8, 2], [7.7, 'notif', 0.8, 0], [8.0, 'notif', 0.8, 1], [8.3, 'notif', 0.8, 2], [8.6, 'notif', 0.8, 0],
      [9.45, 'whoosh', 0.8, 1], [10.45, 'whoosh', 0.6, 0], [10.75, 'pop', 0.8, 1], [11.0, 'chime', 0.8, 2], [11.6, 'whoosh', 0.4, 1]] },
    draw: drawFilm,
    overlay,
    post
  });
})();
