import './base.css';
import './subteam.css';
import { BASE_POSE, reducedMotion, type CarPose, type Zone } from './contract';
import { PAGES } from './data-subteams';
import { PARTS, TEAMS } from './data-teams';
import { followEdges } from './edges';
import { mountFooter } from './sections/footer';
import { mountHeader } from './sections/header';
import { CarStage } from './stage';
import { subteamPage } from './subteam-page';

// One template for every subteam: subteam.html?team=chassis. Photos lead, and the car is only a small "you are here".

const id = new URLSearchParams(location.search).get('team') ?? '';
const at = TEAMS.findIndex((t) => t.id === id);
if (at < 0) location.replace('subteams.html');
else show(at);

function show(at: number) {
  const team = TEAMS[at];
  document.title = `${team.name} | Bruin Formula Racing`;
  document.querySelector<HTMLMetaElement>('meta[name="description"]')!.content = team.blurb;
  mountHeader(document.querySelector('header')!, '/', 'subteams.html');

  const main = document.querySelector('main')!;
  main.innerHTML = subteamPage(team, PAGES[team.id]);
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
