import { theCar } from '../car';
import { quiet } from '../quiet';
import type { Stage } from '../contract';

/**
 * Company names blown past the car, seen from above, like smoke in a wind tunnel.
 * A look shaped by hand, not a simulation: nothing here is aerodynamic data.
 *
 * Every pixel asks "which bit of the text would the air have carried here?". The answer is the text, parted around the
 * car's real outline, split into fine threads that lag and stretch near the car, and curled by swirls behind it.
 */
const vertexShader = `
attribute vec2 p;
void main() { gl_Position = vec4(p, 0.0, 1.0); }`;

const fragmentShader = `
#extension GL_OES_standard_derivatives : enable
precision highp float;
uniform sampler2D text;     // white names, one row per line
uniform sampler2D car;      // r: distance to the car's outline, from above
uniform sampler2D profile;  // r: how far the air is pushed aside at each point along the car
uniform vec2 view;          // CSS pixels
uniform float ratio;        // device pixels per CSS pixel
uniform vec2 textSize;
uniform float textTop;
uniform vec2 centre;        // where the car's origin is on screen
uniform float metre;        // pixels per metre
uniform float gust;         // 0 calm .. 1 full wind
uniform float rush;         // extra, only when scrolling hard
uniform float travel;       // pixels the text has moved
uniform vec3 body;          // rear end, front end, half width, in metres
uniform vec4 carBox;        // metres covered by the car texture: x0, z0, length, width
uniform vec2 profileBox;    // metres covered by the profile texture: x0, length
uniform float thread;       // width of one thread, in pixels

float hash(float n) { return fract(sin(n * 127.1) * 43758.5453); }
float noise(float x) { float i = floor(x), f = fract(x); return mix(hash(i), hash(i + 1.0), f * f * (3.0 - 2.0 * f)); }
float noise2(vec2 q) {
  vec2 i = floor(q), f = fract(q); f = f * f * (3.0 - 2.0 * f);
  float n = i.x + i.y * 57.0;
  return mix(mix(hash(n), hash(n + 1.0), f.x), mix(hash(n + 57.0), hash(n + 58.0), f.x), f.y);
}
float ink(vec2 q) {
  vec2 uv = vec2(q.x / textSize.x + 0.5, (q.y - textTop) / textSize.y);
  if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) return 0.0;
  return texture2D(text, uv).r;
}

float aside(float a) { return texture2D(profile, vec2((a - profileBox.x) / profileBox.y, 0.5)).r * 1.2; }

void main() {
  vec2 px = vec2(gl_FragCoord.x, view.y * ratio - gl_FragCoord.y) / ratio;
  vec2 q = px - centre;                    // pixels from the car's origin; +y is towards its tail
  vec2 m = q / metre;
  float along = -m.y;                      // metres, + is towards the nose

  // The car itself stays clean.
  vec2 cuv = (vec2(along, m.x) - carBox.xy) / carBox.zw;
  float gap = 9.0;
  if (cuv.x > 0.0 && cuv.x < 1.0 && cuv.y > 0.0 && cuv.y < 1.0) gap = (texture2D(car, cuv).r - 0.5) * 1.6;
  float clear = smoothstep(0.015, 0.05, gap);
  if (clear <= 0.0) { gl_FragColor = vec4(0.0); return; }

  float behind = max(0.0, body.x - along); // metres behind the rear wing
  float wake = mix(0.9, 2.3, gust) + rush * 1.3;

  // Swirls: pairs leave the rear wing, travel back with the air, grow, then fade.
  vec2 s = q;
  float curl = 0.0;
  float spacing = 1.15 * metre;
  float phase = fract(travel * 0.62 / spacing);
  for (int k = 0; k < 4; k++) {
    float back = (float(k) + phase) * 1.15;
    float age = back / (wake * 1.15);
    float power = smoothstep(0.0, 0.3, back) * (1.0 - smoothstep(0.45, 1.0, age)) * gust;
    if (power <= 0.001) continue;
    float cell = floor(travel * 0.62 / spacing) - float(k);
    float reach = (0.36 + 0.16 * back) * metre;
    for (int side = 0; side < 2; side++) {
      float sgn = side == 0 ? -1.0 : 1.0;
      float wob = hash(cell * 3.7 + sgn) - 0.5;
      vec2 c = vec2(sgn * (0.47 + 0.1 * back + wob * 0.16 * (1.0 + rush)) * metre, (-body.x + 0.16 + back + wob * 0.2) * metre);
      vec2 d = s - c;
      float f = exp(-dot(d, d) / (reach * reach * 0.55));
      float a = -sgn * f * power * (4.6 + 1.6 * rush);
      float ca = cos(a), sa = sin(a);
      s = c + vec2(ca * d.x - sa * d.y, sa * d.x + ca * d.y);
      curl = max(curl, f * power);
    }
  }

  // Part the air around the car. Flow lines that would hit it slide out to its edge and back in behind.
  float at_ = -s.y / metre;
  float sBehind = max(0.0, body.x - at_);
  float push = aside(max(at_, body.x)) * (1.0 - smoothstep(0.0, wake * 0.6, sBehind)) * metre;
  float ax = abs(s.x);
  float outside = step(push, ax);
  // Squeezed hard at the car's edge, untouched a little further out, so letters there stay upright.
  float line = outside > 0.5 ? sign(s.x) * (ax - push * exp((push - ax) / (0.42 * metre))) : s.x * 0.8;

  // How torn up the air is here.
  float edge = (ax - push) / metre;
  float lead = smoothstep(body.y + 0.62, body.y - 0.1, along);
  float beside = exp(-max(0.0, edge) * max(0.0, edge) / 0.12);
  float spread = 0.62 + 0.2 * behind;
  float trail = exp(-pow(abs(m.x) / spread, 4.0)) * (1.0 - smoothstep(wake * 0.4, wake * 1.15, behind)) * step(0.001, behind);
  float torn = lead * max(beside * (1.0 - smoothstep(wake * 0.3, wake, behind)), trail);
  torn = clamp(max(torn, curl) * gust, 0.0, 1.0);
  if (outside < 0.5 && behind <= 0.0) torn = gust;

  // Letters come apart into threads. Each one lags and stretches by its own amount.
  float ragged = (noise2(vec2(line * 0.03, (s.y - travel) * 0.012)) - 0.5) * torn;
  float x = line + ragged * (10.0 + 16.0 * rush);
  float id = floor(x / thread);
  float mid = (id + 0.5) * thread;
  float r1 = hash(id + 11.0), r2 = hash(id * 1.7 + 5.0);
  float drag = torn * torn;
  float lag = drag * (14.0 + 74.0 * r1 + 40.0 * noise(id * 0.13)) * (1.0 + 0.7 * rush);
  float stretch = drag * (60.0 + 220.0 * r2 * r2) * (1.0 + 0.8 * rush);
  float sx = mix(x, mid, smoothstep(0.05, 0.4, torn));

  float v = 0.0;
  if (torn < 0.02) v = ink(vec2(sx, s.y + centre.y));
  else {
    float total = 0.0;
    float jitter = hash(id * 0.37 + 2.0);
    for (int i = 0; i < 18; i++) {
      float t = (float(i) + jitter) / 18.0;
      float w = 1.0 - 0.75 * t;
      v += w * ink(vec2(sx, s.y + centre.y + lag + t * stretch));
      total += w;
    }
    v = v / total * (1.0 + 1.5 * torn);
  }

  // Threads thin out as the air speeds up, so they read as smoke, not as smeared type.
  float across = abs(x / thread - id - 0.5) * 2.0;
  float thin = mix(1.6, 0.34 + 0.4 * r2, smoothstep(0.04, 0.75, torn));
  // Where threads are squeezed finer than the screen can show, fade to their average instead of glittering.
  float fine = min(length(vec2(dFdx(x), dFdy(x))) / thread, 4.0);
  float soft = max(0.05, fine * 1.5);
  float strand = 1.0 - smoothstep(thin - soft, thin + soft, across);
  v *= mix(strand, min(1.0, thin), smoothstep(0.45, 0.9, fine));
  v *= mix(1.0, mix(0.45 + 0.75 * r1, 0.8, smoothstep(0.45, 0.9, fine)), torn);
  if (outside < 0.5) v *= gust * 0.75;

  v = clamp(v, 0.0, 1.0) * clear;
  gl_FragColor = vec4(v);
}`;

