import { BASE_POSE, clamp01, lerp, range, smooth, type CarPose } from '../contract';
import { SPONSORS } from '../data-sponsors';
import { esc } from '../esc';
import type { CarStage } from '../stage';

const EMAIL = 'bfr@bruinracing.org';
const NOTE = 'For illustration only. Actual placement depends on availability and sponsorship level.';
const SHAPE = 16 / 9;
/** Same lens as stage.ts: 20 degrees, top to bottom. */
const LENS = 2 * Math.tan((10 * Math.PI) / 180);
/** Where the car is when it first shows, in metres before it's level with the camera. */
const FAR = 75;

export interface Placed {
  company: string;
  /** "nose and sidepods" */
  where: string;
  hasLogo: boolean;
  /** Only the nose carries a logo, so the picture has to be taken from the front. */
  noseOnly: boolean;
}

/**
 * The flyby, from a photographer standing still beside the track and turning to follow the car. 0 = far away,
 * 1 = level with the camera, where it stops. `aspect` is the picture's width over its height, and `wide` shows that many
 * times more than the photo itself, for screens the photo doesn't fill.
 */
export function flybyPose(p: number, aspect: number, noseOnly: boolean, wide = 1): CarPose {
  const last: Partial<CarPose> = noseOnly ? { az: 30, el: 15, width: 3.8, target: [0.1, 0.48, 0] } : { az: 80, el: 4, width: 3.5, target: [0.1, 0.5, 0] };
  const end = { ...BASE_POSE, ...last };
  const [az, el] = [(end.az * Math.PI) / 180, (end.el * Math.PI) / 180];
  const reach = (end.width * wide) / aspect / LENS;
  // It slows as it arrives. At a steady speed one turn of the wheel would carry it half a screen, then stop it dead.
  // A tall screen needs the camera further back, so the car has to start further off to look as small.
  const togo = Math.min(130, FAR * Math.max(1, reach / 6)) * (1 - p) ** 2;
  const x = reach * Math.cos(az) * Math.cos(el) + togo;
  const y = reach * Math.sin(el);
  const z = reach * Math.sin(az) * Math.cos(el);
  const away = Math.hypot(x, y, z);
  return {
    ...end,
    az: (Math.atan2(z, x) * 180) / Math.PI,
    el: (Math.asin(y / away) * 180) / Math.PI,
    // The lens never zooms, so the car grows only because it's getting closer.
    width: away * LENS * aspect,
    fill: 1,
    opacity: smooth(range(p, 0, 0.12)),
    pass: togo,
  };
}

/** Fixes the canvas to a place on the page, in pixels from its top, so it scrolls with it. `null`: stays on the screen. */
export function pinTo(canvas: HTMLCanvasElement, top: number | null) {
  canvas.style.position = top === null ? '' : 'absolute';
  canvas.style.top = top === null ? '' : `${top}px`;
}

