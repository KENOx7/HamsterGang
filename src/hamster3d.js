import * as THREE from 'three';
import { SVGLoader } from 'three/addons/loaders/SVGLoader.js';
import { TessellateModifier } from 'three/addons/modifiers/TessellateModifier.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import logoSvg from './logo.svg?raw';
import { Spring } from './util3d.js';

// The scene is built from the studio logo itself. Every letter, eye, whisker and paw is one
// sub-path of logo.svg, addressed here as [path, sub-path]. Units are logo pixels, y up.
export const WHITE = 1;
const MINT = 2, YELLOW = 3, LILAC = 4;
export const LOGO = { cx: 625, cy: 385, w: 1180, h: 745 };

export const HAMSTERS = [
  { name: 'mint', color: 0x66c69f, center: [231, 263], radius: 143, z: -142, ears: [[146, 174], [290, 137]],
    path: MINT, eyes: [3, 4], whiskers: [5, 7, 8, 9], mouth: 6, tooth: 6, paws: [10, 11] },
  { name: 'yellow', color: 0xfbd44f, center: [489, 219], radius: 141, z: -124, ears: [[402, 105], [554, 83]],
    path: YELLOW, eyes: [3, 4], whiskers: [5, 7, 8, 9], mouth: 6, tooth: 0, paws: [10, 11] },
  { name: 'lilac', color: 0xd197db, center: [753, 222], radius: 138, z: -130, ears: [[692, 88], [842, 109]],
    path: LILAC, eyes: [3, 4], whiskers: [5, 7, 8, 9], mouth: 6, tooth: 1, paws: [10, 11] },
  { name: 'black', color: 0x121217, center: [1006, 292], radius: 143, z: -146, ears: [[963, 150], [1107, 187]], light: true,
    path: WHITE, eyes: [2, 4], whiskers: [3, 7, 8, 9], mouth: 5, paws: [10, 11] },
];


let kit;
/** Every scene on the page shares one set of geometry and materials. */
export const createLogoKit = () => (kit ??= build());

