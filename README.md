# Loopform: 3D motion loops and story spots

A portfolio site for **28 original motion films**: 3 high-energy **Edits** cut on the beat (a creator-style reel, a website showcase, an analytics dashboard), 10 **Stories**: short films in several acts with scene transitions, from hand-made paper stop motion to code art, and 15 seamless 3D loops in four disciplines (Sculpture, Mechanics, Product, Brand).

The 3D loops share one **house look**: a studio floor that melts into an endless backdrop, a key light with soft shadows, ambient occlusion, the same lens, tone curve and grain. Four of them (Cradle, Gyro, Keystroke, Pods) are **photo-real**: chrome, brass, aluminium and lacquer that reflect a traced studio, with depth of field and a handheld camera. Every loop is **seamless**, so the last frame flows straight into the first, and its soundtrack loops with it.

The site plays ordinary **MP4 video files** (`media/`). Each loop is written as a ray-marched GLSL scene in `studio/films/`, each story as a Canvas 2D scene in `studio/stories/`, and both are rendered to video with a score composed and synthesised for them. Nothing is stock, and anything can be re-rendered.

## Run it locally

```bash
python3 -m http.server 8080   # then open http://localhost:8080
```

To deploy, push to GitHub and turn on **Settings → Pages → Deploy from branch → main / root**. `.nojekyll` is included.

## Make it yours

Edit **`js/config.js`**: studio name, status line, contact (an email or a website), location, socials, which films are in the hero reel, and which are in the Showcase playlist. Then update the `<title>` and OG tags in `index.html`.

The studio name is also sculpted inside the **Relief** film. If you change `brand`, re-render it with `node studio/render.mjs emboss`.

## The films

| id | title | discipline |
|---|---|---|
| twist | Twist | Sculpture |
| gyro | Gyro | Sculpture |
| bloom | Bloom | Sculpture |
| cubes | Sixty-Four | Sculpture |
| weave | Loom | Sculpture |
| cradle | Cradle | Mechanics |
| tumble | Tumble | Mechanics |
| spiral | Spiral Run | Mechanics |
| press | Press | Mechanics |
| pins | Pin Field | Mechanics |
| keys | Keystroke | Product |
| pods | Pods | Product |
| conveyor | Wrapped | Product |
| mark | Mark | Brand |
| emboss | Relief | Brand |
| viral | Viral | Edits: a creator's day cut on the beat inside a 9:16 video, then the post blows up (also 9:16) |
| launch | Launch | Edits: a website showcase: scroll, exploded 3D layers, dark mode, desktop → phone |
| spike | Spike | Edits: the camera rides a revenue line, whips out to a live dashboard, and +312% slams in |
| hello | Hello | Stories: a dandelion of 1,100 hellos in 106 languages that blows into "hello, world" (code art, also 9:16) |
| ascii | ASCII | Stories: a gyroscope ray-marched into a terminal in characters, then pixels (code art, also 9:16) |
| reveal | Reveal | Stories: particles swirl into the chrome Cradle, a scan passes and the render comes through (also 9:16) |
| frame | Frame | Stories: one unbroken zoom through pictures inside pictures, ending in an instant print |
| liftoff | Liftoff | Stories: a stack of coins becomes a rocket and flies to its goal |
| orbit | Orbit | Stories: dot → record → Saturn → waveform → play → pause → dot |
| drizzle | Drizzle | Stories: rain → ripples → the sun → a rainbow → rain again |
| postmark | Postmark | Stories: paper stop motion: an envelope, an invitation, a paper plane, a postmark |
| almanac | Almanac | Stories: a tree through four seasons in a round window on paper |
| hush | Hush | Stories: counting sheep on a tiny planet until the moon closes its eye |

## What's on the page

The page has no fixed background colour. Every film was rendered on a flat studio backdrop, and
the page paints itself in that backdrop colour (its *room*) whenever the film is on screen. The
film's frame then fades into the page, so the objects look like they sit on the page itself.

- **Hero**: the showreel (`media/reel.mp4`) with clickable chapters. The page changes colour with every cut.
- **Featured**: one full-screen room per film in the Showcase playlist (`js/config.js`). Scrolling moves from room to room.
- **Library**: every film as a tile in its own colour, in a bento layout, with discipline filters. Previews play on hover (desktop) or when a tile is centred on screen (phones).
- **Services**: the four disciplines as big rows on a dark room. Each one jumps to the filtered library.
- **Contact**: painted in the Relief film's colour, so the wordmark rises out of the page.
- **Player**: opens in the film's own colour and plays the full 1080p60 film with sound. It has its own controls (scrubbing, frame stepping, speed, auto-next, mute, fullscreen, MP4 download), keyboard shortcuts and shareable links (`#film/cradle`).
- Fully responsive (phone → desktop) with a mobile menu. Respects `prefers-reduced-motion`.

## Media files

