import { hasWebGL, onHeroScroll, whenNear } from './common.js';
import './footer.js';

const members = [...document.querySelectorAll('.member')];
members.forEach((m) => m.addEventListener('click', () => {
  const open = m.getAttribute('aria-expanded') !== 'true';
  members.forEach((o) => o.setAttribute('aria-expanded', String(o === m && open)));
}));

if (hasWebGL) {
  const root = document.documentElement;
  import('./hero.js').then(({ createHero }) => {
    const hero = createHero(document.getElementById('hero-canvas'), { onReady: () => root.classList.add('hero-ready') });
    onHeroScroll((p) => hero.setScroll(p));
  }).catch((error) => console.error('Hero scene failed, keeping the still picture.', error));

  const scene = (id, margin, run) => {
    const canvas = document.getElementById(id);
    whenNear(canvas, margin, () => run(canvas).then(() => canvas.classList.add('ready')).catch((error) => console.error(`${id} failed.`, error)));
  };
  scene('box-canvas', '500px', async (c) => (await import('./box.js')).createBox(c));
  scene('wheel-canvas', '500px', async (c) => (await import('./wheel.js')).createWheel(c));
  scene('lineup-canvas', '600px', async (c) => {
    (await import('./lineup.js')).createLineup(c, members);
    requestAnimationFrame(() => requestAnimationFrame(() => root.classList.add('lineup-ready')));
  });
}
