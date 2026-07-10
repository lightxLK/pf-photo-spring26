import './style.css';
import '@fontsource/playfair-display/400.css';
import '@fontsource/playfair-display/400-italic.css';
import '@fontsource/playfair-display/600.css';
import '@fontsource/inter/300.css';
import '@fontsource/inter/400.css';
import '@fontsource/inter/500.css';
import '@fontsource/ma-shan-zheng/400.css';
import '@fontsource/monsieur-la-doulaise/400.css';

import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import Lenis from 'lenis';
import { BurnRenderer } from './burn.js';

gsap.registerPlugin(ScrollTrigger, SplitText);

const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const assetPath = (path) => `${import.meta.env.BASE_URL}${path.replace(/^\/+/, '')}`;

/* ————— la pellicule : ordre et titres des photogrammes ————— */
/*
 * Pour AJOUTER une photo à la pellicule : une ligne ici, c'est tout.
 * `color: true` = la photo garde ses couleurs (sinon noir & blanc).
 * Les vignettes du bas sont générées automatiquement depuis ce tableau.
 */
const FILM = [
  { src: assetPath('/photos/img_0644_retouched.jpg'), title: 'La rivière aux bambous', color: true },
  { src: assetPath('/photos/img_0485.jpg'), title: 'La montagne avalée' },
  { src: assetPath('/photos/img_0571.jpg'), title: 'Le sanctuaire', color: true },
  { src: assetPath('/photos/img_0459.jpg'), title: 'Soleil voilé' },
  { src: assetPath('/photos/img_0663.jpg'), title: 'Jardins de thé', color: true },
  { src: assetPath('/photos/img_0722.jpg'), title: 'Crépuscule urbain', color: true },
  { src: assetPath('/photos/img_0716.jpg'), title: 'La ville s’endort', color: true },
];

/* ————— lissage du scroll ————— */
const lenis = new Lenis({ duration: 1.15, smoothWheel: !reduceMotion });
lenis.on('scroll', ScrollTrigger.update);
gsap.ticker.add((t) => lenis.raf(t * 1000));
gsap.ticker.lagSmoothing(0);

document.querySelectorAll('a[href^="#"]').forEach((a) => {
  a.addEventListener('click', (e) => {
    e.preventDefault();
    lenis.scrollTo(a.getAttribute('href'), { duration: 1.6 });
  });
});

document.querySelectorAll('[data-mail-user][data-mail-domain]').forEach((link) => {
  const address = `${link.dataset.mailUser}@${link.dataset.mailDomain}`;
  link.href = `mailto:${address}`;
  if (link.classList.contains('contact-mail')) link.textContent = address;
});

/* ————— horloge façon cynx ————— */
const clock = document.getElementById('clock');
const tickClock = () => {
  clock.textContent = new Date().toLocaleTimeString('fr-FR', { hour12: false });
};
tickClock();
setInterval(tickClock, 1000);

/* ————— perforations de la pellicule ————— */
document.querySelectorAll('.perfs').forEach((row) => {
  for (let i = 0; i < 9; i++) row.appendChild(document.createElement('div')).className = 'perf';
});

/* ————— vignettes de la bande, générées depuis FILM ————— */
const stripInnerEl = document.querySelector('.strip-inner');
FILM.forEach((f) => {
  const im = document.createElement('img');
  im.src = f.src;
  im.alt = '';
  if (f.color) im.classList.add('is-color');
  stripInnerEl.appendChild(im);
});

/* ————— préchargeur : amorce de film ————— */
const totalAssets = FILM.length + document.querySelectorAll('main img').length;
let loadedAssets = 0;
const pctEl = document.querySelector('.loader-pct');
const bumpAsset = () => {
  loadedAssets++;
  const pct = Math.min(100, Math.round((loadedAssets / totalAssets) * 100));
  pctEl.textContent = `chargement ${String(pct).padStart(3, '0')} %`;
};

/* une image manquante (faute de frappe, fichier supprimé) ne doit JAMAIS
   bloquer le préchargeur : on compte aussi les erreurs comme « terminé » */
const imgSettled = (img) =>
  img.complete
    ? Promise.resolve()
    : new Promise((r) => {
        img.addEventListener('load', r, { once: true });
        img.addEventListener(
          'error',
          () => {
            console.error(`Photo introuvable : ${img.getAttribute('src')}`);
            r();
          },
          { once: true }
        );
      });

