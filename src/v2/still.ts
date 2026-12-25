import * as THREE from 'three';
import { LineMaterial } from 'three/examples/jsm/lines/LineMaterial.js';
import { LineSegments2 } from 'three/examples/jsm/lines/LineSegments2.js';
import { LineSegmentsGeometry } from 'three/examples/jsm/lines/LineSegmentsGeometry.js';
import { bodySections, buildCar, extractEdges, shadedGeometry, visibleLines, type PartKind } from './car';

const LINE: Record<PartKind, { color: number; width: number }> = {
  body: { color: 0x4f9fda, width: 1.5 },
  wing: { color: 0xffffff, width: 1.1 },
  frame: { color: 0xffd100, width: 1 },
  arm: { color: 0xb8b8b8, width: 0.8 },
  tyre: { color: 0xffffff, width: 1.3 },
  mech: { color: 0x9a9a9a, width: 0.8 },
};

const canvas = document.querySelector<HTMLCanvasElement>('#car')!;
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(20, 1, 0.1, 50);
const parts = buildCar();
const sources = parts.map(extractEdges);

const LIT: Record<PartKind, number> = { body: 0x2774ae, wing: 0x3a3a3c, frame: 0xffd100, arm: 0x555555, tyre: 0x2a2a2a, mech: 0x444444 };
const fillFor = (kind: PartKind) =>
  new THREE.MeshStandardMaterial({ color: LIT[kind], roughness: kind === 'body' ? 0.85 : 0.55, metalness: 0, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: 1.5, polygonOffsetUnits: 2 });
parts.forEach((p) => scene.add(new THREE.Mesh(shadedGeometry(p), fillFor(p.kind))));

// One low light from behind and to the side, so shapes emerge from the dark instead of being filled in.
const key = new THREE.DirectionalLight(0xffffff, new URLSearchParams(location.search).has('flat') ? 0 : 1.9);
key.position.set(-1.5, 3, -4);
scene.add(key);

const sectionGeometry = new LineSegmentsGeometry();
sectionGeometry.setPositions(bodySections());
const sectionMaterial = new LineMaterial({ color: 0x2774ae, linewidth: 0.7 });
scene.add(new LineSegments2(sectionGeometry, sectionMaterial));

const lines = new Map<PartKind, LineSegments2>();

function render() {
  const w = canvas.clientWidth;
  const h = canvas.clientHeight;
  const phone = w < 700;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  const target = new THREE.Vector3(0.16, phone ? 0.2 : w < 1100 ? 0.2 : 0.33, 0);
  const dir = (phone ? new THREE.Vector3(0.9, 0.2, 0.34) : new THREE.Vector3(0.72, 0.13, 0.68)).normalize();
  const fit = phone ? 5.6 / camera.aspect : Math.max(5.7, 9.9 / camera.aspect);
  camera.position.copy(target).addScaledVector(dir, fit * 1.12);
  camera.lookAt(target);
  // Slide the picture, not the camera, so the perspective stays put.
  if (phone) camera.setViewOffset(w, h, w * 0.035, 0, w, h);
  else camera.setViewOffset(w, h, -w * 0.05, 0, w, h);
  camera.updateProjectionMatrix();
  sectionMaterial.resolution.set(w, h);

  (Object.keys(LINE) as PartKind[]).forEach((kind) => {
    const data = sources.filter((s) => s.kind === kind).flatMap((s) => visibleLines(s, camera.position));
    const old = lines.get(kind);
    if (old) {
      scene.remove(old);
      old.geometry.dispose();
      old.material.dispose();
    }
    const g = new LineSegmentsGeometry();
    g.setPositions(data);
    const mat = new LineMaterial({ color: LINE[kind].color, linewidth: LINE[kind].width * (phone ? 0.8 : 1) });
    mat.resolution.set(w, h);
    const l = new LineSegments2(g, mat);
    lines.set(kind, l);
    scene.add(l);
  });
  renderer.render(scene, camera);
}

render();
new ResizeObserver(render).observe(canvas);
