/* Frame: one unbroken zoom through pictures inside pictures, for a camera app.
   A city at dusk → a lit window → a living room → the picture on its wall → the moon in that picture,
   and the moon becomes the lens of the logo. */
(function () {
  const { add, seg, E, rng, cmix, mix, clamp, FONTS, circle, rise, rrect, shadow } = Story;

  const BG = '#f6e1d3', INK = '#2b2233', CORAL = '#ff6a4d';
  const VW = 1280, VH = 720, VX = 960 - VW / 2, VY = 540 - VH / 2 - 20;     // the view window on the stage
  // each scene is 1280×720; the next scene is drawn inside PORTAL[i] (a 16:9 rect in scene i's coordinates)
  const MOON = { x: 900, y: 200, r: 70 };
  const PORTAL = [
    { x: 596, y: 372, w: 128, h: 72 },                                   // the lit window
    { x: 480, y: 120, w: 320, h: 180 },                                   // the picture on the wall
    { x: MOON.x - MOON.r * 16 / 9, y: MOON.y - MOON.r, w: MOON.r * 32 / 9, h: MOON.r * 2, circle: MOON }   // the moon
  ];
  // zoom level over time: hold, zoom, hold, zoom … (each zoom passes one portal)
  const ZOOMS = [[1.8, 3.05], [4.6, 5.85], [7.25, 8.5]];
  const zoomAt = (t) => ZOOMS.reduce((z, [a, b]) => z + E.io(seg(t, a, b)), 0);
  const END = 8.7;

  let city = [], winLit = [], stars = [], pines = [];
  function setup() {
    const r = rng(77);
    city = [0, 1, 2].map((layer) => {
      const out = []; let x = -40;
      while (x < VW + 40) { const w = 70 + r() * 110; out.push({ x, w, h: [170, 250, 300][layer] * (0.55 + r() * 0.6) }); x += w + (layer === 2 ? 6 : -10); }
      return out;
    });
    winLit = Array.from({ length: 400 }, () => ({ on: 0.2 + r() * 1.6, warm: r() }));
    stars = Array.from({ length: 70 }, () => ({ x: r() * VW, y: r() * 360, s: 0.8 + r() * 1.8, tw: r() * 6 }));
    pines = Array.from({ length: 26 }, (_, i) => ({ x: i * 52 + r() * 30, h: 60 + r() * 70 }));
  }

  /* ---------- scene 0: a city at dusk ---------- */
  function scene0(g, t) {
    const sky = g.createLinearGradient(0, 0, 0, VH);
    sky.addColorStop(0, '#6c58a6'); sky.addColorStop(0.55, '#f2998a'); sky.addColorStop(1, '#ffd6a6');
    g.fillStyle = sky; g.fillRect(-200, -200, VW + 400, VH + 400);
    circle(g, 860, 520 - t * 6, 120, 'rgba(255,226,168,.35)'); circle(g, 860, 520 - t * 6, 86, '#ffe3a8');
    // birds
    g.strokeStyle = 'rgba(60,40,80,.55)'; g.lineWidth = 3;
    for (let i = 0; i < 4; i++) { const bx = ((t * 60 + i * 140) % 1500) - 100, by = 150 + i * 26 + Math.sin(t * 2 + i) * 8, fl = Math.sin(t * 9 + i) * 6; g.beginPath(); g.moveTo(bx - 12, by - fl); g.lineTo(bx, by); g.lineTo(bx + 12, by - fl); g.stroke(); }
    const cols = ['#c98aa6', '#8d5b8e', '#4b3462'];
    city.forEach((layer, li) => layer.forEach((b) => {
      const drift = (li - 1) * t * 3;
      const x = b.x + drift, y = VH - b.h;
      g.fillStyle = cols[li]; g.fillRect(x, y, b.w, b.h + 10);
      if (li === 2) {
        let k = 0;
        for (let wy = y + 24; wy < VH - 30; wy += 36) for (let wx = x + 14; wx < x + b.w - 24; wx += 28) {
          const w = winLit[(k++ * 7 + Math.abs(Math.floor(b.x))) % winLit.length];
          if (t > w.on) { g.fillStyle = w.warm > 0.5 ? '#ffd98a' : '#ffc070'; g.globalAlpha = clamp((t - w.on) * 3) * 0.9; g.fillRect(wx, wy, 12, 18); g.globalAlpha = 1; }
        }
      }
    }));
    // the building with the big window
    const P = PORTAL[0];
    g.fillStyle = '#3c2a52'; g.fillRect(P.x - 46, P.y - 70, P.w + 92, VH);
    g.fillStyle = '#2d1f3e'; g.fillRect(P.x - 46, P.y - 78, P.w + 92, 10);
    g.fillStyle = '#ffd98a'; g.fillRect(P.x - 8, P.y - 8, P.w + 16, P.h + 16);    // warm frame of light
    rrect(g, P.x - 30, P.y + P.h + 14, P.w + 60, 10, 4); g.fillStyle = '#2d1f3e'; g.fill();
  }

  /* ---------- scene 1: the room behind the window ---------- */
  function scene1(g, t) {
    const wall = g.createLinearGradient(0, 0, 0, 560);
    wall.addColorStop(0, '#ffc9ad'); wall.addColorStop(1, '#ffdcc5');
    g.fillStyle = wall; g.fillRect(-200, -200, VW + 400, 760);
    g.fillStyle = '#c98f6b'; g.fillRect(-200, 560, VW + 400, 400);
    g.fillStyle = '#b07a58'; for (let x = -200; x < VW + 200; x += 120) g.fillRect(x, 560, 3, 200);
    g.fillStyle = '#e7b394'; g.fillRect(-200, 552, VW + 400, 10);
    // lamp glow
    const gl = g.createRadialGradient(1040, 250, 10, 1040, 250, 420);
    gl.addColorStop(0, 'rgba(255,236,170,.55)'); gl.addColorStop(1, 'rgba(255,236,170,0)');
    g.fillStyle = gl; g.fillRect(600, -200, 900, 900);
    // sofa
    shadow(g, 640, 600, 330, 26, 0.18);
    rrect(g, 360, 360, 560, 150, 40); g.fillStyle = '#4f72cf'; g.fill();
    rrect(g, 320, 450, 640, 130, 36); g.fillStyle = '#5b80dd'; g.fill();
    rrect(g, 300, 420, 90, 170, 34); g.fill(); rrect(g, 890, 420, 90, 170, 34); g.fill();
    rrect(g, 420, 420, 200, 70, 26); g.fillStyle = '#6a8fe8'; g.fill(); rrect(g, 660, 420, 200, 70, 26); g.fill();
    g.fillStyle = '#3d5bb0'; g.fillRect(360, 580, 14, 30); g.fillRect(906, 580, 14, 30);
    // a cat asleep on the sofa, tail swishing
    g.save(); g.translate(560, 418);
    g.beginPath(); g.ellipse(0, 0, 62, 34, 0, 0, Math.PI * 2); g.fillStyle = '#f1a35b'; g.fill();
    circle(g, 52, -14, 26, '#f1a35b');
    g.beginPath(); g.moveTo(38, -32); g.lineTo(44, -56); g.lineTo(58, -36); g.fill(); g.beginPath(); g.moveTo(58, -36); g.lineTo(72, -52); g.lineTo(74, -28); g.fill();
    g.strokeStyle = '#5b3a2a'; g.lineWidth = 3; g.beginPath(); g.arc(48, -12, 5, 0.2, Math.PI - 0.2); g.stroke(); g.beginPath(); g.arc(64, -12, 5, 0.2, Math.PI - 0.2); g.stroke();
    g.strokeStyle = '#f1a35b'; g.lineWidth = 14; g.beginPath(); g.moveTo(-56, 10); g.quadraticCurveTo(-100, 20 + Math.sin(t * 3) * 10, -96, -16 + Math.sin(t * 3 + 1) * 16); g.stroke();
    g.restore();
    // floor lamp
    g.fillStyle = '#3b2d2a'; g.fillRect(1036, 250, 8, 320); rrect(g, 1000, 562, 80, 12, 6); g.fill();
    g.beginPath(); g.moveTo(990, 250); g.lineTo(1090, 250); g.lineTo(1066, 170); g.lineTo(1014, 170); g.closePath(); g.fillStyle = '#ffe39e'; g.fill();
    // plant, swaying
    rrect(g, 170, 470, 100, 100, 14); g.fillStyle = '#e07650'; g.fill();
    for (let i = 0; i < 7; i++) {
      const a = -Math.PI / 2 + (i - 3) * 0.32 + Math.sin(t * 1.4 + i) * 0.05;
      g.save(); g.translate(220, 470); g.rotate(a); g.beginPath(); g.ellipse(70, 0, 70, 20, 0, 0, Math.PI * 2); g.fillStyle = i % 2 ? '#4f9e6f' : '#67b884'; g.fill(); g.restore();
    }
    // the picture on the wall: a dark frame around the portal
    const P = PORTAL[1];
    shadow(g, P.x + P.w / 2, P.y + P.h + 26, P.w * 0.45, 10, 0.12);
    rrect(g, P.x - 16, P.y - 16, P.w + 32, P.h + 32, 6); g.fillStyle = '#3b2d2a'; g.fill();
  }

  /* ---------- scene 2: the picture: mountains, a lake, the moon ---------- */
  function scene2(g, t) {
    const sky = g.createLinearGradient(0, 0, 0, 480);
    sky.addColorStop(0, '#1b2150'); sky.addColorStop(1, '#41437f');
    g.fillStyle = sky; g.fillRect(-200, -200, VW + 400, 700);
    for (const s of stars) circle(g, s.x, s.y, s.s, `rgba(255,244,214,${(0.55 + 0.45 * Math.sin(t * 2.5 + s.tw)).toFixed(3)})`);
    // moon glow (the moon itself is the next scene, drawn into the portal)
    const mg = g.createRadialGradient(MOON.x, MOON.y, MOON.r, MOON.x, MOON.y, MOON.r * 3.2);
    mg.addColorStop(0, 'rgba(255,240,200,.3)'); mg.addColorStop(1, 'rgba(255,240,200,0)');
    g.fillStyle = mg; g.fillRect(MOON.x - 300, MOON.y - 300, 600, 600);
    // mountains
    const range = (pts, col, cap) => {
      g.beginPath(); g.moveTo(-200, 480); pts.forEach(([x, y]) => g.lineTo(x, y)); g.lineTo(VW + 200, 480); g.closePath(); g.fillStyle = col; g.fill();
      if (cap) pts.forEach(([x, y], i) => { if (i % 2 === 1) { g.beginPath(); g.moveTo(x, y); g.lineTo(x - 40, y + 50); g.lineTo(x - 10, y + 40); g.lineTo(x + 12, y + 54); g.lineTo(x + 42, y + 50); g.closePath(); g.fillStyle = '#d9dcf5'; g.fill(); } });
    };
    range([[0, 330], [170, 210], [330, 320], [520, 180], [700, 330], [880, 250], [1060, 340], [1240, 230], [1400, 330]], '#3a3c78', true);
    range([[0, 400], [210, 300], [420, 410], [640, 290], [860, 420], [1080, 330], [1300, 420]], '#2c2e66', false);
    // the lake, with the moon's reflection shimmering
    g.fillStyle = '#20265a'; g.fillRect(-200, 470, VW + 400, 400);
    for (let i = 0; i < 14; i++) {
      const y = 490 + i * 16, w = (60 - i * 3) * (1 + 0.25 * Math.sin(t * 3 + i * 1.7));
      rrect(g, MOON.x - w / 2 + Math.sin(t * 2 + i) * 8, y, w, 5, 3); g.fillStyle = `rgba(255,241,201,${(0.7 - i * 0.04).toFixed(3)})`; g.fill();
    }
    // pines on the near shore
    g.fillStyle = '#121535';
    pines.forEach((p) => { g.beginPath(); g.moveTo(p.x, 480 - p.h); g.lineTo(p.x - p.h * 0.3, 486); g.lineTo(p.x + p.h * 0.3, 486); g.closePath(); g.fill(); });
  }

  /* ---------- scene 3: the moon, close ---------- */
  function scene3(g, t) {
    // behind the close-up moon is the picture itself, magnified, so the zoom into it has no seam
    const P = PORTAL[2], k = P.w / VW;
    g.save(); g.scale(1 / k, 1 / k); g.translate(-P.x, -P.y); scene2(g, t); g.restore();
    const cx = 640, cy = 360, R = 360;
    circle(g, cx, cy, R, '#fff1c9');
    g.save(); g.beginPath(); g.arc(cx, cy, R, 0, Math.PI * 2); g.clip();
    [[-120, -90, 70], [110, 40, 95], [-60, 150, 50], [170, -150, 40], [-200, 60, 34], [40, -40, 26]].forEach(([dx, dy, r]) => { circle(g, cx + dx, cy + dy, r, '#f2dfad'); circle(g, cx + dx + r * 0.15, cy + dy + r * 0.15, r * 0.8, '#ead39c'); });
    circle(g, cx + 150, cy + 120, R * 1.05, 'rgba(120,90,60,.10)');
    g.restore();
  }

  const SCENES = [scene0, scene1, scene2, scene3];

  /** draw scene L in its own coordinates, with the following scenes nested inside its portal */
  function nest(g, L, t, depth = 0) {
    SCENES[L](g, t);
    if (L >= 3 || depth > 2) return;
    const P = PORTAL[L];
    const sc = P.w / VW;
    g.save();
    g.beginPath();
    if (P.circle) g.arc(P.circle.x, P.circle.y, P.circle.r, 0, Math.PI * 2); else g.rect(P.x, P.y, P.w, P.h);
    g.clip();
    g.translate(P.x, P.y); g.scale(sc, sc);
    nest(g, L + 1, t, depth + 1);
    g.restore();
  }

  /** the camera: which part of which scene fills the view at zoom z */
  function view(g, t, z) {
    const L = Math.min(3, Math.floor(z)), f = L >= 3 ? 0 : z - L;
    let vx = 0, vy = 0, vw = VW;
    if (f > 0) {
      const P = PORTAL[L], k = P.w / VW;
      vw = VW * Math.pow(k, f);
      // the point that stays still while zooming from the whole scene into the portal
      const px = P.x / (1 - k), py = P.y / (1 - k);
      vx = px * (1 - vw / VW); vy = py * (1 - vw / VW);
    }
    const s = VW / vw;
    g.save(); g.scale(s, s); g.translate(-vx, -vy);
    nest(g, L, t);
    g.restore();
  }

  add({
    id: 'frame', title: 'Frame', dur: 12, bg: BG, accent: CORAL, poster: 4.0,
    desc: 'One unbroken zoom: a city at dusk, a lit window, a living room with a sleeping cat, the picture on its wall, and the moon in that picture. Then the moon turns into the lens of a camera app.',
    tech: 'Infinite zoom through nested scenes · fixed-point camera · zoom blur · 12 s spot',
    blur: { n: 5, shutter: 0.7 },
    sound: { bpm: 90, root: 57, scale: 'major', style: 'lofi', hits: [
      [0.2, 'pop', 0.6, 0], [1.85, 'whoosh', 0.8, 0], [3.0, 'chime', 0.7, 0], [4.65, 'whoosh', 0.8, 0], [5.8, 'chime', 0.7, 1],
      [7.3, 'whoosh', 0.8, 0], [8.45, 'chime', 0.8, 2], [9.05, 'thock', 0.7, 1], [9.35, 'clack', 0.8, 0], [9.5, 'chime', 0.9, 3], [11.15, 'whoosh', 0.5, 1]] },
    setup,
    draw(g, t) {
      const open = E.spring(t - 0.08, 11, 6.5);
      const cam = E.io5(seg(t, END, END + 0.75));            // the view becomes the camera body
      const gone = E.in(seg(t, 11.2, 11.65));
      const CX = 730, CY = 540, BW = 400, BH = 270;
      const w = mix(VW, BW, cam) * open * (1 - gone), h = mix(VH, BH, cam) * open * (1 - gone);
      if (w < 1) return;
      const cx = mix(960, CX, cam), cy = mix(VY + VH / 2, CY, cam);
      shadow(g, cx, cy + h / 2 + 26, w * 0.46, 26, 0.14);
      // camera parts that grow out of the frame
      const bump = E.spring(t - (END + 0.55), 14, 6.5) * (1 - gone);
      if (bump > 0) {
        g.save(); g.translate(cx - BW * 0.22, cy - BH / 2); g.scale(bump, bump);
        rrect(g, -70, -46, 140, 60, 16); g.fillStyle = '#e5553b'; g.fill(); g.restore();
        g.save(); g.translate(cx + BW * 0.3, cy - BH / 2); g.scale(bump, bump);
        rrect(g, -30, -22, 60, 30, 10); g.fillStyle = INK; g.fill(); g.restore();
      }
      g.save();
      rrect(g, cx - w / 2, cy - h / 2, w, h, mix(26, 46, cam) * open); g.clip();
      g.translate(cx - w / 2, cy - h / 2);
      // inside: the zooming view; at the end the whole moon scene shrinks so the moon becomes the lens
      const lensR = 96, m = mix(1, lensR / 360, cam);
      g.save();
      if (cam > 0) { g.translate(w / 2, h / 2); g.scale(m, m); g.translate(-VW / 2, -VH / 2); }
      else g.scale(w / VW, h / VH);
      view(g, t, Math.min(3, zoomAt(t)));
      g.restore();
      if (cam > 0) {
        // the body colour floods in around the moon
        g.save(); g.globalAlpha = E.io(seg(t, END + 0.2, END + 0.7));
        g.beginPath(); g.rect(0, 0, w, h); g.arc(w / 2, h / 2, 360 * m, 0, Math.PI * 2, true); g.fillStyle = CORAL; g.fill('evenodd');
        g.restore();
        const ring = E.io(seg(t, END + 0.45, END + 1.0));
        if (ring > 0) {
          g.lineWidth = 14; g.strokeStyle = INK; g.beginPath(); g.arc(w / 2, h / 2, lensR + 6, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * ring); g.stroke();
          g.lineWidth = 4; g.strokeStyle = 'rgba(43,34,51,.4)'; g.beginPath(); g.arc(w / 2, h / 2, lensR + 26, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * ring); g.stroke();
          circle(g, w - 46, 40, 10 * ring, '#ffe3a8');
        }
      }
      g.restore();
    },
    overlay(g, t) {
      const cap = (str, a, b) => rise(g, str, 960, 1000, { cap: true, font: FONTS.serif(54, 300), color: INK, k: seg(t, a, a + 0.6), out: seg(t, b, b + 0.35), align: 'center', stagger: 0.04 });
      cap('Look closer.', 0.7, 1.75);
      cap('Closer.', 3.05, 4.55);
      cap('Closer still.', 5.85, 7.2);
      rise(g, 'Frame', 1000, 590, { cap: true, font: FONTS.display(150, 800), color: INK, k: seg(t, END + 0.7, END + 1.4), out: seg(t, 11.05, 11.5), stagger: 0.08, track: -0.03 });
      rise(g, 'Every picture holds another.', 1006, 655, { cap: true, font: FONTS.serif(40, 300), color: INK, k: seg(t, END + 0.95, END + 1.65), out: seg(t, 11.05, 11.5), stagger: 0.012 });
    }
  });
})();
