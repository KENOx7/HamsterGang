import { strings as t, hasWebGL, whenNear } from '../../common.js';
import '../../footer.js';
import { createGame } from './game.js';
import { createRecipe } from './recipe.js';

let doner = null;
const game = createGame(t, () => doner);
const canvas = document.getElementById('doner-canvas');
if (hasWebGL) {
  whenNear(canvas, '900px', async () => {
    const { createDoner } = await import('./doner.js');
    doner = createDoner(canvas, {
      onSlice() { game.slice(); document.getElementById('hint').classList.add('gone'); },
      onReady() { canvas.classList.add('ready'); },
    });
    game.refresh();
  });
} else {
  // Without WebGL the button still carves, so the rest of the game stays playable.
  canvas.hidden = true;
  document.getElementById('carve').addEventListener('click', () => game.slice());
}
createRecipe(t);
