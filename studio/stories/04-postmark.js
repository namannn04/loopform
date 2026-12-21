/* Postmark: an envelope is stamped, opened, read, and folded into a paper plane that lands back in its postmark.
   Shot like stop motion on paper: poses held for two frames and nudged by hand. */
(function () {
  const { add, seg, E, rng, cmix, mix, clamp, FONTS, circle, rise, rrect, shadow } = Story;

  const BG = '#c9d6ff', INK = '#22223a', PAPER = '#fffaf0', BACK = '#f5ecda', INSIDE = '#e6d8be', PINK = '#ff9cb9', POST = '#3b4da8';
  const EW = 560, EH = 360;                     // envelope
  const CW = 330, CH = 430;                     // card (one leaf)
  const E0 = { x: 960, y: 560 };

  let confetti = [], dotsA = 1;
  function setup() {
    const r = rng(3);
    confetti = Array.from({ length: 70 }, () => {
      const a = -Math.PI / 2 + (r() - 0.5) * 2.2, v = 650 + r() * 700;
      return { vx: Math.cos(a) * v, vy: Math.sin(a) * v, rot: r() * 6, vr: (r() - 0.5) * 14, w: 10 + r() * 12, h: 6 + r() * 8, c: ['#ffd36b', '#ff7a59', '#3ef0c4', INK, PINK][Math.floor(r() * 5)], round: r() < 0.3 };
    });
  }

  function polygon(g, pts) { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); }

  /* ---------- the envelope, front and back ---------- */
  function front(g, t) {
    rrect(g, -EW / 2, -EH / 2, EW, EH, 14); g.fillStyle = PAPER; g.fill();
    // address lines
    g.fillStyle = 'rgba(34,34,58,.16)';
    [[-60, 30, 230], [-60, 66, 180], [-60, 102, 120]].forEach(([x, y, w]) => { rrect(g, x, y, w, 14, 7); g.fill(); });
    // the stamp: a perforated edge and a heart
    g.save(); g.translate(EW / 2 - 92, -EH / 2 + 82);
    g.fillStyle = '#ffffff'; g.fillRect(-52, -62, 104, 124);
    g.fillStyle = PAPER; for (let i = -52; i <= 52; i += 13) { circle(g, i, -62, 5, PAPER); circle(g, i, 62, 5, PAPER); } for (let j = -62; j <= 62; j += 13) { circle(g, -52, j, 5, PAPER); circle(g, 52, j, 5, PAPER); }
    g.fillStyle = '#ff7a59'; g.fillRect(-40, -50, 80, 100);
    g.translate(0, 4); g.scale(1.3, 1.3);
    g.beginPath(); g.moveTo(0, 12); g.bezierCurveTo(-26, -6, -12, -26, 0, -12); g.bezierCurveTo(12, -26, 26, -6, 0, 12); g.fillStyle = PAPER; g.fill();
    g.restore();
    // the postmark, inked when the stamp hits
    const ink = seg(t, 1.24, 1.3);
    if (ink > 0) {
      g.save(); g.globalAlpha = 0.85 * ink; g.translate(EW / 2 - 175, -EH / 2 + 98); g.rotate(-0.18);
      g.lineWidth = 5; g.strokeStyle = POST;
      g.beginPath(); g.arc(0, 0, 62, 0, Math.PI * 2); g.stroke();
      g.beginPath(); g.arc(0, 0, 50, 0, Math.PI * 2); g.lineWidth = 2; g.stroke();
      g.font = FONTS.mono(15, 500); g.fillStyle = POST; g.textAlign = 'center'; g.fillText('PAR AVION', 0, -6); g.fillText('2026', 0, 18);
      g.lineWidth = 4;
      for (let k = 0; k < 3; k++) { g.beginPath(); for (let x = -260; x <= -70; x += 6) g.lineTo(x, -22 + k * 22 + Math.sin(x * 0.06) * 6); g.stroke(); }
      g.restore();
    }
  }
  /** back of the envelope; flap = 0 closed … 1 fully open. The card is drawn by `inside` between the layers. */
  function back(g, flap, inside) {
    rrect(g, -EW / 2, -EH / 2, EW, EH, 14); g.fillStyle = INSIDE; g.fill();
    const tip = mix(EH * 0.12, -EH / 2 - EH * 0.62, E.io(flap));
    const flapPts = [[-EW / 2 + 4, -EH / 2], [EW / 2 - 4, -EH / 2], [0, tip]];
    if (tip < -EH / 2) { polygon(g, flapPts); g.fillStyle = cmix('#e6d8be', '#f0e4cc', 0.5); g.fill(); }
    if (inside) inside();
    // the pocket
    g.save(); rrect(g, -EW / 2, -EH / 2, EW, EH, 14); g.clip();
    polygon(g, [[-EW / 2, -EH / 2], [0, -EH / 2 + EH * 0.5], [EW / 2, -EH / 2], [EW / 2, EH / 2], [-EW / 2, EH / 2]]); g.fillStyle = BACK; g.fill();
    g.lineWidth = 2; g.strokeStyle = 'rgba(34,34,58,.08)';
    g.beginPath(); g.moveTo(-EW / 2, EH / 2); g.lineTo(-30, -6); g.moveTo(EW / 2, EH / 2); g.lineTo(30, -6); g.stroke();
    g.restore();
    if (tip >= -EH / 2) { polygon(g, flapPts); g.fillStyle = cmix('#fbf3e4', '#f0e4cc', clamp((EH * 0.12 - tip) / (EH * 0.62))); g.fill(); g.lineWidth = 2; g.strokeStyle = 'rgba(34,34,58,.08)'; g.stroke(); }
  }

  /* ---------- the card ---------- */
  function cardCover(g, w) {
    rrect(g, 0, -CH / 2, w, CH, 12); g.fillStyle = PINK; g.fill();
    if (w > 40) {
      g.save(); g.beginPath(); rrect(g, 0, -CH / 2, w, CH, 12); g.clip(); g.scale(w / CW, 1);
      for (let i = 0; i < 5; i++) for (let j = 0; j < 7; j++) circle(g, 40 + i * 64 + (j % 2) * 32, -CH / 2 + 40 + j * 60, 9, `rgba(255,250,240,${(0.55 * dotsA).toFixed(3)})`);
      g.restore();
    }
  }
  function cardInside(g, t) {
    rrect(g, 0, -CH / 2, CW, CH, 12); g.fillStyle = PAPER; g.fill();
    const k = seg(t, 5.55, 6.15);
    rise(g, 'You\u2019re', 40, -40, { font: FONTS.serif(66, 300), color: INK, k, stagger: 0.05 });
    rise(g, 'invited.', 40, 36, { font: FONTS.serif(66, 300), color: INK, k: seg(t, 5.7, 6.3), stagger: 0.05 });
    rise(g, 'SAT 14 JUNE \u00b7 7 PM', 42, 120, { font: FONTS.mono(17), color: '#6b6a80', k: seg(t, 5.9, 6.5), stagger: 0.02 });
  }
  /** an open/closing card around its spine at x = 0; open 0 → 1 */
  function card(g, t, open) {
    const k = E.io(open), c = Math.cos(Math.PI * k);
    cardInside(g, t);
    if (c > 0) cardCover(g, CW * c);
    else { g.save(); g.scale(c, 1); rrect(g, 0, -CH / 2, CW, CH, 12); g.fillStyle = '#ffd3df'; g.fill(); g.restore(); }
    g.lineWidth = 2; g.strokeStyle = 'rgba(34,34,58,.06)'; g.beginPath(); g.moveTo(0, -CH / 2 + 8); g.lineTo(0, CH / 2 - 8); g.stroke();
  }

  /* ---------- the plane ---------- */
  const PLANE = [[150, 0], [-120, -95], [-62, 6], [-120, 64]];    // nose, upper wing, notch, lower wing (pointing right)
  function plane(g, pts, fold, col) {
    polygon(g, pts); g.fillStyle = col; g.fill();
    if (fold > 0) { g.save(); g.globalAlpha = fold; polygon(g, [pts[0], pts[2], pts[3]]); g.fillStyle = '#ffd3df'; g.fill(); g.restore(); }
  }
  // the flight: a loop, then a glide to the logo position
  const PATH = [[960, 540], [1240, 470], [1330, 300], [1170, 190], [1010, 300], [1080, 470], [1300, 560], [1180, 700], [1010, 680], [960, 545]];
  function along(s) {
    const n = PATH.length - 1, f = clamp(s) * n, i = Math.min(n - 1, Math.floor(f)), u = f - i;
    const p = (k) => PATH[Math.max(0, Math.min(n, k))];
    const P0 = p(i - 1), P1 = p(i), P2 = p(i + 1), P3 = p(i + 2);
    const cr = (a, b, c, d) => 0.5 * (2 * b + (-a + c) * u + (2 * a - 5 * b + 4 * c - d) * u * u + (-a + 3 * b - 3 * c + d) * u * u * u);
    return [cr(P0[0], P1[0], P2[0], P3[0]), cr(P0[1], P1[1], P2[1], P3[1])];
  }

  add({
    id: 'postmark', title: 'Postmark', dur: 12, bg: BG, accent: PINK, poster: 6.2,
    desc: 'An envelope slides in and gets stamped, flips, opens, and hands over a card that unfolds into an invitation. Then the card folds itself into a paper plane, loops the loop and lands back inside a postmark.',
    tech: 'Stop motion on twos, nudged by hand · paper texture · handwritten notes · paper folds · polygon morph · spline flight · 12 s',
    stop: { fps: 30, jitter: 1.6 }, paper: 0.5,
    sound: { bpm: 110, root: 60, scale: 'major', style: 'marimba', hits: [
      [0.35, 'whoosh', 0.5, 0], [1.25, 'thock', 1.0, 0], [1.9, 'whoosh', 0.5, 1], [2.7, 'squish', 0.4], [3.5, 'whoosh', 0.5, 0],
      [5.2, 'clack', 0.6, 2], [5.62, 'pop', 0.9, 2], [5.7, 'chime', 0.8, 2], [7.2, 'clack', 0.5, 1], [7.85, 'whoosh', 0.8, 0], [8.7, 'whoosh', 0.5, 1],
      [9.5, 'thock', 0.6, 2], [9.6, 'chime', 0.9, 3], [11.15, 'whoosh', 0.5, 1]] },
    setup,
    draw(g, t) {
      dotsA = 1 - seg(t, 6.85, 7.15);   // the cover's dots fade before the card folds into a plane
      /* act 1 — envelope in, stamped, flipped, opened (0 → 4.4) */
      const inK = E.spring(t - 0.15, 10, 6);
      const away = E.in(seg(t, 4.25, 4.9));
      if (t > 0.15 && t < 4.9) {
        const ex = E0.x, ey = E0.y + (1 - inK) * 900 + away * 760;
        shadow(g, ex, ey + EH / 2 + 30, EW * 0.48, 26, 0.12 * (1 - away));
        g.save(); g.translate(ex, ey); g.rotate((1 - inK) * -0.25 + away * 0.15);
        // a little bounce when the stamp lands
        const hit = t > 1.25 ? Math.exp(-9 * (t - 1.25)) * Math.sin((t - 1.25) * 30) * 0.02 : 0;
        g.scale(1 - hit, 1 + hit);
        const flip = E.io(seg(t, 1.9, 2.5)), sx = Math.cos(Math.PI * flip);
        g.scale(Math.abs(sx) < 0.002 ? 0.002 : sx, 1);
        if (sx >= 0) front(g, t);
        else {
          g.scale(-1, 1);
          const flap = seg(t, 2.55, 3.25);
          back(g, flap, () => {
            // the card rises out of the envelope (clipped to the opening)
            const up = E.io(seg(t, 3.35, 4.3));
            if (up <= 0 || t >= 4.3) return;
            g.save(); g.beginPath(); g.rect(-EW, -EH * 3, EW * 2, EH * 3 + EH / 2 - 6); g.clip();
            g.translate(-CW / 2, EH / 2 - CH / 2 - 20 - up * 330);
            cardCover(g, CW);
            g.restore();
          });
        }
        g.restore();
      }
      // the stamp tool drops in and thumps
      if (t > 0.8 && t < 1.95) {
        const dn = E.in(seg(t, 0.85, 1.25)), upk = E.io(seg(t, 1.42, 1.9));
        const sy = mix(-260, E0.y - EH / 2 + 98 - 30, dn) - upk * 520, sx0 = E0.x + EW / 2 - 175;
        g.save(); g.translate(sx0, sy); g.rotate(-0.18);
        const sq = t > 1.25 && t < 1.45 ? 1 - 0.12 * E.bump(seg(t, 1.25, 1.45)) : 1;
        g.scale(1 + (1 - sq) * 0.6, sq);
        rrect(g, -80, -40, 160, 40, 8); g.fillStyle = POST; g.fill();
        rrect(g, -66, -96, 132, 60, 10); g.fillStyle = '#b5835a'; g.fill();
        rrect(g, -20, -180, 40, 90, 12); g.fillStyle = '#c99a6f'; g.fill();
        circle(g, 0, -196, 34, '#c99a6f');
        g.restore();
      }

      /* act 2 — the card comes forward and opens (4.3 → 7.2) */
      const cardOn = t >= 4.3 && t < 7.9;
      const centre = E.io5(seg(t, 4.3, 5.0));
      const open = seg(t, 5.15, 5.75) * (1 - seg(t, 6.7, 7.15));
      if (cardOn) {
        const cy = mix(E0.y + EH / 2 - CH / 2 - 20 - 330, 540, centre);
        const morph = E.io5(seg(t, 7.15, 7.85));
        g.save();
        g.translate(960 - CW / 2 + mix(0, CW / 2, E.io(open)) + morph * CW / 2, cy);
        if (morph <= 0) {
          shadow(g, CW / 2, CH / 2 + 26, CW * 0.7 * (1 + E.io(open)), 22, 0.12 * centre);
          card(g, t, open);
        }
        g.restore();
      }
      // confetti
      const ct = t - 5.62;
      if (ct > 0 && ct < 2.6) confetti.forEach((p) => {
        const x = 960 + p.vx * ct * 0.55, y = 480 + p.vy * ct * 0.55 + 900 * ct * ct * 0.5, a = 1 - seg(ct, 1.6, 2.6);
        if (a <= 0) return;
        g.save(); g.globalAlpha = a; g.translate(x, y); g.rotate(p.rot + p.vr * ct); g.scale(1, Math.cos(ct * 9 + p.rot));
        if (p.round) circle(g, 0, 0, p.h * 0.7, p.c); else { g.fillStyle = p.c; g.fillRect(-p.w / 2, -p.h / 2, p.w, p.h); }
        g.restore();
      });

      /* act 3 — card → plane → flight → logo (7.15 → 9.6) */
      const morph = E.io5(seg(t, 7.15, 7.85));
      if (morph > 0 && t < 11.7) {
        const fl = seg(t, 7.85, 9.55), s = E.io(fl);
        const [px, py] = along(s);
        const [qx, qy] = along(s + 0.004);
        const heading = fl > 0 && fl < 1 ? Math.atan2(qy - py, qx - px) : 0;
        const size = mix(1, 0.55, E.io(seg(t, 9.2, 9.7))) * (1 - E.in(seg(t, 11.2, 11.65)));
        // trail
        if (fl > 0) {
          g.save(); g.setLineDash([4, 14]); g.lineWidth = 4; g.strokeStyle = `rgba(34,34,58,${0.35 * (1 - seg(t, 9.6, 10.4))})`;
          g.beginPath(); for (let k = Math.max(0, s - 0.35); k <= s; k += 0.005) { const [x, y] = along(k); g.lineTo(x, y); } g.stroke(); g.restore();
        }
        const rect = [[CW / 2, -CH / 2], [-CW / 2, -CH / 2], [-CW / 2, CH / 2], [CW / 2, CH / 2]];
        const pts = rect.map(([x, y], i) => [mix(x, PLANE[i][0], morph) * size, mix(y, PLANE[i][1], morph) * size]);
        g.save(); g.translate(px, py); g.rotate(heading * Math.min(1, fl * 8) * (1 - seg(t, 9.3, 9.6)));
        shadow(g, 0, 150 * size, 120 * size, 14 * size, 0.1);
        plane(g, pts, morph, cmix(PINK, PAPER, morph));
        g.restore();
      }
      // a postmark is stamped around the landed plane: a dated ring and the wavy cancel lines
      const ink = seg(t, 9.55, 9.62) * (1 - E.in(seg(t, 11.2, 11.65)));
      if (ink > 0) {
        g.save(); g.globalAlpha = 0.88 * ink; g.translate(960, 545); g.rotate(-0.12);
        g.lineWidth = 7; g.strokeStyle = POST; g.setLineDash([]);
        g.beginPath(); g.arc(0, 0, 168, 0, Math.PI * 2); g.stroke();
        g.lineWidth = 3; g.beginPath(); g.arc(0, 0, 150, 0, Math.PI * 2); g.stroke();
        g.font = FONTS.mono(20, 500); g.fillStyle = POST; g.textAlign = 'center'; g.textBaseline = 'middle';
        const ring = 'SENT WITH LOVE \u00b7 21 DEC 2026 \u00b7 ';
        [...ring].forEach((ch, i) => { g.save(); g.rotate((i / ring.length) * Math.PI * 2); g.translate(0, -132); g.fillText(ch, 0, 0); g.restore(); });
        g.lineWidth = 5;
        for (let k = 0; k < 4; k++) { g.beginPath(); for (let x = 200; x <= 520; x += 6) g.lineTo(x, -48 + k * 32 + Math.sin(x * 0.05) * 9); g.stroke(); }
        g.restore();
      }

      /* captions */
      const note = (str, x, y, rot, a, b) => { g.save(); g.translate(x, y); g.rotate(rot); rise(g, str, 0, 0, { cap: true, font: FONTS.hand(84, 600), color: POST, k: seg(t, a, a + 0.6), out: seg(t, b, b + 0.35), align: 'center', stagger: 0.05 }); g.restore(); };
      note('stamped!', 560, 470, -0.08, 1.35, 3.0);
      note('for you', 560, 600, 0.06, 3.45, 4.9);
      note('see you there', 1520, 300, -0.05, 6.0, 7.1);
      note('sent \u2192', 640, 330, -0.1, 8.0, 9.4);
    }
  });
})();
