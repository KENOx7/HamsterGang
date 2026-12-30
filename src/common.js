import '@fontsource/cherry-bomb-one/latin-400.css';
import '@fontsource/cherry-bomb-one/latin-ext-400.css';
import '@fontsource-variable/onest/wght.css';

export const strings = JSON.parse(document.getElementById('strings').textContent);
export const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
export const hasWebGL = (() => { try { return !!document.createElement('canvas').getContext('webgl2'); } catch { return false; } })();

/** Loads a heavy scene once its element is about to scroll into view. */
export function whenNear(element, margin, run) {
  new IntersectionObserver(([entry], observer) => { if (entry.isIntersecting) { observer.disconnect(); run(); } }, { rootMargin: margin }).observe(element);
}

const bar = document.querySelector('.bar'), hero = document.querySelector('.hero');
let lastY = scrollY;
const listeners = [];
export const onHeroScroll = (fn) => { listeners.push(fn); fn(progress()); };
const progress = () => (reduced || !hero ? 0 : Math.min(1, Math.max(0, scrollY / hero.offsetHeight)));
const onScroll = () => {
  if (Math.abs(scrollY - lastY) > 6) { bar.classList.toggle('away', scrollY > lastY && scrollY > innerHeight * 0.5); lastY = scrollY; }
  hero?.style.setProperty('--p', progress().toFixed(4));
  listeners.forEach((fn) => fn(progress()));
};
addEventListener('scroll', onScroll, { passive: true });
onScroll();
if (hero && !reduced && matchMedia('(pointer: fine)').matches) {
  addEventListener('pointermove', (e) => { if (scrollY < innerHeight) hero.style.setProperty('--mx', (e.clientX / innerWidth - 0.5).toFixed(3)); }, { passive: true });
}
