/**
 * The autocross course the car drives in the race section, in world metres.
 * Distance along it is `s`. s = 0 is where the car is when the section starts; the path runs on past both ends.
 */
export const COURSE_FROM = -40;
export const COURSE_TO = 128;
const STEP = 0.1;

const SLALOM_GAP = 6.5;
const SLALOM_SWING = 1.15;
const SLALOM_FROM = 9;
const SLALOM_COUNT = 6;
const SLALOM_TO = SLALOM_FROM + SLALOM_GAP * (SLALOM_COUNT - 1);

/** Corners after the slalom: where each starts, how long it lasts, and how far it turns in radians. */
const CORNERS = [
  { from: SLALOM_TO + 3, length: 17, turn: 1.95 },
  { from: SLALOM_TO + 25, length: 16, turn: -3.2 },
];
const SWEEPER = CORNERS[0];
const HAIRPIN = CORNERS[1];
export const FINISH = HAIRPIN.from + HAIRPIN.length + 7;

/** Brake into each apex and accelerate out, catching up on the following straight.
 * The correction and its first two derivatives vanish at both ends. */
export function paceThroughCorners(distance: number): number {
  for (const corner of CORNERS) {
    const offset = distance - (corner.from + corner.length / 2);
    const radius = corner.length / 2 + 2;
    if (Math.abs(offset) >= radius) continue;
    const braking = corner === HAIRPIN ? 0.42 : 0.24;
    return distance - braking * offset * (1 - (offset / radius) ** 2) ** 3;
  }
  return distance;
}

const ease = (t: number) => {
  const u = Math.min(1, Math.max(0, t));
  return u * u * u * (u * (u * 6 - 15) + 10);
};

function rawHeading(s: number): number {
  let h = 0;
  if (s > SLALOM_FROM && s < SLALOM_TO) h += ((SLALOM_SWING * Math.PI) / SLALOM_GAP) * Math.sin((Math.PI * (s - SLALOM_FROM)) / SLALOM_GAP);
  for (const c of CORNERS) h += c.turn * ease((s - c.from) / c.length);
  return h;
}

const N = Math.round((COURSE_TO - COURSE_FROM) / STEP) + 1;
const heading = new Float64Array(N);
const px = new Float64Array(N);
const pz = new Float64Array(N);
for (let i = 0; i < N; i++) {
  const s = COURSE_FROM + i * STEP;
  // Averaged over a metre, so the steering never snaps.
  let h = 0;
  for (let k = -5; k <= 5; k++) h += rawHeading(s + k * 0.1);
  heading[i] = h / 11;
  if (i) {
    const mid = (heading[i] + heading[i - 1]) / 2;
    px[i] = px[i - 1] + Math.cos(mid) * STEP;
    pz[i] = pz[i - 1] + Math.sin(mid) * STEP;
  }
}

function sample(list: Float64Array, s: number): number {
  const f = Math.min(N - 1.001, Math.max(0, (s - COURSE_FROM) / STEP));
  const i = Math.floor(f);
  return list[i] + (list[i + 1] - list[i]) * (f - i);
}

/** Direction of travel in radians: 0 is +x, positive turns towards +z. */
export const headingAt = (s: number) => sample(heading, s);
export const xAt = (s: number) => sample(px, s);
export const zAt = (s: number) => sample(pz, s);
/** Radians turned per metre. */
export const bendAt = (s: number) => (sample(heading, s + 0.3) - sample(heading, s - 0.3)) / 0.6;

/** The heading a camera would have if it swung round lazily behind the car. */
export function lazyHeadingAt(s: number): number {
  let sum = 0;
  for (let k = 0; k <= 12; k++) sum += headingAt(s - 7 + k);
  return sum / 13;
}

export interface Cone {
  x: number;
  z: number;
  /** Heading of the course here, so base plates line up with it. */
  turn: number;
}

const cones: Cone[] = [];
const cone = (s: number, side: number) => {
  const h = headingAt(s);
  cones.push({ x: xAt(s) - Math.sin(h) * side, z: zAt(s) + Math.cos(h) * side, turn: h });
};
const gate = (s: number, half: number) => {
  [-1, 1].forEach((d) => {
    cone(s, d * half);
    cone(s + 0.5, d * half);
    cone(s + 0.25, d * (half + 0.5));
  });
};

gate(2.5, 1.7);
// The car is widest of the line, alternating sides, as it passes each slalom cone.
for (let k = 0; k < SLALOM_COUNT; k++) cone(SLALOM_FROM + k * SLALOM_GAP, k % 2 ? -SLALOM_SWING : SLALOM_SWING);
// Lane edges either side of the slalom. The cones sit in a straight line, so the edges do too.
for (let k = 0; k < SLALOM_COUNT; k++) {
  const x = xAt(SLALOM_FROM + (k - 0.5) * SLALOM_GAP);
  [-3.4, 3.4].forEach((d) => cones.push({ x, z: SLALOM_SWING + d, turn: 0 }));
}
for (const c of [SWEEPER, HAIRPIN]) {
  for (let s = c.from - 1; s <= c.from + c.length + 1; s += c === HAIRPIN ? 2.25 : 2.8) {
    cone(s, 1.75);
    cone(s, -1.75);
  }
}
gate(FINISH, 1.7);

export const CONES: readonly Cone[] = cones;
export const TYRE_RADIUS = 0.205;
export const WHEELBASE = 1.55;
