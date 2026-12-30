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

export function studioEnvironment(renderer) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const texture = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  pmrem.dispose();
  return texture;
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
