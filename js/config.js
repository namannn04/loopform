/* ------------------------------------------------------------------
   Site configuration: edit this file to make the site yours.

   NOTE: `brand` is also sculpted *inside* the "Relief" film. After
   changing it, re-render that film:  node studio/render.mjs emboss
------------------------------------------------------------------- */
window.SITE = {
  brand: 'LOOPFORM',                 // studio / your name (keep it short, ~4–10 chars)
  tagline: 'Motion studio',
  handle: '@namannn04',
  status: 'Booking projects for 2026',
  contact: 'namandadhich.in',        // an email (opens mail) or a website (opens the site)
  location: 'Remote · Worldwide',
  socials: [
    { label: 'GitHub',    url: 'https://github.com/namannn04' },
    { label: 'Instagram', url: 'https://instagram.com/namannn04' },
    { label: 'X',         url: 'https://x.com/namannn04' },
    { label: 'LinkedIn',  url: 'https://linkedin.com/in/namannn04' }
  ],
  // The hero showreel is cut from these films, in order (re-render after changing).
  reel: ['viral', 'launch', 'spike', 'frame', 'cradle', 'hello', 'gyro', 'reveal', 'liftoff', 'keys', 'ascii', 'orbit', 'pods', 'drizzle', 'twist', 'postmark', 'bloom', 'almanac', 'cubes', 'hush', 'spiral', 'mark', 'conveyor', 'emboss'],
  // The "Showcase" playlist (no re-render needed).
  showcase: ['viral', 'launch', 'spike', 'hello', 'cradle', 'frame', 'reveal', 'gyro', 'ascii', 'liftoff']
};
