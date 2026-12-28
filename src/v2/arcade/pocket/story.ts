import { play } from './audio';
import { CARS } from './cars';
import type { Game } from './game';
import type { Door } from './maps';
import { SMALL, type Who } from './people';
import { BACK, type Answers } from './world';

// Everything that happens and everything anyone says. Each scene reads from top to bottom.

/** The dream before you wake up, with your name and your rival's. */
export async function dream(g: Game) {
  const { talk, state } = g;
  g.guest = 'palm';
  await g.fadeIn();
  await talk.say('Welcome! This world is full of race cars.');
  await talk.say('Some people buy them. We build ours.');
  const pick = async (words: string, names: string[]) => names[await talk.ask(words, names, { x: 0, y: 0, w: 82 })];
  state.you = await pick('Remind me, what was your name?', ['ROOKIE', 'SPARKY', 'WRENCH', 'LUGNUT']);
  await talk.say(`Right! ${state.you}!`);
  g.guest = 'blake';
  state.rival = await pick('This one joined two hours before you. The name was...', ['BLAKE', 'TURBO', 'REX', 'MAX']);
  g.guest = 'palm';
  await talk.say(`That's it. ${state.rival}. Acts like a team captain. Isn't one.`);
  await talk.say(`Now listen, ${state.you}. Cars are first come, first served.`);
  await talk.say('So whatever you do, be at the shop at 8.');
  await talk.say('...');
  await talk.say(`${state.you}? Are you asleep?`);
  g.guest = null;
  await g.fadeOut();
  play.alarm();
  await g.wait(1.2);
  g.start();
  await g.fadeIn();
  g.world.show(g.world.you, 'shock', 1.6);
  await g.wait(0.6);
  await talk.say('It is 11:47.');
  await talk.say('Oh no.');
  g.keep();
}

