import type { CarPose } from '../contract';
import {
  areaPatch, contain, hardToSee, LogoError, onSpot, onWhite, patchFor, printName, readLogo, sidesOf, sizeRange, spotAt, SPOT_NAMES, SPOTS, START,
  type P3, type Patch, type Placement, type SpotName,
} from '../logo';
import type { CarStage } from '../stage';
import type { Placed } from './photo';

export interface Camera {
  readonly az: number;
  /** Glide to a view. */
  fly(view: Partial<CarPose>): void;
  /** Turn round the car, or slide it, by a distance in pixels. */
  orbit(dx: number, dy: number): void;
  pan(dx: number, dy: number): void;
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
  el.innerHTML = `
    <svg class="frame" aria-hidden="true"><g class="frame__areas"></g><polygon class="frame__edge"></polygon></svg>
    <button type="button" class="frame__handle" tabindex="-1" aria-hidden="true"></button>
    <div class="views label" role="group" aria-label="Turn the car">
      ${Object.keys(VIEWS).map((v) => `<button type="button" data-view="${v}">${v}</button>`).join('')}
    </div>
    <div class="panel">
      <h1 class="huge panel__title">Put your logo on it.</h1>
      <div class="panel__add">
        <label class="add__file"><input type="file" accept=".png,.jpg,.jpeg,.svg,.webp" /><span class="add__verb">Choose a logo</span></label>
        <label class="add__name"><span class="label">or type your company’s name</span><input type="text" maxlength="40" autocomplete="off" spellcheck="false" /></label>
        <button type="button" class="again label" data-do="again">Start over</button>
      </div>
      ${SAMPLES.length ? `<p class="label samples">${SAMPLES.map((s) => `<button type="button" data-sample="${s}">${s}</button>`).join('')}</p>` : ''}
      <div class="panel__edit label" hidden>
        <div class="spots" role="group" aria-label="Where the logo goes">
          ${SPOT_NAMES.map((s) => `<button type="button" data-spot="${s}"></button>`).join('')}
        </div>
        <div class="tune">
          <label>Size <input type="range" data-tune="size" min="0" max="100" /></label>
          <label>Angle <input type="range" data-tune="turn" min="-90" max="90" step="5" /></label>
          <label class="tune__white"><input type="checkbox" /> White panel</label>
          <button type="button" data-do="center">Center</button>
          <button type="button" data-do="remove">Remove</button>
        </div>
      </div>
      <p class="panel__message label" role="status"></p>
      <p class="panel__private label">Your logo stays in your browser. We never receive it.</p>
    </div>
    <div class="side label">
      <p class="hint"></p>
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
  const handle = $<HTMLButtonElement>('.frame__handle');
  const edge = $<SVGPolygonElement>('.frame__edge');
  const areas = $<SVGGElement>('.frame__areas');

  /* ---------- What is on the car ---------- */
  const fresh = () => Object.fromEntries(SPOT_NAMES.map((n) => [n, { ...START, on: n === 'nose' || n === 'pods', white: false }])) as Record<SpotName, Spot>;
  let spots = fresh();
  let logo: HTMLCanvasElement | null = null;
  let chosen: SpotName | null = null;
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
    if (!touch) hint.textContent = hasLogo() ? 'Drag the logo to move it, or anywhere else to turn the car. Shift-drag to slide the car.' : 'Drag to turn the car. Shift-drag to slide it.';
    else hint.textContent = hasLogo() ? 'Drag the logo to move it. Swipe sideways to turn the car.' : 'Swipe sideways to turn the car.';
    el.classList.toggle('has-logo', hasLogo());
    if (!hasLogo()) chosen = null;
    el.querySelectorAll<HTMLElement>('[data-spot]').forEach((b) => {
      const name = b.dataset.spot as SpotName;
      b.textContent = `${spots[name].on ? '' : '+ '}${SPOTS[name].label}`;
      b.setAttribute('aria-pressed', String(name === chosen));
    });
    tune.classList.toggle('is-off', !chosen);
    tune.querySelectorAll<HTMLInputElement | HTMLButtonElement>('input, button').forEach((c) => { c.disabled = !chosen; });
    if (!chosen) return;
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
    chosen = name;
    message.textContent = '';
    if (isNew) spots[name].white = !!logo && hardToSee(logo, SPOTS[name].color);
    spots[name].on = true;
    print();
    if (isNew) page.stick();
    const v = SPOT_VIEWS[name];
    // Stay on the side of the car they are already looking at.
    const right = sidesOf(name).length > 1 && Math.sin((camera.az * Math.PI) / 180) < 0;
    camera.fly(right ? { ...v, az: -v.az!, target: [v.target![0], v.target![1], -v.target![2]] } : v);
  }

  /* ---------- Adding a logo ---------- */
  async function use(get: () => Promise<Blob>) {
    const mine = ++version;
    try {
      const { picture, small } = await readLogo(await get());
      if (mine !== version) return;
      logo = picture;
      typed.value = '';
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
    }
  }

  file.addEventListener('change', () => {
    const picked = file.files?.[0];
    if (picked) use(async () => picked);
    file.value = '';
  });
  typed.addEventListener('input', () => {
    version++;
    sharp = false;
    logo = null;
    message.textContent = '';
    SPOT_NAMES.forEach((n) => { spots[n].white = false; });
    print();
  });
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
    const { view, spot, sample, do: act } = (e.target as HTMLElement).dataset;
    if (view) camera.fly(VIEWS[view]);
    if (spot) choose(spot as SpotName);
    if (sample) use(async () => (await fetch(`/logos/${sample}`)).blob());
    if (act === 'center' && chosen) change(chosen, START);
    if (act === 'remove' && chosen) {
      const name = chosen;
      chosen = null;
      change(name, { ...START, on: false });
      el.querySelector<HTMLElement>(`[data-spot=${name}]`)!.focus();
    }
    if (act === 'again') {
      version++;
      logo = null;
      typed.value = '';
      message.textContent = '';
      spots = fresh();
      print();
      camera.fly(page.home);
      typed.focus({ preventScroll: true });
    }
  });
  size.addEventListener('input', () => {
    if (!chosen) return;
    const [min, max] = sizeRange(chosen, spots[chosen].turn, aspectOf(chosen));
    change(chosen, { size: min + (Number(size.value) / 100) * (max - min) });
  });
  turn.addEventListener('input', () => { if (chosen) change(chosen, { turn: Number(turn.value) }); });
  white.addEventListener('change', () => { if (chosen) change(chosen, { white: white.checked }); });

  // With a spot's button focused, the arrow keys nudge the logo and plus and minus resize it.
  $('.spots').addEventListener('keydown', (event) => {
    const e = event as KeyboardEvent;
    const name = (e.target as HTMLElement).dataset.spot as SpotName;
    if (name !== chosen) return;
    const s = spots[name];
    // From the right-hand side, the front of the car is to the left.
    const flip = printed.some((p) => p.name === name && p.far && stage.faces(p.patch)) ? -1 : 1;
    const step: Record<string, Partial<Spot>> = {
      ArrowLeft: { x: s.x - 0.01 * flip }, ArrowRight: { x: s.x + 0.01 * flip }, ArrowUp: { y: s.y + 0.01 }, ArrowDown: { y: s.y - 0.01 },
      '+': { size: s.size * 1.06 }, '=': { size: s.size * 1.06 }, '-': { size: s.size / 1.06 },
    };
    if (!step[e.key] || e.metaKey || e.ctrlKey) return;
    e.preventDefault();
    change(name, step[e.key]);
  });

  /* ---------- Hands on the car ---------- */
  type Hold =
    | { kind: 'car'; slide: boolean; x: number; y: number; moved: number }
    | { kind: 'logo'; name: SpotName; far: boolean; patch: Patch; dx: number; dy: number }
    | { kind: 'size'; name: SpotName; patch: Patch; size: number; reach: number };
  let hold: Hold | null = null;

  const logoAt = (x: number, y: number) => {
    const hit = hasLogo() ? stage.pick(x, y) : null;
    return hit && hit.logo >= 0 ? printed[hit.logo] : null;
  };
  const reachFrom = (patch: Patch, x: number, y: number) => {
    const p = stage.onPlane(x, y, patch);
    return p ? Math.hypot(...p.map((v, i) => v - patch.at[i])) : 0;
  };

  el.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 || !e.isPrimary) return;
    if (e.target === handle && chosen) {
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
      if (e.pointerType === 'mouse' && e.target === el) el.classList.toggle('over-logo', !e.shiftKey && !!logoAt(e.clientX, e.clientY));
      return;
    }
    if (hold.kind === 'car') {
      const [dx, dy] = [e.clientX - hold.x, e.clientY - hold.y];
      Object.assign(hold, { x: e.clientX, y: e.clientY, moved: hold.moved + Math.abs(dx) + Math.abs(dy) });
      // With a finger, up and down belongs to the page.
      if (hold.slide) camera.pan(dx, dy);
      else camera.orbit(dx, e.pointerType === 'touch' ? 0 : dy);
      return;
    }
    if (hold.kind === 'size') {
      if (hold.reach > 0) change(hold.name, { size: hold.size * (reachFrom(hold.patch, e.clientX, e.clientY) / hold.reach) });
      return;
    }
    // Carried over another panel that has no logo yet: move it there.
    const under = stage.pick(e.clientX, e.clientY);
    const next = under && spotAt(under.group, under.kind, under.point);
    if (next && next.name !== hold.name && !spots[next.name].on) {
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
    change(hold.name, { x: to.x - hold.dx, y: to.y - hold.dy });
  });

  const release = (e: PointerEvent) => {
    if (!hold) return;
    // A click on nothing puts the frame away, for a clean look at the car.
    if (e.type === 'pointerup' && hold.kind === 'car' && hold.moved < 4 && chosen) {
      chosen = null;
      controls();
    }
    el.classList.remove('is-car', 'is-logo', 'is-size');
    hold = null;
    page.changed();
  };
  el.addEventListener('pointerup', release);
  el.addEventListener('pointercancel', release);
  // A finger on the logo moves the logo. Anywhere else, the page keeps its scroll.
  el.addEventListener('touchstart', (e) => {
    const t = e.touches[0];
    if (e.target === handle || (e.target === el && e.touches.length === 1 && logoAt(t.clientX, t.clientY))) e.preventDefault();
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

  function draw(visible: boolean) {
    const on = visible && hasLogo() ? framed() : undefined;
    edge.style.display = handle.style.display = on ? '' : 'none';
    if (on) {
      edge.setAttribute('points', points(on.patch));
      const c = corners(on.patch)[2];
      handle.style.transform = `translate(${c.x}px, ${c.y}px)`;
    }
    // While it is being carried, show everywhere it can go.
    const free = on && hold?.kind === 'logo' ? SPOT_NAMES.filter((n) => n === chosen || !spots[n].on) : [];
    areas.innerHTML = free
      .flatMap((n) => sidesOf(n).map((far) => areaPatch(n, far)))
      .filter((p) => stage.faces(p))
      .map((p) => `<polygon points="${points(p)}"/>`)
      .join('');
  }

  // sponsor.html?name=Acme opens with that name on the car.
  typed.value = (new URLSearchParams(location.search).get('name') ?? '').trim().slice(0, 40);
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
