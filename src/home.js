import { hasWebGL, onHeroScroll, whenNear } from './common.js';

if (hasWebGL) {
  import('./hero.js').then(({ createHero }) => {
    const hero = createHero(document.getElementById('hero-canvas'));
    document.documentElement.classList.add('hero-ready');
    onHeroScroll((p) => hero.setScroll(p));
  }).catch((error) => console.error('Hero scene failed, showing the flat logo.', error));

  const pit = document.getElementById('pit-canvas');
  whenNear(pit, '700px', async () => {
    const { createPit } = await import('./pit.js');
    const scene = createPit(pit);
    document.getElementById('pit-add').addEventListener('click', () => scene.add());
  });
} else {
  document.getElementById('pit-canvas').hidden = true;
  document.getElementById('pit-add').hidden = true;
}

const members = [...document.querySelectorAll('.member')];
members.forEach((m) => m.addEventListener('click', () => {
  const open = m.getAttribute('aria-expanded') !== 'true';
  members.forEach((o) => o.setAttribute('aria-expanded', String(o === m && open)));
}));
