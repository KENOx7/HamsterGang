import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { createRenderer, studioEnvironment, runWhileVisible, reducedMotion } from '../../util3d.js';

const AXIS = new THREE.Vector3(0, 0, 0.05); // the spit, in model space
const TRAY_Y = 0.135;
const MAX_SLICES = 36;

/** The doner machine from the game, with meat you can really carve. */
export function createDoner(canvas, { onSlice, onReady } = {}) {
  const renderer = createRenderer(canvas);
  const scene = new THREE.Scene();
  scene.environment = studioEnvironment(renderer);
  scene.environmentIntensity = 0.7;
  const camera = new THREE.PerspectiveCamera(26, 1, 0.1, 20);

  const key = new THREE.DirectionalLight(0xffe2bd, 4.2);
  key.position.set(-1.2, 2.2, 2.4);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  Object.assign(key.shadow.camera, { left: -1, right: 1, top: 1.4, bottom: -0.4, near: 0.5, far: 6 });
  key.shadow.bias = -0.0006; key.shadow.normalBias = 0.01;
  const ember = new THREE.PointLight(0xff5a1c, 1.6, 1.6, 1.6);
  ember.position.set(0, 0.6, -0.08);
  const lilac = new THREE.DirectionalLight(0xc99cff, 1.4);
  lilac.position.set(2.5, 1, 0.4);
  scene.add(key, ember, lilac);

  const model = new THREE.Group();
  scene.add(model);
  const spit = new THREE.Group();
  spit.position.copy(AXIS);
  model.add(spit);

  let meat = null, emberMaterial = null, sliceShapes = [];
  let original, welded, colors;
  const slices = [];

  new GLTFLoader().load('/models/doner.glb', ({ scene: gltf }) => {
    gltf.updateMatrixWorld(true);
    const parts = [];
    gltf.traverse((o) => { if (o.isMesh) parts.push(o); });
    for (const part of parts) {
      const geometry = part.geometry.clone().applyMatrix4(part.matrixWorld);
      const name = part.name || part.parent.name;
      if (name.startsWith('Slice')) {
        geometry.center(); sliceShapes.push([geometry, part.material]); continue;
      }
      const mesh = new THREE.Mesh(geometry, part.material);
      mesh.receiveShadow = true;
      mesh.castShadow = !name.includes('Ember');
      if (name.includes('Ember')) {
        emberMaterial = part.material;
        emberMaterial.emissive = new THREE.Color(0xff4a12);
      }
      if (name === 'Meat' || name === 'Skewer') {
        geometry.translate(-AXIS.x, 0, -AXIS.z);
        spit.add(mesh);
        if (name === 'Meat') prepareMeat(mesh);
      } else model.add(mesh);
    }
    onReady?.();
  });

  function prepareMeat(mesh) {
    meat = mesh;
    const pos = mesh.geometry.attributes.position;
    original = pos.array.slice();
    colors = new Float32Array(pos.count * 3).fill(1);
    mesh.geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    mesh.material = mesh.material.clone();
    mesh.material.vertexColors = true;
    // vertices split by UV seams share one smooth normal, otherwise carving opens visible cracks of light
    const map = new Map(); welded = new Uint32Array(pos.count);
    for (let i = 0; i < pos.count; i++) {
      const k = `${Math.round(pos.getX(i) * 1e4)},${Math.round(pos.getY(i) * 1e4)},${Math.round(pos.getZ(i) * 1e4)}`;
      if (!map.has(k)) map.set(k, map.size);
      welded[i] = map.get(k);
    }
    welded.unique = map.size;
  }

  const sums = [];
  function refreshNormals() {
    const g = meat.geometry; g.computeVertexNormals();
    const n = g.attributes.normal.array;
    const sum = (sums[0] ||= new Float32Array(welded.unique * 3)); sum.fill(0);
    for (let i = 0; i < welded.length; i++) for (let k = 0; k < 3; k++) sum[welded[i] * 3 + k] += n[i * 3 + k];
    for (let i = 0; i < welded.length; i++) {
      const j = welded[i] * 3, l = Math.hypot(sum[j], sum[j + 1], sum[j + 2]) || 1;
      n[i * 3] = sum[j] / l; n[i * 3 + 1] = sum[j + 1] / l; n[i * 3 + 2] = sum[j + 2] / l;
    }
    g.attributes.normal.needsUpdate = true;
  }

  /** Shave the meat around a point given in spit space. */
  function shave(point, amount) {
    const p = meat.geometry.attributes.position, a = p.array;
    const angle = Math.atan2(point.x, point.z);
    for (let i = 0; i < p.count; i++) {
      const dy = (a[i * 3 + 1] - point.y) / 0.075;
      if (dy > 1 || dy < -1) continue;
      const ox = original[i * 3], oz = original[i * 3 + 2], full = Math.hypot(ox, oz);
      if (full < 0.03) continue;
      let da = Math.atan2(ox, oz) - angle;
      da = Math.atan2(Math.sin(da), Math.cos(da)) / 0.62;
      const d = da * da + dy * dy;
      if (d > 1) continue;
      const now = Math.hypot(a[i * 3], a[i * 3 + 2]);
      const next = Math.max(full * 0.5, now - amount * (1 - d));
      a[i * 3] = (ox / full) * next; a[i * 3 + 2] = (oz / full) * next;
      const c = 1 - (1 - d) * 0.5;
      colors[i * 3] = Math.min(1.35, colors[i * 3] + (1 - d) * 0.12);
      colors[i * 3 + 1] = Math.max(0.8 * c + 0.2, colors[i * 3 + 1] - (1 - d) * 0.03);
      colors[i * 3 + 2] = Math.max(0.7 * c + 0.2, colors[i * 3 + 2] - (1 - d) * 0.04);
    }
    p.needsUpdate = true; meat.geometry.attributes.color.needsUpdate = true;
    dirty = true;
  }

  function dropSlice(world) {
    if (!sliceShapes.length) return;
    let s = slices.length < MAX_SLICES ? null : slices.shift();
    const [geometry, material] = sliceShapes[Math.floor(Math.random() * sliceShapes.length)];
    if (s) scene.remove(s.mesh);
    const mesh = new THREE.Mesh(geometry, material);
    mesh.scale.setScalar(1.25 + Math.random() * 0.45);
    mesh.position.copy(world); mesh.position.z += 0.02;
    mesh.rotation.set(Math.PI / 2, Math.random() * 6, Math.random() * 0.8);
    mesh.castShadow = mesh.receiveShadow = true;
    scene.add(mesh);
    s = { mesh, v: new THREE.Vector3((Math.random() - 0.5) * 0.25, 0.25, 0.28 + Math.random() * 0.22), spin: new THREE.Vector3(Math.random() * 8 - 4, Math.random() * 6 - 3, 0), rest: false,
      floor: TRAY_Y + Math.min(slices.length, 24) * 0.0016 };
    slices.push(s);
    onSlice?.();
  }

  // ---- knife
  const knife = new THREE.Group();
  {
    const blade = new THREE.Shape();
    blade.moveTo(0, 0); blade.lineTo(0.4, 0.004); blade.quadraticCurveTo(0.45, 0.012, 0.43, 0.034); blade.lineTo(0, 0.04); blade.closePath();
    const steel = new THREE.MeshStandardMaterial({ color: 0xdfe5ea, metalness: 0.9, roughness: 0.22 });
    const b = new THREE.Mesh(new THREE.ExtrudeGeometry(blade, { depth: 0.002, bevelEnabled: false }), steel);
    const handle = new THREE.Mesh(new THREE.CapsuleGeometry(0.017, 0.1, 6, 14).rotateZ(Math.PI / 2), new THREE.MeshPhysicalMaterial({ color: 0xfbd44f, roughness: 0.4, clearcoat: 0.6 }));
    handle.position.set(-0.065, 0.02, 0.001);
    b.castShadow = handle.castShadow = true;
    knife.add(b, handle);
    knife.visible = false;
    scene.add(knife);
  }
  const knifeGoal = new THREE.Vector3();

  // ---- input
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  let enabled = false, dragging = false, lastHit = null, travelled = 0, dirty = false, auto = 0;
  const hitAt = (e) => {
    if (!meat) return null;
    const r = canvas.getBoundingClientRect();
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    return ray.intersectObject(meat, false)[0]?.point ?? null;
  };
  const carveTo = (point) => {
    const local = spit.worldToLocal(point.clone());
    if (lastHit) {
      const down = lastHit.y - point.y;
      if (down > 0) {
        shave(local, Math.min(0.011, down * 0.32));
        travelled += down;
        if (travelled > 0.085) { travelled = 0; dropSlice(point); }
      }
    }
    lastHit = point;
  };
  canvas.addEventListener('pointerdown', (e) => {
    if (!enabled) return;
    dragging = true; travelled = 0.03; lastHit = hitAt(e); canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!enabled) return;
    const point = hitAt(e);
    if (point) { knifeGoal.copy(point); knife.visible = true; }
    if (dragging && point) carveTo(point);
    if (dragging && !point) lastHit = null;
  });
  const release = () => { dragging = false; lastHit = null; };
  canvas.addEventListener('pointerup', release);
  canvas.addEventListener('pointercancel', release);
  canvas.addEventListener('pointerleave', () => { if (!dragging && !auto) knife.visible = false; });

  const resize = () => {
    const { clientWidth: w, clientHeight: h } = canvas;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    const half = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const d = Math.max(1.24 / (2 * half), 0.74 / (2 * half * camera.aspect));
    camera.position.set(0.12, 0.84, d + 0.3);
    camera.lookAt(0, 0.592, 0);
    camera.updateProjectionMatrix();
  };
  new ResizeObserver(resize).observe(canvas); resize();

  const probe = new THREE.Vector3();
  const frame = (dt, now) => {
    if (meat) {
      spit.rotation.y += dt * (reducedMotion ? 0.12 : dragging ? 0.18 : 0.42);
      if (auto > 0) { // keyboard / button carving: one clean downward stroke
        auto = Math.max(0, auto - dt / 0.42);
        probe.set(0, 0.36 + 0.42 * auto, 0.6);
        ray.set(probe, new THREE.Vector3(0, 0, -1));
        const hit = ray.intersectObject(meat, false)[0]?.point;
        if (hit) { knifeGoal.copy(hit); knife.visible = true; shave(spit.worldToLocal(hit.clone()), 0.004); if (auto < 0.5 && !autoDropped) { autoDropped = true; dropSlice(hit); } }
      }
      if (dirty) { refreshNormals(); dirty = false; }
    }
    if (emberMaterial) { const f = 2.1 + Math.sin(now * 7) * 0.2 + Math.sin(now * 17.3) * 0.12; emberMaterial.emissiveIntensity = f; ember.intensity = f * 0.75; }
    if (knife.visible) {
      const swing = dragging || auto ? 0 : 0.04;
      knife.position.lerp(probe.set(knifeGoal.x + 0.1, knifeGoal.y - 0.02, knifeGoal.z + 0.012 + swing), Math.min(1, dt * 22));
      knife.rotation.set(0.25, Math.PI + 0.12, dragging || auto ? 0.25 : 0.12);
    }
    for (const s of slices) {
      if (s.rest) continue;
      s.v.y -= 3.4 * dt; s.v.x *= 0.99;
      s.mesh.position.addScaledVector(s.v, dt);
      s.mesh.rotation.x += s.spin.x * dt; s.mesh.rotation.y += s.spin.y * dt;
      s.mesh.position.x = THREE.MathUtils.clamp(s.mesh.position.x, -0.24, 0.24);
      s.mesh.position.z = Math.min(s.mesh.position.z, 0.31);
      if (s.mesh.position.y < s.floor) { s.mesh.position.y = s.floor; s.mesh.rotation.x = Math.random() * 0.3 - 0.15; s.mesh.rotation.z = Math.random() * 0.3 - 0.15; s.rest = true; }
    }
    renderer.render(scene, camera);
  };
  let autoDropped = false;
  runWhileVisible(canvas, frame);

  return {
    frame,
    enable(v) { enabled = v; canvas.classList.toggle('is-carving', v); if (!v) { release(); knife.visible = false; } },
    carveOnce() { if (!auto && enabled) { autoDropped = false; auto = 1; } },
    /** Take the finished slices off the tray and let the meat grow back a little for the next customer. */
    clearTray() {
      slices.splice(0).forEach((s) => scene.remove(s.mesh));
      if (!meat) return;
      const a = meat.geometry.attributes.position.array;
      for (let i = 0; i < a.length; i++) a[i] += (original[i] - a[i]) * 0.65;
      for (let i = 0; i < colors.length; i++) colors[i] += (1 - colors[i]) * 0.65;
      meat.geometry.attributes.position.needsUpdate = meat.geometry.attributes.color.needsUpdate = true;
      dirty = true;
    },
  };
}