const mainImgs = [...document.querySelectorAll('main img')];
mainImgs.forEach((img) => imgSettled(img).then(bumpAsset));
const domReady = Promise.all(mainImgs.map(imgSettled));

/* countdown 3 → 2 → 1 pendant le chargement */
const numEl = document.querySelector('.loader-num');
const sweep = document.querySelector('.loader-sweep');
gsap.to(sweep, { rotation: 360, duration: 1, repeat: -1, ease: 'none', transformOrigin: 'left center' });
const countdown = gsap.timeline({ repeat: -1 });
['3', '2', '1'].forEach((n) => {
  countdown.call(() => (numEl.textContent = n)).to({}, { duration: 0.85 });
});

/* ————— le shader de brûlure ————— */
const canvas = document.getElementById('burn-canvas');
const burn = new BurnRenderer(canvas);
burn.onAsset = bumpAsset;

const burnReady = burn
  .init(FILM.map((f) => f.src), FILM.map((f) => !!f.color))
  .then(() => true)
  .catch((err) => {
    console.warn('WebGL indisponible, repli en fondu simple :', err);
    /* repli : deux <img> superposées, fondu piloté par le scroll */
    canvas.style.display = 'none';
    const screen = document.querySelector('.screen');
    ['A', 'B'].forEach((k) => {
      const img = document.createElement('img');
      img.className = 'fallback';
      img.dataset.layer = k;
      screen.appendChild(img);
    });
    FILM.forEach(() => bumpAsset());
    return false;
  });

/* ————— séquence d'entrée ————— */
const minWait = new Promise((r) => setTimeout(r, reduceMotion ? 300 : 2500));

Promise.all([domReady, burnReady, minWait]).then(([, hasGL]) => {
  countdown.kill();
  numEl.textContent = '1';

  const heroSplit = new SplitText('.hero-title .line-inner', { type: 'chars' });

  gsap
    .timeline()
    .to('#loader', { yPercent: -100, duration: 1.1, ease: 'power4.inOut' })
    .set('#loader', { display: 'none' })
    .from(heroSplit.chars, { yPercent: 115, stagger: 0.028, duration: 1.05, ease: 'power4.out' }, '-=0.55')
    .from('.hero-cursive', { opacity: 0, y: 28, rotate: -8, duration: 0.9, ease: 'power3.out' }, '-=0.5')
    .from('.hero-cn', { opacity: 0, duration: 1.4, ease: 'power2.out' }, '-=0.6')
    .from('.hero-foot > *, .site-head > *', { opacity: 0, y: 12, stagger: 0.08, duration: 0.7 }, '-=0.9');

  setupScroll(hasGL);
});

