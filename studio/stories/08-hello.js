/* Hello: a dandelion grown from 1,400 seeds, each one "hello" in another language.
   Seeds fly in and settle on the head, the wind takes them, and they land as the words "hello, world".
   Code-art look: a dark terminal, a live log and counters. Also renders as a vertical reel. */
(function () {
  const { add, seg, E, rng, cmix, mix, clamp, FONTS, circle, rise, rrect } = Story;

  const BG = '#07080c', WHITE = '#f3eee6', DIM = '#6b7080', TEAL = '#5ef2c9', PINK = '#ff7eb6';
  const HELLO = [
    ['English', 'hello'], ['Hindi', 'नमस्ते'], ['Spanish', 'hola'], ['French', 'bonjour'], ['German', 'hallo'], ['Italian', 'ciao'],
    ['Portuguese', 'olá'], ['Russian', 'привет'], ['Japanese', 'こんにちは'], ['Korean', '안녕하세요'], ['Mandarin', '你好'], ['Arabic', 'مرحبا'],
    ['Urdu', 'السلام علیکم'], ['Persian', 'سلام'], ['Hebrew', 'שלום'], ['Turkish', 'merhaba'], ['Greek', 'γεια σου'], ['Bengali', 'নমস্কার'],
    ['Tamil', 'வணக்கம்'], ['Telugu', 'నమస్కారం'], ['Kannada', 'ನಮಸ್ಕಾರ'], ['Malayalam', 'നമസ്കാരം'], ['Gujarati', 'નમસ્તે'], ['Punjabi', 'ਸਤ ਸ੍ਰੀ ਅਕਾਲ'],
    ['Marathi', 'नमस्कार'], ['Nepali', 'नमस्ते'], ['Odia', 'ନମସ୍କାର'], ['Assamese', 'নমস্কাৰ'], ['Sinhala', 'ආයුබෝවන්'], ['Thai', 'สวัสดี'],
    ['Lao', 'ສະບາຍດີ'], ['Khmer', 'សួស្តី'], ['Burmese', 'မင်္ဂလာပါ'], ['Vietnamese', 'xin chào'], ['Indonesian', 'halo'], ['Malay', 'helo'],
    ['Filipino', 'kumusta'], ['Swahili', 'jambo'], ['Zulu', 'sawubona'], ['Xhosa', 'molo'], ['Afrikaans', 'hallo'], ['Yoruba', 'ẹ n lẹ'],
    ['Igbo', 'ndewo'], ['Hausa', 'sannu'], ['Amharic', 'ሰላም'], ['Somali', 'iska warran'], ['Kinyarwanda', 'muraho'], ['Shona', 'mhoro'],
    ['Sesotho', 'dumela'], ['Malagasy', 'salama'], ['Dutch', 'hallo'], ['Swedish', 'hej'], ['Danish', 'hej'], ['Norwegian', 'hei'],
    ['Finnish', 'hei'], ['Icelandic', 'halló'], ['Polish', 'cześć'], ['Czech', 'ahoj'], ['Slovak', 'ahoj'], ['Hungarian', 'szia'],
    ['Romanian', 'bună'], ['Bulgarian', 'здравей'], ['Serbian', 'здраво'], ['Croatian', 'bok'], ['Slovenian', 'živjo'], ['Ukrainian', 'привіт'],
    ['Belarusian', 'прывітанне'], ['Lithuanian', 'labas'], ['Latvian', 'sveiki'], ['Estonian', 'tere'], ['Albanian', 'përshëndetje'], ['Armenian', 'բարեւ'],
    ['Georgian', 'გამარჯობა'], ['Azerbaijani', 'salam'], ['Kazakh', 'сәлем'], ['Uzbek', 'salom'], ['Mongolian', 'сайн уу'], ['Irish', 'dia duit'],
    ['Welsh', 'helo'], ['Scottish Gaelic', 'halò'], ['Basque', 'kaixo'], ['Catalan', 'hola'], ['Galician', 'ola'], ['Maltese', 'bonġu'],
    ['Luxembourgish', 'moien'], ['Esperanto', 'saluton'], ['Latin', 'salve'], ['Hawaiian', 'aloha'], ['Māori', 'kia ora'], ['Samoan', 'talofa'],
    ['Tongan', 'mālō e lelei'], ['Fijian', 'bula'], ['Quechua', 'allin p\u2019unchay'], ['Guarani', 'mba\u2019éichapa'], ['Nahuatl', 'niltze'], ['Haitian Creole', 'bonjou'],
    ['Tibetan', 'བཀྲ་ཤིས་བདེ་ལེགས'], ['Pashto', 'سلام'], ['Kurdish', 'silav'], ['Tajik', 'салом'], ['Kyrgyz', 'салам'], ['Yiddish', 'שלום'],
    ['Sanskrit', 'नमस्ते'], ['Maithili', 'प्रणाम'], ['Sindhi', 'سلام'], ['Konkani', 'नमस्कार']
  ];
  const N = 1100, LANGS = HELLO.length;
  const HERO = [[3.7, 1], [4.85, 9], [6.9, 2], [8.0, 11]];      // [time, index into HELLO] for the big words
  const fmt = (n) => Math.round(n).toLocaleString('en-US');
  const SANS = '"Noto Sans", "Noto Sans Devanagari", "Noto Sans CJK JP", "Noto Sans Arabic", "Noto Sans Tamil", "Noto Sans Thai", sans-serif';

  // layout for the landscape film and the vertical reel
  const LAYOUT = {
    land: { head: { x: 1160, y: 440 }, R: 290, stem: 1000, term: { x: 120, y: 600, w: 640, h: 330 }, hud: { x: 120, y: 150 }, word: 'hello, world', wordSize: 210, wordY: 470, tag: { x: 1330, y: 720 } },
    vert: { head: { x: 540, y: 720 }, R: 300, stem: 1240, term: { x: 70, y: 1330, w: 940, h: 400 }, hud: { x: 70, y: 150 }, word: 'hello,\nworld', wordSize: 205, wordY: 640, tag: { x: 540, y: 1010 } }
  };

  let seeds = [], targets = {};
  function setup() {
    const r = rng(2026);
    const golden = Math.PI * (3 - Math.sqrt(5));
    seeds = Array.from({ length: N }, (_, i) => {
      const y = 1 - (i / (N - 1)) * 2, rad = Math.sqrt(1 - y * y), th = golden * i;
      const lang = HELLO[i % LANGS];
      return {
        u: [Math.cos(th) * rad, y, Math.sin(th) * rad], word: lang[1], lang: lang[0],
        from: [(r() - 0.5) * 3.2, (r() - 0.5) * 2.4, (r() - 0.5) * 2], arrive: 0.8 + r() * 2.0,
        ph: r() * 6.28, curl: 0.6 + r() * 0.8, lift: r(), tk: r()
      };
    });
  }
  /** points sampled from the final words, per layout */
  function wordTargets(L, key) {
    if (targets[key]) return targets[key];
    const c = document.createElement('canvas'), w = key === 'vert' ? 1080 : 1920, h = key === 'vert' ? 1920 : 1080;
    c.width = w; c.height = h;
    const x = c.getContext('2d');
    x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = FONTS.display(L.wordSize, 800);
    const lines = L.word.split('\n');
    lines.forEach((ln, i) => x.fillText(ln, w / 2, L.wordY + (i - (lines.length - 1) / 2) * L.wordSize * 0.95));
    const img = x.getImageData(0, 0, w, h).data, pts = [];
    for (let y = 0; y < h; y += 3) for (let xx = 0; xx < w; xx += 3) if (img[(y * w + xx) * 4 + 3] > 128) pts.push([xx, y]);
    const r = rng(9);
    for (let i = pts.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [pts[i], pts[j]] = [pts[j], pts[i]]; }
    return (targets[key] = Array.from({ length: N }, (_, i) => pts[i % pts.length]));
  }

  /** where seed s is at time t, in screen space, with its depth (0 far … 1 near) and state */
  function place(s, t, L, T) {
    const rotY = t * 0.32, tilt = -0.28;
    // its slot on the head, rotating
    let [x, y, z] = s.u;
    const cy = Math.cos(rotY), sy = Math.sin(rotY);
    [x, z] = [x * cy + z * sy, -x * sy + z * cy];
    const ct = Math.cos(tilt), st = Math.sin(tilt);
    [y, z] = [y * ct - z * st, y * st + z * ct];
    // flying in from far away
    const a = E.io(seg(t, s.arrive - 0.9, s.arrive));
    x = mix(s.from[0], x, a); y = mix(s.from[1], y, a); z = mix(s.from[2], z, a);
    // the wind: right-hand seeds go first, drift right and up with a curl
    const td = 6.0 + (1 - (x + 1) / 2) * 2.0 + s.tk * 0.35;
    const w = Math.max(0, t - td);
    if (w > 0) {
      x += w * w * 0.32 + w * 0.55; y += -w * (0.25 + s.lift * 0.35) + Math.sin(w * 2.6 * s.curl + s.ph) * 0.12 * w; z += Math.sin(w * 1.7 + s.ph) * 0.3;
    }
    const f = 3.2, k = f / (f + z);
    let sx = L.head.x + x * L.R * k, sy2 = L.head.y - y * L.R * k;
    // then gathering into the final words
    const g = E.io5(seg(t, 9.0 + s.tk * 0.5, 10.4 + s.tk * 0.5));
    if (g > 0) { const tp = T[s.i]; sx = mix(sx, tp[0], g); sy2 = mix(sy2, tp[1], g); }
    return { x: sx, y: sy2, d: clamp((1 - z) / 2), k, flying: w > 0, gather: g, arrived: a };
  }

  function terminal(g, t, L, typed, lines) {
    const T = L.term, open = E.out(seg(t, 0.1, 0.5)) * (1 - E.in(seg(t, 12.7, 13.2)));
    if (open <= 0) return;
    g.save(); g.globalAlpha = open;
    rrect(g, T.x, T.y, T.w, T.h, 18); g.fillStyle = 'rgba(18,20,28,.9)'; g.fill(); g.lineWidth = 1.5; g.strokeStyle = 'rgba(255,255,255,.08)'; g.stroke();
    ['#ff5f57', '#febc2e', '#28c840'].forEach((c, i) => circle(g, T.x + 28 + i * 22, T.y + 26, 6, c));
    g.font = FONTS.mono(15); g.fillStyle = DIM; g.fillText('~/hello', T.x + T.w / 2 - 30, T.y + 31);
    g.font = FONTS.mono(19, 500);
    g.fillStyle = TEAL; g.fillText('~/hello $', T.x + 26, T.y + 76);
    g.fillStyle = WHITE; g.fillText(typed + (Math.floor(t * 2.5) % 2 ? '\u258d' : ''), T.x + 140, T.y + 76);
    const maxL = Math.floor((T.h - 110) / 27);
    lines.slice(-maxL).forEach((ln, i) => {
      const y = T.y + 112 + i * 27;
      g.fillStyle = ln[0]; g.font = FONTS.mono(17, 500); g.fillText(ln[1], T.x + 26, y);
      if (ln[2]) { g.fillStyle = WHITE; g.font = `500 18px ${SANS}`; g.fillText(ln[2], T.x + 26 + g.measureText(ln[1]).width * 1.02 + 20, y); }
    });
    g.restore();
  }

  function drawFilm(g, t, st) {
    const key = st.vertical ? 'vert' : 'land', L = LAYOUT[key], T = wordTargets(L, key);
    seeds.forEach((s, i) => (s.i = i));
    const heroAt = HERO.map(([ht]) => E.bump(seg(t, ht - 0.1, ht + 1.05))).reduce((a, b) => Math.max(a, b), 0);
    const fadeOut = 1 - E.in(seg(t, 12.6, 13.3));

    // the stem grows once the head is full, and leaves with the seeds
    const stem = E.io(seg(t, 2.6, 3.4)) * (1 - E.io(seg(t, 8.6, 9.4)));
    if (stem > 0) {
      const top = L.head.y + 30, bot = mix(top, L.stem, stem);
      g.lineWidth = 6; g.strokeStyle = 'rgba(94,242,201,.75)';
      g.beginPath(); g.moveTo(L.head.x, top); g.quadraticCurveTo(L.head.x + 30, (top + bot) / 2, L.head.x - 10, bot); g.stroke();
      // two leaves drawn as hatched outlines
      [[-1, 0.62], [1, 0.78]].forEach(([side, at]) => {
        const lk = seg(stem, 0.5, 1); if (lk <= 0) return;
        const by = mix(top, bot, at), len = 150 * lk;
        g.beginPath(); g.moveTo(L.head.x, by); g.quadraticCurveTo(L.head.x + side * len * 0.6, by - 70 * lk, L.head.x + side * len, by - 40 * lk); g.quadraticCurveTo(L.head.x + side * len * 0.5, by + 10, L.head.x, by);
        g.lineWidth = 2; g.strokeStyle = 'rgba(94,242,201,.6)'; g.stroke();
      });
    }

    // once the seeds have gathered, the words themselves glow up faintly beneath them
    const ghost = E.io(seg(t, 10.1, 11.0)) * fadeOut;
    if (ghost > 0) {
      g.save(); g.globalAlpha = 0.42 * ghost; g.fillStyle = '#ffd1e6'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.font = FONTS.display(L.wordSize, 800); g.shadowColor = 'rgba(255,126,182,.9)'; g.shadowBlur = 50;
      const lines = L.word.split('\n');
      lines.forEach((ln, i) => g.fillText(ln, (st.vertical ? 1080 : 1920) / 2, L.wordY + (i - (lines.length - 1) / 2) * L.wordSize * 0.95));
      g.restore();
    }
    // seeds, far to near
    const P = seeds.map((s) => ({ s, p: place(s, t, L, T) }));
    P.sort((a, b) => a.p.d - b.p.d);
    const headA = (1 - heroAt * 0.65) * fadeOut;
    // the seed bed
    if (t > 1.5 && t < 9.5) circle(g, L.head.x, L.head.y, 18 * E.out(seg(t, 1.5, 2.5)) * (1 - seg(t, 8.5, 9.4)), `rgba(255,126,182,${(0.8 * headA).toFixed(3)})`);
    g.textAlign = 'center'; g.textBaseline = 'middle';
    let lastFont = '';
    for (const { s, p } of P) {
      if (p.arrived <= 0.001 && t < s.arrive - 0.9) continue;
      const near = p.d, a = (0.18 + 0.82 * near) * headA * clamp(p.arrived * 3);
      // the stalk back to the seed bed, while it is still attached
      if (!p.flying && p.arrived > 0.95 && p.gather <= 0) {
        g.lineWidth = 1.2; g.strokeStyle = `rgba(94,242,201,${(a * 0.6).toFixed(3)})`;
        g.beginPath(); g.moveTo(L.head.x, L.head.y); g.lineTo(p.x, p.y); g.stroke();
      }
      const size = Math.round((7 + 8 * near) * p.k * (1 - p.gather * 0.5));
      const font = `500 ${size}px ${SANS}`;
      if (font !== lastFont) { g.font = font; lastFont = font; }
      const col = p.gather > 0 ? cmix('#f3eee6', '#ff7eb6', s.tk) : near > 0.55 ? '#f3eee6' : cmix('#5ef2c9', '#ff7eb6', s.tk);
      g.globalAlpha = clamp(a * (1 - p.gather * 0.45));
      g.fillStyle = col;
      g.fillText(s.word, p.x, p.y);
      if (p.gather > 0.5) { g.globalAlpha = clamp((p.gather - 0.5) * 2) * fadeOut; circle(g, p.x, p.y + size * 0.1, 2.8, '#ffffff'); }
    }
    g.globalAlpha = 1; g.textAlign = 'left'; g.textBaseline = 'alphabetic';

    // the big words: one hello at a time, glowing over the flower
    HERO.forEach(([ht, idx]) => {
      const k = seg(t, ht - 0.1, ht + 1.05);
      if (k <= 0 || k >= 1) return;
      const a = E.bump(k), [lang, word] = HELLO[idx];
      g.save(); g.globalAlpha = a; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.font = `700 ${st.vertical ? 150 : 170}px ${SANS}`;
      g.shadowColor = 'rgba(255,126,182,.8)'; g.shadowBlur = 40;
      g.fillStyle = '#ffffff'; g.fillText(word, L.head.x, L.head.y + (1 - E.out(k * 2)) * 30);
      g.shadowBlur = 0;
      const px = L.head.x + L.R * 0.75, py = L.head.y + L.R * 0.95;
      g.font = FONTS.mono(18, 500); const w = g.measureText(lang).width + 36;
      rrect(g, px - w / 2, py - 20, w, 40, 20); g.fillStyle = 'rgba(255,255,255,.1)'; g.fill();
      g.fillStyle = WHITE; g.fillText(lang, px, py + 1);
      g.restore();
    });
  }

  function hud(g, t, st) {
    const key = st.vertical ? 'vert' : 'land', L = LAYOUT[key];
    const placed = seeds.filter((s) => t > s.arrive).length;
    const gone = 1 - E.in(seg(t, 12.6, 13.2));
    const inK = seg(t, 0.4, 1.0);
    // counters
    if (!Story.clean && inK > 0 && gone > 0) {
      g.save(); g.globalAlpha = Math.min(E.out(inK), gone);
      g.font = FONTS.display(st.vertical ? 64 : 58, 800); g.fillStyle = WHITE; g.fillText(fmt(placed), L.hud.x, L.hud.y + 60);
      const w0 = g.measureText(fmt(placed)).width;
      g.font = FONTS.display(st.vertical ? 34 : 30, 600); g.fillStyle = PINK; g.fillText(String(LANGS), L.hud.x + w0 + 30, L.hud.y + 60);
      g.font = FONTS.mono(14); g.fillStyle = DIM; g.fillText('SEEDS', L.hud.x, L.hud.y + 88); g.fillText('LANGUAGES', L.hud.x + w0 + 30, L.hud.y + 88);
      g.restore();
    }
    rise(g, 'one flower, every hello', L.hud.x, L.hud.y + (st.vertical ? 160 : 150), { cap: true, font: FONTS.serif(st.vertical ? 52 : 46, 300), color: WHITE, k: seg(t, 0.8, 1.6), out: seg(t, 12.5, 12.9), stagger: 0.02 });

    // the terminal: command, then a log of every language as its seed lands
    if (!Story.clean) {
      const cmd = 'npm run bloom';
      const typed = cmd.slice(0, Math.floor(clamp((t - 0.35) / 0.6) * cmd.length));
      const lines = [];
      if (t > 1.0) {
        const shown = Math.min(LANGS, Math.floor((t - 1.0) / 0.03));
        for (let i = 0; i < Math.min(shown, 40); i++) { const [lang, word] = HELLO[(i * 7) % LANGS]; lines.push([DIM, '+ ' + lang.toLowerCase().padEnd(12), word]); }
      }
      if (t > 2.9) lines.push([TEAL, `bloom  ${fmt(N)} seeds on the head`]);
      if (t > 3.6) lines.push([PINK, 'focus  hindi \u2192 \u0928\u092e\u0938\u094d\u0924\u0947']);
      if (t > 4.8) lines.push([PINK, 'focus  korean \u2192 \uc548\ub155\ud558\uc138\uc694']);
      if (t > 5.9) lines.push([TEAL, 'wind   12 km/h  \u2192  release']);
      if (t > 8.9) lines.push([TEAL, "render 'hello, world'"]);
      if (t > 10.6) lines.push(['#28c840', `\u2713 ${fmt(N)} hellos \u00b7 ${LANGS} languages \u00b7 0 translations`]);
      terminal(g, t, L, typed, lines);
    }
    rise(g, 'Every language starts the same way.', L.tag.x, L.tag.y, { cap: true, font: FONTS.serif(st.vertical ? 50 : 40, 300), color: WHITE, k: seg(t, 10.6, 11.4), out: seg(t, 12.5, 12.9), align: 'center', stagger: 0.012 });
  }

  add({
    id: 'hello', title: 'Hello', dur: 14, bg: BG, accent: PINK, poster: 4.3, reel: true, crf: 26,
    desc: 'A dandelion grown from 1,100 seeds, each one "hello" in one of 104 languages. They fly in and settle on the head, the big ones glow past, the wind takes them, and they land as the words "hello, world".',
    tech: 'Code art · 1,400 text particles on a Fibonacci sphere · depth-sorted 3D · wind curl · particles to type · live terminal log · 14 s, also 9:16',
    blur: { n: 3, shutter: 0.5 },
    sound: { bpm: 84, root: 57, scale: 'major', style: 'ambient', hits: [
      ...Array.from({ length: 13 }, (_, i) => [0.36 + i * 0.046, 'key', 0.35, i % 3]), [1.0, 'whoosh', 0.5, 0], [2.95, 'chime', 0.6, 0],
      [3.65, 'chime', 0.9, 1], [4.8, 'chime', 0.9, 2], [6.0, 'whoosh', 0.9, 0], [6.85, 'chime', 0.8, 3], [7.95, 'chime', 0.8, 0],
      [9.0, 'whoosh', 0.7, 1], [10.3, 'boom', 0.5], [10.4, 'chime', 0.9, 2], [12.6, 'whoosh', 0.5, 1]] },
    setup,
    draw: drawFilm,
    overlay: hud
  });
})();
