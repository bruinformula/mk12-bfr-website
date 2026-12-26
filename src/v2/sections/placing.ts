import type { CarPose } from '../contract';
import {
  areaPatch, contain, hardToSee, LogoError, onSpot, onWhite, patchFor, printName, readLogo, sidesOf, sizeRange, spotAt, SPOT_NAMES, SPOTS, START,
  type P3, type Patch, type Placement, type SpotName,
} from '../logo';
import { watchPinch } from '../pinch';
import type { CarStage } from '../stage';
import type { Placed } from './photo';

export interface Camera {
  readonly az: number;
  /** Glide to a view. */
  fly(view: Partial<CarPose>): void;
  /** Turn round the car, or slide it, by a distance in pixels. */
  orbit(dx: number, dy: number): void;
  pan(dx: number, dy: number): void;
  /** Two fingers: closer or further, and along with them. */
  pinch(by: number, x: number, y: number, dx: number, dy: number): void;
  /** Above 1 moves closer. `glide` for a button, not for a pinch. */
  zoom(by: number, glide?: boolean): void;
}

const EMPTY = 'Your logo here';

const VIEWS: Record<string, Partial<CarPose>> = {
  Front: { az: 0, el: 14, width: 3, target: [0.4, 0.4, 0] },
  Left: { az: 90, el: 5, width: 3.6, target: [0.12, 0.5, 0] },
  Right: { az: 270, el: 5, width: 3.6, target: [0.12, 0.5, 0] },
  Rear: { az: 180, el: 14, width: 3, target: [-0.4, 0.55, 0] },
  Top: { az: 90, el: 88, width: 3.8, target: [0.12, 0.4, 0] },
};
/** Where the camera goes to look at each spot. Side spots are described from the left. */
const SPOT_VIEWS: Record<SpotName, Partial<CarPose>> = {
  nose: { az: 14, el: 42, width: 3, target: [1.2, 0.3, 0] },
  pods: { az: 78, el: 8, width: 2.7, target: [0, 0.33, 0.3] },
  sides: { az: 72, el: 14, width: 2.7, target: [0.2, 0.36, 0.2] },
  wing: { az: 78, el: 8, width: 2.7, target: [-0.6, 0.62, 0.3] },
};

/** For trying real artwork while we build: sponsor.html?samples */
const SAMPLES = new URLSearchParams(location.search).has('samples') ? ['rivian.webp', 'northrop-grumman.webp', 'skf.webp', 'tesla.webp', 'digikey.webp'] : [];

interface Spot extends Placement {
  on: boolean;
  white: boolean;
}

