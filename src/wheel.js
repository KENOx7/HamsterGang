import * as THREE from 'three';
import { createHamster, solid } from './crew.js';
import { createLogoKit } from './hamster3d.js';
import { createRenderer, lightRig, runWhileVisible, reducedMotion } from './util3d.js';

const R = 318, DEPTH = 250, RUNGS = 20;

/** Jam time: a hamster in its wheel. Scrolling makes it run faster, a click sends it all the way round. */
export function createWheel(canvas) {
  const renderer = createRenderer(canvas);
  const scene = new THREE.Scene();
  lightRig(scene, renderer, { shadow: 1024, size: 560 });
  const camera = new THREE.PerspectiveCamera(20, 1, 100, 8000);
  const { vinyl } = createLogoKit();
  const mint = vinyl(0x66c69f), lilac = vinyl(0xd197db), paper = vinyl(0xfff4dc), yellow = vinyl(0xfbd44f), HALF = DEPTH / 2;
  const stage = new THREE.Group(), wheel = new THREE.Group();
  stage.rotation.y = -0.5;
  scene.add(stage); stage.add(wheel);

  const bar = (length, r = 17) => new THREE.CapsuleGeometry(r, length, 8, 16);
  for (const s of [-1, 1]) {
    stage.add(solid(bar(400, 15).rotateZ(s * 0.52).translate(s * 105, -196, -HALF - 62), lilac));
    stage.add(solid(bar(DEPTH + 60).rotateX(Math.PI / 2).translate(s * 210, -R - 58, -30), lilac));
    wheel.add(solid(new THREE.TorusGeometry(R, 17, 14, 90).translate(0, 0, s * HALF), mint));
  }
  for (const z of [-HALF - 62, HALF]) stage.add(solid(bar(420).rotateZ(Math.PI / 2).translate(0, -R - 58, z), lilac));
  for (let i = 0; i < 3; i++) wheel.add(solid(new THREE.CylinderGeometry(9, 9, R * 2, 12).rotateZ(i * Math.PI / 3).translate(0, 0, -HALF - 14), mint, 5));
  wheel.add(solid(new THREE.CylinderGeometry(40, 40, 44, 32).rotateX(Math.PI / 2).translate(0, 0, -HALF - 26), lilac));
  for (let i = 0; i < RUNGS; i++) {
    const a = i / RUNGS * Math.PI * 2;
    wheel.add(solid(new THREE.CylinderGeometry(8, 8, DEPTH, 12).rotateX(Math.PI / 2).translate(Math.cos(a) * R, Math.sin(a) * R, 0), i % 5 ? paper : yellow, 5));
  }

  const pivot = new THREE.Group(), runner = createHamster('yellow', 'run'), body = new THREE.Group();
  body.scale.setScalar(0.94); body.position.y = -R + 14; body.rotation.y = 1.05;
  body.add(runner.root); pivot.add(body); stage.add(pivot);

  const resize = () => {
    const { clientWidth: w, clientHeight: h } = canvas;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    const half = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const distance = Math.max(800 / (2 * half * camera.aspect), 800 / (2 * half));
    camera.position.set(0, -20 + distance * 0.1, distance); camera.lookAt(0, -26, 0);
    camera.updateProjectionMatrix();
  };
  new ResizeObserver(resize).observe(canvas); resize();

  let speed = 2, boost = 0, stride = 0, loop = 1, lastY = scrollY;
  canvas.addEventListener('click', () => { boost = 7; if (loop >= 1) loop = 0; });
  runWhileVisible(canvas, (dt, now) => {
    boost = Math.min(7, boost * Math.exp(-dt * 1.1) + Math.abs(scrollY - lastY) * 0.012); lastY = scrollY;
    speed += ((reducedMotion ? 0 : 2 + boost) - speed) * Math.min(1, dt * 4);
    stride += speed * dt * 3.4;
    wheel.rotation.z -= speed * dt * 0.62;
    if (loop < 1) loop = Math.min(1, loop + dt / 0.95);
    pivot.rotation.z = -Math.PI * 2 * (loop < 0.5 ? 2 * loop * loop : 1 - 2 * (1 - loop) ** 2);
    runner.update(dt, now, { x: -0.75, y: 0.05 });
    runner.run(stride, reducedMotion ? 0.4 : Math.min(1, 0.75 + speed * 0.05));
    renderer.render(scene, camera);
  });
}
