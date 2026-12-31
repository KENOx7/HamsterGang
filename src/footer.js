import { hasWebGL, whenNear } from './common.js';

const pit = document.getElementById('pit-canvas'), add = document.getElementById('pit-add');
if (hasWebGL) {
  whenNear(pit, '700px', async () => {
    const { createPit } = await import('./pit.js');
    const scene = createPit(pit);
    add.addEventListener('click', () => scene.add());
  });
} else {
  pit.hidden = add.hidden = true;
}
