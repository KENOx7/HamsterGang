import * as THREE from 'three';
import { createLogoKit, HAMSTERS, LOGO, WHITE } from './hamster3d.js';
import { Spring, createRenderer, studioEnvironment, runWhileVisible, reducedMotion } from './util3d.js';

// Sub-paths of the white path in logo.svg: one entry per letter, the second number is its hole.
const LETTERS = [[18], [22, 25], [16], [12], [13], [17], [15, 23], [14], [19, 24], [21], [20]];

export function createHero(canvas, { onPoke } = {}) {
  const renderer = createRenderer(canvas);
  const scene = new THREE.Scene();
  scene.environment = studioEnvironment(renderer);
  scene.environmentIntensity = 0.42;
  const camera = new THREE.PerspectiveCamera(28, 1, 100, 9000);

  const key = new THREE.DirectionalLight(0xfff1d8, 1.75);
  key.position.set(-500, 900, 1100);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  Object.assign(key.shadow.camera, { left: -800, right: 800, top: 700, bottom: -700, near: 100, far: 3000 });
  key.shadow.bias = -0.0008; key.shadow.normalBias = 3; key.shadow.radius = 5;
  const rim = new THREE.DirectionalLight(0xc58cff, 2.4);
  rim.position.set(700, 300, -600);
  scene.add(key, rim, new THREE.HemisphereLight(0xe7d5ff, 0x6b4a8c, 0.8));

  const { paths, vinyl, white, mint, ink, puffy, slab, buildHead } = createLogoKit();

  const root = new THREE.Group();
  scene.add(root);
  const pokeable = [];

  // ---- letters
  const letters = LETTERS.map((subs, index) => {
    const box = new THREE.Box2().setFromPoints(paths[WHITE].subPaths[subs[0]].getPoints(8));
    const c = box.getCenter(new THREE.Vector2());
    const group = new THREE.Group();
    const face = new THREE.Mesh(puffy(WHITE, subs, c.x, c.y, 16, 22), white);
    face.position.z = 34;
    face.castShadow = face.receiveShadow = true;
    const front = slab(WHITE, subs[0], c.x, c.y, 27, 44, ink); front.position.z = -34;
    const drop = slab(WHITE, subs[0], c.x, c.y, 9, 40, mint); drop.position.set(0, -60, -76);
    const base = slab(WHITE, subs[0], c.x, c.y, 24, 34, ink); base.position.set(0, -60, -112);
    drop.traverse((o) => { o.receiveShadow = true; });
    group.add(face, front, drop, base);
    group.position.set(c.x - LOGO.cx, -(c.y - LOGO.cy), 0);
    root.add(group);
    const letter = {
      group, home: group.position.clone(),
      y: new Spring(reducedMotion ? 0 : 1100, 190, 17), push: new Spring(0, 260, 9), tilt: new Spring(0, 200, 8),
      delay: index * 0.045,
    };
    face.userData.poke = () => { letter.push.velocity -= 900; letter.tilt.velocity += (Math.random() - 0.5) * 9; };
    pokeable.push(face);
    return letter;
  });

  // ---- hamsters
  const hamsters = HAMSTERS.map((h, index) => {
    const [cx, cy] = h.center;
    const group = new THREE.Group();
    const { head, body, eyes, skin } = buildHead(h);
    head.position.z = h.z;
    group.add(head);

    const pawSkin = h.light ? vinyl(0xffffff) : skin;
    const paws = h.paws.map((sub) => {
      const paw = new THREE.Group();
      const box = new THREE.Box2().setFromPoints(paths[h.path].subPaths[sub].getPoints(6));
      const c = box.getCenter(new THREE.Vector2());
      const mesh = new THREE.Mesh(puffy(h.path, [sub], c.x, c.y, 12, 17), pawSkin);
      mesh.position.z = 20; mesh.castShadow = true;
      paw.add(mesh, slab(h.path, sub, c.x, c.y, 8, 26, ink));
      paw.position.set(c.x - cx, -(c.y - cy), 26);
      group.add(paw);
      return paw;
    });

    group.position.set(cx - LOGO.cx, -(cy - LOGO.cy), 0);
    root.add(group);
    const hamster = {
      ...h, group, head, paws, eyes, homeY: group.position.y,
      rise: new Spring(reducedMotion ? 0 : -330, 95, 9.5), squash: new Spring(0, 240, 8), roll: new Spring(0, 150, 8),
      yaw: new Spring(0, 60, 11), pitch: new Spring(0, 60, 11),
      delay: 0.62 + [0.1, 0, 0.17, 0.28][index], blinkAt: 2.5 + Math.random() * 4, phase: index * 1.7,
    };
    hamster.poke = () => {
      hamster.squash.velocity += 5.2; hamster.rise.velocity += 620; hamster.roll.velocity += (Math.random() < 0.5 ? -1 : 1) * 2.6;
      head.userData.ears.forEach((e) => { e.userData.wiggle.velocity += 9; });
      hamster.blinkAt = 0;
      onPoke?.(h.name);
    };
    body.userData.poke = hamster.poke;
    pokeable.push(body);
    return hamster;
  });
  // the letters hide everything below the paws, so a hamster can wait there before it pops up
  hamsters.forEach((h) => { h.group.visible = reducedMotion; });

  // ---- pointer
  const pointer = new THREE.Vector2(0, 0.05);
  let pointerSeen = 0;
  const ray = new THREE.Raycaster();
  const toNdc = (e, v) => {
    const r = canvas.getBoundingClientRect();
    return v.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
  };
  addEventListener('pointermove', (e) => { toNdc(e, pointer); pointerSeen = performance.now(); }, { passive: true });
  const pick = (e) => {
    ray.setFromCamera(toNdc(e, new THREE.Vector2()), camera);
    return ray.intersectObjects(pokeable, false)[0]?.object;
  };
  let hovered = null;
  canvas.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    const hit = pick(e);
    canvas.style.cursor = hit ? 'pointer' : '';
    if (hit && hit !== hovered && letters.some((l) => l.group === hit.parent)) hit.userData.poke();
    hovered = hit;
  });
  canvas.addEventListener('click', (e) => pick(e)?.userData.poke());

  // ---- layout
  const HEADROOM = 44; // px at the top that belong to the header; letters still fall through it
  let base = 3000, drop = 0;
  const resize = () => {
    const { clientWidth: w, clientHeight: h } = canvas;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    const half = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const fitWidth = LOGO.w / (w < 760 ? 0.94 : 0.7) / (2 * half * camera.aspect);
    const fitHeight = LOGO.h / 0.84 / (2 * half) * (h / (h - HEADROOM));
    base = Math.max(fitWidth, fitHeight);
    drop = (HEADROOM / 2) * (2 * half * base / h);
    camera.updateProjectionMatrix();
  };
  new ResizeObserver(resize).observe(canvas);
  resize();

  let scroll = 0;
  const target = new THREE.Vector3(), headPosition = new THREE.Vector3();
  let clock = 0;
  const cam = { x: new Spring(0, 30, 10), y: new Spring(0, 30, 10) };

  const frame = (dt, now) => {
    clock += dt;
    const steps = Math.max(2, Math.ceil(dt * 120)), h = dt / steps;
    const idleLook = performance.now() - pointerSeen > 4000;
    const px = idleLook ? Math.sin(now * 0.45) * 0.7 : THREE.MathUtils.clamp(pointer.x, -1.4, 1.4);
    const py = idleLook ? Math.sin(now * 0.31) * 0.25 : THREE.MathUtils.clamp(pointer.y, -1.4, 1.4);

    for (const l of letters) {
      if (clock > l.delay) l.y.target = 0;
      for (let i = 0; i < steps; i++) { if (clock > l.delay) l.y.step(h); l.push.step(h); l.tilt.step(h); }
      l.group.position.set(l.home.x, l.home.y + Math.max(l.y.value, -40), l.push.value);
      l.group.rotation.z = l.tilt.value * 0.3;
    }

    target.set(px * base * 0.27 * camera.aspect, py * base * 0.25, base * 0.42);
    for (const m of hamsters) {
      const ready = clock > m.delay;
      if (ready) m.group.visible = true;
      headPosition.set(m.group.position.x, m.homeY, m.z);
      const dx = target.x - headPosition.x, dy = target.y - headPosition.y, dz = target.z - headPosition.z;
      m.yaw.target = THREE.MathUtils.clamp(Math.atan2(dx, dz), -0.55, 0.55);
      m.pitch.target = THREE.MathUtils.clamp(-Math.atan2(dy, dz), -0.34, 0.3);
      if (ready) m.rise.target = 0;
      for (let i = 0; i < steps; i++) {
        if (ready) m.rise.step(h);
        m.squash.step(h); m.roll.step(h); m.yaw.step(h); m.pitch.step(h);
        m.head.userData.ears.forEach((e) => e.userData.wiggle.step(h));
      }
      const breathe = reducedMotion ? 0 : Math.sin(now * 1.6 + m.phase) * 0.008;
      const s = THREE.MathUtils.clamp(m.squash.value, -0.22, 0.22) + breathe;
      m.head.scale.set(1 + s * 0.7, 1 - s, 1 + s * 0.5);
      m.head.rotation.set(m.pitch.value, m.yaw.value, m.roll.value * 0.5);
      m.group.position.y = m.homeY + m.rise.value;
            m.head.userData.ears.forEach((e, i) => { e.rotation.z = e.userData.wiggle.value * (i ? -0.25 : 0.25); });
      m.blinkAt -= dt;
      const closing = m.blinkAt < 0;
      if (m.blinkAt < -0.13) m.blinkAt = 2 + Math.random() * 5;
      m.eyes.forEach((e) => { e.scale.y += ((closing ? 0.25 : 1) - e.scale.y) * Math.min(1, dt * 34); });
    }

    cam.x.target = px * 0.1; cam.y.target = py * 0.05;
    cam.x.step(dt); cam.y.step(dt);
    const distance = base * (1 + scroll * 0.25);
    camera.position.set(Math.sin(cam.x.value) * distance, Math.sin(cam.y.value + 0.05) * distance, Math.cos(cam.x.value) * distance);
    camera.lookAt(0, 0, 0);
    root.rotation.x = -scroll * 0.5;
    root.position.y = scroll * 120 - drop;
    renderer.render(scene, camera);
  };
  runWhileVisible(canvas, frame);
  return { setScroll(v) { scroll = v; }, poke: (name) => hamsters.find((h) => h.name === name)?.poke(), frame };
}
