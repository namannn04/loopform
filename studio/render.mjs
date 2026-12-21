#!/usr/bin/env node
/* ==================================================================
   studio/render.mjs: bakes every film into real video files.

   Several headless Chrome workers ray-march the films frame by frame
   (studio/render.html), each soundtrack is rendered offline, and
   ffmpeg encodes the result:

     media/clips/<id>.mp4     1920×1080 · 60 fps · H.264 + AAC (master)
     media/previews/<id>.mp4  960×540 · 30 fps · silent (card hover / autoplay)
     media/plates/<id>.mp4    stories only: the same film without its captions (hero reel, Featured)
     media/reels/<id>.mp4     films marked `reel`: a 1080×1920 · 30 fps vertical cut with sound (Instagram, Shorts)
     media/posters/<id>.jpg   1280×720 still
     media/reel.mp4           the hero showreel, cut from the masters (+ media/reel.jpg)
     js/catalog.js            metadata the website reads

   Usage:
     node studio/render.mjs                 # everything
     node studio/render.mjs twist gyro      # only these films (+ catalog)
     node studio/render.mjs --reel          # only rebuild the showreel and catalog
     node studio/render.mjs --posters       # only re-cut the posters from the masters (+ reel, catalog)
     node studio/render.mjs --skip-existing # resume
   Env: FFMPEG=/path/to/ffmpeg  CHROME=/path/to/chrome  WORKERS=3
================================================================== */
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync, existsSync, statSync, rmSync, renameSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const FFMPEG = process.env.FFMPEG || 'ffmpeg';
const CHROME = process.env.CHROME || 'google-chrome';
const WORKERS = Math.max(1, +(process.env.WORKERS || 3));
const FPS = 60, BATCH = 6, REEL_SEG = 2.2, REEL_FADE = 0.35;
const args = process.argv.slice(2);
const only = args.filter((a) => !a.startsWith('--'));
const postersOnly = args.includes('--posters');
const reelOnly = args.includes('--reel') || postersOnly;
const skipExisting = args.includes('--skip-existing');

const P = (...p) => join(ROOT, ...p);
['media/clips', 'media/previews', 'media/plates', 'media/reels', 'media/posters', 'studio/.cache'].forEach((d) => mkdirSync(P(d), { recursive: true }));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const withTimeout = (p, ms, what) => Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error('timed out: ' + what)), ms))]);
const mb = (f) => (statSync(f).size / 1048576).toFixed(2) + ' MB';
const COLOR = ['-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv'];
const TOTV = 'scale=in_range=full:out_range=tv:in_color_matrix=bt601:out_color_matrix=bt709,format=yuv420p';
// stills are cut from BT.709 limited-range video; a JPEG is BT.601 full-range, so convert both, or posters come out dark
const JPEG = 'in_range=tv:in_color_matrix=bt709:out_range=pc:out_color_matrix=bt601';

/** The clean picture of a film: a story's plate (no captions), otherwise its master. */
const clean = (m) => (existsSync(P('media/plates', m.id + '.mp4')) ? P('media/plates', m.id + '.mp4') : P('media/clips', m.id + '.mp4'));

/** Cut the poster still of film `m` from its clean picture. */
function poster(m) {
  const pt = Math.min(m.dur - 0.05, m.poster != null ? m.poster : m.dur * 0.5);
  return run(FFMPEG, ['-y', '-loglevel', 'error', '-ss', String(pt), '-i', clean(m), '-frames:v', '1', '-vf', `scale=1280:720:flags=lanczos:${JPEG},format=yuvj420p`, '-q:v', '3', P('media/posters', m.id + '.jpg')]);
}

function run(cmd, argv, opts = {}) {
  return new Promise((res, rej) => {
    const p = spawn(cmd, argv, { stdio: [opts.stdin ? 'pipe' : 'ignore', 'ignore', 'pipe'] });
    let err = '';
    p.stderr.on('data', (d) => { err += d; if (err.length > 20000) err = err.slice(-10000); });
    p.on('error', rej);
    p.on('close', (code) => (code === 0 ? res() : rej(new Error(`${cmd} exited ${code}\n${err.slice(-2000)}`))));
    if (opts.onSpawn) opts.onSpawn(p);
  });
}

