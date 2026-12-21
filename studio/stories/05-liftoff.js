/* Liftoff: savings stack up into a rocket that flies to its goal, for a savings app.
   One continuous vertical camera move, from the launch pad to space, inside a tall window. */
(function () {
  const { add, seg, E, rng, cmix, mix, clamp, FONTS, circle, rise, rrect, shadow, ramp } = Story;

  const BG = '#c8efdc', INK = '#1d2a26', DIM = '#4f6b62';
  const GOLD = '#ffc94a', GOLD_D = '#e8a92a', GOLD_L = '#ffe39a', CORAL = '#ff6a4d', WHITE = '#fffaf2';
  const PW = 700, PH = 860, PX = 960 - PW / 2, PY = 110;      // the window
  const COIN = { rx: 62, ry: 17, h: 22 };                       // one coin (front ellipse radii, thickness)
  const STACK_N = 10;
  const GOAL = { y: 8010, r: 230 };                             // the goal coin, world units (y up)
  const LAUNCH = 3.7, ARRIVE = 7.75, FINAL_Y = GOAL.y - 600;

  let clouds = [], stars = [], drops = [];
  function setup() {
    const r = rng(17);
    clouds = Array.from({ length: 16 }, (_, i) => ({ x: (r() - 0.5) * 820, y: 900 + i * 230 + r() * 160, s: 0.6 + r() * 0.9, depth: r() < 0.3 ? 1.5 : 1 }));
    stars = Array.from({ length: 110 }, () => ({ x: (r() - 0.5) * 720, y: 4300 + r() * 4400, s: 1 + r() * 2.2, tw: r() * 6 }));
    // coins drop onto three stacks, left / right / middle in turn
    drops = Array.from({ length: STACK_N }, (_, i) => ({ col: [-170, 170, 0][i % 3], row: Math.floor(i / 3), t: 0.45 + i * 0.11 }));
  }

  // altitude → sky colour
  const SKY = ['#bfe6ff', '#cfe9ff', '#ffd2b0', '#f59a8f', '#6b4fa3', '#2a2153', '#15122c', '#100e22'];
  const sky = (alt) => ramp(SKY, clamp(alt / 7600));

  function rocketY(t) {
    // slow lift-off, a long burn, then easing into the goal
    return FINAL_Y * E.io(seg(t, LAUNCH, ARRIVE));
  }
  const camOf = (t) => { const ry = rocketY(t); return Math.max(300, ry + mix(120, 410, E.io(seg(t, 6.5, ARRIVE)))); };

  function coin(g, x, y, sc = 1, a = 1) {
    if (a <= 0) return;
    g.save(); g.globalAlpha = a; g.translate(x, y); g.scale(sc, sc);
    const { rx, ry, h } = COIN;
    g.beginPath(); g.ellipse(0, 0, rx, ry, 0, 0, Math.PI); g.lineTo(-rx, -h); g.ellipse(0, -h, rx, ry, 0, Math.PI, 0, true); g.closePath();
    g.fillStyle = GOLD_D; g.fill();
    g.beginPath(); g.ellipse(0, -h, rx, ry, 0, 0, Math.PI * 2); g.fillStyle = GOLD; g.fill();
    g.beginPath(); g.ellipse(0, -h, rx * 0.72, ry * 0.68, 0, 0, Math.PI * 2); g.lineWidth = 3; g.strokeStyle = GOLD_L; g.stroke();
    // ridges on the edge
    g.strokeStyle = 'rgba(160,100,10,.35)'; g.lineWidth = 2;
    for (let i = -5; i <= 5; i++) { const xx = (i / 5.5) * rx; const yy = ry * Math.sqrt(1 - (xx / rx) ** 2); g.beginPath(); g.moveTo(xx, yy - h + 3); g.lineTo(xx, yy - 3); g.stroke(); }
    g.restore();
  }

  /** the rocket: a stack of coins with a nose, fins and a porthole; base at (0,0), pointing up (screen space) */
  function rocket(g, t, parts, shake) {
    g.save(); g.translate(Math.sin(t * 90) * shake, 0);
    const finK = parts;
    if (finK > 0) {
      g.save(); g.scale(finK, finK);
      [-1, 1].forEach((s) => { g.beginPath(); g.moveTo(s * 50, -40); g.quadraticCurveTo(s * 120, -10, s * 108, 40); g.lineTo(s * 52, 8); g.closePath(); g.fillStyle = CORAL; g.fill(); });
      g.restore();
    }
    for (let i = 0; i < STACK_N; i++) coin(g, 0, -i * COIN.h);
    const top = -STACK_N * COIN.h - COIN.ry * 0.2;
    if (finK > 0) {
      g.save(); g.translate(0, top); g.scale(finK, finK);
      g.beginPath(); g.moveTo(-62, 0); g.bezierCurveTo(-60, -70, -24, -120, 0, -150); g.bezierCurveTo(24, -120, 60, -70, 62, 0);
      g.ellipse(0, 0, 62, 17, 0, 0, Math.PI); g.closePath(); g.fillStyle = CORAL; g.fill();
      g.beginPath(); g.ellipse(-16, -70, 10, 34, 0.35, 0, Math.PI * 2); g.fillStyle = 'rgba(255,255,255,.28)'; g.fill();
      g.restore();
      // porthole on the stack
      g.save(); g.translate(0, -STACK_N * COIN.h * 0.55); g.scale(finK, finK);
      circle(g, 0, 0, 30, WHITE); circle(g, 0, 0, 21, '#5aa6e6'); circle(g, -7, -7, 7, 'rgba(255,255,255,.7)');
      g.restore();
    }
    g.restore();
  }

  function flame(g, t, k) {
    if (k <= 0) return;
    const f = 1 + Math.sin(t * 61) * 0.08 + Math.sin(t * 37) * 0.06;
    const L = (90 + 170 * k) * f;
    [[1, '#ffb13b'], [0.62, '#ffe27a'], [0.3, '#fffbe6']].forEach(([s, c]) => {
      g.beginPath(); g.moveTo(-34 * s, 0); g.quadraticCurveTo(-30 * s, L * 0.5 * s, 0, L * s); g.quadraticCurveTo(30 * s, L * 0.5 * s, 34 * s, 0); g.closePath(); g.fillStyle = c; g.fill();
    });
  }

  function cloud(g, x, y, s, a) {
    g.save(); g.globalAlpha = a; g.translate(x, y); g.scale(s, s);
    g.beginPath(); g.arc(-60, 10, 42, 0, Math.PI * 2); g.arc(0, -16, 58, 0, Math.PI * 2); g.arc(62, 8, 44, 0, Math.PI * 2); g.rect(-60, 10, 122, 42);
    g.fillStyle = '#ffffff'; g.fill(); g.restore();
  }

  /** goal coin, seen face on; spin flips it (cos < 0 shows the logo face) */
  function goal(g, x, y, r, spin) {
    const c = Math.cos(spin), sx = Math.max(0.02, Math.abs(c));
    g.save(); g.translate(x, y);
    // edge thickness shows while it turns
    g.save(); g.scale(sx, 1); g.translate(-14 * Math.sign(Math.sin(spin)) * (1 - sx), 0);
    circle(g, 0, 0, r, GOLD_D); g.restore();
    g.save(); g.scale(sx, 1);
    circle(g, 0, 0, r, GOLD); circle(g, 0, 0, r * 0.82, GOLD_D); circle(g, 0, 0, r * 0.78, GOLD);
    if (c >= 0) {
      g.font = FONTS.display(r * 0.42, 800); g.fillStyle = '#c98a1a'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('$10k', 0, -r * 0.05);
      g.font = FONTS.mono(r * 0.12, 500); g.fillText('THE GOAL', 0, r * 0.38);
    } else {
      // the logo face: a little rocket
      g.save(); g.scale(-1, 1); g.translate(0, r * 0.32); g.scale(r / 300, r / 300);
      g.beginPath(); g.moveTo(-60, 0); g.lineTo(-60, -200); g.bezierCurveTo(-58, -280, -20, -330, 0, -350); g.bezierCurveTo(20, -330, 58, -280, 60, -200); g.lineTo(60, 0); g.closePath(); g.fillStyle = CORAL; g.fill();
      [-1, 1].forEach((s) => { g.beginPath(); g.moveTo(s * 58, -90); g.quadraticCurveTo(s * 130, -40, s * 118, 30); g.lineTo(s * 58, -10); g.closePath(); g.fill(); });
      circle(g, 0, -170, 34, GOLD);
      g.restore();
    }
    // sheen
    g.beginPath(); g.ellipse(-r * 0.35, -r * 0.4, r * 0.18, r * 0.42, 0.7, 0, Math.PI * 2); g.fillStyle = 'rgba(255,255,255,.22)'; g.fill();
    g.restore();
    g.restore();
  }

  /** everything inside the window, in screen space, for camera altitude cam */
  function world(g, t) {
    const cam = camOf(t), ry = rocketY(t), CY = 540;
    const sy = (wy) => CY - (wy - cam);
    // sky
    const top = cam + PH / 2, bot = cam - PH / 2;
    const gr = g.createLinearGradient(0, PY, 0, PY + PH); gr.addColorStop(0, sky(top)); gr.addColorStop(1, sky(bot));
    g.fillStyle = gr; g.fillRect(PX, PY, PW, PH);
    // stars
    for (const s of stars) { const y = sy(s.y); if (y < PY - 10 || y > PY + PH + 10) continue; const a = clamp((cam - 3800) / 1600) * (0.6 + 0.4 * Math.sin(t * 3 + s.tw)); circle(g, 960 + s.x, y, s.s, `rgba(255,246,220,${a.toFixed(3)})`); }
    // speed lines while the rocket is fast
    const v = (rocketY(t + 0.02) - rocketY(t - 0.02)) / 0.04;
    const fast = clamp((v - 900) / 2200);
    if (fast > 0) { const R = rng(5); g.lineWidth = 3; for (let i = 0; i < 26; i++) { const x = 960 + (R() - 0.5) * 640, len = 80 + R() * 220, y = PY + ((R() * PH + cam * (1 + R())) % (PH + len)) - len; g.strokeStyle = `rgba(255,255,255,${(0.35 * fast * R()).toFixed(3)})`; g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + len * fast); g.stroke(); } }
    // far clouds
    for (const c of clouds) if (c.depth === 1) { const y = sy(c.y); if (y > PY - 120 && y < PY + PH + 120) cloud(g, 960 + c.x, y, c.s, 0.9); }
    // the goal
    const spin = t > ARRIVE ? E.out(seg(t, ARRIVE + 0.05, ARRIVE + 1.1)) * Math.PI * 3 : 0;
    const bump = t > ARRIVE ? Math.exp(-6 * (t - ARRIVE)) * Math.sin((t - ARRIVE) * 22) * 14 : 0;
    goal(g, 960, sy(GOAL.y) - bump, GOAL.r, spin);
    // the ground: a hill, a pad, two trees
    const gy = sy(0);
    if (gy < PY + PH + 300) {
      circle(g, 960, gy + 1300, 1340, '#7fd39f');
      circle(g, 960 - 240, gy - 70, 44, '#4fb27a'); g.fillStyle = '#7a5a46'; g.fillRect(960 - 246, gy - 40, 12, 46);
      circle(g, 960 + 250, gy - 60, 36, '#4fb27a'); g.fillRect(960 + 244, gy - 34, 12, 40);
      rrect(g, 960 - 120, gy - 4, 240, 26, 8); g.fillStyle = '#8b9aa3'; g.fill();
    }
    // coins dropping into three stacks, then gathering into one
    const gather = seg(t, 1.75, 2.6);
    if (t < LAUNCH) {
      // smoke and ignition before lift-off are drawn below
      for (let i = 0; i < STACK_N; i++) {
        const d = drops[i];
        const fall = seg(t, d.t, d.t + 0.32);
        if (fall <= 0) continue;
        const land = t - (d.t + 0.32);
        const bounce = land > 0 ? Math.abs(Math.sin(land * 16)) * Math.exp(-9 * land) * 18 : 0;
        const x0 = 960 + d.col, y0 = gy - 6 - d.row * COIN.h;
        const xs = mix(x0, 960, E.io(seg(gather, i / STACK_N * 0.5, i / STACK_N * 0.5 + 0.5)));
        const ys = mix(y0, gy - 6 - i * COIN.h, E.io(seg(gather, i / STACK_N * 0.5, i / STACK_N * 0.5 + 0.5))) - Math.sin(Math.PI * seg(gather, i / STACK_N * 0.5, i / STACK_N * 0.5 + 0.5)) * 140;
        coin(g, xs, mix(PY - 80, ys, E.in(fall)) - bounce);
      }
    }
    // the rocket
    const parts = E.spring(t - 2.55, 14, 6.5);
    const thrust = seg(t, 3.15, 3.5) * (1 - seg(t, ARRIVE - 0.9, ARRIVE - 0.1) * 0.75);
    const shake = t > 3.2 && t < LAUNCH + 0.6 ? 2.2 : 0;
    if (t >= 2.6) {
      g.save(); g.translate(960, sy(ry) - 6);
      g.save(); g.translate(0, 8); flame(g, t, thrust); g.restore();
      rocket(g, t, parts, shake);
      g.restore();
    }
    // smoke billows out from the pad
    if (t > 3.2 && gy < PY + PH + 400) {
      const R = rng(31);
      for (let i = 0; i < 26; i++) {
        const t0 = 3.2 + R() * 0.9, side = R() < 0.5 ? -1 : 1, dist = 80 + R() * 330, size = 30 + R() * 50;
        const k = seg(t, t0, t0 + 1.6);
        if (k <= 0) continue;
        circle(g, 960 + side * dist * E.out(k), gy + 10 - 40 * k - R() * 30, size * (0.4 + E.out(k)), `rgba(255,255,255,${(0.85 * (1 - k)).toFixed(3)})`);
      }
    }
    // near clouds rush past, in front of everything
    for (const c of clouds) if (c.depth > 1) { const y = CY - (c.y - cam) * c.depth; if (y > PY - 150 && y < PY + PH + 150) cloud(g, 960 + c.x * 1.2, y, c.s * 1.3, 0.85); }
  }

  add({
    id: 'liftoff', title: 'Liftoff', dur: 12, bg: BG, accent: GOLD, poster: 5.2,
    desc: 'Coins drop into stacks, gather into one, and grow a nose, fins and a porthole. The rocket lifts off through day, sunset and space to a giant gold coin, which flips to show the logo of a savings app.',
    tech: 'One continuous camera move · parallax clouds · motion blur · smoke and flame · coin flip · 12 s spot',
    blur: { n: 5, shutter: 0.6 },
    sound: { bpm: 112, root: 55, scale: 'major', style: 'pulse', hits: [
      ...Array.from({ length: STACK_N }, (_, i) => [0.45 + i * 0.11 + 0.32, 'clack', 0.55, i % 4]),
      [1.8, 'whoosh', 0.5, 0], [2.6, 'pop', 0.8, 1], [2.7, 'pop', 0.6, 2], [3.2, 'boom', 0.6], [LAUNCH, 'whoosh', 0.9, 0],
      [5.2, 'whoosh', 0.5, 0], [6.4, 'chime', 0.5, 1], [ARRIVE, 'thock', 1.0, 0], [ARRIVE + 0.05, 'chime', 0.9, 3],
      [8.95, 'whoosh', 0.6, 1], [9.6, 'chime', 0.8, 2], [11.15, 'whoosh', 0.5, 1]] },
    setup,
    draw(g, t) {
      // the window opens, then at the end closes into an app icon around the goal coin
      const open = E.spring(t - 0.1, 11, 6.5);
      const toIcon = E.io5(seg(t, 8.95, 9.75));
      const gone = E.in(seg(t, 11.2, 11.65));
      const ICON = 250, IX = 735, IY = 540;
      const w = mix(PW, ICON, toIcon) * open * (1 - gone), h = mix(PH, ICON, toIcon) * open * (1 - gone);
      if (w > 1) {
        const cx = mix(960, IX, toIcon), cy = mix(540, IY, toIcon), rad = mix(46, ICON * 0.24, toIcon) * open;
        shadow(g, cx, cy + h / 2 + 24, w * 0.46, 26, 0.12);
        g.save(); rrect(g, cx - w / 2, cy - h / 2, w, h, rad); g.clip();
        // content follows the window: it moves and scales so the goal coin ends centred in the icon
        const camEnd = camOf(9), coinScreenY = 540 - (GOAL.y - camEnd);
        const sc = mix(1, (ICON * 0.82) / (GOAL.r * 2), toIcon) * mix(0.9, 1, open);
        g.translate(cx, cy); g.scale(sc, sc);
        g.translate(-960, -mix(540, coinScreenY, toIcon));
        world(g, Math.min(t, 10.9));
        g.restore();
      }
    },
    overlay(g, t) {
      // balance counter and captions, outside the window
      const bal = 10000 * E.io(seg(t, 0.5, ARRIVE));
      const cIn = seg(t, 0.7, 1.3), cOut = seg(t, 8.7, 9.1);
      rise(g, 'BALANCE', 1380, 470, { cap: true, font: FONTS.mono(18), color: DIM, k: cIn, out: cOut, stagger: 0.03 });
      if (!Story.clean && cIn > 0 && cOut < 1) {
        g.save(); g.beginPath(); g.rect(1370, 470, 520, 120); g.clip();
        g.font = FONTS.display(72, 800); g.fillStyle = INK;
        g.fillText('$' + (Math.round(bal / 10) * 10).toLocaleString('en-US'), 1378, 560 + (1 - E.out(cIn)) * 100 - E.in(cOut) * 110);
        g.restore();
      }
      const cap = (str, a, b) => rise(g, str, 560, 575, { cap: true, font: FONTS.serif(88, 300), color: INK, k: seg(t, a, a + 0.7), out: seg(t, b, b + 0.4), align: 'right', stagger: 0.04 });
      cap('Save a little.', 0.7, 3.0);
      cap('Let it grow.', 3.45, 6.0);
      cap('Reach it.', 6.35, 8.7);
      rise(g, 'Liftoff', 910, 590, { cap: true, font: FONTS.display(140, 800), color: INK, k: seg(t, 9.55, 10.25), out: seg(t, 11.05, 11.5), stagger: 0.07, track: -0.03 });
      rise(g, 'Savings that take off.', 916, 655, { cap: true, font: FONTS.serif(40, 300), color: INK, k: seg(t, 9.8, 10.5), out: seg(t, 11.05, 11.5), stagger: 0.014 });
    }
  });
})();