export function mountPhoto(el: HTMLElement, stage: CarStage, canvas: HTMLCanvasElement, placed: () => Placed) {
  el.innerHTML = `
    <div class="photo__slot"></div>
    <div class="print" aria-hidden="true"><p><span>Bruin Formula Racing</span><span>For illustration only</span></p></div>
    <div class="photo__text">
      <div>
        <h2 class="huge" id="photo-title"></h2>
        <div class="photo__actions">
          <a class="photo__main go" href="mailto:${EMAIL}">Email us about sponsoring</a>
          <button type="button" class="key" data-do="save">Save picture</button>
          <button type="button" class="key" data-do="share" hidden>Share picture</button>
        </div>
        <p class="label photo__status" role="status"></p>
      </div>
      <div class="photo__next">
        <p>Or write to us at <a href="mailto:${EMAIL}">${EMAIL}</a>.<span data-do> Save the picture first, so you can attach it.</span></p>
        <p class="label"><strong>Draft.</strong> Still to come from the team: a person to write to, how soon they reply, and the last date a logo can go on Mk. XII.</p>
      </div>
    </div>`;
  const $ = <T extends Element>(q: string) => el.querySelector<T>(q)!;
  const slot = $<HTMLElement>('.photo__slot');
  const print = $<HTMLElement>('.print');
  const text = $<HTMLElement>('.photo__text');
  const title = $<HTMLElement>('h2');
  const main = $<HTMLAnchorElement>('.photo__main');
  const status = $<HTMLElement>('.photo__status');
  const share = $<HTMLButtonElement>('[data-do=share]');

  /** Call when the logo or its places change. */
  function describe() {
    const { company, where, ...rest } = placed();
    // Without 3D there is no picture to praise or attach.
    const hasLogo = rest.hasLogo && stage.available;
    title.textContent = hasLogo ? 'Looks good on you.' : 'There’s room for you.';
    status.textContent = '';
    const subject = `Sponsoring Bruin Formula Racing${company ? `: ${company}` : ''}`;
    const body = [
      'Hi Bruin Formula Racing,',
      `We’d like to talk about sponsoring Mk. XII.${hasLogo && where ? ` We tried our logo on the ${where}.` : ''}`,
      `Company: ${company}`,
      hasLogo ? '(Attach the picture you saved from our site here.)' : '',
    ].filter(Boolean).join('\n\n');
    main.href = `mailto:${EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  }

  /* ---------- The frozen frame becomes a print ---------- */
  /** The part of the screen that ends up in the photo. */
  function crop() {
    const { w, h } = stage.viewport;
    const pw = Math.min(w, h * SHAPE);
    const ph = pw / SHAPE;
    return { x: (w - pw) / 2, y: (h - ph) / 2, w: pw, h: ph };
  }

  /**
   * `k`: 0 = filling the screen, 1 = in its place on the page. From there it belongs to the page and the browser scrolls
   * it. Moving it from here instead would leave it a frame behind the words, which looks like shaking.
   */
  function settle(k: number) {
    // Browsers round scroll positions, so the last pixel may never come.
    const landed = k > 1 - 1.5 / stage.viewport.h;
    if (landed) k = 1;
    pinTo(canvas, landed ? el.getBoundingClientRect().top + window.scrollY : null);
    print.style.position = landed ? 'absolute' : '';
    const { w, h } = stage.viewport;
    const from = crop();
    const cut = smooth(range(k, 0, 0.35));
    const move = smooth(k);
    const home = el.getBoundingClientRect();
    const at = slot.getBoundingClientRect();
    const to = { x: at.left, y: at.top - home.top, w: at.width };
    const width = lerp(from.w, to.w, move);
    const scale = width / from.w;
    const x = lerp(from.x, to.x, move) - from.x * scale;
    const y = lerp(from.y, to.y, move) - from.y * scale;
    const [ix, iy] = [from.x * cut, from.y * cut];
    canvas.style.transform = `translate(${x}px, ${y}px) scale(${scale})`;
    canvas.style.clipPath = `inset(${iy}px ${ix}px)`;
    print.style.display = k > 0 ? '' : 'none';
    print.style.setProperty('--edge-in', String(cut));
    print.style.transform = `translate(${x + ix * scale}px, ${y + iy * scale}px)`;
    print.style.width = `${(w - ix * 2) * scale}px`;
    print.style.height = `${(h - iy * 2) * scale}px`;
    // Any earlier and the words, which move with the page, would run up into the shrinking picture.
    text.classList.toggle('is-in', k > 0.95);
  }

  function release() {
    print.style.position = '';
    canvas.style.transform = canvas.style.clipPath = '';
    print.style.display = 'none';
  }

  /** The pose the photo is taken from, framed for this screen so its crop matches the saved picture. */
  function pose(p: number): CarPose {
    return flybyPose(p, stage.viewport.aspect, placed().noseOnly, stage.viewport.w / crop().w);
  }

  /* ---------- Saving it ---------- */
  function develop(): Promise<Blob> {
    const [w, h] = [2400, 1350];
    const shot = stage.snapshot(flybyPose(1, SHAPE, placed().noseOnly), w, h);
    const [side, foot] = [36, 132];
    const sheet = document.createElement('canvas');
    sheet.width = w + side * 2;
    sheet.height = h + side + foot;
    const ctx = sheet.getContext('2d')!;
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, sheet.width, sheet.height);
    if (shot) ctx.drawImage(shot, side, side);
    ctx.fillStyle = '#000';
    ctx.textBaseline = 'middle';
    const line = side + h + foot / 2;
    ctx.font = '700 44px "Mona Sans", Helvetica, Arial, sans-serif';
    ctx.fillText('Bruin Formula Racing', side, line);
    ctx.font = '500 32px "Mona Sans", Helvetica, Arial, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(NOTE, sheet.width - side, line);
    return new Promise((done, fail) => sheet.toBlob((b) => (b ? done(b) : fail(new Error('No picture'))), 'image/png'));
  }
  const fileName = () => `${(placed().company || 'your logo').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '') || 'logo'}-on-bruin-formula-racing.png`;

  try {
    share.hidden = !matchMedia('(hover: none)').matches || !navigator.canShare?.({ files: [new File([''], 'a.png', { type: 'image/png' })] });
  } catch {
    share.hidden = true;
  }
  el.addEventListener('click', async (e) => {
    const act = (e.target as HTMLElement).dataset.do;
    if (!act) return;
    try {
      const blob = await develop();
      if (act === 'share') {
        await navigator.share({ files: [new File([blob], fileName(), { type: 'image/png' })] });
        return;
      }
      const link = document.createElement('a');
      link.href = URL.createObjectURL(blob);
      link.download = fileName();
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 10000);
      status.textContent = 'Saved. Check your downloads.';
    } catch (error) {
      // Closing the share menu is not a problem worth reporting.
      if ((error as Error).name !== 'AbortError') status.textContent = 'We couldn’t make the picture. Try again, or take a screenshot.';
    }
  });

  release();
  return { describe, settle, release, pose: (p: number) => pose(clamp01(p)) };
}

/** Current sponsors, in their own colors, so on white. */
export function mountBackers(el: HTMLElement) {
  el.innerHTML = `
    <h2>You’d be in good company.</h2>
    <a href="sponsors.html" aria-label="See all our sponsors">
      ${[...SPONSORS.first, ...SPONSORS.second].map(({ name, logo }) => `<img src="${esc(logo.src)}" width="${logo.w}" height="${logo.h}" alt="${esc(name)}" loading="lazy" style="--shape: ${Math.sqrt(logo.w / logo.h).toFixed(3)}" />`).join('')}
    </a>
    <a class="backers__all plain" href="sponsors.html" tabindex="-1" aria-hidden="true">See all our sponsors</a>`;
}