| path | what | format |
|---|---|---|
| `media/clips/<id>.mp4` | full film | 1920×1080 · 60 fps · H.264 + AAC |
| `media/previews/<id>.mp4` | tile preview (and Featured on phones) | 960×540 · 30 fps · silent |
| `media/reels/<id>.mp4` | films marked `reel`: a vertical cut with sound, for Instagram and Shorts | 1080×1920 · 30 fps · H.264 + AAC |
| `media/plates/<id>.mp4` | stories only: the film without its captions, for the hero reel, Featured and tile previews | 1920×1080 · 60 fps · silent |
| `media/posters/<id>.jpg` | still | 1280×720 |
| `media/reel.mp4` | hero showreel | 1600×900 · 60 fps · silent |
| `js/catalog.js` | titles, descriptions, durations, room colours | generated |

## Re-render the videos (the studio)

Needs **Node 18+**, **Google Chrome** and **ffmpeg** (with libx264).

```bash
node studio/render.mjs                  # all films + reel + catalog
node studio/render.mjs cradle bloom     # only some films (reel and catalog are rebuilt too)
node studio/render.mjs --reel           # only the showreel and catalog
node studio/render.mjs --posters        # re-cut every poster from the masters (+ reel, catalog)
WORKERS=4 FFMPEG=/path/to/ffmpeg CHROME=/path/to/chrome node studio/render.mjs
```

The script starts a few headless Chrome workers that ray-march every frame of `studio/render.html` at 1920×1080 with WebGL2. Without a usable GPU, Chrome falls back to its SwiftShader software renderer, which takes about 1 s a frame per worker. It renders each film's score offline with Web Audio and pipes both into ffmpeg. The showreel is then cut from the finished masters.

To scrub a film by hand, serve the folder and open `studio/render.html?film=cradle`.

Stories are drawn with Canvas 2D (`studio/story.js`), so they render in under a minute each. Every story is rendered twice: the master with its captions, and a clean plate without them (`media/plates/`). The site uses the plate wherever it sets its own type over the film. Story rules: the edges of the frame stay the film's paper colour, the action stays near the middle, and every story starts and ends on bare paper. To add one, write a `Story.add({ id, title, dur, bg, ..., draw(g, t) })` file in `studio/stories/`, add its `<script>` tag to `studio/render.html`, and mark captions with `rise(..., { cap: true })`. Optional per story: `stop: { fps, jitter }` for stop motion (poses held and nudged by hand), `paper: 0.5` for paper fibres, `blur: { n, shutter }` for motion blur, `reel: true` for a 9:16 cut, and `FONTS.hand()` for handwritten notes.

Edits are stories too (`cat: 'Edits'`), with tools for cutting on the beat: `post(g, t)` runs on the finished frame, where `Story.fx.rgb()` splits the colour channels and `Story.fx.slices()` tears the picture into bands; `Story.pulse(t, period)` gives a punch on every beat and `Story.shake(t, amp)` a camera shake. The `hype` sound style is a half-time trap groove with an 808, and the foley adds `riser`, `impact`, `glitch`, `notif`, `click` and `tapestop`.

The particle film (`studio/stories/10-portrait.js`, shown as Reveal) takes its subject from `studio/assets/portrait.js`: an embedded image, an optional exact silhouette (the 3D renderer draws one with `R.mask(id, t)`), a name and a layout. Put your own photo there, on a plain background, and it becomes a portrait.

### Add a new film

Add a `Studio.add({...})` block to a file in `studio/films/`. If it's a new file, add a `<script>` tag for it in `studio/render.html`. Then run `node studio/render.mjs <id>`.

```js
Studio.add({
  id: 'my-film', title: 'My Film', cat: 'Sculpture', dur: 8, bg: 'cream', accent: '#8f7bff', poster: 3,
  desc: 'Shown in the player.', tech: 'Shown under "Behind it".',
  sound: { bpm: 120, root: 50, scale: 'major', style: 'marimba', hits: [[2.0, 'thock', 0.8, 0]] },
  frame(t, u, A) { A[0] = Math.sin(u * Math.PI * 2); },   // optional: values for uA[] in the shader
  glsl: `
    vec2 map(vec3 p){ return vec2(length(p - vec3(0, 1, 0)) - 1., 1.); }   // (distance, material id >= 1)
    void camera(out vec3 ro, out vec3 ta, out float fl){ ro = vec3(0, 2, 6); ta = vec3(0, 1, 0); fl = 2.; }
    vec3 albedo(float id, vec3 p, vec3 n, inout float rough, inout float spec){ return P_CORAL; }
  `
});
```

- `uU` runs from 0 to 1 across the film. Make every motion periodic in `uU`, so the loop has no seam.
- For a photo-real look, set `gMetal = 1.` (metal, tinted by the albedo) or `gCoat = 1.` (clear lacquer) inside `albedo()`. They reflect a traced studio: a key softbox, an overhead diffuser, two strip lights and the floor. Add `look: { focus, dof, shake, gloss, ca }` to the film for depth of field, a subtle handheld camera, a glossy floor and lens fringing. Cradle and Gyro use all of it.
- Backdrop colours and `P_*` colour constants come from `Studio.PALETTE` in `studio/gl.js`.
- Sound styles: `marimba`, `bells`, `lofi`, `pulse`, `ambient`. Foley hits: `clack`, `thock`, `squish`, `key`, `pop`, `tick`, `boom`.
