import * as THREE from 'three';

// The look of a mid-90s console: very few pixels, corners that jump between them, and few colors, mixed with dots.

/** Half the picture's size in pixels. Every corner snaps to this. */
export const grid = { value: new THREE.Vector2(160, 120) };

function wear<T extends THREE.Material>(material: T): T {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.grid = grid;
    shader.vertexShader = `uniform vec2 grid;\n${shader.vertexShader}`.replace('#include <project_vertex>', `#include <project_vertex>
      if (gl_Position.w > 0.0) gl_Position.xy = floor(gl_Position.xy / gl_Position.w * grid + 0.5) / grid * gl_Position.w;`);
    shader.fragmentShader = shader.fragmentShader.replace('#include <dithering_fragment>', `
      int dots[16] = int[16](0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5);
      ivec2 dot4 = ivec2(gl_FragCoord.xy) & 3;
      gl_FragColor.rgb = floor(gl_FragColor.rgb * 23.0 + (float(dots[dot4.y * 4 + dot4.x]) + 0.5) / 16.0) / 23.0;`);
  };
  return material;
}

const paints = new Map<string, THREE.Material>();
/** A flat color that catches the light. */
export function paint(color: number, lit = true) {
  const key = `${color}${lit}`;
  let m = paints.get(key);
  if (!m) paints.set(key, (m = wear(lit ? new THREE.MeshLambertMaterial({ color, flatShading: true }) : new THREE.MeshBasicMaterial({ color }))));
  return m;
}

/** A tiny picture, drawn by `draw`, with hard pixels. */
export function picture(w: number, h: number, draw: (c: CanvasRenderingContext2D) => void, lit = true) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  draw(canvas.getContext('2d')!);
  const map = new THREE.CanvasTexture(canvas);
  map.magFilter = map.minFilter = THREE.NearestFilter;
  map.generateMipmaps = false;
  map.colorSpace = THREE.SRGBColorSpace;
  return wear(lit ? new THREE.MeshLambertMaterial({ map, flatShading: true }) : new THREE.MeshBasicMaterial({ map }));
}

type At = [number, number, number];
/** A block. `slim` narrows its +x end: 1 leaves it square, 0 brings it to an edge. [height, width] */
export function block(size: At, at: At, material: THREE.Material | THREE.Material[] | number, slim?: [number, number]) {
  const g = new THREE.BoxGeometry(...size);
  if (slim) {
    const p = g.getAttribute('position');
    for (let i = 0; i < p.count; i++) if (p.getX(i) > 0) {
      p.setY(i, -size[1] / 2 + (p.getY(i) + size[1] / 2) * slim[0]);
      p.setZ(i, p.getZ(i) * slim[1]);
    }
    g.computeVertexNormals();
  }
  const mesh: THREE.Mesh<THREE.BufferGeometry, THREE.Material | THREE.Material[]> = new THREE.Mesh(g, typeof material === 'number' ? paint(material) : material);
  mesh.position.set(...at);
  return mesh;
}

/** The screen: a small picture, blown up to fill the window. */
export class Screen {
  readonly renderer: THREE.WebGLRenderer;
  w = 320;
  h = 240;

  constructor(readonly canvas: HTMLCanvasElement) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'low-power' });
    this.renderer.setPixelRatio(1);
  }

  /** The short side is always 240 pixels. */
  fit(camera: THREE.PerspectiveCamera, across: number) {
    const [w, h] = [this.canvas.clientWidth || 4, this.canvas.clientHeight || 3];
    const k = 240 / Math.min(w, h);
    this.w = Math.round(w * k);
    this.h = Math.round(h * k);
    this.renderer.setSize(this.w, this.h, false);
    grid.value.set(this.w / 2, this.h / 2);
    camera.aspect = this.w / this.h;
    // At least this much of the scene fits sideways, even on an upright phone.
    camera.fov = Math.max(42, (Math.atan(Math.tan((across * Math.PI) / 360) / camera.aspect) * 360) / Math.PI);
    camera.updateProjectionMatrix();
  }

  draw(scene: THREE.Scene, camera: THREE.Camera) { this.renderer.render(scene, camera); }

  /** Takes a sharper picture of one part of the view, given as shares of it: left, top, width, height. */
  snap(scene: THREE.Scene, camera: THREE.PerspectiveCamera, [x, y, w, h]: number[], wide = 256, tall = 192) {
    camera.setViewOffset(wide / w, tall / h, (x * wide) / w, (y * tall) / h, wide, tall);
    this.renderer.setSize(wide, tall, false);
    grid.value.set(wide / 2, tall / 2);
    this.draw(scene, camera);
    const photo = document.createElement('canvas');
    photo.width = wide;
    photo.height = tall;
    photo.getContext('2d')!.drawImage(this.canvas, 0, 0);
    camera.clearViewOffset();
    this.renderer.setSize(this.w, this.h, false);
    grid.value.set(this.w / 2, this.h / 2);
    this.draw(scene, camera);
    return photo;
  }
}
