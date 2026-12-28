import { reducedMotion } from '../../contract';
import type { Screen } from '../look';
import { beep, sound } from '../sound';
import { ICONS, Lcd } from './lcd';
import { ENDINGS, Life, TICKS, type Ending, type Event, type Need } from './life';
import { paint } from './scenes';
import { READY, Toy } from './toy';

// PIT PET, a tiny race car to look after, on a toy from the arcade's capsule machine.
// One life takes about three minutes: crate, baby, teenager, full car, competition day, then one of four endings.
//   life.ts    what it wants and becomes         scenes.ts  every picture on its screen
//   lcd.ts     the screen                        toy.ts     the plastic egg, in 3D

const WORDS: Record<Need, string> = { charge: 'a charge', tires: 'new tires', wash: 'a wash', sleep: 'a nap', fix: 'something fixed' };
/** What each ending says, and a hint for whoever hasn't found it. */
const ENDS: Record<Ending, { name: string; words: string; hint: string }> = {
  champion: { name: 'Champion', words: 'It won the whole thing. You raised it right.', hint: 'give it what it asks for, quickly' },
  menace: { name: 'Cone menace', words: 'It hit every cone. It is very proud.', hint: 'keep giving it the wrong things' },
  diva: { name: 'Diva', words: 'It won’t race on these tires. They are new.', hint: 'spoil a teenager with extra tires' },
  asleep: { name: 'Slept in', words: 'It left a note: “Don’t get up. You never do.”', hint: 'stop answering when it beeps' },
};
const HOW = '<span><b>Left button</b> picks</span><span><b>Middle</b> says OK</span><span><b>Right</b> goes back</span>';
const HUNT = '<b>Something rattles</b><span>Watch for the loose bolt.</span><span>Left button moves the arrow, middle checks.</span>';

/** The endings found so far are kept in the browser. */
function remembered(): Ending[] {
  try {
    const all: unknown = JSON.parse(localStorage.getItem('arcade-pet') ?? '[]');
    return ENDINGS.filter((e) => Array.isArray(all) && all.includes(e));
  } catch { return []; }
}
function remember(found: Ending[]) {
  try { localStorage.setItem('arcade-pet', JSON.stringify(found)); } catch { /* Storage is blocked. */ }
}

/** The one tiny speaker: high, thin and a little annoying. */
const pip = (freq: number, length = 0.06, wait = 0, to = freq) => beep(freq, length, wait, 'square', to, 0.16);
const SOUNDS: Record<Event | 'next' | 'ok' | 'back' | 'on', () => void> = {
  on: () => pip(2093, 0.25),
  next: () => pip(2093, 0.04),
  ok: () => { pip(2093, 0.05); pip(2794, 0.08, 0.06); },
  back: () => { pip(2093, 0.05); pip(1568, 0.08, 0.06); },
  knock: () => pip(520, 0.04, 0, 260),
  burst: () => [1568, 2093, 2637, 3136].forEach((f, i) => pip(f, 0.06, i * 0.06)),
  hello: () => [2093, 2637, 3136, 2637, 3136].forEach((f, i) => pip(f, 0.09, i * 0.11)),
  want: () => { for (let i = 0; i < 6; i++) pip(i % 2 ? 3136 : 2637, 0.07, i * 0.11); },
  happy: () => [2093, 2349, 2637, 3136].forEach((f, i) => pip(f, 0.08, i * 0.09)),
  treat: () => [2637, 3136, 3520, 3136, 3520].forEach((f, i) => pip(f, 0.06, i * 0.07)),
  ignore: () => pip(988, 0.3, 0, 740),
  hunt: () => { for (let i = 0; i < 5; i++) pip(i % 2 ? 440 : 392, 0.03, i * 0.05); },
  miss: () => pip(330, 0.12, 0, 262),
  grow: () => { for (let i = 0; i < 12; i++) pip(1047 * 2 ** (i / 12), 0.07, i * 0.18); [2093, 2637, 3136].forEach((f) => pip(f, 0.25, 2.25)); },
  comp: () => [1568, 1568, 1568, 2093, 1568, 2093, 2637].forEach((f, i) => pip(f, i === 6 ? 0.3 : 0.1, i * 0.15)),
  clatter: () => { pip(1760, 0.04, 0, 700); pip(1245, 0.05, 0.07, 500); },
  end: () => undefined,
  refuse: () => { pip(784, 0.12); pip(659, 0.2, 0.15); },
  sulk: () => [1319, 1175, 988, 784].forEach((f, i) => pip(f, 0.14, i * 0.16)),
  work: () => { for (let i = 0; i < 8; i++) pip(1319 + (i % 4) * 200, 0.05, i * 0.32); },
};

const TUNES: Record<Ending, () => void> = {
  champion: () => [2093, 2093, 2093, 2637, 2349, 2637, 3136, 4186].forEach((f, i) => pip(f, i === 7 ? 0.4 : 0.1, i * 0.13)),
  menace: () => [1568, 1480, 1568, 1480, 1568, 2093].forEach((f, i) => pip(f, 0.08, i * 0.1)),
  diva: () => { pip(1760, 0.15, 0, 2349); pip(2349, 0.3, 0.2, 1175); },
  asleep: () => [1568, 1319, 1047, 784].forEach((f, i) => pip(f, 0.25, i * 0.32)),
};