/* ————— toute la chorégraphie au scroll ————— */
function setupScroll(hasGL) {
  /* révélation des mots-chapitres */
  document.querySelectorAll('.ch-word').forEach((word) => {
    const split = new SplitText(word, { type: 'chars' });
    gsap.from(split.chars, {
      yPercent: 118,
      stagger: 0.03,
      duration: 0.9,
      ease: 'power4.out',
      scrollTrigger: { trigger: word, start: 'top 82%' },
    });
  });

  /* annotations cursives et calligraphies */
  document.querySelectorAll('.ch-cursive, .apropos-cursive').forEach((el) => {
    gsap.from(el, {
      opacity: 0,
      y: 24,
      duration: 1.1,
      ease: 'power3.out',
      scrollTrigger: { trigger: el, start: 'top 88%' },
    });
  });
  document.querySelectorAll('.ch-cn, .apropos-cn, .pellicule-cn').forEach((el) => {
    gsap.fromTo(
      el,
      { opacity: 0, y: 40 },
      { opacity: 0.12, y: -40, ease: 'none', scrollTrigger: { trigger: el.parentElement, start: 'top bottom', end: 'bottom top', scrub: true } }
    );
  });

  /* photos : rideau + parallaxe */
  document.querySelectorAll('.ph').forEach((fig) => {
    const img = fig.querySelector('img');
    gsap.fromTo(
      fig.querySelector('.mask'),
      { clipPath: 'inset(100% 0 0 0)' },
      { clipPath: 'inset(0% 0 0 0)', duration: 1.25, ease: 'power4.inOut', scrollTrigger: { trigger: fig, start: 'top 80%' } }
    );
    gsap.fromTo(img, { scale: 1.14 }, { scale: 1, duration: 1.6, ease: 'power3.out', scrollTrigger: { trigger: fig, start: 'top 80%' } });

    const speed = parseFloat(fig.dataset.speed || 1);
    if (!reduceMotion && speed !== 1) {
      gsap.fromTo(
        fig,
        { y: () => (1 - speed) * -120 },
        { y: () => (1 - speed) * 120, ease: 'none', scrollTrigger: { trigger: fig, start: 'top bottom', end: 'bottom top', scrub: true } }
      );
    }
  });

  /* la nuit tombe : blanc papier → noir cinéma */
  gsap.fromTo(
    'body',
    { backgroundColor: '#f5f1ea', color: '#16140f' },
    {
      backgroundColor: '#0a0a0a',
      color: '#f2eee6',
      ease: 'none',
      scrollTrigger: { trigger: '#nuit', start: 'top 75%', end: 'bottom 95%', scrub: true },
    }
  );
  gsap.fromTo(
    '.nuit-cursive',
    { opacity: 0 },
    { opacity: 1, scrollTrigger: { trigger: '#nuit', start: 'top 60%', end: 'center center', scrub: true } }
  );

  /* ————— la pellicule : scroll épinglé, on avance vers la droite ————— */
  const N = FILM.length;
  const titleEl = document.querySelector('.film-title');
  const counterEl = document.querySelector('.film-counter');
  const stripInner = document.querySelector('.strip-inner');
  const thumbs = [...document.querySelectorAll('.strip-inner img')];
  const fallbacks = document.querySelectorAll('.screen .fallback');
  let currentIdx = -1;

  const fbFilter = (idx) => (FILM[idx].color ? 'contrast(1.03)' : 'grayscale(1) contrast(1.06)');

  /* numéral romain, quel que soit le nombre de photos ajoutées */
  const romain = (n) => {
    const table = [[50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']];
    let s = '';
    for (const [v, r] of table) while (n >= v) { s += r; n -= v; }
    return s;
  };

  const setCaption = (idx) => {
    if (idx === currentIdx) return;
    currentIdx = idx;
    gsap.fromTo(titleEl, { opacity: 0, y: 8 }, { opacity: 1, y: 0, duration: 0.45 });
    titleEl.textContent = `${romain(idx + 1)}. ${FILM[idx].title}`;
    counterEl.textContent = `№ ${String(idx + 1).padStart(2, '0')} / ${String(N).padStart(2, '0')}`;
    thumbs.forEach((th, k) => th.classList.toggle('active', k === idx));
  };
  setCaption(0);

  if (!hasGL) {
    fallbacks[0].src = FILM[0].src;
    fallbacks[0].style.opacity = 1;
    fallbacks[0].style.filter = fbFilter(0);
    fallbacks[1].src = FILM[1].src;
    fallbacks[1].style.filter = fbFilter(1);
  }

  const setFilmProgress = (p) => {
    const seg = p * (N - 1);
    const i = Math.min(N - 2, Math.floor(seg));
    const f = seg - i;
    const HOLD = 0.38; /* on contemple un peu, puis la brûlure prend son temps */
    let t = f <= HOLD ? 0 : (f - HOLD) / (1 - HOLD);
    t = t * t * (3 - 2 * t);

    if (hasGL) {
      burn.setPair(i, i + 1);
      burn.setT(t);
    } else {
      fallbacks[0].src = FILM[i].src;
      fallbacks[0].style.filter = fbFilter(i);
      fallbacks[1].src = FILM[i + 1].src;
      fallbacks[1].style.filter = fbFilter(i + 1);
      fallbacks[1].style.opacity = t;
    }
    setCaption(t > 0.5 ? i + 1 : i);

    /* la bande avance vers la droite */
    const max = stripInner.scrollWidth - stripInner.parentElement.clientWidth;
    gsap.set(stripInner, { x: -max * p });
  };

  /* progression lissée (scrub) : la brûlure suit le scroll avec de l'inertie,
     et chaque transition occupe ~1,6 hauteur d'écran de scroll */
  const filmProg = { p: 0 };
  gsap.to(filmProg, {
    p: 1,
    ease: 'none',
    onUpdate: () => setFilmProgress(filmProg.p),
    scrollTrigger: {
      trigger: '#pellicule',
      start: 'top top',
      end: () => `+=${(N - 1) * window.innerHeight * (reduceMotion ? 0.5 : 1.6)}`,
      pin: true,
      scrub: 1.4,
      onToggle: (self) => {
        if (!hasGL) return;
        if (self.isActive) burn.start();
        else burn.stop();
      },
    },
  });

  window.addEventListener('resize', () => {
    burn.resize();
    burn.render(performance.now());
  });

  initCroquis();

  /* à propos + contact */
  gsap.from('.apropos-text > *', {
    opacity: 0,
    y: 36,
    stagger: 0.1,
    duration: 0.9,
    ease: 'power3.out',
    scrollTrigger: { trigger: '#apropos', start: 'top 65%' },
  });
  gsap.from('.contact-big, .contact-mail', {
    opacity: 0,
    y: 40,
    stagger: 0.12,
    duration: 1,
    ease: 'power3.out',
    scrollTrigger: { trigger: '#contact', start: 'top 70%' },
  });

  ScrollTrigger.refresh();
}

/* ————— croquis baimiao : lotus du hero, iris de Mallarmé ————— */
function initCroquis() {
  const lotus = document.querySelector('.hero-croquis');
  const silence = document.querySelector('.silence-croquis');
  const legende = document.querySelector('.croquis-legende');

  if (reduceMotion) {
    /* version immobile : dessins simplement visibles */
    gsap.set('.croquis .trait', { strokeDashoffset: 0 });
    gsap.set('.croquis .goutte, .croquis .onde', { opacity: 0 });
    if (legende) gsap.set(legende, { opacity: 0.75 });
    return;
  }

  /* — le lotus fleurit, la feuille se balance, une goutte tombe — */
  if (lotus) {
    const traits = lotus.querySelectorAll('.trait:not(.goutte):not(.onde)');
    const petales = lotus.querySelectorAll('.petale');
    const goutte = lotus.querySelector('.goutte');
    const onde = lotus.querySelector('.onde');

    gsap.set(petales, { rotation: (i, el) => +el.dataset.ferme }); /* bouton fermé */
    gsap.set([goutte, onde], { strokeDashoffset: 0, opacity: 0 });

    const drip = gsap.timeline({ repeat: -1, repeatDelay: 3.2, paused: true });
    drip
      .fromTo(goutte, { y: -115, opacity: 0 }, { y: 0, opacity: 0.9, duration: 1.05, ease: 'power2.in' })
      .to(goutte, { opacity: 0, duration: 0.15 })
      .fromTo(
        onde,
        { scale: 0.2, opacity: 0.7, transformOrigin: '50% 50%' },
        { scale: 1, opacity: 0, duration: 1.2, ease: 'power1.out' },
        '<'
      );

    gsap
      .timeline({ delay: 0.8 })
      .to(traits, { strokeDashoffset: 0, duration: 2.4, stagger: 0.13, ease: 'power2.inOut' })
      .to(petales, { rotation: 0, duration: 3.4, stagger: 0.12, ease: 'power2.inOut' }, '-=1.1') /* floraison */
      .add(() => {
        drip.play();
        gsap.to(lotus.querySelector('.feuille-lotus'), {
          rotation: 2, transformOrigin: '50% 95%', duration: 4.2, yoyo: true, repeat: -1, ease: 'sine.inOut',
        });
        gsap.to(lotus.querySelector('.fleur-lotus'), {
          rotation: 1.2, transformOrigin: '50% 100%', duration: 3.6, yoyo: true, repeat: -1, ease: 'sine.inOut',
        });
      });
  }

  /* — l'iris se dessine, on contemple, un pétale s'échappe, tout s'efface — */
  if (silence) {
    const traits = silence.querySelectorAll('.trait');
    const libre = silence.querySelector('.iris-libre');

    const tl = gsap.timeline({ repeat: -1, repeatDelay: 1.8, paused: true });
    tl.set(traits, { strokeDashoffset: 1, opacity: 1 })
      .set(libre, { x: 0, y: 0, rotation: 0 })
      .to(traits, { strokeDashoffset: 0, duration: 2.8, stagger: 0.16, ease: 'power2.inOut' })
      .to({}, { duration: 2 }) /* contemplation */
      .to(libre, { x: -36, y: 74, rotation: -40, opacity: 0, duration: 2.6, ease: 'sine.in' })
      .to(traits, { opacity: 0, duration: 2, ease: 'power2.in' }, '<+0.7'); /* l'absente… */

    ScrollTrigger.create({
      trigger: silence,
      start: 'top 78%',
      once: true,
      onEnter: () => {
        tl.play();
        if (legende) gsap.to(legende, { opacity: 0.75, duration: 1.8, delay: 2.4 });
      },
    });
  }
}