export function mountPlacing(el: HTMLElement, stage: CarStage, camera: Camera, page: { home: Partial<CarPose>; changed(): void; stick(): void }) {
  const touch = matchMedia('(hover: none)').matches;
  const views: Record<string, Partial<CarPose>> = { 'Whole car': page.home, ...VIEWS };
  el.innerHTML = `
    <svg class="frame" aria-hidden="true"><g class="frame__areas"></g><polygon class="frame__edge"></polygon><line class="frame__stem"></line></svg>
    <button type="button" class="frame__handle frame__size" tabindex="-1" aria-hidden="true"></button>
    <button type="button" class="frame__handle frame__turn" tabindex="-1" aria-hidden="true"></button>
    <div class="panel">
      <h1 class="huge panel__title">Put your logo on it.</h1>
      <div class="panel__add">
        <label class="add__file go"><input type="file" accept=".png,.jpg,.jpeg,.svg,.webp" /><span class="add__verb">Choose a logo</span></label>
        <label class="add__name"><span class="label">or type your company’s name</span><input type="text" aria-label="Your company’s name" maxlength="40" enterkeyhint="done" autocomplete="off" spellcheck="false" /></label>
        <button type="button" class="key undo label" data-do="undo">Undo</button>
        <button type="button" class="key again label" data-do="again">Start over</button>
      </div>
      ${SAMPLES.length ? `<p class="label samples">${SAMPLES.map((s) => `<button type="button" class="key" data-sample="${s}">${s}</button>`).join('')}</p>` : ''}
      <div class="panel__edit label" hidden>
        <div class="spots" role="group" aria-label="Where the logo goes">
          ${SPOT_NAMES.map((s) => `<button type="button" class="key" data-spot="${s}"><i></i>${SPOTS[s].label}</button>`).join('')}
        </div>
        <div class="edit__last">
        <p class="edit__hint">Pick a spot to add your logo there, or to adjust it.</p>
        <div class="tune">
          <label>Size <input type="range" data-tune="size" min="0" max="100" /></label>
          <label>Angle <input type="range" data-tune="turn" min="-90" max="90" step="5" /></label>
          <label class="tune__white"><input type="checkbox" /> White panel</label>
          <button type="button" class="key" data-do="reset">Reset</button>
          <button type="button" class="key" data-do="remove">Remove</button>
        </div>
        </div>
      </div>
      <p class="panel__message label" role="status"></p>
    </div>
    <div class="side label">
      <div class="views">
        <div role="group" aria-label="Look at the car from">
          ${Object.keys(views).map((v) => `<button type="button" class="key" data-view="${v}">${v}</button>`).join('')}
        </div>
        <div class="views__zoom" role="group" aria-label="Zoom">
          <button type="button" class="key" data-zoom="0.75" aria-label="Zoom out">−</button>
          <button type="button" class="key" data-zoom="1.333" aria-label="Zoom in">+</button>
        </div>
      </div>
      <p class="hint"></p>
      <p class="panel__private">Your logo stays in your browser. We never receive it.</p>
      <p>For illustration only. Actual placement depends on availability and sponsorship level.</p>
    </div>`;

  const $ = <T extends Element>(q: string) => el.querySelector<T>(q)!;
  const file = $<HTMLInputElement>('[type=file]');
  const typed = $<HTMLInputElement>('[type=text]');
  const white = $<HTMLInputElement>('[type=checkbox]');
  const size = $<HTMLInputElement>('[data-tune=size]');
  const turn = $<HTMLInputElement>('[data-tune=turn]');
  const edit = $<HTMLElement>('.panel__edit');
  const tune = $<HTMLElement>('.tune');
  const hint = $<HTMLElement>('.hint');
  const message = $<HTMLElement>('.panel__message');
  const handle = $<HTMLButtonElement>('.frame__size');
  const turner = $<HTMLButtonElement>('.frame__turn');
  const stem = $<SVGLineElement>('.frame__stem');
  const undoButton = $<HTMLButtonElement>('.undo');
  const edge = $<SVGPolygonElement>('.frame__edge');
  const areas = $<SVGGElement>('.frame__areas');

  /* ---------- What is on the car ---------- */
  const fresh = () => Object.fromEntries(SPOT_NAMES.map((n) => [n, { ...START, on: n === 'nose' || n === 'pods', white: false }])) as Record<SpotName, Spot>;
  let spots = fresh();
  let logo: HTMLCanvasElement | null = null;
  let chosen: SpotName | null = null;
  /** Arrow keys move the logo only once they have taken hold of it themselves. Until then they scroll. */
  let keys = false;
  /** The view button they are on, until they turn the car away from it. */
  let looking: string | null = 'Whole car';
  function look(name: string | null) {
    looking = name;
    el.querySelectorAll<HTMLElement>('[data-view]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.view === name)));
  }

  /* ---------- Undo ---------- */
  interface Saved { spots: Record<SpotName, Spot>; logo: HTMLCanvasElement | null; name: string; chosen: SpotName | null }
  const past: Saved[] = [];
  let lastKind = '';
  let lastAt = 0;
  /** What the name was before the latest keystroke. */
  let name = '';
  /** Call before a change. Changes of the same `kind` in quick succession, such as one drag, undo together. */
  function save(kind = '') {
    const now = performance.now();
    const same = !!kind && kind === lastKind && now - lastAt < 1000;
    [lastKind, lastAt] = [kind, now];
    if (same) return;
    past.push({ spots: structuredClone(spots), logo, name, chosen });
    if (past.length > 60) past.shift();
  }
  function undo() {
    const was = past.pop();
    if (!was) return;
    version++;
    lastKind = '';
    ({ spots, logo, chosen, name } = was);
    typed.value = name;
    message.textContent = '';
    print();
  }
  /** In the order they went to the stage. */
  let printed: { name: SpotName; far: boolean; patch: Patch }[] = [];
  /** Goes up with every change, so a slow file can't land on top of a newer choice. */
  let version = 0;

  /** The reveal starts right up against the letters, so the first print has to be much sharper than usual. */
  let sharp = true;
  const named = new Map<string, HTMLCanvasElement>();
  const backed = new WeakMap<HTMLCanvasElement, HTMLCanvasElement>();
  function pictureFor(name: SpotName): HTMLCanvasElement {
    if (logo) {
      if (!spots[name].white) return logo;
      if (!backed.has(logo)) backed.set(logo, onWhite(logo));
      return backed.get(logo)!;
    }
    // A name is broken into lines to suit each panel.
    const text = typed.value.trim() || EMPTY;
    const long = sharp && name === 'nose' ? (stage.viewport.phone ? 2048 : 4096) : undefined;
    const key = `${name}|${text}|${long}`;
    if (!named.has(key)) {
      if (named.size > 40) named.clear();
      named.set(key, printName(text, SPOTS[name].w / SPOTS[name].h, long));
    }
    return named.get(key)!;
  }
  const aspectOf = (name: SpotName) => {
    const p = pictureFor(name);
    return p.width / p.height;
  };

  function print() {
    const wanted = SPOT_NAMES.filter((n) => spots[n].on).flatMap((name) => {
      Object.assign(spots[name], contain(name, spots[name], aspectOf(name)));
      const dark = !!logo && !spots[name].white && hardToSee(logo, [0, 0, 0]);
      return sidesOf(name).map((far) => ({ name, far, dark, picture: pictureFor(name), patch: patchFor(name, far, spots[name], aspectOf(name)) }));
    });
    const settled = stage.setLogos(wanted);
    printed = wanted.map(({ name, far }, i) => ({ name, far, patch: settled[i] }));
    controls();
    page.changed();
  }

  const hasLogo = () => !!logo || !!typed.value.trim();

  function controls() {
    edit.hidden = !hasLogo();
    $('.add__verb').textContent = logo ? 'Change logo' : 'Choose a logo';
    if (!touch) hint.textContent = hasLogo() ? 'Drag the logo to move it. Drag anywhere else to turn the car, or pinch to zoom.' : 'Drag to turn the car. Pinch to zoom.';
    else hint.textContent = hasLogo() ? 'Drag the logo to move it. Pinch to zoom.' : 'Swipe sideways to turn the car. Pinch to zoom.';
    el.classList.toggle('has-logo', hasLogo());
    el.classList.toggle('has-picture', !!logo);
    if (!hasLogo()) chosen = null;
    undoButton.disabled = !past.length;
    el.querySelectorAll<HTMLElement>('[data-spot]').forEach((b) => {
      const name = b.dataset.spot as SpotName;
      b.classList.toggle('is-on', spots[name].on);
      b.setAttribute('aria-label', `${SPOTS[name].label}, ${spots[name].on ? 'has your logo' : 'empty'}`);
      b.setAttribute('aria-pressed', String(name === chosen));
    });
    tune.classList.toggle('is-off', !chosen);
    tune.querySelectorAll<HTMLInputElement | HTMLButtonElement>('input, button').forEach((c) => { c.disabled = !chosen; });
    if (!chosen) return;
    $('[data-do=remove]').textContent = `Remove from ${SPOTS[chosen].label.toLowerCase()}`;
    const spot = spots[chosen];
    const [min, max] = sizeRange(chosen, spot.turn, aspectOf(chosen));
    size.value = String(((spot.size - min) / (max - min || 1)) * 100);
    turn.value = String(spot.turn);
    white.checked = spot.white;
    // A typed name is white, so a white panel would hide it.
    white.disabled = !logo;
  }

  function change(name: SpotName, to: Partial<Spot>) {
    Object.assign(spots[name], to);
    print();
  }

  /** Selects a spot, putting the logo there if it isn't yet, and brings it into view. */
  function choose(name: SpotName) {
    const isNew = !spots[name].on;
    if (isNew) save();
    chosen = name;
    keys = true;
    message.textContent = '';
    if (isNew) spots[name].white = !!logo && hardToSee(logo, SPOTS[name].color);
    spots[name].on = true;
    print();
    if (isNew) page.stick();
    look(null);
    const v = SPOT_VIEWS[name];
    // Stay on the side of the car they are already looking at.
    const right = sidesOf(name).length > 1 && Math.sin((camera.az * Math.PI) / 180) < 0;
    camera.fly(right ? { ...v, az: -v.az!, target: [v.target![0], v.target![1], -v.target![2]] } : v);
  }

  /* ---------- Adding a logo ---------- */
  async function use(get: () => Promise<Blob>) {
    const mine = ++version;
    // Most files open at once. A slow one says so.
    const slow = setTimeout(() => { if (mine === version) message.textContent = 'Opening your logo…'; }, 300);
    try {
      const { picture, small } = await readLogo(await get());
      if (mine !== version) return;
      save();
      logo = picture;
      typed.value = name = '';
      keys = false;
      SPOT_NAMES.forEach((n) => { spots[n].white = hardToSee(picture, SPOTS[n].color); });
      message.textContent = small
        ? 'That picture is small, so it may look blurry. An SVG or a bigger PNG will look sharper.'
        : SPOT_NAMES.some((n) => spots[n].on && spots[n].white) ? 'We put a white panel behind your logo so it shows up on the car. You can turn it off for each spot.' : '';
      // Show the frame straight away, so it's clear the logo can be moved.
      if (!chosen && spots.pods.on) chosen = 'pods';
      print();
      page.stick();
    } catch (error) {
      // Whatever was on the car stays there.
      if (mine === version) message.textContent = error instanceof LogoError ? error.message : 'We couldn’t open that file. Try another one.';
    } finally {
      clearTimeout(slow);
    }
  }

  file.addEventListener('change', () => {
    const picked = file.files?.[0];
    if (picked) use(async () => picked);
    file.value = '';
  });
  typed.addEventListener('input', () => {
    save('type');
    version++;
    sharp = false;
    logo = null;
    name = typed.value;
    message.textContent = '';
    SPOT_NAMES.forEach((n) => { spots[n].white = false; });
    print();
  });
  // The first click takes the whole name, so one Backspace clears it. A second click places the cursor as usual.
  let arriving = false;
  typed.addEventListener('pointerdown', () => { arriving = document.activeElement !== typed; });
  typed.addEventListener('click', () => { if (arriving && typed.selectionStart === typed.selectionEnd) typed.select(); });
  typed.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && typed.value.trim()) page.stick();
  });
  let dragging = 0;
  window.addEventListener('dragenter', () => el.classList.toggle('is-dropping', ++dragging > 0));
  window.addEventListener('dragleave', () => el.classList.toggle('is-dropping', --dragging > 0));
  window.addEventListener('dragover', (e) => e.preventDefault());
  window.addEventListener('drop', (e) => {
    e.preventDefault();
    dragging = 0;
    el.classList.remove('is-dropping');
    const dropped = e.dataTransfer?.files[0];
    if (dropped) use(async () => dropped);
  });

  /* ---------- Buttons and sliders ---------- */
  el.addEventListener('click', (e) => {
    const { view, spot, sample, zoom, do: act } = (e.target as HTMLElement).dataset;
    if (view) {
      camera.fly(views[view]);
      look(view);
    }
    if (zoom) {
      camera.zoom(Number(zoom), true);
      look(null);
    }
    if (act === 'undo') undo();
    if (spot) choose(spot as SpotName);
    if (sample) use(async () => (await fetch(`/logos/${sample}`)).blob());
    if (act === 'reset' && chosen) {
      save();
      change(chosen, START);
    }
    if (act === 'remove' && chosen) remove(chosen).focus();
    if (act === 'again') {
      save();
      version++;
      logo = null;
      typed.value = name = '';
      message.textContent = '';
      spots = fresh();
      print();
      camera.fly(page.home);
      look('Whole car');
      typed.focus({ preventScroll: true });
    }
  });
  size.addEventListener('input', () => {
    if (!chosen) return;
    save('size');
    const [min, max] = sizeRange(chosen, spots[chosen].turn, aspectOf(chosen));
    change(chosen, { size: min + (Number(size.value) / 100) * (max - min) });
  });
  turn.addEventListener('input', () => {
    if (!chosen) return;
    save('turn');
    change(chosen, { turn: Number(turn.value) });
  });
  white.addEventListener('change', () => {
    if (!chosen) return;
    save();
    change(chosen, { white: white.checked });
  });

  function remove(name: SpotName) {
    save();
    chosen = null;
    change(name, { ...START, on: false });
    return el.querySelector<HTMLElement>(`[data-spot=${name}]`)!;
  }

  // Arrow keys nudge the chosen logo, further with shift. Plus and minus resize it, Delete removes it, Escape lets go.
  let visible = false;
  window.addEventListener('keydown', (e) => {
    const on = document.activeElement as HTMLElement | null;
    if (!visible || (on && on !== document.body && !el.contains(on)) || on?.matches('input:not([type=checkbox])')) return;
    if ((e.metaKey || e.ctrlKey) && !e.shiftKey && e.key.toLowerCase() === 'z') {
      e.preventDefault();
      undo();
      return;
    }
    if (!chosen || !keys || e.metaKey || e.ctrlKey || e.altKey) return;
    const name = chosen;
    if (e.key === 'Escape') {
      chosen = null;
      controls();
      page.changed();
      return;
    }
    if (e.key === 'Delete' || e.key === 'Backspace') {
      e.preventDefault();
      remove(name);
      return;
    }
    const s = spots[name];
    const far = e.shiftKey ? 0.04 : 0.01;
    // From the right-hand side, the front of the car is to the left.
    const flip = printed.some((p) => p.name === name && p.far && stage.faces(p.patch)) ? -1 : 1;
    const step: Record<string, Partial<Spot>> = {
      ArrowLeft: { x: s.x - far * flip }, ArrowRight: { x: s.x + far * flip }, ArrowUp: { y: s.y + far }, ArrowDown: { y: s.y - far },
      '+': { size: s.size * 1.06 }, '=': { size: s.size * 1.06 }, '-': { size: s.size / 1.06 },
    };
    if (!step[e.key]) return;
    e.preventDefault();
    save('nudge');
    change(name, step[e.key]);
  });

  /* ---------- Hands on the car ---------- */
  type Hold =
    | { kind: 'car'; slide: boolean; x: number; y: number; moved: number }
    | { kind: 'logo'; name: SpotName; far: boolean; patch: Patch; dx: number; dy: number }
    | { kind: 'size'; name: SpotName; patch: Patch; size: number; reach: number }
    | { kind: 'turn'; name: SpotName; far: boolean; patch: Patch; turn: number; from: number }
    | { kind: 'pinch' };
  let hold: Hold | null = null;

  const logoAt = (x: number, y: number) => {
    const hit = hasLogo() ? stage.pick(x, y) : null;
    return hit && hit.logo >= 0 ? printed[hit.logo] : null;
  };
  const reachFrom = (patch: Patch, x: number, y: number) => {
    const p = stage.onPlane(x, y, patch);
    return p ? Math.hypot(...p.map((v, i) => v - patch.at[i])) : 0;
  };

  /** The direction of a point from the middle of the logo, in degrees, on the logo's own plane. */
  const angleFrom = (patch: Patch, x: number, y: number) => {
    const p = stage.onPlane(x, y, patch);
    if (!p) return 0;
    const along = (axis: P3) => axis.reduce((sum, v, i) => sum + v * (p[i] - patch.at[i]), 0);
    return (Math.atan2(along(patch.up), along(patch.right)) * 180) / Math.PI;
  };
  const letGo = () => {
    el.classList.remove('is-car', 'is-logo', 'is-size', 'is-turn');
    hold = null;
    page.changed();
  };
  watchPinch(el, {
    start() {
      letGo();
      hold = { kind: 'pinch' };
      look(null);
    },
    move: camera.pinch,
    end: letGo,
  });
  /** Each drag gets its own number, so it undoes on its own however slow it was. */
  let drags = 0;
  let saved = 0;
  const saveDrag = () => {
    if (saved === drags) return;
    saved = drags;
    save();
  };

  el.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 || !e.isPrimary || hold?.kind === 'pinch') return;
    drags++;
    if (e.target === turner && chosen) {
      const on = framed();
      if (on) hold = { kind: 'turn', name: chosen, far: on.far, patch: on.patch, turn: spots[chosen].turn, from: angleFrom(on.patch, e.clientX, e.clientY) };
    } else if (e.target === handle && chosen) {
      const on = framed();
      if (on) hold = { kind: 'size', name: chosen, patch: on.patch, size: spots[chosen].size, reach: reachFrom(on.patch, e.clientX, e.clientY) };
    } else if (e.target === el) {
      const on = e.shiftKey ? null : logoAt(e.clientX, e.clientY);
      const at = on && stage.onPlane(e.clientX, e.clientY, on.patch);
      if (on && at) {
        // Remember where they took hold of it, so it doesn't jump to the pointer.
        const from = onSpot(on.name, on.far, at);
        hold = { kind: 'logo', name: on.name, far: on.far, patch: on.patch, dx: from.x - spots[on.name].x, dy: from.y - spots[on.name].y };
        chosen = on.name;
        keys = true;
        controls();
      } else hold = { kind: 'car', slide: e.shiftKey, x: e.clientX, y: e.clientY, moved: 0 };
    }
    if (!hold) return;
    // Also takes the focus off a text field or slider.
    (document.activeElement as HTMLElement | null)?.blur();
    el.setPointerCapture(e.pointerId);
    el.classList.add(`is-${hold.kind}`);
    page.changed();
  });

  el.addEventListener('pointermove', (e) => {
    if (!hold) {
      if (e.pointerType !== 'mouse') return;
      const over = e.target === el && !e.shiftKey ? logoAt(e.clientX, e.clientY) : null;
      el.classList.toggle('over-logo', !!over);
      if (over?.patch !== hovered) {
        hovered = over?.patch;
        page.changed();
      }
      return;
    }
    if (hold.kind === 'pinch') return;
    if (!e.isPrimary) return;
    if (hold.kind === 'car') {
      const [dx, dy] = [e.clientX - hold.x, e.clientY - hold.y];
      Object.assign(hold, { x: e.clientX, y: e.clientY, moved: hold.moved + Math.abs(dx) + Math.abs(dy) });
      if (hold.moved > 3) look(null);
      // With a finger, up and down belongs to the page.
      if (hold.slide) camera.pan(dx, dy);
      else camera.orbit(dx, e.pointerType === 'touch' ? 0 : dy);
      return;
    }
    if (hold.kind === 'size') {
      saveDrag();
      if (hold.reach > 0) change(hold.name, { size: hold.size * (reachFrom(hold.patch, e.clientX, e.clientY) / hold.reach) });
      return;
    }
    if (hold.kind === 'turn') {
      saveDrag();
      const swung = (angleFrom(hold.patch, e.clientX, e.clientY) - hold.from) * (hold.far ? -1 : 1);
      const to = Math.max(-90, Math.min(90, hold.turn + ((((swung + 180) % 360) + 360) % 360) - 180));
      // Level is easy to find again.
      change(hold.name, { turn: Math.abs(to) < 4 ? 0 : Math.round(to) });
      return;
    }
    // Carried over another panel that has no logo yet: move it there.
    const under = stage.pick(e.clientX, e.clientY);
    const next = under && spotAt(under.group, under.kind, under.point);
    if (next && next.name !== hold.name && !spots[next.name].on) {
      saveDrag();
      const old = spots[hold.name];
      const white = !!logo && hardToSee(logo, SPOTS[next.name].color);
      spots[next.name] = { ...START, ...onSpot(next.name, next.far, under.point), on: true, white };
      spots[hold.name] = { ...old, ...START, on: false };
      chosen = next.name;
      print();
      hold = { kind: 'logo', ...next, patch: printed.find((p) => p.name === next.name && p.far === next.far)!.patch, dx: 0, dy: 0 };
      return;
    }
    const at = stage.onPlane(e.clientX, e.clientY, hold.patch);
    if (!at) return;
    const to = onSpot(hold.name, hold.far, at);
    saveDrag();
    change(hold.name, { x: to.x - hold.dx, y: to.y - hold.dy });
  });

  const release = (e: PointerEvent) => {
    if (!hold || hold.kind === 'pinch' || !e.isPrimary) return;
    // A click on nothing puts the frame away, for a clean look at the car.
    if (e.type === 'pointerup' && hold.kind === 'car' && hold.moved < 4 && chosen) {
      chosen = null;
      controls();
    }
    letGo();
  };
  el.addEventListener('pointerup', release);
  el.addEventListener('pointercancel', release);
  // A finger on the logo moves the logo. Anywhere else, the page keeps its scroll.
  el.addEventListener('touchstart', (e) => {
    const t = e.touches[0];
    if (e.target === handle || e.target === turner || (e.target === el && e.touches.length === 1 && logoAt(t.clientX, t.clientY))) e.preventDefault();
  }, { passive: false });
  // The handles are for dragging, so they never take the focus.
  [handle, turner].forEach((h) => h.addEventListener('mousedown', (e) => e.preventDefault()));
  // Pinching on a trackpad arrives as a wheel with ctrl. The plain wheel still belongs to the page.
  el.addEventListener('wheel', (e) => {
    if (!e.ctrlKey) return;
    e.preventDefault();
    camera.zoom(Math.exp(-Math.max(-40, Math.min(40, e.deltaY)) * 0.01));
    look(null);
  }, { passive: false });

  /* ---------- The frame round the chosen logo ---------- */
  /** The chosen logo on the side of the car we can see. */
  const framed = () => printed.find((p) => p.name === chosen && stage.faces(p.patch));
  const corners = ({ at, right, up, w, h, corners: found }: Patch) =>
    [[-1, 1], [1, 1], [1, -1], [-1, -1]].map(([a, b], n) => {
      const on = found?.[n] ?? at.map((v, i) => v + (right[i] * a * w) / 2 + (up[i] * b * h) / 2);
      // Just clear of the logo.
      return stage.project(on.map((v, i) => v + right[i] * a * 0.008 + up[i] * b * 0.008) as P3);
    });
  const points = (patch: Patch) => corners(patch).map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');

  /** The logo under the mouse, outlined to show it can be picked up. */
  let hovered: Patch | undefined;
  function draw(shown: boolean) {
    visible = shown;
    const on = visible && hasLogo() ? framed() : undefined;
    edge.style.display = handle.style.display = stem.style.display = turner.style.display = on ? '' : 'none';
    if (on) {
      edge.setAttribute('points', points(on.patch));
      const c = corners(on.patch);
      handle.style.translate = `${c[2].x}px ${c[2].y}px`;
      // Straight out from the middle of the top edge.
      const [x, y] = [(c[0].x + c[1].x) / 2, (c[0].y + c[1].y) / 2];
      const [ox, oy] = [x - (c[2].x + c[3].x) / 2, y - (c[2].y + c[3].y) / 2];
      const far = 34 / (Math.hypot(ox, oy) || 1);
      turner.style.translate = `${x + ox * far}px ${y + oy * far}px`;
      Object.entries({ x1: x, y1: y, x2: x + ox * far, y2: y + oy * far }).forEach(([k, v]) => stem.setAttribute(k, v.toFixed(1)));
    }
    // While it is being carried, show everywhere it can go.
    const free = on && hold?.kind === 'logo' ? SPOT_NAMES.filter((n) => n === chosen || !spots[n].on) : [];
    areas.innerHTML = free
      .flatMap((n) => sidesOf(n).map((far) => areaPatch(n, far)))
      .filter((p) => stage.faces(p))
      .map((p) => `<polygon points="${points(p)}"/>`)
      .join('');
    const near = visible && !hold && hovered !== on?.patch && printed.find((p) => p.patch === hovered);
    if (near) areas.innerHTML += `<polygon points="${points(near.patch)}"/>`;
  }

  // sponsor.html?name=Acme opens with that name on the car.
  typed.value = name = (new URLSearchParams(location.search).get('name') ?? '').trim().slice(0, 40);
  look(looking);
  print();
  // Names are set in our own typeface, which may arrive after the first print.
  const ready = document.fonts.load('700 100px "Mona Sans"').then(() => {
    named.clear();
    print();
  }, () => {});

  /** The logo the reveal starts on: the nose, or whichever panel has one. */
  const lead = () => (printed.find((p) => p.name === 'nose') ?? printed[0])?.patch;

  const placed = (): Placed => {
    const on = SPOT_NAMES.filter((n) => spots[n].on);
    const names = on.map((n) => SPOTS[n].label.toLowerCase());
    return {
      company: typed.value.trim(),
      where: names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}` : names[0] ?? '',
      hasLogo: hasLogo(),
      noseOnly: on.length === 1 && on[0] === 'nose',
    };
  };

  return { draw, lead, ready, placed };
}
