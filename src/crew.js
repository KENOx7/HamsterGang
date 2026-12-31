import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { createLogoKit, HAMSTERS } from './hamster3d.js';
import { Spring, reducedMotion } from './util3d.js';

// A whole standing hamster: the head from the logo on a body that is the same for all four,
// so their height and ears always match. Units are logo pixels, y up, feet on y = 0.
const HEAD_Y = 332, HEAD_R = 141;
const PROFILE = [[0, 16], [58, 18], [88, 30], [106, 62], [110, 104], [103, 150], [90, 192], [70, 226], [0, 240]];

/** Hands and elbows are [x, y, z], left first. Anything with a screen shows it to its owner, not to us. */
const JOBS = {
  mint: { hands: [[-112, 104, 184], [58, 142, 116]], elbows: [[-124, 136, 84], [122, 134, 66]], laptop: -0.5 },
  yellow: { hands: [[-58, 142, 116], [112, 104, 184]], elbows: [[-122, 134, 66], [124, 136, 84]], laptop: 0.5, headphones: true },
  lilac: { hands: [[-94, 138, 142], [94, 138, 142]], elbows: [[-128, 140, 70], [128, 140, 70]], controller: true },
  black: { hands: [[-86, 186, 132], [100, 118, 172]], elbows: [[-130, 146, 70], [126, 136, 82]], tablet: true, beret: true, hoodie: true },
  idle: { hands: [[-56, 130, 112], [56, 130, 112]], elbows: [[-118, 136, 56], [118, 136, 56]] },
  chef: { hands: [[-56, 130, 112], [56, 130, 112]], elbows: [[-118, 136, 56], [118, 136, 56]], hat: true },
  run: { hands: [[-104, 156, 96], [104, 156, 96]], elbows: [[-124, 138, 40], [124, 138, 40]] },
};

/** A shaded shape with the logo's black outline around it. */
export const solid = (geometry, material, line = 6) => {
  const mesh = new THREE.Mesh(geometry, material), group = new THREE.Group();
  mesh.castShadow = mesh.receiveShadow = true;
  group.add(mesh, createLogoKit().hull(geometry, line));
  return group;
};