export function answers(g: Game): Answers {
  const { talk, state } = g;
  /** The names go in here, so no scene has to. */
  const say = (words: string) => talk.say(words.replace(/\{you\}/g, state.you).replace(/\{rival\}/g, state.rival));

  /** You walk in, four hours late. */
  async function late() {
    const { world } = g;
    const palm = world.find('palm')!;
    const blake = world.find('blake')!;
    await world.walk(world.you, ['up', 'up', 'up']);
    blake.dir = 'down';
    world.show(blake, 'huh');
    await g.wait(0.9);
    await say('{rival}: Well, well. {you}. Cars were at 8.');
    await say("{rival}: It's noon.");
    blake.tail!.dir = 'right';
    play.mk8();
    await say('{rival}: I got Mk 8. Look at the size of that wing!');
    await say('{rival}: NOVA got Mk 7. NOVA slept here.');
    await say('{rival}: You snooze, you lose!');
    palm.dir = 'left';
    await g.wait(0.4);
    palm.dir = 'down';
    world.show(palm, 'dots', 1.4);
    await g.wait(1.5);
    await say("PALM: Okay. Don't panic. There is... one left.");
    await say('PALM: Hold on, let me get the lights.');
    await g.wait(0.3);
    for (const dark of g.still ? [0] : [-2, -1, 0]) { play.lights(); g.light = dark; await g.wait(0.45); }
    palm.dir = 'up';
    await say('PALM: In the corner. Under the sheet. Go on, lift it.');
    state.told = true;
    g.keep();
  }

  /** The sheet comes off. */
  async function reveal() {
    const { world } = g;
    await say('Something under the sheet is humming.');
    if (!(await talk.yes('Lift the sheet?'))) return say('It hums a little louder.');
    play.zap();
    await g.zap();
    await say('BZZT! It zapped you!');
    state.lifted = true;
    g.picture = CARS.mk11.front;
    play.mk11();
    await say("PALM: That's Mk 11. It's electric. It's had a strange morning.");
    await say("PALM: Everyone says it'll never make it through Tech Inspection.");
    await say("PALM: I think they're wrong. Want it?");
    // It was never really a choice.
    while (!(await talk.yes('Take Mk 11?'))) await say('PALM: {you}. It is the only one left.');
    g.picture = null;
    state.car = true;
    const { you } = world;
    world.follow(you, SMALL.mk11, you.x, you.y - 1, 'down');
    play.gift();
    await say('You got Mk 11!');
    world.show(you.tail!, 'dots', 1.4);
    await g.wait(1.2);
    await say("It doesn't look sure about you.");
    const blake = world.find('blake')!;
    blake.dir = 'up';
    world.show(blake, 'shock');
    await g.wait(0.8);
    await say('{rival}: Ha! You got the one with the PLUG?');
    you.dir = 'down';
    await say("{rival}: Let's race. Right here. Right now.");
    await say('PALM: Please not in the shop.');
    await say("PALM: Fine. {you}, pick DRIVE. Mk 11 is a POWER car, and POWER beats AERO.");
    const won = await g.battle({ mine: 'mk11', theirs: 'mk8', level: state.level, rival: state.rival, ties: 0, wary: true });
    state.race = won ? 'won' : 'lost';
    if (won) { state.level++; play.gift(); await say(`Mk 11 reached level ${state.level}!`); }
    await say(won ? "{rival}: That doesn't count. My tires were cold." : '{rival}: Told you. Should have set an alarm.');
    await say(won ? '{rival}: And it cheated. With electricity.' : "{rival}: See you on Route 1. Bring a longer cord.");
    // The way out: to the door, with Mk 8 behind.
    await world.walk(blake, ['down', 'down', 'down', 'down', 'right', 'down']);
    play.door();
    world.remove(blake);
    await g.wait(0.4);
    const palm = world.find('palm')!;
    palm.dir = 'down';
    await say(won ? 'PALM: You two make a good team.' : 'PALM: You lost, but it waited for you. It never does that.');
    state.trust = 1;
    world.show(you.tail!, 'heart', 1.6);
    await g.wait(1.2);
    state.ties = 5;
    play.gift();
    await say("PALM: Here. Five zip ties. That's most of engineering.");
    await say('PALM: Now go show it the town. It has never been outside.');
    g.keep();
  }

  const people: Record<Who, () => Promise<void>> = {
    you: async () => undefined,
    palm: () => say(!state.told ? 'PALM: ...' : !state.car ? "PALM: It's in the corner. Under the sheet." : "PALM: I've had six coffees. Mk 11 will be fine. Will you?"),
    blake: () => say("{rival}: Go on, look under the sheet. I'll wait. I love this part."),
    guard: () => say(state.car ? 'Oh! You have a car now! And it is... small. Go on, Route 1 is right there.' : "Nobody goes to Route 1 on foot. Shouldn't you be at the shop? They started at 8."),
    seeker: () => say(state.car ? 'Your car is staring at me. Does it know where my 10 mm socket is?' : 'Have you seen a 10 mm socket? I had nine of them this morning.'),
    keen: () => say(state.car ? "Is that Mk 11? It's so cute! Can I touch it? OW!" : "I joined today! Any major can join. They didn't even interview me!"),
    roommate: () => say(state.car ? "Don't let it near the pond. It's coolant. It thinks it's juice." : "You're up! I knocked at 7. And 7:30. And 8. You said 'five more laps'."),
  };

  /** What Mk 11 does when you talk to it. It depends on where you are, and changes every time. */
  let last = -1;
  async function car() {
    const { world } = g;
    const me = world.you.tail!;
    const near = (ch: string) => world.map.rows.some((row, y) => Math.abs(y - me.y) < 3 && [...row].some((c, x) => c === ch && Math.abs(x - me.x) < 3));
    type Line = [Parameters<typeof world.show>[1], string];
    const lines: Line[] = [
      ['dots', 'Mk 11 hums quietly.'],
      ['huh', 'Mk 11 rolls over your foot. Was that on purpose?'],
      ['heart', 'Mk 11 bumps your leg. It seems to be a hug.'],
      ['shock', 'BZZT! Mk 11 thinks that was funny.'],
      ['dots', 'Mk 11 is counting your zip ties.'],
    ];
    if (world.id === 'room') lines.push(['heart', 'Mk 11 found the outlet by your bed. It lives here now.'], ['huh', 'Mk 11 looks at the clock. Then at you.']);
    if (world.id === 'shop') lines.push(['dots', 'Mk 11 looks at the empty stands. It is glad it waited.'], ['shock', 'Mk 11 hides from the drill.']);
    if (near('c')) lines.push(['shock', 'Mk 11 wants to go around the cone. Again. And again.'], ['huh', 'Mk 11 is whispering to the cone.']);
    if (near('~')) lines.push(['huh', 'Mk 11 looks at the coolant. Mk 11 looks thirsty.']);
    // What's special about this spot comes up first.
    let i = lines.length > 5 && last < 5 ? 5 + Math.floor(Math.random() * (lines.length - 5)) : Math.floor(Math.random() * lines.length);
    if (i === last) i = (i + 1) % lines.length;
    last = i;
    const [mood, words] = lines[i];
    world.show(me, mood, 2);
    if (mood === 'shock') play.zap(); else play.mk11();
    await g.wait(g.still ? 0 : 0.5);
    await say(words);
  }

  return {
    person: (who) => people[who](),
    car,
    square(x, y) {
      const { world } = g;
      if (world.id === 'shop' && !state.car && y === 3 && x >= 8 && x <= 10) return reveal();
      const spot = world.map.signs.find((s) => s.x === x && s.y === y && (s.when?.(state) ?? true));
      if (spot) return say(spot.words);
      return world.map.rows[y]?.[x] === '~' ? say('Coolant. It glows a little. That might be fine.') : null;
    },
    async door(d: Door) {
      const { world } = g;
      if (world.id === 'shop' && !state.car) {
        await say("PALM: Hey! You're forgetting something. It has wheels.");
        return world.walk(world.you, ['up']);
      }
      play.door();
      await g.fadeOut();
      world.enter(d.to, d.at);
      if (d.to === 'shop') {
        const blake = world.find('blake');
        if (blake) world.follow(blake, SMALL.mk8, 3, 6, 'right');
        if (!state.told) g.light = -1;
      }
      await g.fadeIn();
      // Saved only afterwards, so reloading in the middle plays the scene again.
      if (d.to === 'shop' && !state.told) await late();
      else g.keep();
    },
    async edge() {
      const { world } = g;
      if (!state.car) { const guard = world.find('guard'); if (guard) guard.dir = 'right'; await people.guard(); return world.walk(world.you, ['left']); }
      await g.fadeOut();
      g.ending = true;
      await g.fadeIn();
      await talk.say('Route 1 is still being paved. Come back soon!');
      await g.fadeOut();
      g.ending = false;
      world.you.dir = BACK[world.you.dir];
      await g.fadeIn();
    },
  };
}
