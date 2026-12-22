/* ==================================================================
   studio/audio.js: every soundtrack is synthesised with Web Audio and
   rendered offline into the film. Each film declares a small score:

     sound: { bpm, root (MIDI note), scale, style, hits }

   style  picks the groove and instruments (see STYLES).
   hits   are foley events locked to the picture: [seconds, type, gain, variant]
          types: clack, thock, squish, key, pop, tick, boom, whoosh, chime,
                 riser (builds for 1 s, lands at t + 1), impact, glitch, notif, click, tapestop.

   renderLoop() renders one loop and folds the tail of the last notes
   back onto the start, so the audio loops as seamlessly as the picture.
================================================================== */
window.Sound = (function () {
  'use strict';
  let ac = null, noise = null;

  const SCALES = { minor: [0, 2, 3, 5, 7, 8, 10], major: [0, 2, 4, 5, 7, 9, 11], dorian: [0, 2, 3, 5, 7, 9, 10], penta: [0, 2, 4, 7, 9] };
  const STYLES = {
    marimba: { kick: [0, 8], rim: [], hat: 'soft8', bass: [0, 6, 10], prog: [0, 5, 3, 4], pad: 0.03, lead: 'marimba' },
    bells:   { kick: [], rim: [], hat: null, bass: [0], prog: [0, 3, 5, 4], pad: 0.07, lead: 'bells' },
    lofi:    { kick: [0, 7, 10], rim: [4, 12], hat: 'off8', bass: [0, 10], prog: [0, 5, 3, 4], pad: 0, keys: true, lead: null },
    pulse:   { kick: [0, 4, 8, 12], rim: [], clap: [4, 12], hat: '16', bass: [2, 6, 10, 14], prog: [0, 3, 5, 4], pad: 0.035, lead: 'pluck' },
    ambient: { kick: [], rim: [], hat: null, bass: [0], prog: [0, 5, 3, 6], pad: 0.09, lead: 'sparse' },
    // edit-style: a half-time trap groove with an 808, rolls on the hats, a plucked hook
    hype:    { kick: [0, 3, 7, 10], rim: [], clap: [8], hat: 'trap', bass: [0, 3, 7, 10], prog: [0, 5, 3, 4], pad: 0.025, lead: 'pluck', sub: true }
  };
  const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);
  const h = (n) => { const x = Math.sin(n * 91.3 + 7.1) * 43758.5453; return x - Math.floor(x); };

  /* ---------- instruments ---------- */
  function env(g, t, a, peak, d) { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); }
  function osc(bus, t, type, freq, peak, a, d, cutoff) {
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.value = freq;
    env(g, t, a, peak, d);
    if (cutoff) { const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = cutoff; o.connect(f); f.connect(g); } else o.connect(g);
    g.connect(bus); o.start(t); o.stop(t + a + d + 0.05);
  }
  function noiseHit(bus, t, type, freq, peak, dur, q = 1) {
    const s = ac.createBufferSource(); s.buffer = noise;
    const f = ac.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
    const g = ac.createGain(); env(g, t, 0.002, peak, dur);
    s.connect(f); f.connect(g); g.connect(bus); s.start(t, h(t * 13.7) * 0.5); s.stop(t + dur + 0.05);
  }
  function kick(bus, t, amt = 1) {
    const o = ac.createOscillator(), g = ac.createGain();
    o.frequency.setValueAtTime(130, t); o.frequency.exponentialRampToValueAtTime(45, t + 0.12);
    env(g, t, 0.004, 0.75 * amt, 0.3); o.connect(g); g.connect(bus); o.start(t); o.stop(t + 0.4);
  }
  const marimba = (bus, t, f, p = 0.16) => { osc(bus, t, 'sine', f, p, 0.002, 0.45); osc(bus, t, 'sine', f * 4, p * 0.35, 0.001, 0.08); };
  const bell = (bus, t, f, p = 0.08) => { osc(bus, t, 'sine', f, p, 0.003, 1.6); osc(bus, t, 'sine', f * 2.76, p * 0.4, 0.002, 0.7); osc(bus, t, 'sine', f * 5.4, p * 0.15, 0.001, 0.3); };
  const pluck = (bus, t, f, p = 0.07) => osc(bus, t, 'triangle', f, p, 0.003, 0.22, 2600);
  function keysChord(bus, t, notes, dur) {
    notes.forEach((m, i) => { osc(bus, t + i * 0.012, 'triangle', mtof(m), 0.055, 0.02, dur, 1600); osc(bus, t + i * 0.012, 'sine', mtof(m) * 2, 0.02, 0.01, dur * 0.5); });
  }
  function pad(bus, t, notes, dur, peak) {
    notes.forEach((m, i) => [-5, 5].forEach((det) => {
      const o = ac.createOscillator(), g = ac.createGain(), f = ac.createBiquadFilter();
      o.type = 'sawtooth'; o.frequency.value = mtof(m); o.detune.value = det + i;
      f.type = 'lowpass'; f.frequency.setValueAtTime(450, t); f.frequency.linearRampToValueAtTime(1200, t + dur * 0.5); f.frequency.linearRampToValueAtTime(500, t + dur);
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(peak / notes.length, t + Math.min(0.8, dur * 0.3)); g.gain.linearRampToValueAtTime(0.0001, t + dur);
      o.connect(f); f.connect(g); g.connect(bus); o.start(t); o.stop(t + dur + 0.05);
    }));
  }

  /* ---------- foley, locked to the picture ---------- */
  const FOLEY = {
    clack(bus, t, g, v) { osc(bus, t, 'sine', 2300 + v * 140, 0.22 * g, 0.0008, 0.05); noiseHit(bus, t, 'bandpass', 3600, 0.3 * g, 0.03, 2); osc(bus, t, 'sine', 820, 0.08 * g, 0.001, 0.09); },
    thock(bus, t, g, v) {
      const o = ac.createOscillator(), gg = ac.createGain();
      o.frequency.setValueAtTime(240 + v * 30, t); o.frequency.exponentialRampToValueAtTime(120, t + 0.12);
      env(gg, t, 0.002, 0.45 * g, 0.16); o.connect(gg); gg.connect(bus); o.start(t); o.stop(t + 0.25);
      noiseHit(bus, t, 'lowpass', 900, 0.25 * g, 0.05);
    },
    squish(bus, t, g) {
      const s = ac.createBufferSource(); s.buffer = noise;
      const f = ac.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 3;
      f.frequency.setValueAtTime(1800, t); f.frequency.exponentialRampToValueAtTime(260, t + 0.22);
      const gg = ac.createGain(); env(gg, t, 0.01, 0.5 * g, 0.24);
      s.connect(f); f.connect(gg); gg.connect(bus); s.start(t); s.stop(t + 0.3);
      kick(bus, t, 0.5 * g);
    },
    key(bus, t, g, v) { noiseHit(bus, t, 'bandpass', 2600 + v * 300, 0.35 * g, 0.025, 3); osc(bus, t, 'sine', 1400 + v * 90, 0.05 * g, 0.001, 0.03); noiseHit(bus, t + 0.07, 'bandpass', 1900, 0.12 * g, 0.02, 3); },
    pop(bus, t, g, v) {
      const o = ac.createOscillator(), gg = ac.createGain();
      o.type = 'sine'; o.frequency.setValueAtTime(380 + v * 60, t); o.frequency.exponentialRampToValueAtTime(1100 + v * 120, t + 0.06);
      env(gg, t, 0.002, 0.3 * g, 0.1); o.connect(gg); gg.connect(bus); o.start(t); o.stop(t + 0.15);
    },
    tick(bus, t, g) { osc(bus, t, 'square', 3200, 0.05 * g, 0.0005, 0.02, 7000); },
    // an airy sweep for scene changes; v = 1 sweeps down instead of up
    whoosh(bus, t, g, v) {
      const s = ac.createBufferSource(); s.buffer = noise;
      const f = ac.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 1.4;
      const [a, b] = v ? [2600, 380] : [380, 2600];
      f.frequency.setValueAtTime(a, t); f.frequency.exponentialRampToValueAtTime(b, t + 0.45);
      const gg = ac.createGain(); gg.gain.setValueAtTime(0.0001, t); gg.gain.exponentialRampToValueAtTime(0.32 * g, t + 0.22); gg.gain.exponentialRampToValueAtTime(0.0001, t + 0.55);
      s.connect(f); f.connect(gg); gg.connect(bus); s.start(t, h(t * 3.1) * 0.3); s.stop(t + 0.6);
    },
    // a small glass bell; v picks the note
    chime(bus, t, g, v) { const f = [1046.5, 1318.5, 1568, 2093][v % 4]; bell(bus, t, f, 0.07 * g); bell(bus, t + 0.09, f * 1.5, 0.035 * g); },
    boom(bus, t, g) { kick(bus, t, 1.3 * g); osc(bus, t, 'sine', 55, 0.5 * g, 0.01, 1.1); },
    // noise and a tone rising for a second; lands at t + 1
    riser(bus, t, g) {
      const s = ac.createBufferSource(); s.buffer = noise; s.loop = true;
      const f = ac.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 2.5;
      f.frequency.setValueAtTime(300, t); f.frequency.exponentialRampToValueAtTime(7000, t + 1);
      const gg = ac.createGain(); gg.gain.setValueAtTime(0.0001, t); gg.gain.exponentialRampToValueAtTime(0.28 * g, t + 0.95); gg.gain.exponentialRampToValueAtTime(0.0001, t + 1.02);
      s.connect(f); f.connect(gg); gg.connect(bus); s.start(t); s.stop(t + 1.05);
      const o = ac.createOscillator(), og = ac.createGain(); o.type = 'sawtooth';
      o.frequency.setValueAtTime(110, t); o.frequency.exponentialRampToValueAtTime(880, t + 1);
      const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1800;
      og.gain.setValueAtTime(0.0001, t); og.gain.exponentialRampToValueAtTime(0.05 * g, t + 0.95); og.gain.exponentialRampToValueAtTime(0.0001, t + 1.02);
      o.connect(lp); lp.connect(og); og.connect(bus); o.start(t); o.stop(t + 1.05);
    },
    // a cinematic hit: sub drop, body and a long airy crash
    impact(bus, t, g) {
      kick(bus, t, 1.5 * g);
      const o = ac.createOscillator(), og = ac.createGain();
      o.frequency.setValueAtTime(90, t); o.frequency.exponentialRampToValueAtTime(32, t + 0.9);
      env(og, t, 0.004, 0.55 * g, 1.2); o.connect(og); og.connect(bus); o.start(t); o.stop(t + 1.3);
      noiseHit(bus, t, 'highpass', 3000, 0.22 * g, 1.4, 0.7); noiseHit(bus, t, 'lowpass', 600, 0.35 * g, 0.25);
    },
    // digital stutter: square blips at random pitches
    glitch(bus, t, g, v) { for (let i = 0; i < 6; i++) osc(bus, t + i * 0.022, 'square', 200 + h(t * 7 + i + v) * 2400, 0.045 * g, 0.001, 0.018, 6000); noiseHit(bus, t, 'bandpass', 5000, 0.2 * g, 0.08, 4); },
    // a phone notification: two bright notes
    notif(bus, t, g, v) { const f = [1318.5, 1568, 1760][v % 3]; osc(bus, t, 'sine', f, 0.12 * g, 0.002, 0.16); osc(bus, t + 0.075, 'sine', f * 1.335, 0.11 * g, 0.002, 0.3); osc(bus, t, 'sine', f * 3, 0.02 * g, 0.001, 0.05); },
    // a mouse / trackpad click
    click(bus, t, g) { noiseHit(bus, t, 'bandpass', 4200, 0.3 * g, 0.012, 5); osc(bus, t, 'sine', 1800, 0.06 * g, 0.0005, 0.015); noiseHit(bus, t + 0.05, 'bandpass', 3200, 0.12 * g, 0.01, 5); },
    // the record slows to a stop
    tapestop(bus, t, g) {
      const o = ac.createOscillator(), og = ac.createGain(); o.type = 'sawtooth';
      o.frequency.setValueAtTime(330, t); o.frequency.exponentialRampToValueAtTime(30, t + 0.45);
      const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.setValueAtTime(2400, t); lp.frequency.exponentialRampToValueAtTime(200, t + 0.45);
      env(og, t, 0.005, 0.12 * g, 0.45); o.connect(lp); lp.connect(og); og.connect(bus); o.start(t); o.stop(t + 0.55);
    }
  };

  /* ---------- sequencing ---------- */
  function step(bus, at, j, snd) {
    const st = STYLES[snd.style] || STYLES.ambient;
    const sc = SCALES[snd.scale] || SCALES.major;
    const s16 = j % 16, bar = Math.floor(j / 16);
    const deg = st.prog[bar % st.prog.length];
    const note = (d, oct = 0) => snd.root + sc[((d % sc.length) + sc.length) % sc.length] + 12 * (Math.floor(d / sc.length) + oct);
    const stepDur = 60 / snd.bpm / 4;
    if (st.kick.includes(s16)) kick(bus, at, 0.8);
    if (st.rim.includes(s16)) { noiseHit(bus, at, 'bandpass', 2400, 0.22, 0.05, 2); osc(bus, at, 'triangle', 420, 0.08, 0.001, 0.05); }
    if (st.clap && st.clap.includes(s16)) { noiseHit(bus, at, 'bandpass', 1500, 0.22, 0.1, 1.2); noiseHit(bus, at + 0.012, 'bandpass', 1500, 0.18, 0.12, 1.2); }
    if (st.hat === 'off8' && s16 % 4 === 2) noiseHit(bus, at, 'highpass', 8000, 0.07, 0.04);
    if (st.hat === 'soft8' && s16 % 2 === 0) noiseHit(bus, at, 'highpass', 9000, s16 % 4 === 2 ? 0.05 : 0.025, 0.03);
    if (st.hat === 'trap') {
      noiseHit(bus, at, 'highpass', 9000, s16 % 4 === 0 ? 0.08 : 0.04, 0.03);
      if (s16 >= 12 && bar % 2 === 1) for (let r = 1; r < 3; r++) noiseHit(bus, at + (r * stepDur) / 3, 'highpass', 9500, 0.035, 0.02);
    }
    if (st.hat === '16') noiseHit(bus, at, 'highpass', 9000, s16 % 4 === 2 ? 0.08 : 0.03, 0.03);
    if (st.bass.includes(s16)) {
      if (st.sub) {
        // an 808: a sine that drops into the note, with a touch of drive on top
        const o = ac.createOscillator(), g = ac.createGain(), f = mtof(note(deg, -1));
        o.frequency.setValueAtTime(f * 1.9, at); o.frequency.exponentialRampToValueAtTime(f, at + 0.05);
        env(g, at, 0.004, 0.42, stepDur * 2.6); o.connect(g); g.connect(bus); o.start(at); o.stop(at + stepDur * 3);
        osc(bus, at, 'triangle', f * 2, 0.05, 0.004, stepDur * 1.2, 900);
      } else osc(bus, at, 'sine', mtof(note(deg, -1)), 0.3, 0.008, stepDur * 3.5);
    }
    if (s16 === 0 && st.pad) pad(bus, at, [note(deg, 1), note(deg + 2, 1), note(deg + 4, 1)], stepDur * 16, st.pad);
    if (st.keys && (s16 === 0 || s16 === 10)) keysChord(bus, at, [note(deg), note(deg + 2), note(deg + 4), note(deg + 6)], s16 === 0 ? stepDur * 9 : stepDur * 5);
    const mel = [0, 2, 4, 7, 4, 2, 5, 4];
    if (st.lead === 'marimba' && s16 % 2 === 0 && h(j * 1.3) > 0.25) marimba(bus, at, mtof(note(deg + mel[(s16 / 2) % 8], 1)));
    if (st.lead === 'bells' && (s16 === 0 || s16 === 6 || s16 === 10) ) bell(bus, at, mtof(note(deg + [0, 4, 2][[0, 6, 10].indexOf(s16)] + (bar % 2) * 2, 1)));
    if (st.lead === 'pluck' && s16 % 2 === 1 && h(j) > 0.4) pluck(bus, at, mtof(note(deg + Math.floor(h(j + 3) * 6), 1)));
    if (st.lead === 'sparse' && (s16 === 6 || s16 === 11) && h(j) > 0.3) bell(bus, at, mtof(note(deg + Math.floor(h(j + 3) * 5), 1)), 0.06);
  }

  /** Render one seamless loop of a film's score. Returns an AudioBuffer. */
  async function renderLoop(film, sr = 48000) {
    const tail = 3;
    const len = Math.ceil(sr * film.dur), total = Math.ceil(sr * (film.dur + tail));
    const off = new OfflineAudioContext(2, total, sr);
    ac = off;
    noise = off.createBuffer(1, sr, sr);
    const nd = noise.getChannelData(0);
    for (let i = 0; i < nd.length; i++) nd[i] = h(i * 0.37) * 2 - 1;
    const master = off.createGain(); master.gain.value = 0.6;
    const comp = off.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 3;
    master.connect(comp); comp.connect(off.destination);
    const music = off.createGain(); music.gain.value = 0.8; music.connect(master);
    const fx = off.createGain(); fx.gain.value = 1; fx.connect(master);
    const snd = film.sound, stepLen = 60 / snd.bpm / 4;
    for (let j = 0; j * stepLen < film.dur - 1e-6; j++) step(music, j * stepLen, j, snd);
    for (const hit of snd.hits || []) {
      const [t, type, g = 1, v = 0] = Array.isArray(hit) ? hit : [hit, 'boom'];
      if (t < film.dur) (FOLEY[type] || FOLEY.boom)(fx, Math.max(0.001, t), g, v);
    }
    const buf = await off.startRendering();
    ac = null;
    // fold the ringing tail back onto the start
    const out = new AudioBuffer({ length: len, numberOfChannels: 2, sampleRate: sr });
    const chans = [0, 1].map((c) => {
      const src = buf.getChannelData(c), dst = new Float32Array(len);
      for (let i = 0; i < len; i++) dst[i] = src[i];
      for (let i = len; i < total; i++) dst[(i - len) % len] += src[i];
      return dst;
    });
    let peak = 0;
    chans.forEach((d) => { for (let i = 0; i < len; i++) peak = Math.max(peak, Math.abs(d[i])); });
    const k = peak > 0 ? Math.min(4, 0.89 / peak) : 1;   // normalise every film to the same peak level
    chans.forEach((d, c) => { if (k !== 1) for (let i = 0; i < len; i++) d[i] *= k; out.copyToChannel(d, c); });
    return out;
  }

  return { renderLoop, STYLES };
})();
