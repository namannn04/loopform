/* ==================================================================
   site.js: everything on the page is a real video file from media/.
   (The videos themselves are rendered by studio/render.mjs.)
================================================================== */
(function () {
  'use strict';
  const SITE = window.SITE || {};
  const CAT = window.CATALOG;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => Array.from(el.querySelectorAll(s));
  if (!CAT || !CAT.clips || !CAT.clips.length) {
    document.body.insertAdjacentHTML('afterbegin', '<p style="position:fixed;z-index:999;inset:auto 16px 16px;padding:14px;border-radius:12px;background:#ff5f5f;color:#fff;font:600 14px sans-serif">No videos found. Run <code>node studio/render.mjs</code> to render them.</p>');
    return;
  }
  const CLIPS = CAT.clips;
  const byId = (id) => CLIPS.find((c) => c.id === id);
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const canHover = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const pad = (n) => String(n).padStart(2, '0');
  const fmt = (s) => `${Math.floor(s / 60)}:${pad(Math.floor(s % 60))}`;
  const fmtD = (s) => `${fmt(s)}.${Math.floor((s % 1) * 10)}`;
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const playSafe = (v) => { const p = v.play(); if (p && p.catch) p.catch(() => {}); return p; };
  const ICON_PLAY = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>';
  const ARROW = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';

  /* ---------------------------------------------------------- site config */
  const brand = (SITE.brand || 'LOOPFORM').toUpperCase();
  const brandTitle = brand.charAt(0) + brand.slice(1).toLowerCase();
  $$('[data-site="brand"]').forEach((e) => (e.textContent = brand));
  $$('[data-site="brand-title"]').forEach((e) => (e.textContent = brandTitle));
  $$('[data-site="location"]').forEach((e) => (e.textContent = SITE.location || ''));
  $$('[data-site="status"]').forEach((e) => (e.textContent = SITE.status || 'Booking projects for 2026'));
  if (SITE.email) $$('[data-site="email"]').forEach((e) => { e.href = 'mailto:' + SITE.email; e.textContent = SITE.email; });
  $('#socials').innerHTML = (SITE.socials || []).map((s) => `<a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.label)}</a>`).join('');
  $('#year').textContent = new Date().getFullYear();
  document.title = `${brandTitle}: motion design studio`;
  $('#workCount').textContent = CLIPS.length;
  $('#factFilms').textContent = CLIPS.length;
  $('#factMinutes').textContent = (CLIPS.reduce((a, c) => a + c.dur, 0) / 60).toFixed(1);

  /* ---------------------------------------------------------- nav + mobile menu */
  const nav = $('#nav'), burger = $('#burger'), menu = $('#menu');
  const onScroll = () => nav.classList.toggle('solid', scrollY > 24);
  addEventListener('scroll', onScroll, { passive: true }); onScroll();
  function setMenu(open) {
    burger.setAttribute('aria-expanded', open);
    burger.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    document.body.classList.toggle('lock', open);
    if (open) { menu.hidden = false; requestAnimationFrame(() => menu.classList.add('open')); }
    else { menu.classList.remove('open'); setTimeout(() => { if (burger.getAttribute('aria-expanded') === 'false') menu.hidden = true; }, 300); }
  }
  burger.addEventListener('click', () => setMenu(burger.getAttribute('aria-expanded') !== 'true'));
  menu.addEventListener('click', (e) => { if (e.target.closest('a')) setMenu(false); });
  addEventListener('resize', () => { if (innerWidth >= 900 && burger.getAttribute('aria-expanded') === 'true') setMenu(false); });
  const links = $$('.nav-links a');
  const secIO = new IntersectionObserver((es) => es.forEach((e) => {
    if (e.isIntersecting) links.forEach((a) => a.classList.toggle('on', a.getAttribute('href') === '#' + e.target.id));
  }), { rootMargin: '-45% 0px -50% 0px' });
  ['showcase', 'work', 'services', 'contact'].forEach((id) => secIO.observe(document.getElementById(id)));

  /* ---------------------------------------------------------- hero showreel */
  const hero = $('#heroVideo');
  const chapters = (CAT.reel && CAT.reel.chapters) || [];
  const seg = chapters.length > 1 ? chapters[1].start - chapters[0].start : 3.2;
  const chWrap = $('#chapters'), nowTitle = $('#nowTitle');
  chWrap.innerHTML = chapters.map((c, i) => `<button type="button" role="tab" aria-label="Jump to ${esc(c.title)}" data-i="${i}"><i></i></button>`).join('');
  const chBtns = $$('button', chWrap);
  chWrap.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) { hero.currentTime = chapters[+b.dataset.i].start + 0.01; playSafe(hero); } });
  let heroIdx = -1;
  function heroTick() {
    if (!chapters.length) return;
    const t = hero.currentTime || 0;
    const i = Math.min(chapters.length - 1, Math.floor(t / seg));
    if (i !== heroIdx) {
      heroIdx = i;
      nowTitle.textContent = `${pad(i + 1)} · ${chapters[i].title}`;
      chBtns.forEach((b, k) => { b.querySelector('i').style.width = k < i ? '100%' : '0'; b.setAttribute('aria-selected', k === i); });
    }
    chBtns[i].querySelector('i').style.width = Math.min(100, ((t - chapters[i].start) / seg) * 100) + '%';
  }
  let heroVisible = true;
  const heroLoop = () => { heroTick(); if (!hero.paused) requestAnimationFrame(heroLoop); };
  hero.addEventListener('play', () => requestAnimationFrame(heroLoop));
  hero.addEventListener('seeked', heroTick);
  hero.addEventListener('timeupdate', heroTick);
  if (hero.readyState >= 1) heroTick();
  if (!hero.paused) requestAnimationFrame(heroLoop);
  hero.addEventListener('loadedmetadata', heroTick);
  if (reduce) hero.removeAttribute('autoplay'), hero.pause();
  new IntersectionObserver(([e]) => {
    heroVisible = e.isIntersecting;
    if (heroVisible && !playerOpen && !reduce) playSafe(hero); else hero.pause();
  }, { threshold: 0.05 }).observe($('.hero'));
  // Some browsers block autoplay (e.g. battery saver); start on first touch.
  addEventListener('pointerdown', function once() { if (hero.paused && heroVisible && !playerOpen && !reduce) playSafe(hero); removeEventListener('pointerdown', once); }, { passive: true });
  $('#watchAll').addEventListener('click', (e) => { setAuto(true); openPlayer(0, e.currentTarget); });

  /* ---------------------------------------------------------- marquee */
  const mq = $('#marquee');
  const words = CLIPS.map((c) => `<span>${esc(c.title)}</span><b>✶</b>`).join('');
  mq.innerHTML = words + words;

  /* ---------------------------------------------------------- showcase */
  const scIds = (SITE.showcase || SITE.selected || []).filter(byId);
  const scClips = (scIds.length ? scIds : CLIPS.slice(0, 5).map((c) => c.id)).map(byId);
  const scVideo = $('#scVideo'), scPoster = $('#scPoster'), scList = $('#scList');
  scList.innerHTML = scClips.map((c, i) => `
    <li class="sc-item" style="--c:${c.accent}">
      <button type="button" data-i="${i}" aria-label="Show ${esc(c.title)}">
        <span class="sc-thumb"><img src="${c.poster}" alt="" loading="lazy" width="1280" height="720"></span>
        <span class="sc-meta"><b>${esc(c.title)}</b><span>${esc(c.cat)} · ${fmt(c.dur)}</span></span>
        <span class="sc-prog"><i></i></span>
      </button>
    </li>`).join('');
  const scItems = $$('.sc-item', scList);
  let scIdx = 0, scInView = false;
  function scSelect(i, play) {
    scIdx = (i + scClips.length) % scClips.length;
    const c = scClips[scIdx];
    scItems.forEach((it, k) => { it.classList.toggle('on', k === scIdx); $('i', it).style.width = '0'; });
    $('.showcase').style.setProperty('--c', c.accent);
    $('#scCat').textContent = c.cat;
    $('#scCat').style.setProperty('--c', c.accent);
    $('#scTitle').textContent = c.title;
    $('#scDesc').textContent = c.desc;
    scPoster.src = c.poster;
    scVideo.classList.remove('on');
    scVideo.src = c.preview;
    if (play) playSafe(scVideo);
  }
  scVideo.addEventListener('playing', () => scVideo.classList.add('on'));
  scVideo.addEventListener('timeupdate', () => { const it = scItems[scIdx]; if (it && scVideo.duration) $('i', it).style.width = (scVideo.currentTime / scVideo.duration) * 100 + '%'; });
  scVideo.addEventListener('ended', () => scSelect(scIdx + 1, scInView && !playerOpen));
  scList.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) scSelect(+b.dataset.i, !reduce); });
  $('#scOpen').addEventListener('click', (e) => openPlayer(CLIPS.indexOf(scClips[scIdx]), e.currentTarget));
  scVideo.addEventListener('click', () => openPlayer(CLIPS.indexOf(scClips[scIdx]), $('#scOpen')));
  scSelect(0, false);
  new IntersectionObserver(([e]) => {
    scInView = e.isIntersecting;
    if (scInView && !playerOpen && !reduce) playSafe(scVideo); else scVideo.pause();
  }, { threshold: 0.35 }).observe($('.sc-frame'));

  /* ---------------------------------------------------------- library */
  const grid = $('#grid');
  grid.innerHTML = CLIPS.map((c, i) => `
    <article class="card" role="button" tabindex="0" aria-label="Play ${esc(c.title)}" data-i="${i}" data-cat="${esc(c.cat)}" style="--c:${c.accent}">
      <div class="thumb">
        <img src="${c.poster}" alt="" loading="lazy" decoding="async" width="1280" height="720">
        <video muted loop playsinline preload="none" data-src="${c.preview}"></video>
        <span class="tag" style="--c:${c.accent}">${esc(c.cat)}</span>
        <span class="play">${ICON_PLAY}</span>
        <span class="len">${fmt(c.dur)}</span>
        <span class="bar"></span>
      </div>
      <div class="card-info"><h3>${esc(c.title)}</h3><span>${pad(i + 1)}</span></div>
    </article>`).join('');
  const cards = $$('.card', grid);
  function cardPlay(card) {
    const v = $('video', card);
    if (!v.src) v.src = v.dataset.src;
    playSafe(v);
    card.classList.add('live');
  }
  function cardStop(card) { const v = $('video', card); v.pause(); card.classList.remove('live'); }
  cards.forEach((card) => {
    const v = $('video', card), bar = $('.bar', card);
    v.addEventListener('timeupdate', () => { if (v.duration) bar.style.width = (v.currentTime / v.duration) * 100 + '%'; });
    card.addEventListener('click', () => openPlayer(+card.dataset.i, card));
    card.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openPlayer(+card.dataset.i, card); } });
    if (canHover) {
      card.addEventListener('mouseenter', () => cardPlay(card));
      card.addEventListener('mouseleave', () => cardStop(card));
    }
  });
  // Touch screens: preview whichever card is most in view.
  if (!canHover && !reduce) {
    const ratios = new Map();
    let current = null;
    const pick = () => {
      let best = null, bestR = 0.6;
      ratios.forEach((r, c) => { if (r > bestR && !c.hidden) { best = c; bestR = r; } });
      if (best !== current) { if (current) cardStop(current); current = best; if (best && !playerOpen) cardPlay(best); }
    };
    const io = new IntersectionObserver((es) => { es.forEach((e) => ratios.set(e.target, e.intersectionRatio)); pick(); }, { threshold: [0, 0.3, 0.6, 0.8, 1] });
    cards.forEach((c) => io.observe(c));
  }

  // filters
  const cats = [...new Set(CLIPS.map((c) => c.cat))];
  const filters = $('#filters');
  filters.innerHTML = ['All', ...cats].map((c, i) => `<button type="button" aria-pressed="${i === 0}" data-cat="${esc(c)}">${esc(c)}<small>${c === 'All' ? CLIPS.length : CLIPS.filter((x) => x.cat === c).length}</small></button>`).join('');
  function setFilter(cat) {
    $$('button', filters).forEach((b) => b.setAttribute('aria-pressed', b.dataset.cat === cat));
    let n = 0;
    cards.forEach((card) => {
      const show = cat === 'All' || card.dataset.cat === cat;
      if (!show) cardStop(card);
      card.hidden = !show;
      if (show) { card.style.animation = 'none'; void card.offsetWidth; card.style.animation = ''; card.style.animationDelay = Math.min(n++, 10) * 0.04 + 's'; }
    });
    $('#workCount').textContent = n;
    const active = $(`button[data-cat="${CSS.escape(cat)}"]`, filters);
    if (active && active.scrollIntoView) active.scrollIntoView({ block: 'nearest', inline: 'center', behavior: reduce ? 'auto' : 'smooth' });
  }
  filters.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) setFilter(b.dataset.cat); });

  /* ---------------------------------------------------------- services */
  const BLURB = {
    'Sculpture': 'Kinetic objects that turn, fold and bloom. Hypnotic loops for openers, ambient screens and social.',
    'Mechanics': 'Satisfying physical systems: cradles, presses and marble runs, with every contact timed to the beat.',
    'Product': 'Hero shots for physical products, with real light, soft shadows and the moment the lid opens.',
    'Brand': 'Logos and wordmarks built out of solid form, made to sit at the start or end of any film.'
  };
  $('#servicesGrid').innerHTML = cats.map((cat, i) => {
    const first = CLIPS.find((c) => c.cat === cat);
    const n = CLIPS.filter((c) => c.cat === cat).length;
    return `<button type="button" class="svc rv" data-cat="${esc(cat)}" style="--c:${first.accent}">
      <span class="svc-n">${pad(i + 1)} · ${n} film${n > 1 ? 's' : ''}</span>
      <h3>${esc(cat)}</h3>
      <p>${esc(BLURB[cat] || '')}</p>
      <span class="svc-go">See the work ${ARROW}</span>
    </button>`;
  }).join('');
  $('#servicesGrid').addEventListener('click', (e) => {
    const b = e.target.closest('.svc'); if (!b) return;
    setFilter(b.dataset.cat);
    document.getElementById('work').scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' });
  });

  /* ---------------------------------------------------------- reveal on scroll */
  $$('.sec-head, .showcase, .facts, .contact-title, .contact-grid').forEach((el) => el.classList.add('rv'));
  const rIO = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); rIO.unobserve(e.target); } }), { rootMargin: '0px 0px -6% 0px' });
  $$('.rv').forEach((el) => rIO.observe(el));

  /* ---------------------------------------------------------- player */
  const P = $('#player'), pv = $('#pVideo'), scrub = $('#pScrub');
  let playerOpen = false, pIdx = 0, returnFocus = null, auto = false, dragging = false, wasPlaying = false;
  const SPEEDS = [1, 0.5, 0.25, 2];
  pv.muted = localStorage.getItem('lf-muted') === '1';

  function setAuto(on) {
    auto = on;
    $('#pAuto').setAttribute('aria-pressed', on);
    pv.loop = !on;
  }
  function openPlayer(i, from) {
    if (i < 0) return;
    returnFocus = from || document.activeElement;
    playerOpen = true;
    P.hidden = false;
    requestAnimationFrame(() => P.classList.add('open'));
    document.body.classList.add('lock');
    hero.pause(); scVideo.pause(); cards.forEach(cardStop);
    loadClip(i, true);
    setTimeout(() => $('.p-close', P).focus({ preventScroll: true }), 50);
  }
  function closePlayer() {
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    pv.pause();
    playerOpen = false;
    P.classList.remove('open');
    document.body.classList.remove('lock');
    setTimeout(() => { if (!playerOpen) { P.hidden = true; pv.removeAttribute('src'); pv.load(); } }, 300);
    if (location.hash.startsWith('#film/')) history.replaceState(null, '', location.pathname + location.search);
    if (heroVisible && !reduce) playSafe(hero);
    if (scInView && !reduce) playSafe(scVideo);
    if (returnFocus && returnFocus.focus) returnFocus.focus({ preventScroll: true });
  }
  function loadClip(i, play) {
    pIdx = (i + CLIPS.length) % CLIPS.length;
    const c = CLIPS[pIdx];
    P.style.setProperty('--c', c.accent);
    $('#pCount').textContent = `No. ${pad(pIdx + 1)} of ${CLIPS.length}`;
    $('#pCat').textContent = c.cat;
    $('#pTitle').textContent = c.title;
    $('#pDesc').textContent = c.desc;
    $('#pTech').textContent = c.tech;
    $('#pLen').textContent = c.dur.toFixed(1) + ' s';
    $('#pBpm').textContent = `${c.bpm} bpm · ${c.style}`;
    const dl = $('#pDownload'); dl.href = c.src; dl.setAttribute('download', `${c.id}.mp4`);
    $('#pDur').textContent = fmtD(c.dur);
    $('#pTime').textContent = fmtD(0);
    setProgress(0);
    pv.poster = c.poster;
    pv.src = c.src;
    pv.playbackRate = SPEEDS[speedI];
    history.replaceState(null, '', '#film/' + c.id);
    P.classList.add('paused');
    if (play) {
      const p = pv.play();
      // Autoplay with sound can be refused (e.g. opened from a link): fall back to muted.
      if (p && p.catch) p.catch(() => { pv.muted = true; syncMute(); playSafe(pv); });
    }
  }
  function setProgress(r) {
    $('#pFill').style.width = r * 100 + '%';
    $('#pKnob').style.left = r * 100 + '%';
    scrub.setAttribute('aria-valuenow', Math.round(r * 100));
  }
  const tick = () => {
    if (pv.duration && !dragging) { setProgress(pv.currentTime / pv.duration); $('#pTime').textContent = fmtD(pv.currentTime); }
    if (!pv.paused) requestAnimationFrame(tick);
  };
  pv.addEventListener('play', () => { P.classList.remove('paused'); requestAnimationFrame(tick); });
  pv.addEventListener('pause', () => { if (!dragging) P.classList.add('paused'); tick(); });
  pv.addEventListener('seeked', tick);
  pv.addEventListener('waiting', () => ($('#pSpin').hidden = false));
  ['playing', 'canplay', 'pause'].forEach((ev) => pv.addEventListener(ev, () => ($('#pSpin').hidden = true)));
  pv.addEventListener('progress', () => { if (pv.duration && pv.buffered.length) $('#pBuf').style.width = (pv.buffered.end(pv.buffered.length - 1) / pv.duration) * 100 + '%'; });
  pv.addEventListener('ended', () => { if (auto) loadClip(pIdx + 1, true); });
  const toggle = () => (pv.paused ? playSafe(pv) : pv.pause());
  pv.addEventListener('click', toggle);
  $('#pBig').addEventListener('click', toggle);
  $('#pPlay').addEventListener('click', toggle);
  $('#pPrev').addEventListener('click', () => loadClip(pIdx - 1, true));
  $('#pNext').addEventListener('click', () => loadClip(pIdx + 1, true));
  $$('[data-close]', P).forEach((b) => b.addEventListener('click', closePlayer));

  // scrubbing
  const ratioAt = (e) => { const r = scrub.getBoundingClientRect(); return Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)); };
  const seekTo = (r) => { if (!pv.duration) return; pv.currentTime = r * pv.duration; setProgress(r); $('#pTime').textContent = fmtD(r * pv.duration); };
  scrub.addEventListener('pointerdown', (e) => {
    scrub.setPointerCapture(e.pointerId);
    dragging = true; wasPlaying = !pv.paused; scrub.classList.add('drag');
    pv.pause(); seekTo(ratioAt(e));
  });
  scrub.addEventListener('pointermove', (e) => {
    const r = ratioAt(e), tip = $('#pTip');
    tip.style.left = r * 100 + '%';
    tip.textContent = fmtD(r * (pv.duration || CLIPS[pIdx].dur));
    if (dragging) seekTo(r);
  });
  const endDrag = () => { if (!dragging) return; dragging = false; scrub.classList.remove('drag'); if (wasPlaying) playSafe(pv); else P.classList.add('paused'); };
  scrub.addEventListener('pointerup', endDrag);
  scrub.addEventListener('pointercancel', endDrag);
  scrub.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); e.stopPropagation(); pv.currentTime = Math.max(0, pv.currentTime + (e.key === 'ArrowLeft' ? -1 : 1)); }
  });

  // controls
  function syncMute() { P.classList.toggle('muted', pv.muted); $('#pMute').setAttribute('aria-label', pv.muted ? 'Unmute' : 'Mute'); localStorage.setItem('lf-muted', pv.muted ? '1' : '0'); }
  syncMute();
  $('#pMute').addEventListener('click', () => { pv.muted = !pv.muted; syncMute(); });
  let speedI = 0;
  $('#pSpeed').addEventListener('click', (e) => { speedI = (speedI + 1) % SPEEDS.length; pv.playbackRate = SPEEDS[speedI]; e.currentTarget.textContent = SPEEDS[speedI] + '×'; });
  $('#pAuto').addEventListener('click', () => setAuto(!auto));
  setAuto(false);
  function toggleFull() {
    const el = $('#pScreen');
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    else if (el.requestFullscreen) el.requestFullscreen().catch(() => {});
    else if (pv.webkitEnterFullscreen) pv.webkitEnterFullscreen(); // iOS Safari
  }
  $('#pFull').addEventListener('click', toggleFull);
  $('#pScreen').addEventListener('dblclick', toggleFull);

  // keyboard
  addEventListener('keydown', (e) => {
    if (!playerOpen || e.metaKey || e.ctrlKey || e.altKey) return;
    const k = e.key;
    if (k === 'Escape') { if (!document.fullscreenElement) closePlayer(); return; }
    if (e.target.closest && e.target.closest('button, a') && (k === ' ' || k === 'Enter')) return;
    if (k === ' ' || k === 'k' || k === 'K') { e.preventDefault(); toggle(); }
    else if (k === 'ArrowRight') { e.preventDefault(); loadClip(pIdx + 1, true); }
    else if (k === 'ArrowLeft') { e.preventDefault(); loadClip(pIdx - 1, true); }
    else if (k === 'l' || k === 'L') pv.currentTime = Math.min(pv.duration || 0, pv.currentTime + 2);
    else if (k === 'j' || k === 'J') pv.currentTime = Math.max(0, pv.currentTime - 2);
    else if (k === '.' || k === ',') { pv.pause(); pv.currentTime = Math.max(0, pv.currentTime + (k === '.' ? 1 : -1) / 60); }
    else if (k === 'm' || k === 'M') { pv.muted = !pv.muted; syncMute(); }
    else if (k === 'f' || k === 'F') toggleFull();
  });
  // keep focus inside the dialog
  P.addEventListener('keydown', (e) => {
    if (e.key !== 'Tab') return;
    const f = $$('button, a[href], [tabindex="0"]', P).filter((el) => el.offsetParent !== null);
    if (!f.length) return;
    if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
    else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
  });

  // deep link: #film/<id>
  const m = location.hash.match(/^#film\/(.+)$/);
  if (m && byId(m[1])) openPlayer(CLIPS.indexOf(byId(m[1])));

  document.addEventListener('visibilitychange', () => { if (document.hidden) { hero.pause(); scVideo.pause(); } else if (!playerOpen) { if (heroVisible && !reduce) playSafe(hero); if (scInView && !reduce) playSafe(scVideo); } });
  requestAnimationFrame(() => document.body.classList.add('ready'));
})();
