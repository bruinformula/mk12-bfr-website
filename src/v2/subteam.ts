import './base.css';
import './subteam.css';
import { BASE_POSE, reducedMotion, type CarPose, type Zone } from './contract';
import { PAGES, TOGETHER, type Photo } from './data-subteams';
import { PARTS, TEAMS, esc, pageOf } from './data-teams';
import { followEdges } from './edges';
import { mountFooter } from './sections/footer';
import { mountHeader } from './sections/header';
import { CarStage } from './stage';

// One template for every subteam: subteam.html?team=chassis. Photos lead, and the car is only a small "you are here".

const id = new URLSearchParams(location.search).get('team') ?? '';
const at = TEAMS.findIndex((t) => t.id === id);
if (at < 0) location.replace('subteams.html');
else show(at);

function show(at: number) {
  const team = TEAMS[at];
  const page = PAGES[team.id];
  const next = TEAMS[(at + 1) % TEAMS.length];
  const kind = team.committee ? 'committee' : 'subteam';
  document.title = `${team.name} | Bruin Formula Racing`;
  document.querySelector<HTMLMetaElement>('meta[name="description"]')!.content = team.blurb;
  mountHeader(document.querySelector('header')!, '/', 'subteams.html');

  const photo = ({ src, alt, want }: Photo) => `<div class="photo">${src ? `<img src="${src}" alt="${alt ?? ''}" loading="lazy">` : `<span class="label">Photo to come: ${want[0].toLowerCase()}${want.slice(1)}</span>`}</div>`;
  const leads = page.leads.length ? page.leads : [{ name: 'Name to come', role: 'Lead', photo: { want: 'the lead' } }];
  const friends = TOGETHER.flatMap(([a, b, how]) => {
    const other = a === team.id ? b : b === team.id ? a : null;
    return other ? [{ other: TEAMS.find((t) => t.id === other)!, how }] : [];
  });

  const main = document.querySelector('main')!;
  main.innerHTML = `
    <section class="top" aria-labelledby="name">
      ${photo(page.photo)}
      <h1 class="huge" id="name">${team.name}</h1>
      <p>${esc(team.blurb)}</p>
    </section>
    ${page.parts.length ? `
    <section class="parts" aria-labelledby="parts-title">
      <div class="parts__car">
        <a href="car.html#${team.id}"><canvas id="car" aria-hidden="true"></canvas><span class="label plain">See it on the whole car</span></a>
      </div>
      <div class="parts__words">
        <h2 class="huge" id="parts-title">What we ${team.committee ? 'do' : 'make'}.</h2>
        <dl>${page.parts.map(([name, does]) => `<div><dt>${name}</dt><dd>${does}</dd></div>`).join('')}</dl>
      </div>
    </section>` : ''}
    ${page.steps.length ? `
    <section class="steps on-paper" aria-labelledby="steps-title">
      <h2 class="huge" id="steps-title">How we work.</h2>
      <ol>${page.steps.map((s) => `<li>${photo(s.photo)}<h3>${s.title}</h3><p>${s.text}</p></li>`).join('')}</ol>
    </section>` : ''}
    <section class="people" aria-labelledby="people-title">
      <h2 class="huge" id="people-title">Who runs it.</h2>
      <ul>${leads.map((l) => `<li>${photo(l.photo)}<p>${l.name}</p><p class="label">${l.role}</p></li>`).join('')}</ul>
      <p class="people__how">${esc(team.organized || '') || `To come from the lead: how the ${kind} splits up its work.`}</p>
    </section>
    ${friends.length ? `
    <section class="friends on-paper" aria-labelledby="friends-title">
      <h2 class="huge" id="friends-title">Who we work with.</h2>
      <ul>${friends.map(({ other, how }) => `<li><a class="plain" href="${pageOf(other)}">${other.name}</a><p>${how}</p></li>`).join('')}</ul>
    </section>` : ''}
    <section class="end" aria-labelledby="end-title">
      <h2 class="huge" id="end-title">Come try it.</h2>
      <div>
        <p>You don’t need experience, and you can try as many subteams as you like.</p>
        <a class="go" href="join.html">Join the team</a>
        <p><a class="plain" href="${pageOf(next)}">Next: ${next.name}</a></p>
        <p><a class="plain" href="subteams.html">All subteams</a></p>
      </div>
    </section>
    <footer class="footer"></footer>`;
  mountFooter(main.querySelector<HTMLElement>('footer')!, '/');
  followEdges();

  const canvas = main.querySelector<HTMLCanvasElement>('#car');
  if (canvas) mountCar(canvas, at);
}

/** The subteam's parts, lit. Scrolling turns the car a little, so it reads as a solid thing and not a picture. */
function mountCar(canvas: HTMLCanvasElement, at: number) {
  const team = TEAMS[at];
  const stage = new CarStage(canvas);
  if (!stage.available) {
    canvas.remove();
    return;
  }
  const zones = Object.keys(PARTS) as Zone[];
  const focus = Object.fromEntries(zones.map((z) => [z, !team.zones || team.zones.includes(z) ? 1 : 0]));
  const build: CarPose['build'] = team.under ? { solid: Array(6).fill(1), cover: 0.3, away: 0 } : undefined;
  const still = reducedMotion();
  const wired = !!(team.power || team.signal);
  let queued = false;
  const request = () => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(frame);
  };
  function frame(now: number) {
    queued = false;
    const { top, bottom, height } = canvas.getBoundingClientRect();
    if (bottom < 0 || top > innerHeight) return;
    const p = still ? 0.5 : (innerHeight - top) / (innerHeight + height);
    const pose: CarPose = { ...BASE_POSE, fill: 1, ...team.view, focus, build };
    // The whole car stays in view here: this says where you are. The Car page is for looking closer.
    Object.assign(pose, { az: pose.az + (p - 0.5) * 50, width: Math.max(3.4, pose.width) * 1.02 * Math.max(1, stage.viewport.aspect / 1.5), target: [0.08, 0.45, 0] });
    if (wired) pose.pulse = { time: still ? 0.4 : now / 1000, power: team.power ? 1 : 0, signal: team.signal ? 1 : 0 };
    stage.render(pose);
    if (wired && !still) request();
  }
  window.addEventListener('scroll', request, { passive: true });
  new ResizeObserver(() => { stage.resize(); request(); }).observe(canvas);
  request();
}