/** Metres covered by the outline texture, and its resolution. */
const BOX = { x0: -2.1, z0: -1.05, length: 4.4, width: 2.1 };
const CELLS = 90; // per metre
const PROFILE = { x0: -2.4, length: 5, n: 256 };

interface Outline {
  w: number;
  h: number;
  distance: Uint8Array;
  profile: Uint8Array;
  rear: number;
  front: number;
  half: number;
}

/** The car's real shape from above, taken from the model, so the air follows whatever car we load. */
function traceCar(): Outline {
  const w = Math.round(BOX.length * CELLS);
  const h = Math.round(BOX.width * CELLS);
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d', { willReadFrequently: true })!;
  ctx.fillStyle = ctx.strokeStyle = '#fff';
  ctx.lineWidth = 1;
  theCar().forEach(({ geometry }) => {
    const g = geometry.index ? geometry.toNonIndexed() : geometry;
    const pos = g.getAttribute('position');
    ctx.beginPath();
    for (let i = 0; i < pos.count; i += 3) {
      for (let j = 0; j < 3; j++) {
        const x = (pos.getX(i + j) - BOX.x0) * CELLS;
        const y = (pos.getZ(i + j) - BOX.z0) * CELLS;
        if (j) ctx.lineTo(x, y);
        else ctx.moveTo(x, y);
      }
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
    }
  });
  const px = ctx.getImageData(0, 0, w, h).data;
  const solid = (i: number) => px[i * 4 + 3] > 100;

  // Two-pass distance transform, once outside the car and once inside.
  const spread = (inside: boolean) => {
    const d = new Float32Array(w * h);
    for (let i = 0; i < d.length; i++) d[i] = solid(i) === inside ? 1e6 : 0;
    /** From the neighbors already done: the one before, and the three in the row before. `s` is 1 going forward, -1 back. */
    const relax = (i: number, x: number, y: number, s: number) => {
      let near = d[i];
      const before = s > 0 ? x > 0 : x < w - 1;
      const after = s > 0 ? x < w - 1 : x > 0;
      if (before) near = Math.min(near, d[i - s] + 1);
      if (s > 0 ? y > 0 : y < h - 1) {
        const row = i - s * w;
        near = Math.min(near, d[row] + 1);
        if (before) near = Math.min(near, d[row - s] + 1.414);
        if (after) near = Math.min(near, d[row + s] + 1.414);
      }
      d[i] = near;
    };
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) relax(y * w + x, x, y, 1);
    for (let y = h - 1; y >= 0; y--) for (let x = w - 1; x >= 0; x--) relax(y * w + x, x, y, -1);
    return d;
  };
  const out = spread(false);
  const inn = spread(true);
  const distance = new Uint8Array(w * h);
  const widest = new Float32Array(w);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      distance[i] = Math.max(0, Math.min(255, Math.round((0.5 + (out[i] - inn[i]) / CELLS / 1.6) * 255)));
      if (solid(i)) widest[x] = Math.max(widest[x], Math.abs(y / CELLS + BOX.z0));
    }
  }
  const metresAt = (x: number) => BOX.x0 + x / CELLS;
  const rear = metresAt(widest.findIndex((v) => v > 0));
  const front = metresAt(w - 1 - [...widest].reverse().findIndex((v) => v > 0));

  // Air starts moving aside before the nose arrives and never follows a sharp corner.
  const at = (m: number) => widest[Math.round((m - BOX.x0) * CELLS)] || 0;
  const near = (m: number) => {
    let most = 0;
    for (let k = -8; k <= 8; k++) most = Math.max(most, at(m + k * 0.025));
    return most;
  };
  const profile = new Uint8Array(PROFILE.n);
  for (let i = 0; i < PROFILE.n; i++) {
    const m = PROFILE.x0 + (i / (PROFILE.n - 1)) * PROFILE.length;
    let sum = 0;
    let total = 0;
    for (let k = -30; k <= 30; k++) {
      const weight = Math.exp(-((k / 14) ** 2));
      sum += weight * near(m + k * 0.014);
      total += weight;
    }
    profile[i] = Math.min(255, Math.round(((sum / total + 0.05 * Math.min(1, (sum / total) * 5)) / 1.2) * 255));
  }
  return { w, h, distance, profile, rear, front, half: Math.max(...widest) };
}

