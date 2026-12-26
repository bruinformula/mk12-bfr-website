import { BASE_POSE, clamp01, range, smooth, type CarPose, type Stage } from '../contract';
import { bendAt, FINISH, WHEELBASE, xAt, zAt } from '../course';

/**
 * What the car's sensors would show over one run of the cone course: where it is, how it moves, and how hot its tires
 * get. Worked out from the course with simple physics, so every reading agrees with the others. It is not real data,
 * and the screen says so.
 */

/* ---------- One lap ---------- */
const G = 9.81;
const DS = 0.25;
const TOP_SPEED = 17;
const GRIP = 1.35;
const ACCEL = 0.65;
const BRAKE = 1.2;
/** Sensor readings a second. */
const RATE = 60;
/** Room to brake to a stop after the last cones. */
const RUN_OFF = 13;
const END = FINISH + RUN_OFF;
/** Seconds parked at the end before it runs again, and how long the ground takes to come and go around that. */
const PAUSE = 1.2;
const FADE = 0.4;
/** Readings across each tire, like a real infrared strip. */
export const ACROSS = 12;

interface Reading { s: number; x: number; z: number; speed: number; lateral: number; forward: number; steer: number; tires: number[][] }

function drive(): Reading[] {
  const n = Math.round(END / DS) + 1;
  // As fast as the grip allows through each corner, then no faster than the brakes and motor can manage.
  const v = Array.from({ length: n }, (_, i) => Math.min(TOP_SPEED, Math.sqrt((GRIP * G) / Math.max(1e-4, Math.abs(bendAt(i * DS))))));
  v[0] = 0.6;
  v[n - 1] = 0.3;
  for (let i = 1; i < n; i++) v[i] = Math.min(v[i], Math.sqrt(v[i - 1] ** 2 + 2 * ACCEL * G * DS));
  for (let i = n - 2; i >= 0; i--) v[i] = Math.min(v[i], Math.sqrt(v[i + 1] ** 2 + 2 * BRAKE * G * DS));

  const lap: Reading[] = [];
  const tires = [0, 1, 2, 3].map(() => Array<number>(ACROSS).fill(38));
  let lateral = 0;
  let forward = 0;
  let s = 0;
  while (s < END) {
    const f = Math.min(n - 1.001, s / DS);
    const i = Math.floor(f);
    const speed = v[i] + (v[i + 1] - v[i]) * (f - i);
    const t = lap.length / RATE;
    const bend = bendAt(s);
    // Softened a little, because the body takes a moment to follow.
    lateral += ((speed * speed * bend) / G - lateral) * 0.25;
    forward += ((v[i + 1] ** 2 - v[i] ** 2) / (2 * DS * G) - forward) * 0.15;
    // Vibration, so it reads as a sensor.
    const shake = (k: number) => (Math.sin(t * 91 * k) + Math.sin(t * 57 * k + 1) + Math.sin(t * 143 * k + 2)) * 0.022;
    tires.forEach((strip, w) => {
      // Front left, front right, rear left, rear right. Turning towards +z leans the car on the other side.
      const side = w % 2 ? -1 : 1;
      const load = Math.max(0.15, 1 - side * lateral * 0.55 + (w < 2 ? -1 : 1) * forward * 0.3);
      const work = load * (Math.abs(lateral) * 1.1 + Math.abs(forward) * 0.6 + 0.1);
      strip.forEach((heat, k) => {
        // The outside shoulder works hardest in a corner.
        const u = (k / (ACROSS - 1)) * 2 - 1;
        const shape = 0.75 + 0.45 * Math.max(0, u * -Math.sign(lateral || 1)) + 0.12 * Math.sin(k * 2.4 + w);
        strip[k] = heat + (work * shape * 4.2 - (heat - 32) * 0.1) / RATE;
      });
    });
    lap.push({ s, x: xAt(s), z: zAt(s), speed: speed * 3.6, lateral: lateral + shake(1), forward: forward + shake(1.3), steer: (Math.atan(WHEELBASE * bend) * 180) / Math.PI, tires: tires.map((strip) => [...strip]) });
    s += Math.max(0.3, speed) / RATE;
  }
  return lap;
}

/* ---------- The screen ---------- */
interface Box { x: number; y: number; w: number; h: number }
interface Layout { map: Box; traces: Box; car: { x: number; y: number; w: number }; strip: { w: number; h: number; gap: number }; rows: number }

