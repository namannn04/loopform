/* Brand: identity pieces. The emboss film spells SITE.brand, so re-render after renaming. */
(function () {
  const S = Studio;
  const clamp = (x) => Math.min(1, Math.max(0, x));
  const brand = ((window.SITE && SITE.brand) || 'LOOPFORM').toUpperCase();

  /* ---------------------------------------------------------------- */
  S.add({
    id: 'mark', title: 'Mark', cat: 'Brand', dur: 8, bg: 'violet', accent: '#ffd36b', poster: 4.2,
    desc: 'A logo built from three solids: a ring rolls in, a block drops and a ball lands on top. It holds, then each piece pops away in turn.',
    tech: 'Rolling contact · gravity drops · squash on impact · seamless loop',
    sound: { bpm: 120, root: 50, scale: 'major', style: 'marimba', hits: [[1.62, 'tick', 0.6, 0], [1.894, 'thock', 0.9, 0], [2.85, 'thock', 0.75, 2], [5.5, 'pop', 0.8, 2], [5.75, 'pop', 0.8, 1], [6.0, 'pop', 0.8, 0]] },
    frame(t, u, A) {
      const G = 30, RO = 0.96;                                   // gravity, ring's outer radius
      // ring rolls in and slows to a stop; the roll angle always equals distance / radius
      // it starts well outside the frame (shadow included) so the empty end of the loop meets an empty start
      const X0 = -15, r = clamp(t / 1.6);
      const ringX = X0 + (-1.35 - X0) * (1 - Math.pow(1 - r, 3));
      A[0] = ringX; A[1] = (ringX - X0) / RO;
      // a drop from high above the frame (its shadow is off screen too), then a damped squash on landing
      const drop = (t0, h0) => {
        const x = t - t0, tf = Math.sqrt((2 * h0) / G);
        if (x < 0) return { y: h0, land: Infinity };
        if (x < tf) return { y: h0 - 0.5 * G * x * x, land: Infinity };
        return { y: 0, land: x - tf };
      };
      const wob = (tau, a) => (tau === Infinity || tau < 0 ? 0 : a * Math.exp(-9 * tau) * Math.sin(22 * tau));
      const b = drop(1.0, 12);
      const blockTop = 1.16;
      const s = drop(2.0, 12 - blockTop);
      A[2] = b.y; A[3] = wob(b.land, 0.6) + wob(s.land, 0.18);  // the ball's landing shakes the block too
      A[4] = s.y; A[5] = wob(s.land, 0.6);
      // exit: each piece swells slightly, then shrinks to nothing about its contact point
      const pop = (t0) => { const x = clamp((t - t0) / 0.4); return (1 + 0.15 * Math.sin(Math.PI * x)) * (1 - x * x * x); };
      A[8] = pop(6.0); A[9] = pop(5.75); A[10] = pop(5.5);      // ring, block, ball
    },
    glsl: `
vec2 map(vec3 p){
  float sR = max(uA[2].x, .001), sB = max(uA[2].y, .001), sS = max(uA[2].z, .001);
  // ring, scaled about its contact point with the floor
  vec3 rq = (p - vec3(uA[0].x, 0., 0.)) / sR - vec3(0., .96, 0.);
  rq.xy *= rot(-uA[0].y);
  float ring = sdTorus(rq.xzy, vec2(.72, .24)) * sR;
  // block, scaled about the centre of its base; squash keeps its base on the floor
  float sq = uA[0].w;
  vec3 bs = vec3(.58 * (1. + .18 * sq), .58 * (1. - .25 * sq), .58 * (1. + .18 * sq));
  vec3 bq = (p - vec3(.45, uA[0].z, 0.)) / sB - vec3(0., bs.y, 0.);
  float block = sdRBox(bq, bs, .14) * sB;
  // ball rests on the block's top face
  float ss = uA[1].y;
  float top = 2. * bs.y * sB + uA[0].z;
  vec3 sq3 = (p - vec3(.45, top + uA[1].x, 0.)) / sS - vec3(0., .44 * (1. - .2 * ss), 0.);
  float ball = sdEllipsoid(sq3, vec3(.44 * (1. + .12 * ss), .44 * (1. - .2 * ss), .44 * (1. + .12 * ss))) * sS;
  vec2 res = vec2(ring, 1.);
  res = opU(res, vec2(block, 2.));
  res = opU(res, vec2(ball, 3.));
  return res;
}
void camera(out vec3 ro, out vec3 ta, out float fl){
  float a = .22 + .1 * sin(TAU * uU);
  ro = vec3(sin(a) * 6.8, 2.4, cos(a) * 6.8);
  ta = vec3(-.3, 1.0, 0.);
  fl = 2.2;
}
vec3 albedo(float id, vec3 p, vec3 n, inout float rough, inout float spec){
  rough = .4; spec = .5;
  if (id < 1.5) return P_BUTTER;
  if (id < 2.5) return P_WHITE * .94;
  if (id < 3.5) return P_CORAL;
  return floorMatch();
}`
  });

  /* ---------------------------------------------------------------- */
  S.add({
    id: 'emboss', title: 'Relief', cat: 'Brand', dur: 8, bg: 'butter', accent: '#ffd36b', poster: 3.4,
    text: { str: brand, font: '800 {px} Unbounded', height: 1.5, tracking: 0.02 },
    desc: 'The wordmark rises out of a soft clay floor in a wave, catches a low raking light, then sinks back until the floor is smooth again.',
    tech: 'Text distance field · extruded relief · raking light · seamless loop',
    sound: { bpm: 120, root: 52, scale: 'major', style: 'ambient', hits: [[0.55, 'thock', 0.6, 0], [4.9, 'tick', 0.4, 1]] },
    glsl: `
#define KEY normalize(vec3(-.75, .42, .5))
#define SHADOW_K 14.
#define NEPS 6.
float rise(float x){
  float k = sat((x + uTxtBox.x) / (2. * uTxtBox.x));
  float up = eback((uU - .04 - k * .22) / .16);
  float dn = eio((uU - .58 - k * .2) / .16);
  return .42 * up * (1. - dn) - .06;
}
vec2 map(vec3 p){
  vec2 q = vec2(p.x, -p.z);
  float d2 = sdText2(q);
  if (d2 > .6) return vec2(1e3, 1.);
  float h = rise(p.x);
  float rel = max(d2 + .03, p.y - h + .03) - .03;
  rel = max(rel, -p.y - .1);
  float d = smin(rel * .9, p.y, .07);
  return vec2(d, 1.);
}
void camera(out vec3 ro, out vec3 ta, out float fl){
  float a = .07 * sin(TAU * uU);
  float D = uTxtBox.x * 1.68;
  ta = vec3(0., .05, -.1);
  ro = ta + D * normalize(vec3(a, .58, .82));
  fl = 2.2;
}
vec3 albedo(float id, vec3 p, vec3 n, inout float rough, inout float spec){
  rough = .55; spec = .3;
  return floorMatch();
}`
  });
})();