export interface AirflowText {
  /** Rows in the order they arrive. */
  lines(fits: (s: string) => boolean): string[];
  /** Called if it turns out this browser can't draw them. */
  failed(error: unknown): void;
}

export class Airflow {
  readonly canvas = document.createElement('canvas');
  private gl: WebGLRenderingContext;
  private at: Record<string, WebGLUniformLocation | null> = {};
  private outline!: Outline;
  private textTexture!: WebGLTexture;
  private textHeight = 1;
  private size = { w: 0, h: 0, ratio: 1 };
  private top = 0;
  private progress = 0;
  private lastTop?: number;
  private gust = 0;
  private rush = 0;
  private last = 0;
  private queued = false;
  private blank = true;
  private ready = false;
  private prepared = false;

  constructor(private source: AirflowText, private stage: Stage) {
    const gl = this.canvas.getContext('webgl', { alpha: true, antialias: false, premultipliedAlpha: true, powerPreference: 'low-power' });
    if (!gl) throw new Error('No WebGL');
    this.gl = gl;
    this.canvas.addEventListener('webglcontextlost', (e) => e.preventDefault());
    this.canvas.addEventListener('webglcontextrestored', () => {
      if (!this.prepared) return;
      this.setup();
      this.textTexture = gl.createTexture()!;
      this.size.w = 0;
      this.draw();
    });
    // Drawing type before the font has loaded would bake in the fallback.
    document.fonts.load("600 80px 'Mona Sans'").catch(() => undefined).then(async () => {
      this.ready = true;
      this.size.w = 0;
      // The names come near the end of the page, so they're made ready once it has settled.
      if (document.readyState !== 'complete') await new Promise((done) => window.addEventListener('load', done, { once: true }));
      await quiet(5000);
      if (this.prepare()) this.draw();
    });
  }

