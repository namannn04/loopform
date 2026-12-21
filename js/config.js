/* ------------------------------------------------------------------
   Site configuration: edit this file to make the site yours.

   NOTE: `brand` is also sculpted *inside* the "Relief" film. After
   changing it, re-render that film:  node studio/render.mjs emboss
------------------------------------------------------------------- */
window.SITE = {
  brand: 'LOOPFORM',                 // studio / your name (keep it short, ~4–10 chars)
  tagline: 'Motion studio',
  handle: '@loopform.studio',
  status: 'Booking projects for 2026',
  email: 'hello@yourdomain.com',
  location: 'Remote · Worldwide',
  socials: [
    { label: 'GitHub',    url: 'https://github.com/' },
    { label: 'Instagram', url: 'https://instagram.com/' },
    { label: 'X',         url: 'https://x.com/' },
    { label: 'LinkedIn',  url: 'https://linkedin.com/' }
  ],
  // The hero showreel is cut from these films, in order (re-render after changing).
  reel: ['twist', 'cradle', 'bloom', 'keys', 'cubes', 'spiral', 'pods', 'tumble', 'weave', 'mark', 'pins', 'conveyor', 'gyro', 'emboss'],
  // The "Showcase" playlist (no re-render needed).
  showcase: ['cradle', 'bloom', 'keys', 'cubes', 'conveyor']
};
