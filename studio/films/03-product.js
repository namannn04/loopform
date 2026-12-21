/* Product: hero shots for objects that don't exist (yet). */
(function () {
  const S = Studio;
  const clamp = (x) => Math.min(1, Math.max(0, x));
  const eio = (x) => { x = clamp(x); return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
  const eback = (x, c1 = 1.5) => { x = clamp(x); const c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); };
  const rng = (seed) => () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };

  /* ---------------------------------------------------------------- */
  // Keys: a typing rhythm on 16th notes, the same data drives picture and sound.
  const COLS = 12, ROWS = 5;
  const taps = Array.from({ length: COLS * ROWS }, () => []);
  const keyHits = [];
  (function () {
    const r = rng(7);
    const pattern = [0, 2, 3, 5, 6, 8, 10, 11, 13, 14];       // 16th-note grid positions that get a tap
    for (let bar = 0; bar < 4; bar++) for (const s of pattern) {
      const t = bar * 2 + s * 0.125;
      let k;
      if (s === 8 || s === 0) k = 0 * COLS + 3;               // spacebar lands on the beat
      else { do { k = 1 * COLS + Math.floor(r() * (COLS * (ROWS - 1))); } while (taps[k].length >= 2); }
      if (taps[k].length < 2) { taps[k].push(t); keyHits.push([t, k === 3 ? 'thock' : 'key', k === 3 ? 0.8 : 0.55, k % 5]); }
    }
  })();
  S.add({
    id: 'keys', title: 'Keystroke', cat: 'Product', dur: 8, bg: 'peach', accent: '#ff6a4d', poster: 1.07,
    desc: 'A hero shot for a keyboard that does not exist: an anodised aluminium case and satin keycaps. Every keystroke you see is a note you hear, typed in a loose 16th-note groove.',
    tech: 'Per-key timing shared by picture and sound · traced reflections · shallow depth of field · handheld camera · seamless loop',
    look: { focus: 6.55, dof: 0.55, shake: 0.01, gloss: 0.18, ca: 0.5 },
    sound: { bpm: 120, root: 48, scale: 'dorian', style: 'lofi', hits: keyHits },
    frame(t, u, A) {
      taps.forEach((list, k) => {
        let d = 0;
        for (const tt of list) for (const w of [0, 8, -8]) {
          const x = t - tt + w;
          if (x >= -0.03 && x < 0.25) d = Math.max(d, x < 0 ? (x + 0.03) / 0.03 : Math.exp(-x * 22) * (1 - x / 0.25));
        }
        A[k * 4] = d;
      });
    },
    glsl: `
const float PITCH = .62;
const vec2 HALF = vec2(6., 2.5) * PITCH;
float cap(vec3 q, vec2 hs){
  float y = q.y;
  vec3 r = q; r.xz *= 1. + .16 * sat(y / .26);            // tapered sides
  float d = sdRBox(r, vec3(hs.x, .13, hs.y), .08);
  d = smax(d, -(length(q - vec3(0., .95, 0.)) - .84), .03); // dished top
  return d;
}
vec2 map(vec3 p){
  vec2 res = vec2(sdRBox(p - vec3(0, .2, 0), vec3(HALF.x + .25, .2, HALF.y + .25), .18), 100.);
  vec3 q = p - vec3(0., .55, 0.);
  if (q.y > .6) return opU(res, vec2(q.y - .5, 100.));
  vec2 g = clamp(floor((q.xz + HALF) / PITCH), vec2(0.), vec2(11., 4.));
  float col = g.x, row = 4. - g.y;                          // row 0 is the front row
  vec2 c = (g + .5) * PITCH - HALF;
  vec2 hs = vec2(.25);
  float k = row * 12. + col;
  if (row < .5 && col > 2.5 && col < 8.5) { c.x = (6. * PITCH) - HALF.x; hs.x = 3. * PITCH - .06; k = 3.; }
  float press = uA[int(k)].x;
  vec3 kq = q - vec3(c.x, .08 - .1 * press, c.y);
  float d = cap(kq, hs);
  return opU(res, vec2(d, 1. + k));
}
void camera(out vec3 ro, out vec3 ta, out float fl){
  float a = .1 * sin(TAU * uU);
  ro = vec3(1.4 + a * 3., 4.3, 5.);
  ta = vec3(.15, .3, -.05);
  fl = 1.95;
}
vec3 albedo(float id, vec3 p, vec3 n, inout float rough, inout float spec){
  if (id > 99.5) { gMetal = 1.; rough = .28; spec = 1.; return vec3(.36, .37, .44); }   // anodised aluminium
  float k = id - 1.;
  rough = .45; spec = .45; gCoat = .35;                                                   // satin keycaps
  if (k == 3.) return P_MINT;
  if (k == 59. || k == 47.) return P_CORAL;
  if (k == 48. || k == 36. || k == 24. || k == 12. || k == 0.) return P_LILAC;
  return P_WHITE * .93;
}`
  });

  /* ---------------------------------------------------------------- */
  S.add({
    id: 'pods', title: 'Pods', cat: 'Product', dur: 8, bg: 'sky', accent: '#3ef0c4', poster: 3.6,
    desc: 'A glossy earbud case flips open, the buds lift out on an invisible magnet, turn to camera, then click home and the lid snaps shut.',
    tech: 'Hinged lid · constructive solids · lacquer and metal reflections · depth of field · handheld camera · seamless loop',
    look: { focus: 5.35, dof: 0.4, shake: 0.01, gloss: 0.25, ca: 0.5 },
    sound: { bpm: 120, root: 57, scale: 'major', style: 'bells', hits: [[0.45, 'pop', 0.8, 0], [6.55, 'tick', 0.9, 0], [7.15, 'pop', 0.7, 1]] },
    frame(t, u, A) {
      const open = eback((u - 0.04) / 0.12, 1.2) * (1 - eio((u - 0.8) / 0.1));
      const lift = eio((u - 0.16) / 0.2) * (1 - eio((u - 0.64) / 0.16));
      const spin = eio((u - 0.22) / 0.26) * (1 - eio((u - 0.6) / 0.18));
      A[0] = open; A[1] = lift; A[2] = spin; A[3] = Math.sin(u * Math.PI * 6) * lift;
    },
    glsl: `
const float SPLIT = 1.12, WELL = .34;
float shell(vec3 p){ return sdRBox(p - vec3(0, .76, 0), vec3(1.05, .76, .52), .48); }   // rests on the floor
// each bud fits inside a sphere of radius .29 around its centre, so it always clears its .34 well
float bud(vec3 p, float side){
  float lift = uA[0].y, spin = uA[0].z;
  vec3 q = p - vec3(side * .42, SPLIT - .02 + lift * 1.2 + .06 * uA[0].w, 0.);
  q.xz *= rot(side * spin * 1.4);
  q.xy *= rot(side * (.25 + spin * .35));
  float pebble = sdEllipsoid(q, vec3(.27, .27, .24));
  float nub = sdEllipsoid(q - vec3(0, 0, .2), vec3(.12, .12, .09));
  return smin(pebble, nub, .05);
}
float wells(vec3 p){ return min(length(p - vec3(-.42, SPLIT, 0)) - WELL, length(p - vec3(.42, SPLIT, 0)) - WELL); }
vec2 map(vec3 p){
  float s = shell(p);
  float lower = max(s, p.y - SPLIT);
  lower = max(lower, -wells(p));
  vec2 res = vec2(lower, 1.);
  // lid hinges about the back edge
  vec3 h = p - vec3(0, SPLIT, -.52);
  h.yz = rot(uA[0].x * 1.95) * h.yz;
  h += vec3(0, SPLIT, -.52);
  float lid = max(max(shell(h), SPLIT + .015 - h.y), -wells(h));   // domed pockets over the buds
  res = opU(res, vec2(lid, 2.));
  float led = length(p - vec3(0, .62, .53)) - .04;
  res = opU(res, vec2(led, 5.));
  res = opU(res, vec2(min(bud(p, -1.), bud(p, 1.)), 3.));
  return res;
}
void camera(out vec3 ro, out vec3 ta, out float fl){
  float a = .35 + .14 * sin(TAU * uU);
  ro = vec3(sin(a) * 5.1, 2.9, cos(a) * 5.1);
  ta = vec3(0., 1.25, 0.);
  fl = 2.15;
}
vec3 albedo(float id, vec3 p, vec3 n, inout float rough, inout float spec){
  if (id < 1.5) { gCoat = 1.; rough = .2; spec = .9; return p.y > SPLIT - .06 ? P_PLUM : P_CORAL; }
  if (id < 2.5) { gCoat = 1.; rough = .2; spec = .9; return P_CORAL; }
  if (id < 3.5) { gCoat = 1.; rough = .1; spec = 1.1; return P_WHITE * .94; }
  gMetal = 1.; rough = .15; spec = 1.; return vec3(.55, .95, .85);
}`
  });

  /* ---------------------------------------------------------------- */
  // Conveyor: boxes enter a wrapping tunnel plain and leave dressed.
  const conveyHits = Array.from({ length: 8 }, (_, k) => [0.3 + k, 'pop', 0.7, k % 4]);   // a parcel's front face leaves the machine
  S.add({
    id: 'conveyor', title: 'Wrapped', cat: 'Product', dur: 8, bg: 'cream', accent: '#8f7bff', poster: 2.4,
    desc: 'Plain kraft parcels ride a conveyor into a little machine and come out the other side gift-wrapped in house colours. One every beat.',
    tech: 'Repetition along a moving belt · hidden swap · seamless loop',
    sound: { bpm: 120, root: 52, scale: 'major', style: 'marimba', hits: conveyHits },
    glsl: `
const float SPACE = 2.;
float slide(){ return uT * 2.; }       // 16 units per 8 s loop
vec2 map(vec3 p){
  // belt
  float belt = sdRBox(p - vec3(0, .9, 0), vec3(30., .09, .85), .07);
  vec2 res = vec2(belt, 1.);
  // legs
  vec3 lq = p; lq.x = mod(lq.x + 1.5, 3.) - 1.5; lq.z = abs(lq.z) - .7;
  res = opU(res, vec2(sdCapsule(lq, vec3(0, 0, 0), vec3(0, .82, 0), .07), 2.));
  // tunnel
  vec3 tq = p - vec3(0, 1.62, 0);
  float tun = sdRBox(tq, vec3(.95, .72, 1.08), .2);
  tun = max(tun, -sdRBox(tq + vec3(0, .14, 0), vec3(1.4, .56, .92), .06));
  vec3 fq = p - vec3(0, .45, 0); fq.z = abs(fq.z) - 1.0;
  tun = min(tun, sdRBox(fq, vec3(.8, .45, .08), .04));                    // side panels carry the machine to the floor
  res = opU(res, vec2(tun, 3.));
  res = opU(res, vec2(length(p - vec3(.5, 2.36, .5)) - .08, 9.));
  // parcels
  float x = p.x + 30. - slide();
  float j = floor(x / SPACE + .5);
  vec3 bq = vec3(x - j * SPACE, p.y - 1.355, p.z);                         // sits on the belt surface
  float box = sdRBox(bq, vec3(.36, .36, .36), .06);
  float centre = p.x - bq.x;                                                // the whole parcel swaps deep inside, out of the camera's sight
  res = opU(res, vec2(box, centre > -.45 ? 4. + mod(j, 4.) : 8.));
  return res;
}
void camera(out vec3 ro, out vec3 ta, out float fl){
  float a = .12 * sin(TAU * uU);
  ro = vec3(3.4 + a * 3., 3.5, 6.4);
  ta = vec3(.2, 1.1, 0.);
  fl = 2.1;
}
vec3 albedo(float id, vec3 p, vec3 n, inout float rough, inout float spec){
  rough = .5; spec = .35;
  if (id < 1.5) { float s = step(.5, fract((p.x - uT * 2.) * 2.)); return mix(P_DUSK, P_DUSK * 1.6, s * step(.98, p.y)); }
  if (id < 2.5) { rough = .3; spec = .8; return vec3(.35); }
  if (id < 3.5) return P_WHITE * .93;
  if (id > 8.5) { rough = .3; spec = .6; return P_MINT * 1.3; }
  if (id > 7.5) { rough = .8; spec = .1; return P_CLAY * vec3(1., .95, .85); }
  float x = p.x + 30. - uT * 2.;
  float lx = x - floor(x / 2. + .5) * 2.;
  float band = step(abs(lx), .07) + step(abs(p.z), .07);
  vec3 c = id < 4.5 ? P_VIOLET : id < 5.5 ? P_CORAL : id < 6.5 ? P_TEAL : P_BUTTER;
  return mix(c, P_WHITE * .95, sat(band));
}`
  });
})();
