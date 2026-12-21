/* Mechanics: satisfying physical systems, timed to the beat. */
(function () {
  const S = Studio;
  const clamp = (x) => Math.min(1, Math.max(0, x));
  const eio = (x) => { x = clamp(x); return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };

  /* ---------------------------------------------------------------- */
  // Newton's cradle: a clack on every beat (0.5 s at 120 BPM).
  const cradleHits = Array.from({ length: 16 }, (_, k) => [k * 0.5, 'clack', 0.9, k % 2]);
  S.add({
    id: 'cradle', title: 'Cradle', cat: 'Mechanics', dur: 8, bg: 'peach', accent: '#ff6a4d', poster: 1.25,
    desc: 'Five chrome spheres on a steel frame over a walnut base. Every clack lands on the beat, so the cradle is also the drummer.',
    tech: 'Pendulum motion · traced chrome reflections · studio softboxes · depth of field · handheld camera · seamless loop',
    look: { focus: 6.75, dof: 0.32, shake: 0.012, gloss: 0.22, ca: 0.5 },
    sound: { bpm: 120, root: 53, scale: 'minor', style: 'lofi', hits: cradleHits },
    frame(t, u, A) {
      const T = 1.0, th0 = 0.62;
      const ph = (t % T) / T;
      const right = ph < 0.5 ? th0 * Math.sin(ph * 2 * Math.PI) : 0;
      const left = ph >= 0.5 ? -th0 * Math.sin((ph - 0.5) * 2 * Math.PI) : 0;
      A[0] = -left; A[1] = 0; A[2] = 0; A[3] = right;   // ball 0 swings out to -x, ball 4 to +x
    },
    glsl: `
const float PY = 2.7, LEN = 2.0, BR = .3;
vec3 ballPos(float i){
  float a = i < .5 ? -uA[0].x : (i > 3.5 ? uA[0].w : 0.);
  vec3 piv = vec3((i - 2.) * 2. * BR, PY, 0.);
  return piv + vec3(sin(a), -cos(a), 0.) * LEN;
}
vec2 map(vec3 p){
  vec2 res = vec2(sdRBox(p - vec3(0, .09, 0), vec3(2.3, .09, 1.), .07), 6.);
  // frame: two arches
  vec3 q = p; q.z = abs(q.z) - .82;
  float fr = sdCapsule(q, vec3(-2.05, .15, 0), vec3(-2.05, PY, 0), .045);
  fr = min(fr, sdCapsule(q, vec3(2.05, .15, 0), vec3(2.05, PY, 0), .045));
  fr = min(fr, sdCapsule(q, vec3(-2.05, PY, 0), vec3(2.05, PY, 0), .045));
  res = opU(res, vec2(fr, 7.));
  for (int k = 0; k < 5; k++) {
    float i = float(k);
    vec3 b = ballPos(i);
    vec3 piv = vec3((i - 2.) * 2. * BR, PY, 0.);
    float s = min(sdCapsule(p, b + vec3(0, BR * .8, 0), piv + vec3(0, 0, .8), .012), sdCapsule(p, b + vec3(0, BR * .8, 0), piv - vec3(0, 0, .8), .012));
    res = opU(res, vec2(s, 8.));
    res = opU(res, vec2(length(p - b) - BR * .985, 1. + i));
  }
  return res;
}
void camera(out vec3 ro, out vec3 ta, out float fl){
  float a = .42 + .08 * sin(TAU * uU);
  ro = vec3(sin(a) * 6.6, 2.6, cos(a) * 6.6);
  ta = vec3(0., 1.15, 0.);
  fl = 2.15;
}
vec3 albedo(float id, vec3 p, vec3 n, inout float rough, inout float spec){
  // five polished chrome balls
  if (id < 5.5) { gMetal = 1.; rough = .03; spec = 1.2; return vec3(.93, .93, .95); }
  // walnut base under a clear lacquer: growth rings warped by noise
  if (id < 6.5) {
    gCoat = 1.; rough = .35; spec = .5;
    float r = length(p.xy * vec2(1., 6.) + vec2(0., 3.)) * 9. + vnoise(p.xz * vec2(3., 18.)) * 3.;
    float ring = .5 + .5 * sin(r);
    return mix(vec3(.16, .08, .04), vec3(.33, .18, .09), ring * .8 + .2 * vnoise(p.xz * 40.));
  }
  // brushed steel frame
  if (id < 7.5) { gMetal = 1.; rough = .1; spec = 1.; return vec3(.62, .63, .66); }
  rough = .5; spec = .2; return vec3(.12);
}`
  });

  /* ---------------------------------------------------------------- */
  // Rolling blocks: three cubes tip over their leading edge, one step per beat.
  const ROLL = 0.62, OFF = [0, 0.16, 0.32];
  const tumbleHits = [];
  for (let k = 0; k < 16; k++) OFF.forEach((o, c) => tumbleHits.push([(k * 0.5 + (o + ROLL) * 0.5) % 8, 'thock', 0.7, c]));
  S.add({
    id: 'tumble', title: 'Tumble', cat: 'Mechanics', dur: 8, bg: 'fog', accent: '#ffd36b', poster: 3.12,
    desc: 'Three blocks tip end over end in a staggered rhythm while the camera rides alongside. Each one rises to its balance point, then drops onto the next face on the beat.',
    tech: 'Edge-pivot kinematics · tracking camera · seamless loop',
    sound: { bpm: 120, root: 45, scale: 'penta', style: 'pulse', hits: tumbleHits },
    frame(t, u, A) {
      const beat = t * 2;
      // tip: eased up to the balance point (45°), then a free fall onto the next face
      const tip = (x) => { x = clamp(x); if (x < 0.5) { const y = x * 2; return 0.5 * y * y * (3 - 2 * y); } const y = x * 2 - 1; return 0.5 + 0.5 * y * y; };
      OFF.forEach((o, c) => {
        const b = beat - o, k = Math.floor(b), s = b - k;
        A[c * 4] = k;              // steps completed
        A[c * 4 + 1] = tip(s / ROLL);
      });
      A[12] = t * 2;               // camera x (one unit per beat)
    },
    glsl: `
#define FLOOR_TINT
vec3 floorTint(vec3 p){
  vec2 g = abs(fract(p.xz + .5) - .5);
  float line = smoothstep(.012, .0, min(g.x, g.y));
  float chk = mod(floor(p.x + .5) + floor(p.z + .5), 2.);
  return vec3(1.) * (1. - .035 * chk) * (1. - .13 * line);
}
float cube(vec3 p, float c, float zc){
  vec4 a = uA[int(c)];
  float x0 = a.x - 2.2 * c;                       // left edge of the resting cube
  float phi = a.y * PI * .5;
  vec2 piv = vec2(x0 + 1., 0.);
  vec3 q = p - vec3(piv.x, 0., zc);
  q.xy = rot(phi) * q.xy;                         // undo the roll about the pivot edge
  q.xy -= vec2(-.5, .5);
  return sdRBox(q, vec3(.5), .1);
}
vec2 map(vec3 p){
  vec2 res = vec2(cube(p, 0., -.25), 1.);
  res = opU(res, vec2(cube(p, 1., .05), 2.));
  res = opU(res, vec2(cube(p, 2., .35), 3.));
  return res;
}
void camera(out vec3 ro, out vec3 ta, out float fl){
  float cx = uA[3].x - 1.6;
  ro = vec3(cx + 2.4, 2.6, 5.4);
  ta = vec3(cx - .3, .6, 0.);
  fl = 2.2;
}
vec3 albedo(float id, vec3 p, vec3 n, inout float rough, inout float spec){
  rough = .45; spec = .4;
  if (id < 1.5) return P_BUTTER;
  if (id < 2.5) return P_CORAL;
  return P_VIOLET;
}`
  });

  /* ---------------------------------------------------------------- */
  S.add({
    id: 'spiral', title: 'Spiral Run', cat: 'Mechanics', dur: 8, bg: 'lilac', accent: '#8f7bff', poster: 2.4,
    desc: 'Glossy marbles roll down an endless helical track around a clay column. Two full turns per loop, with no top and no bottom.',
    tech: 'Helical domain mapping · glossy fresnel · seamless loop',
    sound: { bpm: 120, root: 60, scale: 'major', style: 'bells', hits: [] },
    glsl: `
#define NO_FLOOR
#define KEY normalize(vec3(-.65, .55, .55))
const float R = 1.55, P = 1.35, W = .5;
vec2 map(vec3 p){
  float r = length(p.xz);
  float th = atan(p.z, p.x);
  // nearest turn of the helix at this angle
  float s = (p.y - P * th / TAU) / P;
  float n = floor(s + .5);
  float phi = th + n * TAU;                       // unwrapped angle along the track
  float yc = P * phi / TAU;
  float dy = p.y - yc;
  vec2 res = vec2(length(p.xz) - .55, 1.);        // column
  // track: a shallow gutter
  vec2 cs = vec2(r - R, dy);
  float plate = sdRect2(cs, vec2(W, .05), .04);
  float lip = min(length(cs - vec2(W - .02, .1)) - .06, length(cs - vec2(-W + .02, .1)) - .06);
  res = opU(res, vec2(min(plate, lip) * .62, 2.));
  // marbles: 6 per turn, travel two turns per loop
  float sp = TAU / 6.;
  float move = -uU * 2. * TAU;
  float j = floor((phi - move) / sp + .5);
  float pj = j * sp + move;
  vec3 c = vec3(cos(pj) * R, P * pj / TAU + .256, sin(pj) * R);
  res = opU(res, vec2(length(p - c) - .2, 3. + mod(j, 3.)));
  return res;
}
void camera(out vec3 ro, out vec3 ta, out float fl){
  float a = .55 + .1 * sin(TAU * uU);
  ro = vec3(sin(a) * 6.8, 2.6, cos(a) * 6.8);
  ta = vec3(0., 0., 0.);
  fl = 1.9;
}
vec3 albedo(float id, vec3 p, vec3 n, inout float rough, inout float spec){
  rough = .55; spec = .3;
  if (id < 1.5) return P_PLUM;
  if (id < 2.5) return P_WHITE * .92;
  rough = .06; spec = 1.3;
  if (id < 3.5) return P_CORAL;
  if (id < 4.5) return P_BUTTER;
  return P_MINT;
}`
  });

  /* ---------------------------------------------------------------- */
  const pressHits = [0, 1, 2, 3, 4, 5, 6, 7].map((k) => [k + 0.25, 'squish', 0.9, k % 4]);
  S.add({
    id: 'press', title: 'Press', cat: 'Mechanics', dur: 8, bg: 'sage', accent: '#3ef0c4', poster: 1.62,
    desc: 'A steel press comes down on a soft rubber puck. It only gives way once the plate touches it, bulges out, then springs back and wobbles, keeping its volume the whole way.',
    tech: 'Volume-preserving squash · damped spring · seamless loop',
    sound: { bpm: 120, root: 47, scale: 'minor', style: 'pulse', hits: pressHits },
    frame(t, u, A) {
      // heights above the anvil: H0 = puck at rest, HS = fully pressed, LIFT = plate clearance at the top
      const H0 = 1.1, HS = 0.5, LIFT = 1.15, ph = t % 1;
      let B;                                                    // plate underside
      if (ph < 0.25) B = H0 + LIFT * (1 - Math.pow(ph / 0.25, 3));          // falls, accelerating
      else if (ph < 0.42) { const x = (ph - 0.25) / 0.17; B = H0 - (H0 - HS) * (1 - (1 - x) * (1 - x)); } // presses, slowing
      else if (ph < 0.52) B = HS;                                           // holds
      else B = HS + (H0 + LIFT - HS) * eio((ph - 0.52) / 0.48);             // lifts away
      let H;                                                    // puck height: never taller than the gap under the plate
      if (ph < 0.52) H = Math.min(H0, B);
      else {
        const x = ph - 0.52, fade = 1 - clamp((ph - 0.84) / 0.16) ** 2 * (3 - 2 * clamp((ph - 0.84) / 0.16));
        const free = H0 - (H0 - HS) * Math.exp(-7 * x) * Math.cos(16 * x) * fade;
        H = Math.min(free, B);
      }
      A[0] = H; A[1] = B;
    },
    glsl: `
vec2 map(vec3 p){
  float h = uA[0].x * .5;                    // puck half-height
  float r = .95 * sqrt(.55 / h);             // volume stays constant
  vec2 res = vec2(sdRCyl(p - vec3(0, .08, 0), 2.1, .08, .05), 1.);                 // anvil
  res = opU(res, vec2(sdRCyl(p - vec3(0, .16 + h, 0), r, h, min(.3, h * .7)), 2.)); // puck
  float py = .16 + uA[0].y + .2;
  float plate = sdRCyl(p - vec3(0, py, 0), 1.6, .2, .06);
  plate = min(plate, sdRCyl(p - vec3(0, py + 2.4, 0), .28, 2.3, .04));
  res = opU(res, vec2(plate, 3.));
  return res;
}
void camera(out vec3 ro, out vec3 ta, out float fl){
  float a = .5 + .08 * sin(TAU * uU);
  ro = vec3(sin(a) * 6.4, 2.3, cos(a) * 6.4);
  ta = vec3(0., 1.05, 0.);
  fl = 2.2;
}
vec3 albedo(float id, vec3 p, vec3 n, inout float rough, inout float spec){
  if (id < 1.5) { rough = .55; spec = .3; return P_WHITE * .9; }
  if (id < 2.5) { rough = .45; spec = .45; return P_CORAL; }
  rough = .2; spec = 1.1; return vec3(.42, .44, .48);
}`
  });

  /* ---------------------------------------------------------------- */
  S.add({
    id: 'pins', title: 'Pin Field', cat: 'Mechanics', dur: 8, bg: 'cream', accent: '#ff6a4d', poster: 5.0,
    desc: 'A bed of nine hundred square pins pushed up by something you never see, tracing a figure eight. The tallest pins blush red.',
    tech: 'Cell-bounded ray marching · height field · seamless loop',
    sound: { bpm: 120, root: 50, scale: 'dorian', style: 'ambient', hits: [] },
    glsl: `
const float C = .2;
vec2 path(float a){ return vec2(2.4 * sin(a), 1.35 * sin(2. * a)); }
float height(vec2 c){
  float a = TAU * uU;
  vec2 b = path(a);
  float d2 = dot(c - b, c - b);
  float h = .3 + 1.05 * exp(-d2 / .55);
  vec2 b2 = path(a + PI);
  h += .45 * exp(-dot(c - b2, c - b2) / .35);
  h += .05 * sin(length(c - b) * 5. - a * 6.);
  return max(h, .05);
}
vec2 map(vec3 p){
  float tray = sdRBox(p - vec3(0, .25, 0), vec3(3.78, .25, 2.48), .06);
  tray = max(tray, -sdRBox(p - vec3(0, .55, 0), vec3(3.6, .5, 2.3), .03));
  vec2 board = vec2(tray, 9.);
  if (abs(p.x) > 3.5 || abs(p.z) > 2.2) {
    // outside the pin bed: distance to the bed's edge, using the pin heights there so the bound has a real top
    vec2 e = clamp(p.xz, -vec2(3.5, 2.2), vec2(3.5, 2.2));
    float top = min(height(e) + .8, 1.9);
    return opU(board, vec2(length(vec2(length(p.xz - e), max(p.y - top, 0.))) + .01, 1.));
  }
  vec2 id = floor(p.xz / C) + .5;
  vec2 c = id * C;
  float h = height(c);
  vec3 q = p - vec3(c.x, h * .5 + .05, c.y);
  float d = sdRBox(q, vec3(C * .42, h * .5, C * .42), .025);
  vec2 lb = C * .5 - abs(p.xz - c);
  if (gShading < .5) d = min(d, max(min(lb.x, lb.y), 0.) + .02);    // primary rays: never step past a cell wall
  else {                                                             // shading: exact pins in the 3x3 neighbourhood
    for (int i = -1; i <= 1; i++) for (int j = -1; j <= 1; j++) {
      if (i == 0 && j == 0) continue;
      vec2 cn = (id + vec2(i, j)) * C;
      float hn = height(cn);
      d = min(d, sdRBox(p - vec3(cn.x, hn * .5 + .05, cn.y), vec3(C * .42, hn * .5, C * .42), .025));
    }
    d = min(d, max(C + max(min(lb.x, lb.y), 0.), p.y - height(p.xz) - .8));   // pins further out are lower than this envelope
  }
  if (p.y > 1.9) d = gShading > .5 ? 1e3 : p.y - 1.85;   // no pin reaches 1.85; light rays above it only go up
  return opU(board, vec2(d, 1. + sat((h - .25) / 1.1)));
}
void camera(out vec3 ro, out vec3 ta, out float fl){
  float a = .2 * sin(TAU * uU);
  ro = vec3(sin(a) * 5. + .5, 5.8, 5.2);
  ta = vec3(0., .2, 0.);
  fl = 2.;
}
vec3 albedo(float id, vec3 p, vec3 n, inout float rough, inout float spec){
  rough = .5; spec = .35;
  if (id > 8.5) return P_PLUM;
  float k = id - 1.;
  return mix(P_WHITE * .9, P_CORAL, smoothstep(.15, .9, k));
}`
  });
})();
