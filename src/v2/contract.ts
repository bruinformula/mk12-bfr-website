/** Shared contract for the v2 home page. Sections and the car stage both build against this file. */

export interface Viewport {
  w: number;
  h: number;
  aspect: number;
  /** Narrower than 700px. */
  phone: boolean;
}

/** Parts of the car that light up together, for `focus`. `zoneOf()` in stage.ts says which part is in which. */
export type Zone = 'aero' | 'body' | 'frame' | 'cockpit' | 'suspension' | 'wheels' | 'shafts' | 'motor' | 'battery';

/** Everything about how the car is shown at one moment. All numbers interpolate. */
export interface CarPose {
  /** Degrees around the car. 0 = head-on from the front, 90 = side view (nose points right), 180 = from behind. */
  az: number;
  /** Degrees above the ground. 0 = track level, 90 = plan view from directly above. */
  el: number;
  /** Metres of world visible across the full width of the viewport. The car is about 2.8 long, 1.35 wide, 1.15 tall. */
  width: number;
  /** Point the camera looks at, in metres. +x forward, +y up, z across. Car centre is about [0.1, 0.4, 0]. */
  target: [number, number, number];
  /** Slides the picture, as a fraction of the viewport. +x moves the car right, +y moves it down. */
  shift: [number, number];
  /** 0 = lit car on black, 1 = black ink drawing on white paper. */
  paper: number;
  /** 0 = assembled, 1 = fully exploded. */
  explode: number;
  /** 0 = invisible, 1 = fully drawn. */
  opacity: number;
  /** 0 = perspective, 1 = flat like an orthographic engineering drawing. */
  flat: number;
  /** 0 = no lines yet, 1 = every line drawn. Lets the drawing plot itself in. */
  draw: number;
  /** Metres driven round the autocross course. Leave out to show the car alone. Mixing with a pose that has no lap drops it. */
  lap?: number;
  /** 0 = no cones or tyre marks, 1 = all of them. Only matters with `lap`. */
  cones?: number;
  /** Cones and marks closer to the camera than this, in metres, fade out. Keeps the foreground free for text. */
  clear?: number;
  /** 0 = lit only from behind, 1 = also lit from the camera's side, so bodywork and logos read as solid. */
  fill?: number;
  /** Only show this much of the course, in metres ahead and to the side of the car, with the ground's joints drawn in. For the view from above. Needs `lap`. Does not mix: set it after `mixPose`. */
  patch?: [ahead: number, aside: number];
  /** Metres the wheels have rolled, going straight, with the car alone. `lap` and `pass` turn the wheels themselves. */
  roll?: number;
  /** Metres left until the car is level with a trackside camera, on a straight track at night. Leave out everywhere else. */
  pass?: number;
  /** Smoke lines streaming past the car. `time` in seconds, `reach` 0..1 how far back they've got, `shown` 0..1. Does not mix: set it after `mixPose`. */
  wind?: { time: number; reach: number; shown: number };
  /** Pulses along the car's wiring. `time` in seconds. `power`, the battery loop, and `signal`, the sensors, are 0..1. Does not mix: set it after `mixPose`. */
  pulse?: { time: number; power: number; signal: number };
  /** Keeps some zones lit and fades the rest to gray lines. 1 = lit, 0 or missing = faded. Leave out to light everything. Does not mix: set it after `mixPose`. */
  focus?: Partial<Record<Zone, number>>;
  /** The car partly built, on black. Leave out for the finished car. Does not mix: set it after `mixPose`. */
  build?: {
    /** For each step in BUILD_ORDER (stage.ts): 0 = only lines, 1 = solid. */
    solid: number[];
    /** 0 = the bodywork is missing and its logos float, 1 = it hides what's behind it. */
    cover: number;
    /** 1 = the bodywork is held off the car, 0 = in place. Its logos stay where they are. */
    away: number;
  };
}

export interface PoseKey extends Partial<CarPose> {
  /** Section progress, 0..1, at which this pose is reached. */
  at: number;
}

