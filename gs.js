/* Glasstream home page as one scroll-driven film, cut from Glasstream's own footage and photos.
   The opening aerial run is scrubbed frame by frame with the scroll; later scenes are real-time
   video loops, then a full-screen boat-by-boat lineup and a GSX 360 photo film, all crossfading
   as you scroll. Text sits on top as HTML. */
(function () {
  const film = document.getElementById('film');
  const stick = film.querySelector('.gs-stick');
  const chaps = [...film.querySelectorAll('.gs-ch')];
  const nav = [...document.querySelectorAll('#gsNav span')];
  const cue = document.getElementById('gsCue');
  const mph = document.getElementById('gsMph'), mark = film.querySelector('.gs-mark');
  const photos = document.getElementById('gsPhotos');

  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const sm = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
  const mob = innerWidth / innerHeight < .8;

  // ---------- the boats, specs as listed on each Glasstream model page ----------
  const MODELS = [
    { n: '20 CCR', t: 'One of the most versatile boats on the market, equally at home in fresh or saltwater.', img: 'm-20ccr', url: 'home-1-1-2-1-1-2-1', s: ['20\'', '7\'4"', '28 gal', '8"', 'Mercury 90 HP', '28 mph'] },
    { n: '240 CCX', t: 'Sleek lines, innovation and high performance, on Glasstream\'s patented fuel-efficient hull.', img: 'm-240ccx', url: 'home-1-1-2-1-1-2', s: ['24\'7"', '8\'2"', '70 gal', '12"', 'Mercury 150', '32 mph'] },
    { n: '280 PRO-XS', t: 'A family-friendly fishing vessel with a custom fiberglass hard top.', img: 'm-280pro', url: 'home-1-1-2-1-1-1', s: ['27\'8"', '8\'5"', '135 gal', '18"', 'Twin 200 HP', '42 mph'] },
    { n: '280 SCX', t: 'Where form meets function. Strength, economy of operation and comfort.', img: 'm-280scx', url: 'home-1-1-2-1-1', s: ['27\'8"', '8\'5"', '135 gal', '18"', 'Twin 200 HP', '42 mph'] },
    { n: '328 PRO-XS', t: 'A custom stepped hull and convertible cockpit seating for the whole family.', img: 'm-328pro', url: 'home-1-1-2-1', s: ['32\'', '8\'10"', '200 gal', '20"', 'Twin 300 HP', '48 mph'] },
    { n: '328 SCX', t: 'A stepped hull with a first-class cuddy cabin for overnight adventures.', img: 'm-328scx', url: 'home-1-1-2', s: ['32\'', '8\'11"', '200 gal', '20"', 'Twin 300 HP', '48 mph'] },
    { n: '360 PRO-XS', t: 'A game changer. Built for the serious angler who wants it all.', img: 'm-360pro', url: 'home-1-1-1', s: ['36\'', '10\'', '250 gal', '20"', 'Twin 300 HP', '48 mph'] },
    { n: '360 SCX', t: 'A fully equipped Glasstream, riding on a stepped hull.', img: 'm-360scx', url: 'home-1-1', s: ['36\'', '10\'', '250 gal', '20"', 'Twin 300 HP', '48 mph'] }
  ];
  const SPEC_LABELS = ['Length', 'Beam', 'Fuel', 'Draft', 'Power', 'Cruise'];
  const GSX = [
    ['84', 'Triple-outboard authority'], ['96', 'Confidence at real speed'], ['41', 'Top speeds of 97 mph'],
    ['122', 'From poker runs'], ['2', 'to sandbars'], ['51', 'The helm'], ['21', 'The GSX mark, stitched in'],
    ['79', 'Tower audio'], ['116', 'The patent is ours. The edge is yours.']
  ];

  // ---------- timeline ----------
  const F = .018;
  const SCENES = { gsx: [.32, .405], power: [.505, .59], ride: [.58, .665], angler: [.655, .74], story: [.73, .82], finale: [.81, 1.2] };
  const M0 = .085, MW = .03;               // lineup: one boat every MW of scroll
  const G0 = .395, GW = .0122;             // GSX 360 photo film
  const alpha = (a, b, p, f = F) => Math.min(sm(a, a + f, p), 1 - sm(b - f, b, p));

  // ---------- photo layers (lineup + GSX 360), built from the data ----------
  function layer(src) { const d = document.createElement('div'); d.className = 'gs-ph'; d.dataset.src = src; photos.appendChild(d); return d; }
  const mLayers = MODELS.map(m => { const d = layer(`img/${m.img}.jpg`); d.classList.add('gs-ph-m'); return d; });
  const gLayers = GSX.map(g => layer(`img/gsx360/${g[0]}.jpg`));
  function ensure(d) { if (!d.style.backgroundImage) { const u = `url("${d.dataset.src}")`; d.style.backgroundImage = u; d.style.setProperty('--img', u); } }

  // ---------- opening: the GSX promo film, playing in real time ----------
  const introV = document.getElementById('gsIntroV');
  let introVids = [...introV.querySelectorAll('video')];
  // iPhones in Low Power Mode refuse to autoplay ANY <video> and show a play button instead.
  // Safari will still play an .mp4 inside an <img> tag on its own, so on Apple devices we swap to that.
  const apple = /Apple/.test(navigator.vendor || '');
  let blocked = false;
  function asImage(v) {
    const img = document.createElement('img');
    img.className = v.className; img.alt = ''; img.setAttribute('aria-hidden', 'true');
    img.style.cssText = v.style.cssText;
    const poster = v.getAttribute('poster') || (v.dataset.k ? `img/poster/${v.dataset.k}.jpg` : '');
    img.onerror = () => { img.onerror = null; if (poster) img.src = poster; };   // no mp4-in-img support: show a still instead
    img.src = v.currentSrc || v.getAttribute('src');
    v.replaceWith(img); return img;
  }
  function onBlocked() {
    if (blocked || !apple) return; blocked = true;
    introVids = introVids.map(v => asImage(v)).filter(Boolean);
    vids.forEach(o => { if (o.loaded && o.v.tagName === 'VIDEO') o.v = asImage(o.v); });
  }
  const tryPlay = v => { if (v.tagName !== 'VIDEO' || !v.paused) return; const pr = v.play(); if (pr) pr.catch(e => { if (e && e.name === 'NotAllowedError') onBlocked(); }); };
  // start on load; iPhones in Low Power Mode refuse until the first touch, so retry on any touch/scroll
  const kick = () => introVids.forEach(v => { if (v.tagName === 'VIDEO') { v.muted = true; v.defaultMuted = true; tryPlay(v); } });
  kick();
  ['touchend', 'click', 'keydown'].forEach(ev => addEventListener(ev, kick, { passive: true, once: true }));

  // ---------- video layers: loaded just before they're needed, played only while visible ----------
  const vids = [...film.querySelectorAll('.gs-v')].map(v => ({ v, k: v.dataset.k, loaded: false }));
  function prime(o) {
    if (o.loaded) return; o.loaded = true; o.v.muted = true;
    if (mob) o.v.style.setProperty('--bg', `url(img/bg/${o.k}.jpg)`);
    o.v.src = `video/${o.k}${mob ? '-m' : ''}.mp4`;
    if (blocked) { o.v = asImage(o.v); return; }
    o.v.preload = 'auto'; o.v.load();
  }

  // ---------- lineup card ----------
  const card = document.getElementById('gsModel'), cN = document.getElementById('gsModelN'), cT = document.getElementById('gsModelT'),
    cP = document.getElementById('gsModelP'), cS = document.getElementById('gsModelS'), cA = document.getElementById('gsModelA');
  const dots = document.getElementById('gsDots');
  dots.innerHTML = MODELS.map(m => `<i title="${m.n}"></i>`).join('');
  const dotEls = [...dots.children];
  let shown = -1;
  function showModel(i) {
    if (i === shown) return; shown = i; const m = MODELS[i];
    cN.innerHTML = `01 &nbsp;/&nbsp; The lineup &nbsp;&middot;&nbsp; ${i + 1} of ${MODELS.length}`;
    cT.textContent = m.n; cP.textContent = m.t;
    cS.innerHTML = m.s.map((v, k) => `<div><dt>${SPEC_LABELS[k]}</dt><dd>${v}</dd></div>`).join('');
    cA.href = `https://www.glasstream.com/${m.url}`; cA.textContent = `Explore the ${m.n}`;
    card.classList.remove('swap'); void card.offsetWidth; card.classList.add('swap');
  }
  const cap = document.getElementById('gsCap'), capT = document.getElementById('gsCapT');
  let capShown = -1;

  // ---------- overlays ----------
  const marks = [0, .085, .32, .505, .58, .655, .73, .815, 1];
  function overlays(p) {
    const narrow = innerWidth <= 820;
    chaps.forEach(c => {
      const a = +c.dataset.a, b = +c.dataset.b, f = .012;
      const o = Math.min(sm(a, a + f, p), 1 - sm(b - f, b, p));
      const y = (1 - o) * 28 * (p < (a + b) / 2 ? 1 : -1);
      c.style.opacity = o.toFixed(3); c.classList.toggle('on', o > .5);
      const center = c.classList.contains('gs-c');
      const pinned = c.classList.contains('gs-intro') || c.classList.contains('gs-final');
      if (narrow) c.style.transform = `translateY(${y}px)`;
      else if (center && pinned) c.style.transform = `translate(-50%,${y}px)`;
      else if (center) c.style.transform = `translate(-50%,calc(-50% + ${y}px))`;
      else c.style.transform = `translateY(calc(-50% + ${y}px))`;
    });
    nav.forEach((r, i) => {
      r.style.setProperty('--k', (clamp((p - marks[i]) / (marks[i + 1] - marks[i])) * 100).toFixed(1) + '%');
      r.classList.toggle('on', p >= marks[i] && (p < marks[i + 1] || i === nav.length - 1));
    });
    nav[0].parentNode.style.opacity = p > .82 ? 0 : 1;
    cue.style.opacity = p > .01 ? 0 : 1;
    mark.style.opacity = p > .82 ? 0 : 1;
    mph.textContent = Math.round(97 * sm(.345, .372, p));

    // lineup: which boat, and how far through it
    const mi = (p - M0) / MW, inLine = mi >= 0 && mi < MODELS.length;
    if (inLine) showModel(Math.floor(mi));
    const f = mi - Math.floor(mi);
    card.style.opacity = inLine ? Math.min(sm(.12, .28, f), mi < MODELS.length - 1 ? 1 : 1 - sm(.8, 1, f)).toFixed(3) : 0;
    card.classList.toggle('on', inLine);
    dots.style.opacity = inLine ? 1 : 0;
    dotEls.forEach((d, i) => d.classList.toggle('on', inLine && i === Math.floor(mi)));

    // GSX 360 captions
    const gi = (p - G0) / GW, inG = gi >= 0 && gi < GSX.length;
    if (inG && Math.floor(gi) !== capShown) { capShown = Math.floor(gi); capT.textContent = GSX[capShown][1]; cap.classList.remove('swap'); void cap.offsetWidth; cap.classList.add('swap'); }
    const gf = gi - Math.floor(gi);
    cap.style.opacity = inG ? Math.min(sm(.1, .3, gf), gi < GSX.length - 1 ? 1 : 1 - sm(.7, 1, gf)).toFixed(3) : 0;
  }

  // ---------- photo films: each photo crossfades in with a slow push ----------
  function photoFilm(list, start, w, p, last) {
    list.forEach((d, i) => {
      const a = start + i * w, b = a + w;
      const fadeIn = i === 0 ? sm(a - .012, a + .004, p) : sm(a - w * .18, a + w * .18, p);
      const fadeOut = i === list.length - 1 ? 1 - sm(last - .012, last, p) : 1;
      const o = Math.min(fadeIn, fadeOut) * (p < b + w * .2 ? 1 : 0);
      if (o > 0 || (p > a - w * 1.5 && p < b)) ensure(d);
      d.style.opacity = o.toFixed(3);
      if (o > 0) { const k = clamp((p - a + w * .2) / (w * 1.4)); d.style.transform = `scale(${(1.04 + k * .1).toFixed(4)}) translateX(${((i % 2 ? -1 : 1) * k * 1.6).toFixed(2)}%)`; }
    });
  }

  // ---------- loop ----------
  const readP = () => { const r = film.getBoundingClientRect(); return clamp(-r.top / (film.offsetHeight - stick.clientHeight)); };
  let target = readP(), p = target, last = performance.now(), visible = true;
  addEventListener('scroll', () => { target = readP(); }, { passive: true });
  new IntersectionObserver(([e]) => visible = e.isIntersecting).observe(film);
  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(.05, (now - last) / 1000); last = now;
    if (!visible) return;
    p += (target - p) * (1 - Math.exp(-dt * 9));
    if (Math.abs(target - p) < 1e-5) p = target;
    const ia = 1 - sm(.062, .085, p);
    introV.style.opacity = ia.toFixed(3);
    introVids.forEach(v => { if (v.tagName !== 'VIDEO') return; if (ia > .01) tryPlay(v); else if (!v.paused) v.pause(); });
    vids.forEach(o => {
      const [a, b] = SCENES[o.k];
      if (p > a - .05 && p < b + .02) prime(o);
      const al = alpha(a, b, p);
      o.v.style.opacity = al.toFixed(3);
      if (o.v.tagName !== 'VIDEO') return;
      if (al > .01) tryPlay(o.v);
      else if (!o.v.paused) o.v.pause();
    });
    photoFilm(mLayers, M0, MW, p, M0 + MW * MODELS.length + .01);
    photoFilm(gLayers, G0, GW, p, G0 + GW * GSX.length + .012);
    overlays(p);
  }
  requestAnimationFrame(t => { last = t; frame(t); });

  // ---------- in-page jumps ----------
  const jump = q => { const top = film.getBoundingClientRect().top + scrollY; scrollTo({ top: top + (film.offsetHeight - stick.clientHeight) * q, behavior: 'smooth' }); };
  film.querySelectorAll('[data-top],[data-home]').forEach(a => a.addEventListener('click', e => { e.preventDefault(); jump(0); }));
  film.querySelector('[data-jump="models"]').addEventListener('click', e => { e.preventDefault(); jump(M0 + MW * .4); });
})();
