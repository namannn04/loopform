/* ==================================================================
   studio/gl.js: the LOOPFORM film engine.

   Every film is a GLSL scene that is ray-marched on the GPU (or on
   SwiftShader in headless Chrome). All films share one "house look":
   the same studio floor that fades into an endless backdrop, the same
   key light with soft shadows, the same fill, ambient occlusion, lens,
   tone curve, anti-aliasing and grain. A film only describes its
   objects, their materials and its camera, so the whole library stays
   visually consistent.

   Every film is a seamless loop: the frame after the last frame is the
   first frame again.

   Photo-real extras (all optional, per film):
     · in albedo(), set gMetal = 1. for metal (the albedo becomes its tint) or
       gCoat = 1. for a lacquered clear coat. Both reflect a real studio: a key
       softbox, a strip light and the floor, by tracing one bounce;
     · look.focus / look.dof: depth of field (focus distance in world units,
       blur strength); look.shake: a subtle, loop-safe handheld camera;
       look.gloss: a glossy floor; look.ca: lens chromatic aberration.

   A film:
     Studio.add({
       id, title, cat, dur, accent, desc, tech, poster,
       bg: 'cream',                 // backdrop colour (a PALETTE key)
       sound: { ... },              // see audio.js
       text: { str, font, height }, // optional: 3D type, see sdText()
       frame(t, u, A) { ... },      // optional: fill the uA[] uniform array from JS
       look: { focus, dof, shake, gloss, ca },   // optional photo-real extras, see below
       glsl: `
         vec2 map(vec3 p);          // (distance, material id >= 1)
         void camera(out vec3 ro, out vec3 ta, out float fl);
         vec3 albedo(float id, vec3 p, vec3 n, inout float rough, inout float spec);
       `
     });
================================================================== */
window.Studio = (function () {
  'use strict';

  const PALETTE = {
    cream: '#efe8de', paper: '#f6f2ec', ink: '#17161c', night: '#101018',
    violet: '#8f7bff', lilac: '#cbc2ff', mint: '#3ef0c4', sage: '#b5e8d5',
    pink: '#ff8fb1', blush: '#ffd6cf', coral: '#ff6a4d', butter: '#ffd36b',
    cobalt: '#3b5bff', sky: '#bcdcff', clay: '#d98b6a', stone: '#c9c3ba', white: '#fbf9f6', black: '#1b1a20',
    dusk: '#2c2942', peach: '#ffd8c4', fog: '#dde2ea', moss: '#d3dcc6', teal: '#1f9e8f', plum: '#5b3f8c'
  };
  const lin = (hex) => {
    const n = parseInt(hex.slice(1), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => Math.pow(v / 255, 2.2));
  };
  const v3 = (a) => `vec3(${a.map((x) => x.toFixed(5)).join(',')})`;
  const PAL_GLSL = Object.entries(PALETTE).map(([k, h]) => `const vec3 P_${k.toUpperCase()} = ${v3(lin(h))};`).join('\n');

  const VERT = `#version 300 es
in vec2 aPos; void main(){ gl_Position = vec4(aPos, 0., 1.); }`;

  /* ---------- shared GLSL: maths, SDF primitives, house look ---------- */
  const LIB = `#version 300 es
precision highp float;
uniform vec2 uR;
uniform float uT, uU, uDur, uBeat;
uniform vec3 uBg;
uniform vec4 uA[64];
uniform sampler2D uTxt;
uniform vec4 uTxtBox;
uniform vec4 uLook;      // x focus (unused here), y dof, z handheld shake, w floor gloss
uniform float uMaskPass; // 1: draw a silhouette (white = the film's objects, black = floor and backdrop)
out vec4 fragColor;
float gMetal = 0., gCoat = 0.;   // set by a film's albedo(): metal / clear-coat reflections
#define PI 3.14159265359
#define TAU 6.28318530718
${PAL_GLSL}

mat2 rot(float a){ float c = cos(a), s = sin(a); return mat2(c, s, -s, c); }
float hash11(float p){ p = fract(p * .1031); p *= p + 33.33; p *= p + p; return fract(p); }
float hash12(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * .1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
vec2 hash22(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * vec3(.1031, .1030, .0973)); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.xx + p3.yz) * p3.zy); }
float vnoise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(hash12(i), hash12(i + vec2(1, 0)), f.x), mix(hash12(i + vec2(0, 1)), hash12(i + vec2(1, 1)), f.x), f.y); }

// easing (x in 0..1)
float sat(float x){ return clamp(x, 0., 1.); }
vec3 sat(vec3 x){ return clamp(x, 0., 1.); }
float eio(float x){ x = sat(x); return x < .5 ? 4. * x * x * x : 1. - pow(-2. * x + 2., 3.) / 2.; }
float eio5(float x){ x = sat(x); return x < .5 ? 16. * pow(x, 5.) : 1. - pow(-2. * x + 2., 5.) / 2.; }
float eout(float x){ x = sat(x); return 1. - pow(1. - x, 3.); }
float ein(float x){ x = sat(x); return x * x * x; }
float eback(float x){ x = sat(x) - 1.; float c1 = 1.70158, c3 = c1 + 1.; return 1. + c3 * x * x * x + c1 * x * x; }
float spring(float x, float k, float d){ x = max(x, 0.); return 1. - exp(-d * x) * cos(k * x); }
// a window that is 1 inside [a,b] with soft edges of width w
float win(float x, float a, float b, float w){ return smoothstep(a - w, a, x) * (1. - smoothstep(b, b + w, x)); }

// SDF primitives
float sdSphere(vec3 p, float r){ return length(p) - r; }
float sdBox(vec3 p, vec3 b){ vec3 q = abs(p) - b; return length(max(q, 0.)) + min(max(q.x, max(q.y, q.z)), 0.); }
float sdRBox(vec3 p, vec3 b, float r){ vec3 q = abs(p) - b + r; return length(max(q, 0.)) + min(max(q.x, max(q.y, q.z)), 0.) - r; }
float sdTorus(vec3 p, vec2 t){ vec2 q = vec2(length(p.xz) - t.x, p.y); return length(q) - t.y; }
float sdCapsule(vec3 p, vec3 a, vec3 b, float r){ vec3 pa = p - a, ba = b - a; float h = sat(dot(pa, ba) / dot(ba, ba)); return length(pa - ba * h) - r; }
float sdRCyl(vec3 p, float r, float h, float e){ vec2 d = vec2(length(p.xz) - r + e, abs(p.y) - h + e); return min(max(d.x, d.y), 0.) + length(max(d, 0.)) - e; }
float sdEllipsoid(vec3 p, vec3 r){ float k0 = length(p / r), k1 = length(p / (r * r)); return k0 * (k0 - 1.) / k1; }
float sdRect2(vec2 p, vec2 b, float r){ vec2 q = abs(p) - b + r; return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - r; }
float smin(float a, float b, float k){ float h = max(k - abs(a - b), 0.) / k; return min(a, b) - h * h * k * .25; }
float smax(float a, float b, float k){ return -smin(-a, -b, k); }
vec2 opU(vec2 a, vec2 b){ return a.x < b.x ? a : b; }
float extrude(vec3 p, float d2, float h, float r){ vec2 w = vec2(d2 + r, abs(p.z) - h + r); return min(max(w.x, w.y), 0.) + length(max(w, 0.)) - r; }

// 2D signed distance of the film's text (world units), from the SDF texture
float sdText2(vec2 q){
  vec2 uv = q / (uTxtBox.xy * 2.) + .5;
  float d = texture(uTxt, clamp(vec2(uv.x, 1. - uv.y), 0., 1.)).r * uTxtBox.z;
  vec2 e = abs(q) - uTxtBox.xy;
  return d + length(max(e, 0.));
}

// ---- film #defines (KEY, SHADOW_K, NEPS, NO_FLOOR, FLOOR_TINT) are hoisted here ----
#DEFINES#
#ifndef NEPS
#define NEPS 1.
#endif
#ifndef KEY
#define KEY normalize(vec3(-.55, .9, .55))
#endif
#ifndef SHADOW_K
#define SHADOW_K 9.
#endif
const vec3 KEY_COL = vec3(1.0, .96, .91);
const vec3 SKY_COL = vec3(.86, .9, 1.0);
// albedo that makes an upward-facing, unshadowed surface match the floor exactly
vec3 floorMatch(){ return uBg / (KEY_COL * 1.05 * max(KEY.y, 0.) + SKY_COL * .42); }
float gShading = 0.;   // 0 while the primary ray marches, 1 for normals, shadows and AO
// ---- film code goes here ----
#FILM#
// ------------------------------

vec2 world(vec3 p){
  vec2 r = map(p);
#ifndef NO_FLOOR
  if (p.y < r.x) r = vec2(p.y, 0.);
#endif
  return r;
}
vec3 calcNormal(vec3 p, float t){
  vec2 e = vec2(1., -1.) * (.0004 + .0002 * t) * NEPS;
  return normalize(e.xyy * world(p + e.xyy).x + e.yyx * world(p + e.yyx).x + e.yxy * world(p + e.yxy).x + e.xxx * world(p + e.xxx).x);
}
float gJit = 0.;
float softShadow(vec3 ro, vec3 rd){
  float res = 1., t = .02 + .012 * gJit;
  for (int i = 0; i < 64; i++) {
    float h = world(ro + rd * t).x;
    if (h < .45) res = min(res, SHADOW_K * h / t);   // far-away bounds never darken the penumbra
    t += clamp(h, .012, .22);
    if (res < .001 || t > 12.) break;
  }
  res = sat(res); return res * res * (3. - 2. * res);
}
float calcAO(vec3 p, vec3 n){
  float o = 0., s = 1.;
  for (int i = 0; i < 5; i++) { float h = .015 + .11 * float(i); o += (h - world(p + n * h).x) * s; s *= .82; }
  return sat(1. - 1.6 * o);
}
vec3 lightRig(vec3 p, vec3 n, vec3 rd, vec3 alb, float rough, float spec){
  vec3 L = KEY;
  float sh = softShadow(p + n * .004, L);
  float ao = calcAO(p, n);
  float dif = sat(dot(n, L));
  float hemi = .5 + .5 * n.y;
  vec3 h = normalize(L - rd);
  float shin = mix(160., 8., rough);
  float sp = pow(sat(dot(n, h)), shin) * (shin + 8.) / 60. * spec;
  float fre = pow(1. - sat(dot(n, -rd)), 4.);
  vec3 fill = mix(uBg * .75, SKY_COL, hemi) * .42;
  vec3 col = alb * (KEY_COL * 1.05 * dif * sh + fill * ao + uBg * .16 * sat(.4 - n.y) * ao);
  col += KEY_COL * sp * sh;
  col += mix(uBg, vec3(1.), .5) * fre * (1. - rough * .75) * spec * .35 * ao;
  return col;
}
// The floor is lit so that an unshadowed patch is exactly the backdrop colour.
vec3 floorShade(vec3 p, vec3 rd){
  vec3 n = vec3(0, 1, 0);
  float sh = softShadow(p + n * .004, KEY);
  float ao = calcAO(p, n);
  vec3 tint = mix(vec3(1.), uBg / max(dot(uBg, vec3(.333)), .001), .35);
  vec3 shade = mix(uBg * tint * .5, uBg, sh);
#ifdef FLOOR_TINT
  shade *= floorTint(p);
#endif
  return shade * mix(.55, 1., ao);
}
vec3 backdrop(vec3 rd){ return uBg * mix(1.0, .93, sat(rd.y * 1.8)); }

// what reflective things see: the backdrop, a key softbox and a tall strip light, and the floor
float softbox(vec3 rd, vec3 dir, vec2 half_, float soft){
  float k = dot(rd, dir); if (k <= 0.) return 0.;
  vec3 ax = normalize(cross(dir, vec3(0, 1, 0))), ay = cross(ax, dir);
  vec2 q = vec2(dot(rd, ax), dot(rd, ay)) / k;
  return (1. - smoothstep(half_.x, half_.x + soft, abs(q.x))) * (1. - smoothstep(half_.y, half_.y + soft, abs(q.y)));
}
vec3 studioEnv(vec3 rd){
  if (rd.y < -.015) return uBg * .8;
  vec3 c = uBg * mix(.9, 1.12, sat(rd.y * .6 + .4));
  c += KEY_COL * 2.4 * softbox(rd, KEY, vec2(.34, .22), .08);
  c += vec3(1.) * 1.5 * softbox(rd, vec3(0., 1., 0.), vec2(.55, .55), .25);                  // a big overhead diffuser
  c += vec3(1.) * 1.1 * softbox(rd, normalize(vec3(.75, .45, -.6)), vec2(.04, .45), .05);    // two thin strips for rims
  c += vec3(1.) * .7 * softbox(rd, normalize(vec3(-.8, .4, -.5)), vec2(.03, .35), .05);
  return c;
}
// one bounce: march the mirrored ray and shade what it meets simply
vec3 reflectRay(vec3 p, vec3 rd){
  float t = .02;
  for (int i = 0; i < 40; i++) {
    vec2 h = world(p + rd * t);
    if (h.x < .002 * (1. + t)) {
      vec3 q = p + rd * t;
      if (h.y < .5) return uBg * .85;   // the floor, seen in a reflection (no shadow ray: too costly for what it adds)
      vec3 n = calcNormal(q, t);
      float r2 = .5, s2 = .3, m0 = gMetal, c0 = gCoat;
      gMetal = 0.;
      vec3 a = albedo(h.y, q, n, r2, s2);
      float mm = gMetal; gMetal = m0; gCoat = c0;
      float dif = sat(dot(n, KEY));
      vec3 lit = a * (KEY_COL * dif + mix(uBg * .75, SKY_COL, .5 + .5 * n.y) * .45);
      return mix(lit, a * studioEnv(reflect(rd, n)), mm);
    }
    t += h.x * 1.1;
    if (t > 7.) break;
  }
  return studioEnv(rd);
}
vec3 shoulder(vec3 x){ vec3 k = vec3(.82); return mix(x, k + .18 * (1. - exp(-(x - k) / .18)), step(k, x)); }

void main(){
  vec2 uv = (2. * gl_FragCoord.xy - uR) / uR.y;
  gJit = hash12(gl_FragCoord.xy);
  vec3 ro, ta; float fl;
  camera(ro, ta, fl);
  if (uLook.z > 0.) {
    // a held camera: a few slow, periodic wobbles, so the loop still closes
    float w = TAU * uU;
    ro += vec3(sin(w * 3. + 1.3) + .5 * sin(w * 7. + .2), sin(w * 4. + .4) + .4 * sin(w * 9.), .6 * sin(w * 2. + 2.)) * uLook.z;
    ta += vec3(sin(w * 5. + .9), .7 * sin(w * 3. + 2.2), 0.) * uLook.z * .5;
  }
  vec3 fw = normalize(ta - ro), rt = normalize(cross(fw, vec3(0, 1, 0))), up = cross(rt, fw);
  vec3 rd = normalize(uv.x * rt + uv.y * up + fl * fw);

  float t = .01, id = -1.;
  for (int i = 0; i < 180; i++) {
    vec2 h = world(ro + rd * t);
    if (abs(h.x) < .0003 * t) { id = h.y; break; }
    t += h.x * .92;
    if (t > 60.) break;
  }
  gShading = 1.;
  if (uMaskPass > .5) { fragColor = vec4(vec3(id > .5 ? 1. : 0.), 1.); return; }
  vec3 bgc = backdrop(rd);
  vec3 col = bgc;
  if (id > -.5) {
    vec3 p = ro + rd * t;
    if (id < .5) {
      col = floorShade(p, rd);
      if (uLook.w > 0.) {
        float fr = .25 + .75 * pow(1. - abs(rd.y), 5.);
        col = mix(col, reflectRay(p + vec3(0, .003, 0), reflect(rd, vec3(0, 1, 0))), uLook.w * fr);
      }
    } else {
      vec3 n = calcNormal(p, t);
      float rough = .55, spec = .35;
      gMetal = 0.; gCoat = 0.;
      vec3 alb = albedo(id, p, n, rough, spec);
      float metal = gMetal, coat = gCoat;
      col = lightRig(p, n, rd, alb, rough, spec);
      if (metal > 0. || coat > 0.) {
        vec3 jit = vec3(hash12(gl_FragCoord.xy + 1.3), hash12(gl_FragCoord.xy + 7.1), hash12(gl_FragCoord.xy + 3.7)) - .5;
        vec3 R = normalize(reflect(rd, n) + jit * rough * .12);
        vec3 rc = reflectRay(p + n * .004, R);
        float fre = pow(1. - sat(dot(n, -rd)), 5.);
        vec3 F = alb + (1. - alb) * fre;
        col = mix(col, rc * F * mix(.55, 1., calcAO(p, n)), metal);
        col += rc * (.04 + .96 * fre) * coat * .9;
      }
    }
    float fog = 1. - exp(-.0016 * t * t);
    col = mix(col, bgc, sat(fog));
  }
  col = shoulder(col);
  col = pow(sat(col), vec3(1. / 2.2));
  vec2 q = gl_FragCoord.xy / uR;
  col *= mix(.9, 1., pow(16. * q.x * q.y * (1. - q.x) * (1. - q.y), .2));
  fragColor = vec4(col, id > -.5 ? sat(t / 20.) : 1.);
}`;

  /* ---------- post pass: FXAA + fine grain + dither ---------- */
  const POST = `#version 300 es
precision highp float;
uniform sampler2D uImg; uniform vec2 uR; uniform float uSeed;
uniform vec3 uDof;       // x focus depth (0..1 = 0..20 units), y blur in px per unit of depth, z chromatic aberration
out vec4 fragColor;
float hash12(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * .1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
vec3 tx(vec2 c){ return texture(uImg, c / uR).rgb; }
void main(){
  vec2 c = gl_FragCoord.xy;
  vec3 nw = tx(c + vec2(-1, -1)), ne = tx(c + vec2(1, -1)), sw = tx(c + vec2(-1, 1)), se = tx(c + vec2(1, 1)), m = tx(c);
  vec3 L = vec3(.299, .587, .114);
  float lnw = dot(nw, L), lne = dot(ne, L), lsw = dot(sw, L), lse = dot(se, L), lm = dot(m, L);
  float lmin = min(lm, min(min(lnw, lne), min(lsw, lse))), lmax = max(lm, max(max(lnw, lne), max(lsw, lse)));
  vec2 dir = vec2(-((lnw + lne) - (lsw + lse)), (lnw + lsw) - (lne + lse));
  float red = max((lnw + lne + lsw + lse) * (.25 / 8.), 1. / 128.);
  float rcp = 1. / (min(abs(dir.x), abs(dir.y)) + red);
  dir = clamp(dir * rcp, -8., 8.);
  vec3 a = .5 * (tx(c + dir * (1. / 3. - .5)) + tx(c + dir * (2. / 3. - .5)));
  vec3 b = a * .5 + .25 * (tx(c - dir * .5) + tx(c + dir * .5));
  float lb = dot(b, L);
  vec3 col = (lb < lmin || lb > lmax) ? a : b;
  // depth of field: a golden-angle gather, sized by distance from the focus plane
  if (uDof.y > 0.) {
    float d0 = texture(uImg, c / uR).a;
    float coc = min(abs(d0 - uDof.x) * 20. * uDof.y, 14.) * uR.y / 1080.;
    if (coc > .6) {
      vec3 acc = vec3(0.); float wsum = 0.;
      for (int i = 0; i < 28; i++) {
        float fi = float(i), r = sqrt((fi + .5) / 28.) * coc, an = fi * 2.39996;
        vec4 s = texture(uImg, (c + vec2(cos(an), sin(an)) * r) / uR);
        float sc = min(abs(s.a - uDof.x) * 20. * uDof.y, 14.) * uR.y / 1080.;
        float wt = s.a < d0 ? clamp(sc / max(r, 1.), 0., 1.) : 1.;     // sharp things in front do not smear backwards
        acc += s.rgb * wt; wsum += wt;
      }
      col = acc / max(wsum, 1e-3);
    }
  }
  if (uDof.z > 0.) {
    vec2 dv = (c - .5 * uR) / uR.y;
    vec2 o = dv * dot(dv, dv) * uDof.z * uR.y * .01;
    col.r = mix(col.r, tx(c + o).r, .7); col.b = mix(col.b, tx(c - o).b, .7);
  }
  float g = hash12(c + uSeed * 17.31) + hash12(c * 1.7 + uSeed * 3.1) - 1.;
  col += g * .012;
  fragColor = vec4(col, 1.);
}`;

  /* ---------- text → signed distance field (Felzenszwalb EDT) ---------- */
  function edt1d(f, n, d, v, z) {
    let k = 0; v[0] = 0; z[0] = -1e20; z[1] = 1e20;
    for (let q = 1; q < n; q++) {
      let s = ((f[q] + q * q) - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]);
      while (s <= z[k]) { k--; s = ((f[q] + q * q) - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]); }
      k++; v[k] = q; z[k] = s; z[k + 1] = 1e20;
    }
    k = 0;
    for (let q = 0; q < n; q++) { while (z[k + 1] < q) k++; d[q] = (q - v[k]) * (q - v[k]) + f[v[k]]; }
  }
  function edt(grid, w, h) {
    const n = Math.max(w, h), f = new Float64Array(n), d = new Float64Array(n), v = new Int32Array(n), z = new Float64Array(n + 1);
    for (let x = 0; x < w; x++) { for (let y = 0; y < h; y++) f[y] = grid[y * w + x]; edt1d(f, h, d, v, z); for (let y = 0; y < h; y++) grid[y * w + x] = d[y]; }
    for (let y = 0; y < h; y++) { for (let x = 0; x < w; x++) f[x] = grid[y * w + x]; edt1d(f, w, d, v, z); for (let x = 0; x < w; x++) grid[y * w + x] = Math.sqrt(d[x]); }
  }
  /** Rasterise `str` and return {data, w, h, halfW, halfH, unit}: a signed distance field in world units. */
  function textSDF(str, font, worldHeight, tracking = 0) {
    const cap = 300, pad = 90;
    const c = document.createElement('canvas'), x = c.getContext('2d');
    x.font = `${font.replace('{px}', cap + 'px')}`;
    const chars = [...str];
    const widths = chars.map((ch) => x.measureText(ch).width);
    const tw = widths.reduce((a, b) => a + b, 0) + tracking * cap * (chars.length - 1);
    const W = Math.ceil(tw + pad * 2), H = Math.ceil(cap * 1.0 + pad * 2);
    c.width = W; c.height = H;
    x.font = `${font.replace('{px}', cap + 'px')}`;
    x.fillStyle = '#fff'; x.textBaseline = 'alphabetic';
    let cx = pad;
    chars.forEach((ch, i) => { x.fillText(ch, cx, pad + cap * 0.86); cx += widths[i] + tracking * cap; });
    const img = x.getImageData(0, 0, W, H).data;
    const inside = new Float64Array(W * H), outside = new Float64Array(W * H);
    for (let i = 0; i < W * H; i++) { const a = img[i * 4 + 3] / 255; const isIn = a > 0.5; outside[i] = isIn ? 0 : 1e20; inside[i] = isIn ? 1e20 : 0; }
    edt(outside, W, H); edt(inside, W, H);
    const unit = worldHeight / cap;              // world units per pixel
    const data = new Float32Array(W * H);
    for (let i = 0; i < W * H; i++) data[i] = (outside[i] - inside[i]) ;
    return { data, w: W, h: H, halfW: (W / 2) * unit, halfH: (H / 2) * unit, unit };
  }

  /* ---------- the renderer ---------- */
  const films = [];
  function add(f) { films.push(Object.assign({ dur: 8, bg: 'cream', accent: '#8f7bff', poster: null, cat: 'Sculpture' }, f)); }

  class Renderer {
    constructor(canvas) {
      this.cv = canvas;
      const gl = (this.gl = canvas.getContext('webgl2', { preserveDrawingBuffer: true, antialias: false, alpha: false }));
      if (!gl) throw new Error('WebGL2 unavailable');
      this.buf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, this.buf);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      this.post = this.program(POST);
      this.progs = new Map();
      this.txtTex = gl.createTexture();
      this.blank = new Float32Array([1]);
      this.resize(canvas.width, canvas.height);
    }
    shader(type, src) {
      const gl = this.gl, s = gl.createShader(type);
      gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
        const log = gl.getShaderInfoLog(s);
        const lines = src.split('\n');
        const m = /0:(\d+)/.exec(log || '');
        const at = m ? +m[1] : 0;
        throw new Error(log + '\n' + lines.slice(Math.max(0, at - 4), at + 2).map((l, i) => (at - 3 + i) + ': ' + l).join('\n'));
      }
      return s;
    }
    program(frag) {
      const gl = this.gl, p = gl.createProgram();
      gl.attachShader(p, this.shader(gl.VERTEX_SHADER, VERT));
      gl.attachShader(p, this.shader(gl.FRAGMENT_SHADER, frag));
      gl.bindAttribLocation(p, 0, 'aPos');
      gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
      const u = {};
      const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
      for (let i = 0; i < n; i++) { const info = gl.getActiveUniform(p, i); u[info.name.replace('[0]', '')] = gl.getUniformLocation(p, info.name); }
      return { p, u };
    }
    resize(w, h) {
      const gl = this.gl;
      this.cv.width = w; this.cv.height = h; this.w = w; this.h = h;
      if (this.fbTex) { gl.deleteTexture(this.fbTex); gl.deleteFramebuffer(this.fb); }
      this.fbTex = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, this.fbTex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      this.fb = gl.createFramebuffer();
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.fb);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.fbTex, 0);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    }
    use(film) {
      if (this.film === film) return;
      const gl = this.gl;
      this.film = film;
      if (!this.progs.has(film.id)) {
        const lines = film.glsl.split('\n');
        const defs = lines.filter((l) => /^\s*#define/.test(l)).join('\n');
        const body = lines.filter((l) => !/^\s*#define/.test(l)).join('\n');
        this.progs.set(film.id, this.program(LIB.replace('#DEFINES#', defs).replace('#FILM#', body)));
      }
      this.prog = this.progs.get(film.id);
      // text texture
      gl.bindTexture(gl.TEXTURE_2D, this.txtTex);
      gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
      if (film.text) {
        if (!film._sdf) film._sdf = textSDF(film.text.str, film.text.font, film.text.height, film.text.tracking || 0);
        const s = film._sdf;
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.R16F, s.w, s.h, 0, gl.RED, gl.FLOAT, s.data);
      } else {
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.R16F, 1, 1, 0, gl.RED, gl.FLOAT, this.blank);
      }
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      this.A = new Float32Array(64 * 4);
    }
    render(film, t) {
      const gl = this.gl;
      this.use(film);
      t = ((t % film.dur) + film.dur) % film.dur;
      const u = t / film.dur;
      const { p, u: U } = this.prog;
      this.A.fill(0);
      if (film.frame) film.frame(t, u, this.A);
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.fb);
      gl.viewport(0, 0, this.w, this.h);
      gl.useProgram(p);
      gl.bindBuffer(gl.ARRAY_BUFFER, this.buf);
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, this.txtTex);
      if (U.uTxt) gl.uniform1i(U.uTxt, 0);
      if (U.uR) gl.uniform2f(U.uR, this.w, this.h);
      if (U.uT) gl.uniform1f(U.uT, t);
      if (U.uU) gl.uniform1f(U.uU, u);
      if (U.uDur) gl.uniform1f(U.uDur, film.dur);
      if (U.uBeat) gl.uniform1f(U.uBeat, t * ((film.sound && film.sound.bpm) || 120) / 60);
      if (U.uBg) gl.uniform3fv(U.uBg, lin(PALETTE[film.bg] || film.bg));
      if (U.uA) gl.uniform4fv(U.uA, this.A);
      if (U.uTxtBox) { const s = film._sdf; gl.uniform4f(U.uTxtBox, s ? s.halfW : 1, s ? s.halfH : 1, s ? s.unit : 1, 0); }
      const lk = film.look || {};
      if (U.uLook) gl.uniform4f(U.uLook, lk.focus || 0, lk.dof || 0, lk.shake || 0, lk.gloss || 0);
      if (U.uMaskPass) gl.uniform1f(U.uMaskPass, this.maskPass ? 1 : 0);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      // post
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.useProgram(this.post.p);
      gl.bindTexture(gl.TEXTURE_2D, this.fbTex);
      gl.uniform1i(this.post.u.uImg, 0);
      gl.uniform2f(this.post.u.uR, this.w, this.h);
      gl.uniform1f(this.post.u.uSeed, Math.round(t * 60) % 997);
      if (this.post.u.uDof) gl.uniform3f(this.post.u.uDof, Math.min(1, (lk.focus || 0) / 20), lk.dof || 0, lk.ca || 0);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
  }

  return { PALETTE, films, add, byId: (id) => films.find((f) => f.id === id), Renderer, textSDF };
})();