export type AnchorName =
  | 'nose'
  | 'frontWing'
  | 'rearWing'
  | 'body'
  | 'sidepod'
  | 'accumulator'
  | 'motor'
  | 'mainHoop'
  | 'steeringWheel'
  | 'frontWheel'
  | 'rearWheel'
  | 'suspension'
  | 'frame';

export interface ScreenPoint {
  /** CSS pixels from the top left of the viewport. */
  x: number;
  y: number;
  /** False when behind the camera or outside the viewport. */
  visible: boolean;
}

export interface Stage {
  readonly viewport: Viewport;
  readonly pose: Readonly<CarPose>;
  /** Where a named part (including its exploded offset) sits on screen right now. */
  anchor(name: AnchorName): ScreenPoint;
  /** Where any world point sits on screen right now. For dimension lines. */
  project(point: [number, number, number]): ScreenPoint;
}

export interface Section {
  id: string;
  /** Shown on the progress bar. */
  name: string;
  /** Total scroll height in viewport heights. The section's `.pin` child stays on screen for (length - 1) of them. */
  length: number;
  /** True: the picture jumps to this section's first pose instead of gliding to it. */
  cut?: boolean;
  /** True: the section paints its own background over the car. */
  opaque?: boolean;
  /** Car poses through this section. Return at least one. Omitted fields use BASE_POSE. */
  poses(vp: Viewport): PoseKey[];
  /**
   * Replaces the glide between `poses` with one unbroken move. progress goes below 0 while the section is arriving
   * and above 1 while it is leaving. `poses` must still give the same picture at 0 and 1.
   */
  pose?(progress: number, vp: Viewport): CarPose;
  /** Fill the pinned full-viewport element. Called once. */
  mount(pin: HTMLElement, stage: Stage): void;
  /** Called on every rendered frame while the section is on screen. progress is 0..1 while pinned. */
  update?(progress: number, stage: Stage): void;
}

export const BASE_POSE: CarPose = {
  az: 43,
  el: 7.5,
  width: 4,
  target: [0.16, 0.33, 0],
  shift: [0, 0],
  paper: 0,
  explode: 0,
  opacity: 1,
  flat: 0,
  draw: 1,
};

export const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const smooth = (t: number) => {
  const c = clamp01(t);
  return c * c * (3 - 2 * c);
};
/** Progress of v between a and b, clamped to 0..1. */
export const range = (v: number, a: number, b: number) => clamp01((v - a) / (b - a));

export function mixPose(a: CarPose, b: CarPose, t: number): CarPose {
  const m = (k: 'az' | 'el' | 'width' | 'paper' | 'explode' | 'opacity' | 'flat' | 'draw') => lerp(a[k], b[k], t);
  return {
    az: m('az'),
    el: m('el'),
    width: m('width'),
    target: [0, 1, 2].map((i) => lerp(a.target[i], b.target[i], t)) as CarPose['target'],
    shift: [lerp(a.shift[0], b.shift[0], t), lerp(a.shift[1], b.shift[1], t)],
    paper: m('paper'),
    explode: m('explode'),
    opacity: m('opacity'),
    flat: m('flat'),
    draw: m('draw'),
    ...((a.fill || b.fill) && { fill: lerp(a.fill ?? 0, b.fill ?? 0, t) }),
    // Both poses must be on the course; a car cannot be half on it.
    ...(a.lap !== undefined && b.lap !== undefined && { lap: lerp(a.lap, b.lap, t), cones: lerp(a.cones ?? 1, b.cones ?? 1, t), clear: lerp(a.clear ?? 0, b.clear ?? 0, t) }),
  };
}

/** Add ?still to the URL to preview the reduced-motion version. */
/** The visitor's own choice, from the button in the footer. It lasts across pages and visits. */
export const motionOff = () => { try { return localStorage.getItem('motion') === 'off'; } catch { return false; } };
export const reducedMotion = () => motionOff() || new URLSearchParams(location.search).has('still') || window.matchMedia('(prefers-reduced-motion: reduce)').matches;