  /** Everything the first picture needs. Sooner than planned if the visitor gets here first. */
  private prepare() {
    if (this.prepared) return true;
    try {
      this.outline = traceCar();
      this.setup();
    } catch (error) {
      this.ready = false;
      this.source.failed(error);
      return false;
    }
    this.textTexture = this.gl.createTexture()!;
    return (this.prepared = true);
  }

  private setup() {
    const { gl, outline: o } = this;
    gl.getExtension('OES_standard_derivatives');
    const program = gl.createProgram()!;
    [[gl.VERTEX_SHADER, vertexShader], [gl.FRAGMENT_SHADER, fragmentShader]].forEach(([type, code]) => {
      const s = gl.createShader(type as number)!;
      gl.shaderSource(s, code as string);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) ?? 'Shader failed');
      gl.attachShader(program, s);
    });
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error('Shader link failed');
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const corner = gl.getAttribLocation(program, 'p');
    gl.enableVertexAttribArray(corner);
    gl.vertexAttribPointer(corner, 2, gl.FLOAT, false, 0, 0);
    for (const name of ['text', 'car', 'profile', 'view', 'ratio', 'textSize', 'textTop', 'centre', 'metre', 'gust', 'rush', 'travel', 'body', 'carBox', 'profileBox', 'thread'])
      this.at[name] = gl.getUniformLocation(program, name);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    const data = (unit: number, w: number, h: number, bytes: Uint8Array) => {
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.LUMINANCE, w, h, 0, gl.LUMINANCE, gl.UNSIGNED_BYTE, bytes);
      this.smooth();
    };
    data(1, o.w, o.h, o.distance);
    data(2, PROFILE.n, 1, o.profile);
    gl.uniform1i(this.at.text, 0);
    gl.uniform1i(this.at.car, 1);
    gl.uniform1i(this.at.profile, 2);
    gl.uniform3f(this.at.body, o.rear, o.front, o.half);
    gl.uniform4f(this.at.carBox, BOX.x0, BOX.z0, BOX.length, BOX.width);
    gl.uniform2f(this.at.profileBox, PROFILE.x0, PROFILE.length);
  }

  private smooth() {
    const { gl } = this;
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  }

  /** Set the names in the page's own type, at the page's own size. */
  private layout(w: number, h: number) {
    const { gl } = this;
    const ratio = Math.min(window.devicePixelRatio || 1, w < 700 ? 2 : 1.5);
    this.size = { w, h, ratio };
    this.canvas.width = Math.round(w * ratio);
    this.canvas.height = Math.round(h * ratio);
    gl.viewport(0, 0, this.canvas.width, this.canvas.height);

    const probe = document.createElement('span');
    probe.className = 'huge';
    document.body.append(probe);
    const size = parseFloat(getComputedStyle(probe).fontSize);
    probe.remove();
    const c = document.createElement('canvas');
    const ctx = c.getContext('2d')!;
    const type = () => {
      ctx.font = `600 semi-expanded ${size}px 'Mona Sans', Helvetica, Arial, sans-serif`;
      if ('letterSpacing' in ctx) ctx.letterSpacing = `${-0.035 * size}px`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'alphabetic';
      ctx.fillStyle = '#fff';
    };
    type();
    const room = w - Math.max(40, w * 0.06);
    const lines = this.source.lines((s) => ctx.measureText(s).width <= room);
    const step = size * 1.16;
    this.textHeight = step * lines.length + size * 0.3;
    c.width = Math.round(w * ratio);
    c.height = Math.round(this.textHeight * ratio);
    ctx.scale(ratio, ratio);
    type();
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, w, this.textHeight);
    ctx.fillStyle = '#fff';
    // The names come down the screen, so the first to arrive is the lowest.
    lines.forEach((line, i) => ctx.fillText(line, w / 2, this.textHeight - i * step - size * 0.32));
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.textTexture);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.LUMINANCE, gl.LUMINANCE, gl.UNSIGNED_BYTE, c);
    this.smooth();
    gl.uniform2f(this.at.view, w, h);
    gl.uniform1f(this.at.ratio, ratio);
    gl.uniform2f(this.at.textSize, w, this.textHeight);
    gl.uniform1f(this.at.thread, w < 700 ? 2.5 : 3.4);
  }

  /** `progress` 0: names just above the screen. 1: names just below it. */
  update(progress: number) {
    this.progress = progress;
    this.draw();
  }

  private request() {
    if (this.queued) return;
    this.queued = true;
    requestAnimationFrame(() => {
      this.queued = false;
      this.draw();
    });
  }

  private draw() {
    const { stage, gl } = this;
    if (!this.ready || gl.isContextLost() || !this.prepare()) return;
    const { w, h } = stage.viewport;
    if (w !== this.size.w || h !== this.size.h) {
      this.layout(w, h);
      this.lastTop = undefined;
    }
    this.top = -this.textHeight + this.progress * (this.textHeight + h);
    const now = performance.now();
    // The page's own frame may already have drawn this one.
    if (now - this.last < 3) return this.request();
    const dt = Math.min(0.05, (now - this.last) / 1000);
    this.last = now;

    // Wind speed follows the scroll: quick to rise, slow to die away.
    const moved = this.lastTop === undefined ? 0 : Math.abs(this.top - this.lastTop);
    this.lastTop = this.top;
    const speed = moved > h * 1.5 ? 0 : moved / h / Math.max(dt, 0.004); // screens per second
    const blow = 1 - Math.exp(-speed * 3.2);
    const hard = Math.min(1, Math.max(0, (speed - 1.2) / 3));
    const ease = (from: number, to: number, up: number, down: number) => from + (to - from) * (1 - Math.exp(-dt / (to > from ? up : down)));
    this.gust = ease(this.gust, blow, 0.12, 0.6);
    this.rush = ease(this.rush, hard, 0.18, 0.5);

    const hidden = this.top <= -this.textHeight || this.top >= h;
    if (hidden) {
      if (!this.blank) {
        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT);
        this.blank = true;
      }
      this.gust = this.rush = 0;
      return;
    }
    this.blank = false;
    const settled = moved === 0 && this.gust < 0.012;
    if (settled) this.gust = this.rush = 0;

    const a = stage.project([0, 0.35, 0]);
    const b = stage.project([1, 0.35, 0]);
    gl.uniform2f(this.at.centre, a.x, a.y);
    gl.uniform1f(this.at.metre, Math.max(1, Math.hypot(b.x - a.x, b.y - a.y)));
    gl.uniform1f(this.at.textTop, this.top);
    gl.uniform1f(this.at.travel, this.top + this.textHeight);
    gl.uniform1f(this.at.gust, this.gust);
    gl.uniform1f(this.at.rush, this.rush);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (!settled) this.request();
  }
}