/** Like run(), but resolves with the command's stdout. */
function capture(cmd, argv) {
  return new Promise((res, rej) => {
    const p = spawn(cmd, argv, { stdio: ['ignore', 'pipe', 'pipe'] });
    const out = [];
    p.stdout.on('data', (d) => out.push(d));
    p.on('error', rej);
    p.on('close', (code) => (code === 0 ? res(Buffer.concat(out)) : rej(new Error(`${cmd} exited ${code}`))));
  });
}

/**
 * A film's backdrop ("room") colour. The site paints the page in it and fades the film's frame
 * into the page, so it is sampled where that fade happens: the per-channel median of five
 * backdrop patches of the poster (an object covering one or two of them does not matter).
 */
async function roomColour(id) {
  const spots = [[0.13, 0.5], [0.87, 0.5], [0.5, 0.09], [0.2, 0.2], [0.8, 0.2]];   // patch centres
  const rgb = [];
  for (const [cx, cy] of spots) {
    const buf = await capture(FFMPEG, ['-loglevel', 'error', '-i', P('media/posters', id + '.jpg'),
      '-vf', `crop=iw*0.04:ih*0.08:iw*${cx - 0.02}:ih*${cy - 0.04},scale=1:1:flags=area`, '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-']);
    rgb.push([...buf.subarray(0, 3)]);
  }
  return '#' + [0, 1, 2].map((k) => rgb.map((c) => c[k]).sort((p, q) => p - q)[2].toString(16).padStart(2, '0')).join('');
}

