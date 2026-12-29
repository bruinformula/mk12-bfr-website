import './base.css';
import './subteams.css';
import { TEAMS, esc, pageOf, type Team } from './data-teams';
import { slider } from './marker';
import { followEdges } from './edges';
import { mountFooter } from './sections/footer';
import { mountHeader } from './sections/header';

// The plain way in: every subteam as a row to read and click. The Car page shows the same subteams on the car.

mountHeader(document.querySelector('header')!, '/', 'subteams.html');

const subteams = TEAMS.filter((t) => !t.committee);
const committees = TEAMS.filter((t) => t.committee);
const row = (t: Team) => `<li><a href="${pageOf(t)}"><b>${t.name}</b><span>${esc(t.blurb)}</span><span class="label">${esc(t.makes)}</span></a></li>`;

const main = document.querySelector('main')!;
main.innerHTML = `
  <section class="teams on-paper" aria-labelledby="title">
    <h1 class="huge" id="title">Find your subteam.</h1>
    <p>${subteams.length} subteams design and build the car. ${committees.length} committees keep the team running. <a class="plain" href="car.html">See who makes what on the car</a></p>
    <div class="teams__lists">
      <i class="marker" aria-hidden="true"></i>
      <h2>Subteams</h2>
      <ul>${subteams.map(row).join('')}</ul>
      <h2>Committees</h2>
      <ul>${committees.map(row).join('')}</ul>
    </div>
  </section>
  <section class="end" aria-labelledby="end-title">
    <h2 class="huge" id="end-title">Not sure yet?</h2>
    <div>
      <p>You don’t need experience, and you can try as many subteams as you like.</p>
      <a class="go" href="join.html">How to join</a>
    </div>
  </section>
  <footer class="footer"></footer>`;
mountFooter(main.querySelector<HTMLElement>('footer')!, '/');
followEdges();

/* One block slides to the row you point at, tab to or press. */
const lists = main.querySelector<HTMLElement>('.teams__lists')!;
const slide = slider(lists, lists.querySelector<HTMLElement>('.marker')!);
const to = (e: Event) => slide((e.target as Element).closest<HTMLElement>('.teams__lists a'));
lists.addEventListener('pointerover', (e) => { if (e.pointerType === 'mouse') to(e); });
lists.addEventListener('pointerdown', to);
lists.addEventListener('focusin', (e) => { if ((e.target as Element).matches(':focus-visible')) to(e); });
['pointerleave', 'pointercancel', 'focusout'].forEach((type) => lists.addEventListener(type, () => slide(null)));
