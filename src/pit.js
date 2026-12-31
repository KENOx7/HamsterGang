import * as THREE from 'three';
import { createLogoKit, HAMSTERS } from './hamster3d.js';
import { createRenderer, studioEnvironment, runWhileVisible } from './util3d.js';

const HEIGHT = 10;          // world units shown vertically
const GRAVITY = 26, BOUNCE = 0.42, MAX = 26;

/** A pile of hamsters you can grab and throw. Circles in a plane, drawn as full 3D heads. */
export function createPit(canvas) {
  const renderer = createRenderer(canvas);
  const scene = new THREE.Scene();
  scene.environment = studioEnvironment(renderer);
  scene.environmentIntensity = 0.45;
  const camera = new THREE.PerspectiveCamera(24, 1, 1, 100);
  const key = new THREE.DirectionalLight(0xfff1d8, 1.9);
  key.position.set(-5, 14, 12);
  key.castShadow = true; key.shadow.mapSize.set(1024, 1024); key.shadow.bias = -0.001; key.shadow.normalBias = 0.05;
  scene.add(key, key.target, new THREE.HemisphereLight(0xe7d5ff, 0x6b4a8c, 0.8));

  const kit = createLogoKit();
  const kinds = HAMSTERS.map((h) => kit.mergedHead(h).map(({ geometry, material }) => {
    geometry.scale(1 / h.radius, 1 / h.radius, 1 / h.radius);
    const mesh = new THREE.InstancedMesh(geometry, material, MAX);
    mesh.count = 0; mesh.frustumCulled = false;
    mesh.castShadow = mesh.receiveShadow = !!material.isMeshPhysicalMaterial;
    scene.add(mesh);
    return mesh;
  }));

  let half = 10;
  const balls = [];
  let turn = 0;
  const add = (x = (Math.random() - 0.5) * half * 1.4, y = HEIGHT + 2 + Math.random() * 3) => {
    if (balls.length >= MAX) balls.shift();
    const r = (half < 5 ? 0.82 : 1.05) + Math.random() * 0.4;
    balls.push({ kind: turn++ % kinds.length, r, x, y, vx: (Math.random() - 0.5) * 5, vy: 0, spin: new THREE.Vector3((Math.random() - 0.5) * 5, (Math.random() - 0.5) * 5, (Math.random() - 0.5) * 5),
      q: new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5)), rest: new THREE.Quaternion().setFromEuler(new THREE.Euler((Math.random() - 0.7) * 0.3, (Math.random() - 0.5) * 0.7, (Math.random() - 0.5) * 0.7)) });
  };

  const resize = () => {
    const { clientWidth: w, clientHeight: h } = canvas;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    half = (HEIGHT * camera.aspect) / 2;
    camera.position.set(0, HEIGHT / 2, HEIGHT / 2 / Math.tan(THREE.MathUtils.degToRad(12)));
    camera.updateProjectionMatrix();
    Object.assign(key.shadow.camera, { left: -half - 4, right: half + 4, top: 14, bottom: -8, near: 1, far: 40 });
    key.shadow.camera.updateProjectionMatrix();
  };
  new ResizeObserver(resize).observe(canvas); resize();
  for (let i = 0, n = half < 5 ? 9 : 15; i < n; i++) add(undefined, 6 + i * 1.6);

  // ---- grab and throw
  const pointer = { x: 0, y: 0 };
  let held = null;
  const place = (e) => {
    const r = canvas.getBoundingClientRect();
    pointer.x = ((e.clientX - r.left) / r.width - 0.5) * 2 * half; pointer.y = (1 - (e.clientY - r.top) / r.height) * HEIGHT;
  };
  const under = () => balls.findLast((b) => Math.hypot(b.x - pointer.x, b.y - pointer.y) < b.r * 1.1);
  // a finger on a hamster drags it, a finger anywhere else still scrolls the page
  canvas.addEventListener('touchstart', (e) => { place(e.changedTouches[0]); if (under()) e.preventDefault(); }, { passive: false });
  canvas.addEventListener('pointerdown', (e) => { place(e); held = under() ?? null; if (held) { canvas.setPointerCapture(e.pointerId); canvas.style.cursor = 'grabbing'; } });
  canvas.addEventListener('pointermove', (e) => { place(e); if (!held) canvas.style.cursor = under() ? 'grab' : ''; });
  const release = () => { held = null; canvas.style.cursor = ''; };
  canvas.addEventListener('pointerup', release); canvas.addEventListener('pointercancel', release);

  const step = (dt) => {
    for (const b of balls) {
      if (b === held) {
        b.vx += ((pointer.x - b.x) * 220 - b.vx * 26) * dt; b.vy += ((pointer.y - b.y) * 220 - b.vy * 26) * dt;
      } else b.vy -= GRAVITY * dt;
      b.vx = THREE.MathUtils.clamp(b.vx, -34, 34); b.vy = THREE.MathUtils.clamp(b.vy, -34, 34);
      b.x += b.vx * dt; b.y += b.vy * dt;
      if (b.y < b.r) { b.y = b.r; if (b.vy < 0) b.vy *= -(b.vy < -2 ? BOUNCE : 0); b.vx *= 1 - 1.6 * dt; b.spin.z += (-b.vx / b.r - b.spin.z) * Math.min(1, dt * 12); }
      if (b.x < b.r - half) { b.x = b.r - half; b.vx = Math.abs(b.vx) * 0.6; }
      if (b.x > half - b.r) { b.x = half - b.r; b.vx = -Math.abs(b.vx) * 0.6; }
    }
    for (let i = 0; i < balls.length; i++) for (let j = i + 1; j < balls.length; j++) {
      const a = balls[i], b = balls[j], dx = b.x - a.x, dy = b.y - a.y, min = a.r + b.r, d = Math.hypot(dx, dy) || 0.001;
      if (d >= min) continue;
      const nx = dx / d, ny = dy / d, ma = a.r ** 3, mb = b.r ** 3, sum = ma + mb, push = (min - d) * 0.8;
      a.x -= nx * push * mb / sum; a.y -= ny * push * mb / sum; b.x += nx * push * ma / sum; b.y += ny * push * ma / sum;
      const vn = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
      if (vn >= 0) continue;
      const impulse = -(1 + (vn < -2 ? BOUNCE : 0)) * vn / sum;
      a.vx -= impulse * mb * nx; a.vy -= impulse * mb * ny; b.vx += impulse * ma * nx; b.vy += impulse * ma * ny;
      if (vn < -5) { a.spin.set(ny * vn * 0.4, -nx * vn * 0.4, a.spin.z); b.spin.set(-ny * vn * 0.4, nx * vn * 0.4, b.spin.z); }
    }
  };

  const m = new THREE.Matrix4(), p = new THREE.Vector3(), s = new THREE.Vector3(), dq = new THREE.Quaternion(), axis = new THREE.Vector3();
  const counts = kinds.map(() => 0);
  renderer.shadowMap.autoUpdate = false; // every other frame is enough
  let odd = false;
  const frame = (dt) => {
    const n = Math.max(1, Math.ceil(dt * 180));
    for (let i = 0; i < n; i++) step(dt / n);
    counts.fill(0);
    for (const b of balls) {
      const speed = Math.hypot(b.vx, b.vy), w = b.spin.length();
      if (w > 0.001) b.q.premultiply(dq.setFromAxisAngle(axis.copy(b.spin).divideScalar(w), w * dt));
      b.spin.multiplyScalar(Math.max(0, 1 - dt * 1.4));
      if (speed < 1.6) { b.spin.multiplyScalar(Math.max(0, 1 - dt * 5)); b.q.slerp(b.rest, 1 - Math.exp(-dt * 2.6)); } // settle down and glare
      b.q.normalize();
      m.compose(p.set(b.x, b.y, 0), b.q, s.setScalar(b.r));
      const slot = counts[b.kind]++;
      for (const mesh of kinds[b.kind]) mesh.setMatrixAt(slot, m);
    }
    kinds.forEach((meshes, k) => meshes.forEach((mesh) => { mesh.count = counts[k]; mesh.instanceMatrix.needsUpdate = true; }));
    renderer.shadowMap.needsUpdate = odd = !odd;
    renderer.render(scene, camera);
  };
  runWhileVisible(canvas, frame);
  return { add: () => add() };
}
