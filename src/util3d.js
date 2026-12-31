import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

export const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

export class Spring {
  constructor(value = 0, stiffness = 170, damping = 16) {
    this.value = value; this.target = value; this.velocity = 0;
    this.stiffness = stiffness; this.damping = damping;
  }
  step(dt) {
    this.velocity += ((this.target - this.value) * this.stiffness - this.velocity * this.damping) * dt;
    this.value += this.velocity * dt;
    return this.value;
  }
}

export function createRenderer(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
  renderer.toneMapping = THREE.NoToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.setPixelRatio(Math.min(devicePixelRatio, innerWidth < 760 ? 1.75 : 1.5));
  return renderer;
}

const environments = new WeakMap();
export function studioEnvironment(renderer) {
  if (environments.has(renderer)) return environments.get(renderer);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const texture = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  pmrem.dispose();
  environments.set(renderer, texture);
  return texture;
}

/** The warm key light and violet rim every scene shares. */
export function lightRig(scene, renderer, { shadow = 0, size = 600 } = {}) {
  scene.environment = studioEnvironment(renderer);
  scene.environmentIntensity = 0.42;
  const key = new THREE.DirectionalLight(0xfff1d8, 1.75);
  key.position.set(-500, 900, 1100);
  if (shadow) {
    key.castShadow = true;
    key.shadow.mapSize.set(shadow, shadow);
    Object.assign(key.shadow.camera, { left: -size, right: size, top: size, bottom: -size, near: 100, far: 3000 });
    key.shadow.bias = -0.0008; key.shadow.normalBias = 3; key.shadow.radius = 5;
  }
  const rim = new THREE.DirectionalLight(0xc58cff, 2.4);
  rim.position.set(700, 300, -600);
  scene.add(key, rim, new THREE.HemisphereLight(0xe7d5ff, 0x6b4a8c, 0.8));
  return key;
}

/** Runs `frame(dt, time)` only while the element is on screen and the tab is visible. */
export function runWhileVisible(element, frame) {
  let onScreen = false, raf = 0, last = 0;
  const tick = (now) => {
    raf = requestAnimationFrame(tick);
    const dt = Math.min((now - last) / 1000, 1 / 12);
    last = now;
    frame(dt, now / 1000);
  };
  const update = () => {
    const active = onScreen && !document.hidden;
    if (active && !raf) { last = performance.now(); raf = requestAnimationFrame(tick); }
    if (!active && raf) { cancelAnimationFrame(raf); raf = 0; }
  };
  new IntersectionObserver(([entry]) => { onScreen = entry.isIntersecting; update(); }, { rootMargin: '80px' }).observe(element);
  document.addEventListener('visibilitychange', update);
}