/* ---------- minimal CDP client ---------- */
async function launch(n) {
  const port = 9400 + n * 7 + Math.floor(Math.random() * 300);
  const prof = P('studio/.cache', 'chrome-' + n);
  const chrome = spawn(CHROME, ['--headless=new', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', `--remote-debugging-port=${port}`, `--user-data-dir=${prof}`,
    '--allow-file-access-from-files', '--hide-scrollbars', '--mute-audio', 'about:blank'], { stdio: 'ignore' });
  let targets;
  for (let i = 0; i < 60; i++) { try { targets = await (await fetch(`http://127.0.0.1:${port}/json`)).json(); break; } catch { await sleep(250); } }
  if (!targets) throw new Error('Could not start Chrome (set CHROME=/path/to/chrome)');
  const ws = new WebSocket(targets.find((t) => t.type === 'page').webSocketDebuggerUrl);
  await new Promise((r) => (ws.onopen = r));
  let id = 0; const pend = new Map();
  ws.onmessage = (m) => {
    const d = JSON.parse(m.data);
    if (d.id && pend.has(d.id)) { pend.get(d.id)(d); pend.delete(d.id); }
    if (d.method === 'Runtime.exceptionThrown') console.error('[page]', d.params.exceptionDetails.exception?.description || d.params.exceptionDetails.text);
  };
  const send = (method, params = {}) => new Promise((r) => { const i = ++id; pend.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
  const ev = async (expression) => {
    const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
    if (r.result?.exceptionDetails) throw new Error(r.result.exceptionDetails.exception?.description || 'eval failed');
    return r.result?.result?.value;
  };
  await send('Runtime.enable');
  await send('Page.navigate', { url: pathToFileURL(P('studio/render.html')).href });
  for (let i = 0; i < 100; i++) { await sleep(150); if (await ev('!!window.R').catch(() => false)) break; }
  await ev('R.ready');
  return { ev, close: () => { ws.close(); chrome.kill(); } };
}

const status = new Map();
function report() {
  const line = [...status.entries()].map(([k, v]) => `${k} ${v}`).join(' · ');
  process.stdout.write('\r  ' + line.padEnd(110).slice(0, 160));
}

/** Draw every frame of film `m` in the page and encode it to `out` (with the soundtrack `wav`, if given). */
async function encode(page, m, out, { wav = null, cleanPass = false, vertical = false, fps = FPS, label = m.id } = {}) {
  // dense films (thousands of tiny glyphs) set a higher crf to stay a sensible size
  const part = out.replace(/\.mp4$/, '.part.mp4');
  const total = Math.round(m.dur * fps);
  const audio = wav ? ['-i', wav, '-map', '0:v', '-map', '1:a'] : ['-an'];
  const aenc = wav ? ['-c:a', 'aac', '-b:a', '160k', '-shortest'] : [];
  let ff;
  const done = run(FFMPEG, ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(fps), '-c:v', 'mjpeg', '-i', 'pipe:0', ...audio,
    '-vf', TOTV, ...COLOR, '-c:v', 'libx264', '-preset', 'slow', '-crf', String(m.crf || 20), '-profile:v', 'high', '-level', '4.2',
    ...aenc, '-movflags', '+faststart', part], { stdin: true, onSpawn: (p) => (ff = p) });
  for (let i = 0; i < total; i += BATCH) {
    const n = Math.min(BATCH, total - i);
    const frames = await withTimeout(page.ev(`R.frames(${JSON.stringify(m.id)}, ${i}, ${n}, ${fps}, 0.95, ${cleanPass}, ${vertical})`), 180000, `${m.id} frame ${i}`).catch((e) => { ff.kill('SIGKILL'); throw e; });
    for (const b64 of frames) if (!ff.stdin.write(Buffer.from(b64, 'base64'))) await new Promise((r) => ff.stdin.once('drain', r));
    status.set(label, `${Math.round(((i + n) / total) * 100)}%`); report();
  }
  ff.stdin.end();
  await done;
  renameSync(part, out);
  status.delete(label);
}

async function renderFilm(page, m) {
  const out = P('media/clips', m.id + '.mp4');
  const t0 = Date.now();
  const wav = P('studio/.cache', m.id + '.wav');
  writeFileSync(wav, Buffer.from(await page.ev(`R.wav(${JSON.stringify(m.id)})`), 'base64'));
  await encode(page, m, out, { wav });
  // stories also get a clean plate without their captions
  if (m.kind === '2d') await encode(page, m, P('media/plates', m.id + '.mp4'), { cleanPass: true, label: m.id + ' plate' });
  // and a vertical cut for social, if the film lays itself out for one
  if (m.reel) {
    await page.ev('R.size(1080, 1920)');
    try { await encode(page, m, P('media/reels', m.id + '.mp4'), { wav, vertical: true, fps: 30, label: m.id + ' reel' }); }
    finally { await page.ev('R.size(1920, 1080)'); }
  }
  // tile previews come from the clean picture too: the card sets its own title over them
  await run(FFMPEG, ['-y', '-loglevel', 'error', '-i', clean(m), '-an', '-vf', 'fps=30,scale=960:540:flags=lanczos', ...COLOR, '-c:v', 'libx264', '-preset', 'slow', '-crf', '26', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', P('media/previews', m.id + '.mp4')]);
  await poster(m);
  rmSync(wav, { force: true });
  status.delete(m.id);
  console.log(`\r  ✓ ${m.id.padEnd(10)} ${mb(out)} master · ${mb(P('media/previews', m.id + '.mp4'))} preview · ${((Date.now() - t0) / 1000).toFixed(0)}s`.padEnd(110));
}

/** The showreel is cut from the finished masters with short cross-dissolves. */
async function renderReel(meta, ids) {
  const films = ids.map((id) => meta.find((m) => m.id === id)).filter((m) => m && existsSync(P('media/clips', m.id + '.mp4')));
  const inputs = [], chains = [];
  films.forEach((m, i) => {
    const start = Math.max(0, Math.min(m.dur - REEL_SEG, (m.poster != null ? m.poster : m.dur / 2) - REEL_SEG / 2));
    inputs.push('-ss', start.toFixed(3), '-t', String(REEL_SEG), '-i', clean(m));
    chains.push(`[${i}:v]settb=AVTB,fps=60,scale=1600:900:flags=lanczos,format=yuv420p[v${i}]`);
  });
  let last = 'v0', offset = 0;
  for (let i = 1; i < films.length; i++) {
    offset += REEL_SEG - REEL_FADE;
    chains.push(`[${last}][v${i}]xfade=transition=fade:duration=${REEL_FADE}:offset=${offset.toFixed(3)}[x${i}]`);
    last = `x${i}`;
  }
  const out = P('media/reel.mp4');
  await run(FFMPEG, ['-y', '-loglevel', 'error', ...inputs, '-filter_complex', chains.join(';'), '-map', `[${last}]`, ...COLOR, '-c:v', 'libx264', '-preset', 'slow', '-crf', '25', '-an', '-movflags', '+faststart', out]);
  await run(FFMPEG, ['-y', '-loglevel', 'error', '-ss', '0.8', '-i', out, '-frames:v', '1', '-vf', `scale=${JPEG},format=yuvj420p`, '-q:v', '4', P('media/reel.jpg')]);
  const step = REEL_SEG - REEL_FADE;
  const dur = films.length * REEL_SEG - (films.length - 1) * REEL_FADE;
  console.log(`  ✓ reel       ${mb(out)} · ${films.length} chapters · ${dur.toFixed(1)}s`);
  return { dur, chapters: films.map((m, i) => ({ id: m.id, title: m.title, accent: m.accent, start: +(i * step).toFixed(3) })) };
}

async function writeCatalog(meta, reel) {
  const clips = [];
  for (const { poster, ...m } of meta) {
    const room = existsSync(P('media/posters', m.id + '.jpg')) ? await roomColour(m.id) : null;
    const plate = existsSync(P('media/plates', m.id + '.mp4')) ? { plate: `media/plates/${m.id}.mp4` } : {};
    const vert = existsSync(P('media/reels', m.id + '.mp4')) ? { vertical: `media/reels/${m.id}.mp4` } : {};
    delete m.reel; delete m.crf;
    clips.push({ ...m, room, src: `media/clips/${m.id}.mp4`, preview: `media/previews/${m.id}.mp4`, poster: `media/posters/${m.id}.jpg`, ...plate, ...vert });
  }
  const body = `/* Generated by studio/render.mjs. Do not edit by hand; edit the film in studio/films and re-render. */\nwindow.CATALOG = ${JSON.stringify({ generated: new Date().toISOString(), clips, reel: { src: 'media/reel.mp4', poster: 'media/reel.jpg', dur: reel.dur, chapters: reel.chapters } }, null, 2)};\n`;
  writeFileSync(P('js/catalog.js'), body);
}

const first = await launch(0);
let meta, reelIds;
try {
  meta = await first.ev('R.meta()');
  reelIds = await first.ev('R.reelIds()');
} catch (e) { first.close(); throw e; }
console.log(`Rendering ${meta.length} films with ${WORKERS} worker(s) · ${FFMPEG}`);
if (!reelOnly) {
  const queue = meta.filter((m) => (!only.length || only.includes(m.id)) && !(skipExisting && existsSync(P('media/clips', m.id + '.mp4'))));
  const pages = [first];
  for (let i = 1; i < Math.min(WORKERS, queue.length); i++) pages.push(await launch(i));
  // each worker pulls films off the queue; a stuck or crashed Chrome is replaced and the film retried
  await Promise.all(pages.map(async (page, w) => {
    let m;
    while ((m = queue.shift())) {
      for (let attempt = 1; ; attempt++) {
        try { await renderFilm(page, m); break; } catch (e) {
          status.delete(m.id);
          console.error(`\n  ! ${m.id}: ${String(e.message).split('\n')[0]} (attempt ${attempt})`);
          if (attempt >= 3) throw e;
          page.close(); await sleep(1000);
          page = pages[w] = await launch(w + 10 * attempt);
        }
      }
    }
  }));
  pages.forEach((p) => p !== first && p.close());
}
first.close();
if (postersOnly) {
  for (const m of meta) if (existsSync(P('media/clips', m.id + '.mp4'))) await poster(m);
  console.log(`  ✓ posters    ${meta.length} re-cut`);
}
const reel = await renderReel(meta, reelIds);
await writeCatalog(meta, reel);
rmSync(P('studio/.cache'), { recursive: true, force: true });
console.log('Done. Wrote js/catalog.js');
process.exit(0);
