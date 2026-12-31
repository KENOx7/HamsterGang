import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { createHamster, solid } from './crew.js';
import { createLogoKit } from './hamster3d.js';
import { createRenderer, lightRig, runWhileVisible, reducedMotion } from './util3d.js';

const W = 560, H = 236, D = 300;

/** The next game: a cardboard box with the whole gang arguing inside. */
export function createBox(canvas) {
  const renderer = createRenderer(canvas);
  const scene = new THREE.Scene();
  lightRig(scene, renderer, { shadow: 512, size: 520 });
  const camera = new THREE.PerspectiveCamera(22, 1, 100, 6000);
  const { vinyl } = createLogoKit();
  const card = vinyl(0xe0a367, { roughness: 0.9, clearcoat: 0 }), inside = vinyl(0xa86f3e, { roughness: 1, clearcoat: 0 });
  const box = new THREE.Group(); scene.add(box);
  const board = (parent, w, h, d, x, y, z, material = card) => parent.add(solid(new RoundedBoxGeometry(w, h, d, 2, 3).translate(x, y, z), material, 5));
  board(box, W, H, 10, 0, H / 2, D / 2); board(box, W, H, 10, 0, H / 2, -D / 2, inside);
  board(box, 10, H, D, -W / 2, H / 2, 0); board(box, 10, H, D, W / 2, H / 2, 0);
  const flaps = [[0, D / 2, 1.25, 0, W - 12, 84, 0, 42], [-W / 2, 0, 0, 0.5, 112, D - 12, -56, 0], [W / 2, 0, 0, -0.5, 112, D - 12, 56, 0], [0, -D / 2, -0.7, 0, W - 12, 84, 0, -42]].map(([x, z, rx, rz, w, d, cx, cz]) => {
    const hinge = new THREE.Group(); hinge.position.set(x, H, z); hinge.rotation.set(rx, 0, rz); box.add(hinge);
    board(hinge, w, 8, d, cx, 0, cz);
    return hinge;
  });
  const gang = [['yellow', -188, 66, -62], ['black', 62, 66, -62], ['mint', -66, 40, 48], ['lilac', 184, 40, 48]].map(([name, x, y, z], i) => {
    const hamster = createHamster(name, 'idle'), place = new THREE.Group();
    place.scale.setScalar(0.62); place.position.set(x, y, z); place.add(hamster.root); box.add(place);
    return { hamster, x, turn: 1 + i * 0.9 };
  });

  // the mark on the front, in the site's own lettering
  const art = document.createElement('canvas'); art.width = art.height = 256;
  const map = new THREE.CanvasTexture(art); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4;
  const mark = new THREE.Mesh(new THREE.PlaneGeometry(148, 148), new THREE.MeshBasicMaterial({ map, transparent: true }));
  mark.position.set(0, H / 2 - 34, D / 2 + 6); box.add(mark);
  document.fonts.load('200px "Cherry Bomb One"', '?').then(() => {
    const c = art.getContext('2d');
    c.font = '230px "Cherry Bomb One"'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
    c.lineWidth = 34; c.strokeStyle = '#000100'; c.strokeText('?', 128, 138); c.fillStyle = '#d197db'; c.fillText('?', 128, 138);
    map.needsUpdate = true;
  });

  const resize = () => {
    const { clientWidth: w, clientHeight: h } = canvas;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    const half = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const distance = Math.max(790 / (2 * half * camera.aspect), 600 / (2 * half));
    camera.position.set(0, 225 + distance * 0.2, distance); camera.lookAt(0, 225, 0);
    camera.updateProjectionMatrix();
  };
  new ResizeObserver(resize).observe(canvas); resize();

  let jolt = 0;
  canvas.addEventListener('click', () => { jolt = 1; gang.forEach((g, i) => setTimeout(() => g.hamster.poke(), i * 70)); });
  const look = { x: 0, y: 0.1 };
  runWhileVisible(canvas, (dt, now) => {
    gang.forEach((g, i) => {
      g.turn -= dt;
      if (g.turn < 0 && !reducedMotion) { g.turn = 2.6 + Math.random() * 2.4; g.hamster.poke(); jolt = Math.max(jolt, 0.5); }
      const talking = g.turn > 2.2 && !reducedMotion;
      look.x = (g.x < 0 ? 0.8 : -0.8) * (Math.sin(now * 0.5 + i) * 0.4 + 0.6) + (talking ? Math.sin(now * 16) * 0.25 : 0);
      g.hamster.update(dt, now, look);
    });
    jolt *= Math.exp(-dt * 3.2);
    box.rotation.set(0, -0.2 + Math.sin(now * 31) * 0.012 * jolt, Math.sin(now * 23) * 0.018 * jolt);
    flaps.forEach((f, i) => { f.position.y = H + Math.abs(Math.sin(now * 17 + i)) * 5 * jolt; });
    renderer.render(scene, camera);
  });
}
