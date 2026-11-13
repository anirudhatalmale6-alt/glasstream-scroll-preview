/* Glasstream home page as one scroll-driven film, cut from Glasstream's own footage.
   The opening aerial run is scrubbed frame by frame with the scroll; every later scene is a
   real-time video loop that crossfades in as you reach it. Text sits on top as HTML. */
(function () {
  const film = document.getElementById('film');
  const stick = film.querySelector('.gs-stick');
  const cv = document.getElementById('gsCanvas'), cx = cv.getContext('2d');
  const chaps = [...film.querySelectorAll('.gs-ch')];
  const nav = [...document.querySelectorAll('#gsNav span')];
  const cue = document.getElementById('gsCue'), load = document.getElementById('gsLoad'), loadBar = document.getElementById('gsLoadBar');
  const rail = document.getElementById('gsRail'), mph = document.getElementById('gsMph'), modelsBg = document.getElementById('gsModelsBg');
  const mark = film.querySelector('.gs-mark');

  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const sm = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
  const mob = innerWidth / innerHeight < .8;

  // ---------- scene windows: [start, end] of each layer, crossfading over F ----------
  const F = .02;
  const SCENES = { power: [.085, .22], ride: [.2, .345], angler: [.33, .475], story: [.46, .58], models: [.565, .73], gsx: [.715, .86], finale: [.845, 1.2] };
  const alpha = (k, p) => { const [a, b] = SCENES[k]; return Math.min(sm(a, a + F, p), 1 - sm(b - F, b, p)); };

  // ---------- opening: scrubbed frames ----------
  const N = 85, frames = new Array(N), ok = new Array(N).fill(false);
  const dir = mob ? 'runM' : 'runD';
  let got = 0;
  function loadFrames(step) {
    return Promise.all(Array.from({ length: Math.ceil(N / step) }, (_, j) => j * step).filter(i => !frames[i]).map(i => new Promise(res => {
      const im = new Image(); im.decoding = 'async';
      im.onload = () => { ok[i] = true; got++; loadBar.style.width = Math.min(100, got / Math.ceil(N / 4) * 100) + '%'; res(); };
      im.onerror = res; im.src = `frames/${dir}/${String(i + 1).padStart(3, '0')}.webp`; frames[i] = im;
    })));
  }
  loadFrames(4).then(() => { load.classList.add('done'); return loadFrames(1); });
  function frameAt(k) {
    const i = Math.round(clamp(k) * (N - 1));
    for (let j = i; j >= 0; j--) if (ok[j]) return frames[j];
    for (let j = i; j < N; j++) if (ok[j]) return frames[j];
    return null;
  }
  let DPR = 1;
  function resize() { DPR = Math.min(devicePixelRatio || 1, 2); cv.width = Math.round(stick.clientWidth * DPR); cv.height = Math.round(stick.clientHeight * DPR); cx.imageSmoothingQuality = 'high'; }
  addEventListener('resize', resize); resize();
  function drawRun(p) {
    const img = frameAt(p / .105); if (!img) return;
    const s = Math.max(cv.width / img.naturalWidth, cv.height / img.naturalHeight) * (1 + p * .6);
    const w = img.naturalWidth * s, h = img.naturalHeight * s;
    cx.drawImage(img, (cv.width - w) / 2, (cv.height - h) / 2, w, h);
  }

  // ---------- video layers: loaded just before they're needed, played only while visible ----------
  const vids = [...film.querySelectorAll('.gs-v')].map(v => ({ v, k: v.dataset.k, loaded: false }));
  function prime(o) { if (o.loaded) return; o.loaded = true; o.v.src = `video/${o.k}${mob ? '-m' : ''}.mp4`; o.v.preload = 'auto'; o.v.load(); }

  // ---------- overlays ----------
  const marks = [0, .09, .215, .345, .47, .575, .725, .86, 1];
  function overlays(p) {
    const narrow = innerWidth <= 820;
    chaps.forEach(c => {
      const a = +c.dataset.a, b = +c.dataset.b, f = .016;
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
    nav[0].parentNode.style.opacity = p > .86 ? 0 : 1;
    cue.style.opacity = p > .012 ? 0 : 1;
    mark.style.opacity = p < .07 || p > .86 ? 0 : 1;
    // the lineup slides sideways as you scroll down
    const k = sm(.6, .71, p), wrap = rail.parentNode.getBoundingClientRect().width;
    const travel = Math.max(0, rail.scrollWidth - wrap * (narrow ? .9 : .7));
    rail.style.transform = `translateX(${(narrow ? 0 : wrap * .15) - k * travel}px)`;
    mph.textContent = Math.round(97 * sm(.755, .8, p));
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
    // opening frames
    const runA = 1 - sm(.085, .105, p);
    cv.style.opacity = runA.toFixed(3);
    if (runA > 0) drawRun(p);
    // video scenes
    vids.forEach(o => {
      const [a, b] = SCENES[o.k];
      if (p > a - .07 && p < b + .02) prime(o);
      const al = alpha(o.k, p);
      o.v.style.opacity = al.toFixed(3);
      if (al > .01) { if (o.v.paused) o.v.play().catch(() => {}); }
      else if (!o.v.paused) o.v.pause();
    });
    modelsBg.style.opacity = alpha('models', p).toFixed(3);
    overlays(p);
  }
  requestAnimationFrame(t => { last = t; frame(t); });

  // ---------- in-page jumps ----------
  const jump = q => { const top = film.getBoundingClientRect().top + scrollY; scrollTo({ top: top + (film.offsetHeight - stick.clientHeight) * q, behavior: 'smooth' }); };
  film.querySelector('[data-top]').addEventListener('click', e => { e.preventDefault(); jump(0); });
  film.querySelector('[data-jump="models"]').addEventListener('click', e => { e.preventDefault(); jump(.62); });
})();