export function createHamster(name, job = name) {
  const h = HAMSTERS.find((o) => o.name === name), j = JOBS[job];
  const { vinyl, flat, ink, buildHead } = createLogoKit();
  const root = new THREE.Group(), torso = new THREE.Group(), neck = new THREE.Group();
  root.add(torso); torso.add(neck);
  const matte = (color, extra) => vinyl(color, { roughness: 0.75, clearcoat: 0, ...extra });
  const grey = vinyl(0x4a4854), dark = vinyl(0x2b2a33), pale = vinyl(0x9a98a6), cream = matte(0xf3d29c, { side: THREE.DoubleSide });

  // ---- head
  const { head, eyes, skin } = buildHead(h, { even: true });
  const ears = head.userData.ears;
  neck.position.y = HEAD_Y;
  head.scale.setScalar(HEAD_R / h.radius);
  neck.add(head);
  const limb = h.light ? vinyl(0xffffff) : skin;

  // ---- body
  const curve = new THREE.CatmullRomCurve3(PROFILE.map(([r, y]) => new THREE.Vector3(r, y, 0)), false, 'centripetal').getPoints(40);
  torso.add(solid(new THREE.LatheGeometry(curve.map((p) => new THREE.Vector2(Math.max(0, p.x), p.y)), 48).scale(1, 1, 0.84), skin));

  const creases = (rx, ry, rz, from, to) => [-0.34, 0.34].map((k) => {
    const s = Math.sqrt(1 - k * k) * 1.02;
    const points = Array.from({ length: 7 }, (_, i) => { const a = from + (to - from) * i / 6; return new THREE.Vector3(rx * k, ry * s * Math.sin(a), rz * s * Math.cos(a)); });
    return new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), 10, 3.4, 6), ink);
  });
  const feet = [-1, 1].map((side) => {
    const foot = new THREE.Group();
    foot.add(solid(new THREE.SphereGeometry(1, 28, 20).scale(46, 28, 56), limb), ...creases(46, 28, 56, -0.35, 0.75));
    foot.position.set(side * 54, 27, 34);
    foot.rotation.y = side * 0.16;
    root.add(foot);
    return foot;
  });

  // ---- arms turn around the shoulder, so typing is just a small swing
  const arms = [-1, 1].map((side, i) => {
    const arm = new THREE.Group(), paw = new THREE.Group();
    arm.position.set(side * 78, 196, 14);
    const hand = new THREE.Vector3(...j.hands[i]).sub(arm.position), elbow = new THREE.Vector3(...j.elbows[i]).sub(arm.position);
    const path = new THREE.CatmullRomCurve3([new THREE.Vector3(), elbow, hand], false, 'centripetal');
    const r = j.hoodie ? 33 : 27, sleeve = j.hoodie ? cream : skin;
    arm.add(solid(new THREE.TubeGeometry(path, 26, r, 18), sleeve), solid(new THREE.SphereGeometry(r, 20, 14), sleeve));
    paw.add(solid(new THREE.SphereGeometry(1, 26, 18).scale(33, 30, 30), limb), ...creases(33, 30, 30, -0.55, 0.9));
    paw.position.copy(hand);
    arm.add(paw); torso.add(arm);
    return { arm, paw };
  });

  // ---- what they work with
  /** The light a screen throws on the one who looks at it. */
  const glow = (color, y) => { const light = new THREE.PointLight(color, 1.5e4, 260, 2); light.position.set(0, y, 140); torso.add(light); };
  let pad = null;
  if (j.laptop) {
    const laptop = new THREE.Group(), lid = new THREE.Group();
    const keys = new THREE.Mesh(new THREE.PlaneGeometry(164, 60).rotateX(-Math.PI / 2), dark); keys.position.set(0, 7.6, 12);
    const screen = new THREE.Mesh(new THREE.PlaneGeometry(176, 108).rotateY(Math.PI), flat(0xe9f7ff)); screen.position.set(0, 65, -6);
    const ring = new THREE.Mesh(new THREE.CircleGeometry(22, 28), ink); ring.position.set(0, 66, 5.9);
    const badge = new THREE.Mesh(new THREE.CircleGeometry(17, 28), flat(name === 'mint' ? 0xfbd44f : 0x66c69f)); badge.position.set(0, 66, 6.2);
    lid.add(solid(new RoundedBoxGeometry(196, 128, 11, 4, 5).translate(0, 64, 0), grey), screen, ring, badge);
    lid.position.set(0, 4, 62); lid.rotation.x = 0.3;
    laptop.add(solid(new RoundedBoxGeometry(196, 14, 124, 4, 6), grey), keys, lid);
    laptop.position.set(Math.sign(j.laptop) * 22, 116, 142); laptop.rotation.set(0.06, j.laptop, 0);
    torso.add(laptop); glow(0xcfeaff, 180);
  }
  if (j.tablet) {
    const tablet = new THREE.Group();
    const inner = new THREE.Mesh(new RoundedBoxGeometry(136, 90, 3, 3, 1.4), dark); inner.position.z = 6;
    const cube = new THREE.Mesh(new THREE.CircleGeometry(25, 6).rotateZ(Math.PI / 6), flat(0xd197db)); cube.position.z = 8;
    const edges = [0, 1, 2].map((i) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(4.5, 25).translate(0, 12.5, 0), ink); m.position.z = 8.4; m.rotation.z = Math.PI + i * 2 * Math.PI / 3; return m; });
    const screen = new THREE.Mesh(new THREE.PlaneGeometry(148, 102).rotateY(Math.PI), flat(0xf3e6ff)); screen.position.z = -6.4;
    tablet.add(solid(new RoundedBoxGeometry(168, 122, 12, 4, 6), grey), inner, cube, ...edges, screen);
    tablet.position.set(22, 132, 160); tablet.rotation.set(0.32, -0.3, 0.06);
    torso.add(tablet); glow(0xe9d0ff, 190);
    const pen = solid(new THREE.CapsuleGeometry(6.5, 92, 6, 14), vinyl(0xfbd44f), 5);
    pen.position.set(10, 8, 6); pen.rotation.set(0.5, 0, -0.75);
    arms[0].paw.add(pen);
  }
  if (j.controller) {
    pad = new THREE.Group();
    pad.add(solid(new RoundedBoxGeometry(168, 34, 78, 5, 16), grey));
    for (const side of [-1, 1]) {
      const grip = solid(new THREE.CapsuleGeometry(24, 40, 8, 18), grey); grip.position.set(side * 82, -8, -24); grip.rotation.set(1.05, 0, side * 0.35);
      const bumper = solid(new RoundedBoxGeometry(48, 14, 16, 3, 6), pale, 5); bumper.position.set(side * 42, 6, 40);
      const stick = solid(new THREE.CylinderGeometry(13, 13, 14, 20), dark, 4); stick.position.set(side * 24, 22, 6);
      pad.add(grip, bumper, stick);
    }
    [[0xfbd44f, 0, 11], [0x66c69f, 0, -11], [0xffffff, 11, 0], [0xf3925f, -11, 0]].forEach(([c, x, z]) => { const b = new THREE.Mesh(new THREE.SphereGeometry(6.5, 12, 8), vinyl(c)); b.position.set(-54 + x, 18, -12 + z); pad.add(b); });
    for (const [w, d] of [[30, 9], [9, 30]]) { const b = new THREE.Mesh(new RoundedBoxGeometry(w, 5, d, 2, 2), pale); b.position.set(54, 19, -12); pad.add(b); }
    pad.position.set(0, 142, 148); pad.rotation.x = 0.5;
    torso.add(pad);
  }
  if (j.hoodie) {
    const coat = curve.filter((p) => p.y > 44 && p.y < 216).map((p) => new THREE.Vector2(p.x + 13, p.y));
    torso.add(solid(new THREE.LatheGeometry(coat, 48, 0.42, Math.PI * 2 - 0.84).scale(1, 1, 0.86), cream));
    for (const [r, y, tube] of [[110, 48, 12], [88, 212, 20]]) {
      const hem = solid(new THREE.TorusGeometry(r, tube, 12, 48, Math.PI * 2 - 0.84).rotateZ(Math.PI / 2 + 0.42).rotateX(Math.PI / 2).scale(1, 1, 0.86), cream, 5);
      hem.position.y = y; torso.add(hem);
    }
  }
  if (j.beret) {
    const beret = new THREE.Group(), felt = matte(0xd197db);
    beret.add(solid(new THREE.SphereGeometry(1, 32, 20).scale(60, 25, 52), felt), solid(new THREE.CapsuleGeometry(6, 16, 5, 12).rotateZ(-0.35).translate(4, 30, 0), felt, 5));
    beret.position.set(0, 146, 26); beret.rotation.set(0.3, 0, -0.14);
    neck.add(beret);
  }
  if (j.hat) {
    const hat = new THREE.Group(), cloth = matte(0xffffff);
    hat.add(solid(new THREE.CylinderGeometry(52, 46, 52, 32).translate(0, 14, 0), cloth), ...[[-38, 60, 0, 34], [38, 60, 0, 34], [0, 78, 0, 42], [0, 58, 24, 34]].map(([x, y, z, r]) => solid(new THREE.SphereGeometry(r, 24, 18).translate(x, y, z), cloth)));
    hat.position.set(0, 134, 14); hat.rotation.set(0.12, 0, -0.08); hat.scale.setScalar(0.8);
    neck.add(hat);
  }
  if (j.headphones) {
    neck.add(solid(new THREE.TorusGeometry(157, 10, 14, 60, Math.PI).translate(0, 0, -34), dark));
    for (const side of [-1, 1]) neck.add(solid(new THREE.SphereGeometry(1, 28, 20).scale(26, 50, 46).translate(side * 150, -8, 24), dark), solid(new THREE.SphereGeometry(1, 24, 16).scale(12, 32, 28).translate(side * 170, -8, 24), vinyl(0x66c69f), 4));
  }

  // ---- life
  const yaw = new Spring(0, 60, 11), pitch = new Spring(0, 60, 11), hop = new Spring(0, 190, 15), squash = new Spring(0, 240, 9);
  const phase = HAMSTERS.indexOf(h) * 1.7;
  let blinkAt = 1.5 + phase;

  /** `look` is where the pointer is, about -1..1 on both axes. */
  const update = (dt, now, look = { x: 0, y: 0 }) => {
    const steps = Math.max(1, Math.ceil(dt * 120)), s = dt / steps;
    yaw.target = THREE.MathUtils.clamp(look.x * 0.6, -0.6, 0.6); pitch.target = THREE.MathUtils.clamp(-look.y * 0.3, -0.24, 0.26);
    for (let i = 0; i < steps; i++) {
      yaw.step(s); pitch.step(s); hop.step(s); squash.step(s);
      if (hop.value < 0) { squash.velocity += Math.min(0, hop.velocity) * -0.004; hop.value = 0; hop.velocity = Math.abs(hop.velocity) * 0.25; }
      ears.forEach((e) => e.userData.wiggle.step(s));
    }
    neck.rotation.set(pitch.value, yaw.value, 0);
    ears.forEach((e, i) => { e.rotation.z = e.userData.wiggle.value * (i ? -0.25 : 0.25); });
    root.position.y = hop.value;
    const q = THREE.MathUtils.clamp(squash.value, -0.16, 0.16) + (reducedMotion ? 0 : Math.sin(now * 1.7 + phase) * 0.006);
    torso.scale.set(1 + q * 0.6, 1 - q, 1 + q * 0.6);
    blinkAt -= dt;
    const closing = blinkAt < 0;
    if (blinkAt < -0.13) blinkAt = 2 + Math.random() * 5;
    eyes.forEach((e) => { e.scale.y += ((closing ? 0.25 : 1) - e.scale.y) * Math.min(1, dt * 34); });
    if (reducedMotion) return;

    const t = now + phase;
    if (j.laptop) arms[j.laptop < 0 ? 1 : 0].arm.rotation.x = Math.sin(t * 19) * 0.045 * Math.max(0, Math.sin(t * 0.9));
    else if (pad) { pad.rotation.z = Math.sin(t * 1.3) * 0.05; arms.forEach(({ paw }, i) => { paw.position.y = j.hands[i][1] - 196 + Math.max(0, Math.sin(t * (i ? 11 : 7.3))) * 4; }); }
    else if (j.tablet) arms[0].arm.rotation.set(Math.sin(t * 5.1) * 0.03, Math.sin(t * 3.7) * 0.05, 0);
  };

  /** Legs and arms of a run; `stride` counts steps in radians. */
  const run = (stride, effort) => {
    feet.forEach((foot, i) => {
      const a = stride + i * Math.PI;
      foot.position.set(foot.position.x, 27 + Math.max(0, Math.sin(a)) * 44 * effort, 34 + Math.cos(a) * 62 * effort);
      foot.rotation.x = -Math.sin(a) * 0.5 * effort;
    });
    arms.forEach(({ arm }, i) => { arm.rotation.x = Math.sin(stride + (i ? 0 : Math.PI)) * 0.5 * effort; });
    torso.position.y = Math.abs(Math.sin(stride)) * 16 * effort;
    torso.rotation.x = 0.14 * effort;
  };

  return { root, update, run, poke() { hop.velocity += 620; squash.velocity -= 1.6; ears.forEach((e) => { e.userData.wiggle.velocity += 9; }); blinkAt = 0; } };
}