const TRACES: { name: string; unit: string; of(r: Reading): number; from: number; to: number; digits: number }[] = [
  { name: 'Speed', unit: 'km/h', of: (r) => r.speed, from: 0, to: 65, digits: 0 },
  { name: 'Cornering', unit: 'g', of: (r) => Math.abs(r.lateral), from: 0, to: 1.6, digits: 1 },
  { name: 'Acceleration', unit: 'g', of: (r) => r.forward, from: -1.4, to: 0.9, digits: 1 },
  { name: 'Steering', unit: '°', of: (r) => r.steer, from: -26, to: 26, digits: 0 },
];
/** Seconds of history on the tires. */
const HEAT_WINDOW = 3;
const COLUMNS = 36;
/** Wheel positions on the car, in the order the tires are kept. */
const WHEELS: [number, number, number][] = [[0.8, 0.2, 0.57], [0.8, 0.2, -0.57], [-0.75, 0.2, 0.57], [-0.75, 0.2, -0.57]];
const GRAY = '#a8a8a8';

/** Cold to hot, in the car's own colors: black, blue, yellow, white. */
const RAMP = [[10, 24, 38], [39, 116, 174], [255, 209, 0], [255, 255, 255]];
function heatColor(t: number) {
  const f = clamp01(t) * (RAMP.length - 1.001);
  const i = Math.floor(f);
  return `rgb(${RAMP[i].map((c, k) => Math.round(c + (RAMP[i + 1][k] - c) * (f - i))).join()})`;
}