function build() {
  const vinyl = (color, extra) => new THREE.MeshPhysicalMaterial({ color, roughness: 0.42, clearcoat: 0.55, clearcoatRoughness: 0.28, ...extra });
  const flat = (color) => new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide });
  const ink = flat(0x000100);
  const outline = new THREE.MeshBasicMaterial({ color: 0x000100, side: THREE.BackSide });
  const white = vinyl(0xffffff, { roughness: 0.3 });
  const mint = vinyl(0x66c69f);

  const paths = new SVGLoader().parse(logoSvg).paths;
  const shapesOf = (pathIndex, subs) => {
    const p = new THREE.ShapePath();
    p.subPaths = subs.map((i) => paths[pathIndex].subPaths[i]);
    p.userData = paths[pathIndex].userData;
    return p.toShapes();
  };
  // logo space (y down) -> local space around (cx, cy), y up
  const localise = (geometry, cx, cy) => geometry.translate(-cx, -cy, 0).rotateX(Math.PI);

  const puffy = (pathIndex, subs, cx, cy, depth, round) => {
    const g = new THREE.ExtrudeGeometry(shapesOf(pathIndex, subs), {
      depth, curveSegments: 8, bevelEnabled: true, bevelThickness: round, bevelSize: round * 0.45, bevelOffset: -round * 0.45, bevelSegments: 5,
    });
    return localise(g, cx, cy);
  };

  /** A solid slab `grow` px larger than the shape: the logo's fat outline. */
  const slab = (pathIndex, sub, cx, cy, grow, depth, material) => {
    const group = new THREE.Group();
    const shape = shapesOf(pathIndex, [sub])[0];
    const fill = new THREE.Mesh(localise(new THREE.ExtrudeGeometry(new THREE.Shape(shape.getPoints(10)), { depth, bevelEnabled: false }).translate(0, 0, -depth), cx, cy), material);
    const points = shape.getSpacedPoints(Math.round(shape.getLength() / Math.min(13, grow * 0.4)));
    const disc = new THREE.CylinderGeometry(grow, grow, depth, 20).rotateX(Math.PI / 2);
    const rimMesh = new THREE.InstancedMesh(disc, material, points.length);
    const m = new THREE.Matrix4();
    points.forEach((p, i) => rimMesh.setMatrixAt(i, m.makeTranslation(p.x - cx, -(p.y - cy), depth / 2)));
    rimMesh.computeBoundingSphere();
    group.add(fill, rimMesh);
    return group;
  };

  const hull = (geometry, amount) => {
    const g = geometry.clone(); const pos = g.attributes.position, n = g.attributes.normal;
    for (let i = 0; i < pos.count; i++) pos.setXYZ(i, pos.getX(i) + n.getX(i) * amount, pos.getY(i) + n.getY(i) * amount, pos.getZ(i) + n.getZ(i) * amount);
    return new THREE.Mesh(g, outline);
  };
  const tessellate = new TessellateModifier(9, 5);

  /** One hamster head with its face, centred on its own origin. `even` gives every head the same pair of ears. */
  const buildHead = (h, { even = false } = {}) => {
    const [cx, cy] = h.center;
    const skin = vinyl(h.color, h.light ? { roughness: 0.35, clearcoat: 0.9 } : {});
    const head = new THREE.Group();
    const depthRatio = 0.86;
    const ball = new THREE.SphereGeometry(h.radius, 48, 36).scale(1, 1, depthRatio);
    const body = new THREE.Mesh(ball, skin);
    body.castShadow = body.receiveShadow = true;
    head.add(body, hull(ball, 7));

    // Each head leans its own way in the logo. `even` measures that from the eyes and stands the head up straight.
    const [left, right] = h.eyes.map((sub) => new THREE.Box2().setFromPoints(paths[h.path].subPaths[sub].getPoints(6)).getCenter(new THREE.Vector2())).sort((p, q) => p.x - q.x);
    const a = Math.atan2(right.y - left.y, right.x - left.x);
    if (even) head.rotation.z = a;
    const ears = even
      ? [-86, 86].map((x) => [x * Math.cos(a) + 126 * Math.sin(a), 126 * Math.cos(a) - x * Math.sin(a)].map((v) => v * h.radius / 141))
      : h.ears.map(([ex, ey]) => [ex - cx, cy - ey]);
    ears.forEach(([x, y]) => {
      const ring = new THREE.TorusGeometry(46, 16, 20, 48).scale(1, 1, 1.25);
      const ear = new THREE.Group();
      const mesh = new THREE.Mesh(ring, skin);
      mesh.castShadow = true;
      ear.add(mesh, hull(ring, 6));
      ear.position.set(x, y, -14);
      ear.userData.wiggle = new Spring(0, 260, 7);
      head.add(ear);
      (head.userData.ears ||= []).push(ear);
    });

    const featureMaterial = h.light ? flat(0xffffff) : ink;
    const feature = (pathIndex, sub, material, lift) => {
      const g = tessellate.modify(localise(new THREE.ShapeGeometry(shapesOf(pathIndex, [sub]), 14), cx, cy));
      const p = g.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const k = (p.getX(i) ** 2 + p.getY(i) ** 2) / h.radius ** 2;
        p.setZ(i, h.radius * depthRatio * Math.sqrt(Math.max(0, 1 - k)) + lift);
      }
      return new THREE.Mesh(g, material);
    };
    const eyes = h.eyes.map((sub) => {
      const mesh = feature(h.path, sub, featureMaterial, 2.6);
      mesh.geometry.computeBoundingBox();
      const lid = mesh.geometry.boundingBox.max.y - 9;
      mesh.geometry.translate(0, -lid, 0);
      mesh.position.y = lid;
      head.add(mesh);
      return mesh;
    });
    h.whiskers.forEach((sub) => head.add(feature(h.path, sub, featureMaterial, 2.6)));
    head.add(feature(h.path, h.mouth, featureMaterial, 2.6));
    if (h.tooth !== undefined) head.add(feature(WHITE, h.tooth, flat(0xffffff), 4.4));

    return { head, body, eyes, skin };
  };

  /** The same head flattened to one geometry per material, for drawing many of them. */
  const mergedHead = (h) => {
    const { head } = buildHead(h);
    head.updateMatrixWorld(true);
    const buckets = new Map();
    head.traverse((o) => {
      if (!o.isMesh) return;
      const g = (o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()).applyMatrix4(o.matrixWorld);
      for (const name of Object.keys(g.attributes)) if (name !== 'position' && name !== 'normal') g.deleteAttribute(name);
      if (!buckets.has(o.material)) buckets.set(o.material, []);
      buckets.get(o.material).push(g);
    });
    return [...buckets].map(([material, list]) => ({ material, geometry: mergeGeometries(list) }));
  };

  return { paths, vinyl, flat, ink, white, mint, puffy, slab, hull, buildHead, mergedHead };
}
