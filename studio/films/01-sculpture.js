/* Sculpture: kinetic objects that turn, fold and orbit. */
(function () {
  const S = Studio;

  /* ---------------------------------------------------------------- */
  S.add({
    id: 'twist', title: 'Twist', cat: 'Sculpture', dur: 8, bg: 'cream', accent: '#ff6a4d', poster: 1.6,
    desc: 'Fourteen clay slabs stacked on spacer pucks turn in a wave that climbs the stack and comes back down, each landing exactly where the next loop begins.',
    tech: 'Ray-marched SDF · soft shadows · seamless loop',
    sound: { bpm: 120, root: 50, scale: 'major', style: 'marimba', hits: [] },
    frame(t, u, A) {
      // a wave of quarter-eighth turns climbs the stack, then a second one comes back down
      const e = (x) => { x = Math.min(1, Math.max(0, x)); return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
      for (let i = 0; i < 14; i++) A[i * 4] = (Math.PI / 4) * (e((u - 0.04 - i * 0.022) / 0.2) + e((u - 0.52 - (13 - i) * 0.022) / 0.2));
    },
    glsl: `
const float SP = .25;
// every slab sits on a short spacer puck, so the stack is physically supported
float slab(vec3 p, float i){
  if (i < 0. || i > 13.) return 1e3;
  vec3 q = p - vec3(0., .142 + i * SP, 0.);
  float spacer = sdRCyl(q + vec3(0., .125, 0.), .3, .022, .01);
  q.xz *= rot(uA[int(i)].x);
  float w = mix(.95, .62, i / 13.);
  return min(sdRBox(q, vec3(w, .103, w), .07), spacer);
}
vec2 map(vec3 p){
  float i = clamp(floor((p.y - .142) / SP + .5), 0., 13.);
  float d0 = slab(p, i), d1 = slab(p, i - 1.), d2 = slab(p, i + 1.);
  float d = d0, id = i;
  if (d1 < d) { d = d1; id = i - 1.; }
  if (d2 < d) { d = d2; id = i + 1.; }
  return vec2(d, 1. + id);
}
void camera(out vec3 ro, out vec3 ta, out float fl){
  float a = .62 + .12 * sin(TAU * uU);
  ro = vec3(sin(a) * 6.6, 3.3 + .25 * cos(TAU * uU), cos(a) * 6.6);
  ta = vec3(0., 1.78, 0.);
  fl = 2.25;
}
vec3 albedo(float id, vec3 p, vec3 n, inout float rough, inout float spec){
  float k = (id - 1.) / 13.;
  vec3 c = mix(P_CORAL, P_PINK, smoothstep(0., .45, k));
  c = mix(c, P_VIOLET, smoothstep(.45, 1., k));
  rough = .5; spec = .4;
  return c;
}`
  });

  /* ---------------------------------------------------------------- */
  S.add({
    id: 'gyro', title: 'Gyro', cat: 'Sculpture', dur: 8, bg: 'dusk', accent: '#3ef0c4', poster: 2.3,
    desc: 'A working gimbal: each ring turns on the axle that holds it, around a glossy core. Every ring finishes a whole number of turns, so the loop never shows a seam.',
    tech: 'Nested rotations · glossy fresnel · seamless loop',
    look: { focus: 6.95, dof: 0.38, shake: 0.012, gloss: 0.3, ca: 0.5 },
    sound: { bpm: 120, root: 45, scale: 'dorian', style: 'bells', hits: [] },
    glsl: `
#define KEY normalize(vec3(-.6, .85, .35))
const float R1 = 1.6, R2 = 1.3, R3 = 1.02, CY = 2.32;
float ring(vec3 p, float R, float r){ vec2 q = vec2(length(p.xy) - R, p.z); return sdRect2(q, vec2(r * 1.4, r), r * .7); }
float axleX(vec3 q, float a, float b){ q.x = abs(q.x); return sdCapsule(q, vec3(a, 0, 0), vec3(b, 0, 0), .035); }
float axleY(vec3 q, float a, float b){ q.y = abs(q.y); return sdCapsule(q, vec3(0, a, 0), vec3(0, b, 0), .035); }
vec2 map(vec3 p){
  vec2 res = vec2(sdRCyl(p - vec3(0, .08, 0), .9, .08, .06), 4.);                // base
  res = opU(res, vec2(sdCapsule(p, vec3(0, .1, 0), vec3(0, .5, 0), .07), 4.));   // column
  res = opU(res, vec2(length(p - vec3(0, .56, 0)) - .1, 4.));                      // bearing the outer ring stands on
  vec3 c = p - vec3(0, CY, 0);
  if (length(c) > R1 + .5) return opU(res, vec2(length(c) - R1 - .3, 1.));
  // outer ring: spins about the vertical axis through the bearing
  vec3 q1 = c; q1.xz = rot(TAU * uU) * q1.xz;
  res = opU(res, vec2(ring(q1, R1, .085), 1.));
  res = opU(res, vec2(axleX(q1, R2, R1), 4.));
  // middle ring: hangs on the horizontal axle of the outer ring and turns about it
  vec3 q2 = q1; q2.yz = rot(TAU * 2. * uU) * q2.yz;
  res = opU(res, vec2(ring(q2, R2, .075), 2.));
  res = opU(res, vec2(axleY(q2, R3, R2), 4.));
  // inner ring: hangs on the middle ring's vertical axle
  vec3 q3 = q2; q3.xz = rot(-TAU * 3. * uU) * q3.xz;
  res = opU(res, vec2(ring(q3, R3, .065), 3.));
  res = opU(res, vec2(axleX(q3, .45, R3), 4.));
  // core, carried by the inner ring; its band shows it turning
  float core = length(c) - .52;
  res = opU(res, vec2(core, abs(q3.y) < .07 ? 6. : 5.));
  return res;
}
void camera(out vec3 ro, out vec3 ta, out float fl){
  float a = -.35 + .15 * sin(TAU * uU);
  ro = vec3(sin(a) * 6.6, 2.9 + .2 * sin(TAU * uU + 1.), cos(a) * 6.6);
  ta = vec3(0., 2.05, 0.);
  fl = 2.2;
}
vec3 albedo(float id, vec3 p, vec3 n, inout float rough, inout float spec){
  // three polished brass rings of slightly different alloys
  if (id < 1.5) { gMetal = 1.; rough = .05; spec = 1.2; return vec3(1., .78, .4); }
  if (id < 2.5) { gMetal = 1.; rough = .08; spec = 1.2; return vec3(.98, .66, .45); }
  if (id < 3.5) { gMetal = 1.; rough = .05; spec = 1.2; return vec3(.95, .86, .6); }
  // stand: blackened steel
  if (id < 4.5) { gMetal = 1.; rough = .25; spec = 1.; return vec3(.22, .22, .25); }
  // the core: mirror chrome
  if (id < 5.5) { gMetal = 1.; rough = .02; spec = 1.2; return vec3(.94); }
  gMetal = 1.; rough = .1; spec = 1.; return vec3(1., .82, .45);
}`
  });
})();

(function () {
  const S = Studio;

  /* ---------------------------------------------------------------- */
  S.add({
    id: 'bloom', title: 'Bloom', cat: 'Sculpture', dur: 8, bg: 'blush', accent: '#ff8fb1', poster: 3.0,
    desc: 'A mechanical flower with three tiers of hinged clay petals. The outer tier always opens first and closes last, so no petal ever crosses another.',
    tech: 'Hinged petals on nested cones · ordered opening · seamless loop',
    sound: { bpm: 120, root: 57, scale: 'major', style: 'bells', hits: [] },
    frame(t, u, A) {
      const eb = (x) => { x = Math.min(1, Math.max(0, x)) - 1; return 1 + 2.2 * x * x * x + 1.2 * x * x; };
      const eio = (x) => { x = Math.min(1, Math.max(0, x)); return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
      const CLOSED = [0.5, 0.65, 0.8], OPEN = [0.95, 1.15, 1.35];
      const tilt = [0, 1, 2].map((k) => {
        const open = eb((u - 0.04 - (2 - k) * 0.06) / 0.24);   // outer tier opens first
        const close = eio((u - 0.58 - k * 0.06) / 0.22);       // inner tier closes first
        return CLOSED[k] + (OPEN[k] - CLOSED[k]) * open * (1 - close);
      });
      // petals sit on nested cones: an inner tier must always be more upright than the tier outside it
      tilt[1] = Math.max(CLOSED[1], Math.min(tilt[1], tilt[2] - 0.12));
      tilt[0] = Math.max(CLOSED[0], Math.min(tilt[0], tilt[1] - 0.12));
      for (let k = 0; k < 3; k++) A[k * 4] = tilt[k];
      A[12] = (u * Math.PI * 2) / 5;                            // one petal further per loop
    },
    glsl: `
const float N = 5.;
float petal(vec3 q, float tilt, float L, float W, vec2 hinge){
  q.xy -= hinge;
  q.xy = rot(tilt) * q.xy;                     // petal axis -> +y
  float zc = min(abs(q.z), W);
  q.x += .35 * zc * zc;                        // edges curl gently inward (bounded, keeps the field honest)
  // blade: an oval plate with an exact distance field (soft, honest shadows)
  float d2 = sdRect2(q.zy - vec2(0., .6 * L), vec2(W, .42 * L), W * .98);
  vec2 w = vec2(d2 + .02, abs(q.x) - .018);
  float blade = min(max(w.x, w.y), 0.) + length(max(w, 0.)) - .02;
  float claw = sdCapsule(q, vec3(0.), vec3(0., .3 * L, 0.), .03);
  return smin(blade, claw, .05) * .9;
}
float tier(vec3 p, float k, float off){
  float sec = TAU / N;
  float a = atan(p.z, p.x) - uA[3].x - off;
  float i = floor(a / sec + .5);
  float a0 = a - i * sec;
  float a1 = a0 - sign(a0) * sec;
  float r = length(p.xz);
  float L = 1. + .25 * k;
  float W = .2 + .1 * k;
  vec2 hinge = vec2(.14 + .1 * k, 1. - .07 * k);
  float tl = uA[int(k)].x;
  return min(petal(vec3(r * cos(a0), p.y, r * sin(a0)), tl, L, W, hinge),
             petal(vec3(r * cos(a1), p.y, r * sin(a1)), tl, L, W, hinge));
}
vec2 map(vec3 p){
  vec2 res = vec2(sdRCyl(p - vec3(0, .1, 0), 1.25, .1, .06), 1.);                 // plinth
  res = opU(res, vec2(sdCapsule(p, vec3(0, .15, 0), vec3(0, .8, 0), .08), 6.));    // stem
  res = opU(res, vec2(sdEllipsoid(p - vec3(0, .86, 0), vec3(.4, .14, .4)), 6.));   // receptacle holding the hinges
  float bnd = length(p - vec3(0, 1.3, 0)) - 2.1;
  if (bnd > 1.) return opU(res, vec2(bnd, 2.));
  res = opU(res, vec2(tier(p, 2., 0.), 4.));
  res = opU(res, vec2(tier(p, 1., PI / N), 3.));
  res = opU(res, vec2(tier(p, 0., 0.), 2.));
  res = opU(res, vec2(length(p - vec3(0, 1.04, 0)) - .26, 5.));                    // pod
  return res;
}
void camera(out vec3 ro, out vec3 ta, out float fl){
  float a = .3 + .12 * sin(TAU * uU);
  ro = vec3(sin(a) * 5.3, 4.1, cos(a) * 5.3);
  ta = vec3(0., 1.05, 0.);
  fl = 2.1;
}
vec3 albedo(float id, vec3 p, vec3 n, inout float rough, inout float spec){
  rough = .5; spec = .35;
  if (id < 1.5) return P_WHITE * .92;
  if (id < 2.5) return P_BUTTER;
  if (id < 3.5) return P_PINK;
  if (id < 4.5) return P_CORAL;
  if (id < 5.5) { rough = .2; spec = .8; return P_PLUM; }
  return P_TEAL;
}`
  });

  /* ---------------------------------------------------------------- */
  S.add({
    id: 'cubes', title: 'Sixty-Four', cat: 'Sculpture', dur: 8, bg: 'fog', accent: '#3b5bff', poster: 3.4,
    desc: 'A cube of sixty-four cubelets on a turntable. It breathes apart, turns layer by layer like a combination lock, and clicks back together.',
    tech: 'Clamped domain repetition · per-layer rotation · seamless loop',
    sound: { bpm: 120, root: 48, scale: 'dorian', style: 'pulse', hits: [] },
    frame(t, u, A) {
      const eb = (x) => { x = Math.min(1, Math.max(0, x)) - 1; return 1 + 2.5 * x * x * x + 1.5 * x * x; };
      const eio = (x) => { x = Math.min(1, Math.max(0, x)); return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
      A[0] = eb((u - 0.03) / 0.16) * (1 - eio((u - 0.72) / 0.16));   // spread
      for (let k = 0; k < 4; k++) A[4 + k * 4] = (k % 2 ? -1 : 1) * eio((u - 0.22 - k * 0.07) / 0.17) * Math.PI / 2;
      A[20] = eio((u - 0.86) / 0.14) * Math.PI / 2;                   // turntable quarter turn
    },
    glsl: `
const float TOP = .2;          // turntable surface
float layer(vec3 p, float k, float g){
  if (k < 0. || k > 3.) return 1e3;
  vec3 q = p; q.y -= .2 + k * g;
  q.xz *= rot(uA[1 + int(k)].x);
  vec2 idx = clamp(floor(q.xz / g + 2.), 0., 3.);
  q.xz -= (idx - 1.5) * g;
  return sdRBox(q, vec3(.2), .055);
}
vec2 map(vec3 p){
  float g = .44 + .3 * uA[0].x;
  vec3 c = p; c.xz *= rot(uA[5].x);
  vec2 res = vec2(sdRCyl(p - vec3(0, .1, 0), 2.05, .1, .05), 5.);   // turntable
  c.y -= TOP;
  float bound = sdBox(c - vec3(0., 1.5 * g + .2, 0.), vec3(2. * g + .05, 1.5 * g + .25, 2. * g + .05));
  if (bound > 1.) return opU(res, vec2(bound, 1.));
  // the bottom layer slides on the turntable; the layers above rise with the spread
  float k = clamp(floor((c.y - .2) / g + .5), 0., 3.);
  float d0 = layer(c, k, g);
  float kn = k + (fract((c.y - .2) / g + .5) > .5 ? 1. : -1.);
  float d1 = layer(c, kn, g);
  float id = k;
  if (d1 < d0) { d0 = d1; id = kn; }
  return opU(res, vec2(d0, 1. + id));
}
void camera(out vec3 ro, out vec3 ta, out float fl){
  float a = .72 + .1 * sin(TAU * uU);
  ro = vec3(sin(a) * 6.4, 3.9, cos(a) * 6.4);
  ta = vec3(0., 1.25, 0.);
  fl = 2.2;
}
vec3 albedo(float id, vec3 p, vec3 n, inout float rough, inout float spec){
  rough = .42; spec = .45;
  if (id < 1.5) return P_COBALT;
  if (id < 2.5) return P_SKY;
  if (id < 3.5) return P_WHITE * .95;
  if (id < 4.5) return P_VIOLET;
  rough = .5; spec = .3; return P_STONE;
}`
  });

  /* ---------------------------------------------------------------- */
  S.add({
    id: 'weave', title: 'Loom', cat: 'Sculpture', dur: 8, bg: 'moss', accent: '#ffd36b', poster: 2.0,
    desc: 'A swatch of woven clay lying on the studio floor. Two slow ridges roll underneath it and the weave lifts and settles over them.',
    tech: 'Interleaved repetition · procedural plaid · seamless loop',
    sound: { bpm: 120, root: 52, scale: 'penta', style: 'lofi', hits: [] },
    glsl: `
const float S = .34, R = .092, A = .108;        // 2A > 2R, so warp and weft never pass through each other
float ridge(vec2 xz){
  float dx = mod(xz.x - (-7. + 14. * uU) + 7., 14.) - 7.;           // a ridge rolls under the cloth along x
  float dz = mod(xz.y + .35 * xz.x - (-6. + 12. * uU) + 6., 12.) - 6.; // and a softer one on a diagonal
  return .5 * exp(-dx * dx / .8) + .22 * exp(-dz * dz / .7);
}
vec2 map(vec3 p){
  float box = sdBox(p - vec3(0., .5, 0.), vec3(3.9, .6, 2.7));
  if (box > 1.) return vec2(box, 1.);
  float base = A + R + .004 + ridge(p.xz);   // the lowest thread just touches the floor
  // warp: along z
  float xi = floor(p.x / S + .5);
  float lx = p.x - xi * S;
  float yw = base + A * cos(PI * p.z / S + PI * xi);
  float dw = length(vec2(lx, p.y - yw)) - R;
  // weft: along x
  float zi = floor(p.z / S + .5);
  float lz = p.z - zi * S;
  float yf = base - A * cos(PI * p.x / S + PI * zi);
  float df = length(vec2(lz, p.y - yf)) - R;
  float d = min(dw, df) * .6;
  d = max(d, sdBox(p - vec3(0., .6, 0.), vec3(3.6, 1.2, 2.4)));
  float id = dw < df ? 1. + mod(floor(xi / 2.), 3.) : 4. + mod(zi, 2.);
  return vec2(d, id);
}
void camera(out vec3 ro, out vec3 ta, out float fl){
  float a = .25 * sin(TAU * uU);
  ro = vec3(sin(a) * 3. + 1.2, 5.1, 5.4);
  ta = vec3(.2, .25, 0.);
  fl = 2.;
}
vec3 albedo(float id, vec3 p, vec3 n, inout float rough, inout float spec){
  rough = .7; spec = .2;
  float fib = .94 + .06 * sin(p.x * 80. + p.z * 80.);
  if (id < 1.5) return P_CORAL * fib;
  if (id < 2.5) return P_BUTTER * fib;
  if (id < 3.5) return P_TEAL * fib;
  if (id < 4.5) return P_WHITE * .93 * fib;
  return P_PLUM * fib;
}`
  });
})();