export function mountTelemetry(canvas: HTMLCanvasElement, stage: Stage) {
  const ctx = canvas.getContext('2d')!;
  /** One pixel per reading, then stretched, so no seams show between them. */
  const heat = document.createElement('canvas');
  heat.width = COLUMNS;
  heat.height = ACROSS;
  const heatCtx = heat.getContext('2d')!;
  let lap: Reading[] | null = null;
  let cold = 0;
  let hot = 1;

  function layout(): Layout {
    const { w, h } = stage.viewport;
    const edge = Math.min(48, Math.max(20, w * 0.03));
    if (h <= 520 && w > h) {
      // Sideways phones: everything in one row above the words.
      return { map: { x: edge, y: 84, w: w * 0.24, h: h * 0.3 }, traces: { x: w * 0.74, y: 60, w: w * 0.26 - edge, h: h * 0.4 }, car: { x: w * 0.5, y: h * 0.38, w: Math.min(w * 0.3, h * 0.56) }, strip: { w: 54, h: 14, gap: 8 }, rows: 1 };
    }
    if (w < 900) {
      const top = 76;
      const room = Math.max(320, h - 300 - top);
      return {
        map: { x: edge, y: top + 24, w: w * 0.4, h: room * 0.24 },
        traces: { x: w * 0.55, y: top, w: w * 0.45 - edge, h: room * 0.24 + 24 },
        car: { x: w / 2, y: top + room * 0.7, w: Math.min(w * 0.62, 420) },
        strip: { w: Math.min(110, w * 0.24), h: 30, gap: 12 },
        rows: 1,
      };
    }
    const bottom = h * 0.68;
    return {
      map: { x: edge, y: h * 0.24, w: w * 0.19, h: h * 0.38 },
      traces: { x: w * 0.76, y: h * 0.15, w: w * 0.24 - edge, h: bottom - h * 0.15 },
      car: { x: w * 0.5, y: h * 0.415, w: Math.min(w * 0.28, h * 0.5) },
      strip: { w: Math.min(126, w * 0.085), h: 40, gap: 16 },
      rows: TRACES.length,
    };
  }

  /** The car from straight above, nose to the left, in the middle of its readings. */
  function pose(): CarPose {
    const { w, h } = stage.viewport;
    const { car } = layout();
    return { ...BASE_POSE, fill: 1, az: 270, el: 89, flat: 1, width: (2.8 * w) / car.w, target: [0.12, 0.3, 0], shift: [car.x / w - 0.5, car.y / h - 0.5] };
  }

  let began = 0;
  let running = false;
  /** Seconds into the run. Starts when the screen arrives, and starts again after each stop. */
  const clock = (now: number, readings: Reading[]) => ((now - began) / 1000) % (readings.length / RATE + PAUSE);

  /** The car driving the course, in step with the readings. Add it to the pose. */
  function driving(now: number, shown: number): Pick<CarPose, 'lap' | 'cones' | 'patch'> | null {
    if (shown > 0 && !running) began = now;
    running = shown > 0;
    if (!running) return null;
    const readings = (lap ??= drive());
    const t = clock(now, readings);
    const f = Math.min(readings.length - 1.001, t * RATE);
    const i = Math.floor(f);
    const { w, h } = stage.viewport;
    const l = layout();
    const metre = l.car.w / 2.8;
    // Stops short of the map, the traces and the words.
    const beside = l.map.y + l.map.h > l.car.y - metre;
    const ahead = beside ? Math.min(l.car.x - l.map.x - l.map.w, l.traces.x - 14 - l.car.x) / metre - 0.15 : w / 2 / metre + 1;
    const aside = beside ? Math.min(l.car.y - 60, h * 0.74 - l.car.y) / metre : (l.car.y - l.map.y - l.map.h) / metre;
    return {
      lap: readings[i].s + (readings[i + 1].s - readings[i].s) * (f - i),
      cones: shown * Math.min(range(t, 0, FADE), 1 - range(t, readings.length / RATE + PAUSE - FADE, readings.length / RATE + PAUSE)),
      patch: [ahead, aside],
    };
  }

  const line = (points: [number, number][], color: string, width: number) => {
    ctx.beginPath();
    points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.stroke();
  };
  const text = (words: string, x: number, y: number, color = '#fff', align: CanvasTextAlign = 'left') => {
    ctx.textAlign = align;
    ctx.fillStyle = color;
    ctx.fillText(words, x, y);
  };

  /** Words with the ground cleared from behind them, so a passing cone can't cover them. */
  const plate = (words: string, x: number, y: number, color?: string) => {
    const wide = ctx.measureText(words).width + 12;
    ctx.fillStyle = '#000';
    ctx.fillRect(x - wide / 2, y - 16, wide, 22);
    text(words, x, y, color, 'center');
  };

  /** `shown`: 0..1. The readings draw themselves in as it rises. */
  function draw(now: number, shown: number) {
    canvas.style.visibility = shown > 0 ? 'visible' : 'hidden';
    if (shown <= 0) return;
    const readings = (lap ??= drive());
    if (hot === 1) {
      const all = readings.flatMap((r) => r.tires.flat());
      cold = Math.min(...all);
      hot = Math.max(...all);
    }
    const { w, h } = stage.viewport;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    ctx.globalAlpha = smooth(range(shown, 0, 0.5));
    ctx.lineJoin = 'round';
    ctx.font = '500 15px "Mona Sans", Helvetica, Arial, sans-serif';
    ctx.textBaseline = 'alphabetic';

    const at = Math.min(readings.length - 1, Math.floor(clock(now, readings) * RATE));
    const here = readings[at];
    const l = layout();
    const open = smooth(range(shown, 0.2, 1));

    /* Where it is */
    const xs = readings.map((r) => -r.x);
    const ys = readings.map((r) => -r.z);
    const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
    const scale = Math.min(l.map.w / (x1 - x0), l.map.h / (y1 - y0));
    const place = (i: number): [number, number] => [l.map.x + (xs[i] - x0) * scale, l.map.y + (ys[i] - y0) * scale];
    const every = 3;
    const course = Array.from({ length: Math.floor(readings.length / every) }, (_, i) => place(i * every));
    const mast = stage.project([-0.5, 1.06, 0]);
    const spot = place(at);
    line([spot, [mast.x, mast.y]], 'rgb(255 255 255 / 0.35)', 1);
    line(course.slice(0, Math.ceil(course.length * open)), '#5f5f5f', 2);
    line([...course.slice(0, Math.floor(at / every) + 1), spot], '#fff', 2.5);
    ctx.fillStyle = '#ffd100';
    ctx.beginPath();
    ctx.arc(...spot, 5.5, 0, Math.PI * 2);
    ctx.fill();
    text('GNSS', l.map.x, l.map.y - 14 - (l.rows > 1 ? 10 : 0));
    if (l.rows > 1) text('Where it is', l.map.x + 58, l.map.y - 24, GRAY);

    /* How it moves */
    const count = l.rows > 1 ? TRACES.length : 2;
    const each = l.traces.h / count;
    if (l.rows > 1) {
      const box = stage.project([-0.3, 0.19, 0.165]);
      line([[l.traces.x - 14, l.traces.y + l.traces.h * 0.5], [box.x, box.y]], 'rgb(255 255 255 / 0.35)', 1);
      line([[l.traces.x - 14, l.traces.y], [l.traces.x - 14, l.traces.y + l.traces.h]], 'rgb(255 255 255 / 0.35)', 1);
      text('IMU and other sensors', l.traces.x, l.traces.y - 14);
      if (w >= 1200) text('How it moves', l.traces.x + l.traces.w, l.traces.y - 14, GRAY, 'right');
    }
    TRACES.slice(0, count).forEach((trace, row) => {
      const top = l.traces.y + row * each;
      const name = top + 17;
      const from = top + 26;
      const tall = each - 34;
      const y = (v: number) => from + tall * (1 - range(v, trace.from, trace.to));
      if (trace.from < 0) line([[l.traces.x, y(0)], [l.traces.x + l.traces.w, y(0)]], '#3a3a3a', 1);
      // The whole lap in gray, and what has happened so far over it.
      const points: [number, number][] = [];
      for (let i = 0; i < readings.length; i += 2) points.push([l.traces.x + (l.traces.w * i) / (readings.length - 1), y(trace.of(readings[i]))]);
      const now: [number, number] = [l.traces.x + (l.traces.w * at) / (readings.length - 1), y(trace.of(here))];
      ctx.save();
      ctx.beginPath();
      ctx.rect(l.traces.x - 4, top, (l.traces.w + 8) * open, each);
      ctx.clip();
      line(points, '#5f5f5f', 1.5);
      line([...points.slice(0, Math.floor(at / 2) + 1), now], '#4f9fda', 2.5);
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.arc(...now, 3.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      const value = trace.of(here).toFixed(trace.digits).replace('-', '−').replace(/^−(0(\.0)?)$/, '$1');
      text(trace.name, l.traces.x, name, GRAY);
      text(`${value}${trace.unit === '°' ? '' : ' '}${trace.unit}`, l.traces.x + l.traces.w, name, '#fff', 'right');
    });

    /* How hot the tires are: across the tire top to bottom, the last few seconds left to right */
    WHEELS.forEach((wheel, i) => {
      const hub = stage.project(wheel);
      // Seen with the nose to the left, +z is at the top.
      const up = wheel[2] > 0;
      const reach = (0.2 * l.car.w) / 2.8 / 2 + l.strip.gap;
      const top = up ? hub.y - reach - l.strip.h : hub.y + reach;
      const left = hub.x - l.strip.w / 2;
      line([[hub.x, hub.y + (up ? -1 : 1) * (reach - l.strip.gap)], [hub.x, up ? top + l.strip.h : top]], '#fff', 1);
      heatCtx.clearRect(0, 0, COLUMNS, ACROSS);
      for (let c = Math.floor(COLUMNS * (1 - open)); c < COLUMNS; c++) {
        const strip = readings[Math.max(0, at - Math.round((HEAT_WINDOW * RATE * (COLUMNS - 1 - c)) / COLUMNS))].tires[i];
        for (let k = 0; k < ACROSS; k++) {
          heatCtx.fillStyle = heatColor(range(strip[up ? ACROSS - 1 - k : k], cold, hot));
          heatCtx.fillRect(c, k, 1, 1);
        }
      }
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(heat, left, top, l.strip.w, l.strip.h);
      const mean = here.tires[i].reduce((a, b) => a + b, 0) / ACROSS;
      plate(`${Math.round(mean)} °C`, hub.x, up ? top - 9 : top + l.strip.h + 20);
    });
    if (l.rows > 1 && (1.55 * l.car.w) / 2.8 - l.strip.w > 84) plate('Tire heat', (stage.project(WHEELS[0]).x + stage.project(WHEELS[2]).x) / 2, stage.project([0, 0.2, 0.57]).y - (0.1 * l.car.w) / 2.8 - l.strip.gap - l.strip.h / 2 + 5, GRAY);
    ctx.globalAlpha = 1;
  }

  return { pose, driving, draw };
}
