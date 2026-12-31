import * as THREE from 'three';
import { createHamster } from './crew.js';
import { createRenderer, lightRig, runWhileVisible } from './util3d.js';

export const FRAME = { w: 620, h: 800 };          // the still pictures use the same frame
const UNITS = 596;                                // world height of that frame

/** The camera that both the live scene and the still pictures use. */
export function portraitCamera() {
  const camera = new THREE.PerspectiveCamera(17, FRAME.w / FRAME.h, 200, 4000);
  const distance = UNITS / 2 / Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
  camera.position.set(0, 270 + distance * 0.13, distance);
  camera.lookAt(0, 270, 0);
  camera.updateMatrixWorld();
  return camera;
}

export function portraitScene(renderer, name, job) {
  const scene = new THREE.Scene();
  lightRig(scene, renderer, { shadow: 1024, size: 420 });
  const hamster = createHamster(name, job);
  scene.add(hamster.root);
  return { scene, hamster };
}

/** One canvas behind the four buttons; each hamster is drawn into the box of its own button. */
export function createLineup(canvas, buttons) {
  const renderer = createRenderer(canvas);
  renderer.autoClear = false;
  renderer.setScissorTest(true);
  renderer.shadowMap.autoUpdate = false; // one hamster's shadows per frame, in turn
  let turn = -1;
  const camera = portraitCamera();
  const crew = buttons.map((button) => {
    const item = { button, ...portraitScene(renderer, button.dataset.hamster), box: null };
    button.addEventListener('click', () => item.hamster.poke());
    button.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') item.hamster.poke(); });
    return item;
  });

  const layout = () => {
    const { clientWidth: w, clientHeight: h } = canvas;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    const origin = canvas.getBoundingClientRect();
    for (const item of crew) {
      const r = item.button.querySelector('img').getBoundingClientRect();
      item.box = { x: r.left - origin.left, y: r.top - origin.top, w: r.width, h: r.height };
    }
  };
  new ResizeObserver(layout).observe(canvas);
  layout();

  const pointer = { x: innerWidth / 2, y: innerHeight / 2, at: -1e9 };
  addEventListener('pointermove', (e) => { pointer.x = e.clientX; pointer.y = e.clientY; pointer.at = performance.now(); }, { passive: true });

  const look = { x: 0, y: 0 };
  runWhileVisible(canvas, (dt, now) => {
    const origin = canvas.getBoundingClientRect(), H = canvas.clientHeight, W = canvas.clientWidth, idle = performance.now() - pointer.at > 4000;
    renderer.setScissor(0, 0, W, H); renderer.setViewport(0, 0, W, H); renderer.clear();
    turn++;
    crew.forEach(({ box, scene, hamster }, i) => {
      if (!box) return;
      if (idle) { look.x = Math.sin(now * 0.4 + i) * 0.35; look.y = Math.sin(now * 0.3 + i * 2) * 0.2; } else {
        look.x = (pointer.x - origin.left - box.x - box.w / 2) / (innerWidth * 0.35);
        look.y = -(pointer.y - origin.top - box.y - box.h * 0.36) / (innerHeight * 0.5);
      }
      hamster.update(dt, now, look);
      const padX = box.w * 0.2, padTop = Math.min(box.h * 0.35, Math.max(0, box.y));
      const w = box.w + padX * 2, h = box.h + padTop;
      camera.aspect = box.w / box.h;
      camera.setViewOffset(box.w, box.h, -padX, -padTop, w, h);
      renderer.setViewport(box.x - padX, H - box.y - box.h, w, h);
      renderer.setScissor(box.x - padX, H - box.y - box.h, w, h);
      renderer.clearDepth();
      renderer.shadowMap.needsUpdate = turn < 4 || turn % 4 === i;
      renderer.render(scene, camera);
    });
  });
}