/** Puts the toy's buttons in `host`. The arcade keeps drawing: `scene` and `camera` are what to draw. */
export function mountPet(host: HTMLElement, screen: Screen, canvas: HTMLCanvasElement) {
  const still = reducedMotion();
  const lcd = new Lcd();
  const toy = new Toy(lcd, canvas);
  const root = document.createElement('div');
  root.className = 'pet';
  root.innerHTML = `
    ${['Next', 'OK', 'Back'].map((n, i) => `<button type="button" data-press="${i}" aria-label="${n}" hidden></button>`).join('')}
    <p class="pet__how" hidden>${HOW}</p>
    <p class="pet__said" aria-live="polite"></p>`;
  host.append(root);
  const presses = [...root.querySelectorAll<HTMLButtonElement>('button')];
  const [how, said] = ['.pet__how', '.pet__said'].map((s) => root.querySelector<HTMLElement>(s)!);
  const say = (words: string) => { said.textContent = words; };

  let clock = 0;
  let owed = 0;
  let popped = false;
  let on = false;
  let hunting = false;
  let found = remembered();
  let life = new Life(hear);
  function hear(e: Event) {
    SOUNDS[e]();
    if (e === 'hello') say('A tiny race car hatched.');
    else if (e === 'want') say(`It wants ${WORDS[life.want!]}.`);
    else if (e === 'happy') say('It is happy.');
    else if (e === 'treat') say('It loves new tires.');
    else if (e === 'refuse') say('It said no.');
    else if (e === 'ignore') say('It is ignoring you. Ask again.');
    else if (e === 'hunt') say('Something rattles. The left button moves the arrow, the middle one checks for a loose bolt.');
    else if (e === 'miss') say('Not there.');
    else if (e === 'sulk') say('It is upset.');
    else if (e === 'grow') { lcd.icon = null; say(life.stage === 'teen' ? 'It is a teenager now.' : 'It is a full race car now.'); }
    else if (e === 'comp') { lcd.icon = null; say('It is competition day.'); }
    else if (e === 'end') finale();
  }
  function finale() {
    const { ending } = life;
    TUNES[ending]();
    found = ENDINGS.filter((e) => e === ending || found.includes(e));
    remember(found);
    const next = ENDINGS.find((e) => !found.includes(e));
    const { name, words } = ENDS[ending];
    how.innerHTML = `<b>${name}</b><span>${words}</span><span>${next ? `${found.length} of ${ENDINGS.length} endings found. Next time, ${ENDS[next].hint}.` : 'You found every ending.'}</span><span>Press any button for a new crate.</span>`;
    say(how.innerText);
  }
  function again() {
    life = new Life(hear);
    how.innerHTML = HOW;
    say('A new crate.');
  }

  function press(i: number, back = false) {
    if (!on) return;
    toy.press(i);
    // A moment to see the ending first, in case of a press meant for something else.
    if (life.state === 'end' && life.n > TICKS) { SOUNDS.ok(); return again(); }
    if (!life.born || life.done) return SOUNDS.next();
    if (life.state === 'hunt') {
      if (i === 0) { SOUNDS.next(); life.look(back ? -1 : 1); }
      else if (i === 1) life.poke();
      else { SOUNDS.back(); life.giveUp(); }
      return;
    }
    if (i === 0) {
      const at = lcd.icon ? ICONS.indexOf(lcd.icon) : back ? 0 : -1;
      lcd.icon = ICONS[(at + (back ? ICONS.length - 1 : 1)) % ICONS.length];
      SOUNDS.next();
      say(lcd.icon[0].toUpperCase() + lcd.icon.slice(1));
    } else if (i === 2 || !lcd.icon) {
      lcd.icon = null;
      SOUNDS.back();
    } else if (!life.busy) {
      SOUNDS.ok();
      life.give(lcd.icon);
      paint(lcd, life, found);
    }
  }
  root.addEventListener('click', (e) => {
    const b = (e.target as Element).closest<HTMLElement>('[data-press]');
    if (!b) return;
    press(Number(b.dataset.press));
    if (e.detail) b.blur(); // Clicked, not pressed with a key. Keys go back to the toy.
  });

  return {
    scene: toy.scene,
    camera: toy.camera,
    resize() { screen.fit(toy.camera, 34, 1080); toy.resize(); },
    /** The pointer, as shares of the view. */
    lean(x: number, y: number) { toy.lean.x = x * 2 - 1; toy.lean.y = y * 2 - 1; },
    /** True if the toy used the key. */
    key(key: string) {
      const i = ({ ArrowRight: 0, ArrowDown: 0, ArrowLeft: 0, ArrowUp: 0, Enter: 1, ' ': 1, Backspace: 2, x: 2 } as Record<string, number>)[key];
      if (i === undefined) return false;
      press(i, key === 'ArrowLeft' || key === 'ArrowUp');
      return true;
    },
    update(dt: number) {
      clock += dt;
      if (!popped && clock > 1.05) { popped = true; sound.pop(); }
      const ready = still ? 0 : READY;
      if (!on && clock > ready) {
        on = true;
        SOUNDS.on();
        [...presses, how].forEach((b) => { b.hidden = false; });
        say('A blue toy with a small screen. Something is in the crate.');
      }
      // The whole screen goes dark for a moment when it switches on.
      lcd.all = on && clock < ready + 0.5;
      if (on && !lcd.all) {
        owed += dt * TICKS;
        while (owed >= 1) { owed--; life.tick(); }
        paint(lcd, life, found);
        if (hunting !== (life.state === 'hunt')) { hunting = !hunting; how.innerHTML = hunting ? HUNT : HOW; }
      }
      toy.update(dt, clock, still);
      screen.glow = 0.3;
      if (on) presses.forEach((b, i) => { const [x, y] = toy.button(i); b.style.left = `${x * 100}%`; b.style.top = `${y * 100}%`; });
    },
    stop() { toy.stop(); root.remove(); },
  };
}
