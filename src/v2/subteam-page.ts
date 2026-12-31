import type { Page, Photo } from './data-subteams';
import { TEAMS, esc, pageOf, type Team } from './data-teams';

/**
 * Everything inside <main> on a subteam's page. The public page and the editor both use it, so they always look the same.
 * data-edit marks the words a lead can change. Its value says where they're saved: parts.0.name is the first part's name.
 * data-photo does the same for photos.
 */
export function subteamPage(team: Team, page: Page) {
  const next = TEAMS[(TEAMS.indexOf(team) + 1) % TEAMS.length];
  const kind = team.committee ? 'committee' : 'subteam';

  const photo = ({ src, alt, want }: Photo, at = '') => `<div class="photo"${at && ` data-photo="${at}"`}>${src ? `<img src="${esc(src)}" alt="${esc(alt ?? '')}" loading="lazy">` : `<span class="label">Photo to come: ${want[0].toLowerCase()}${want.slice(1)}</span>`}</div>`;
  const friends = (page.friends ?? []).flatMap(({ team: id, text }, i) => {
    const other = TEAMS.find((t) => t.id === id);
    return other ? [{ other, how: text, i }] : [];
  });

  return `
    <section class="top" aria-labelledby="name">
      ${photo(page.photo, 'photo')}
      <h1 class="huge" id="name">${team.name}</h1>
      <p data-edit="blurb">${esc(team.blurb)}</p>
    </section>
    ${page.parts.length ? `
    <section class="parts" aria-labelledby="parts-title">
      <div class="parts__car">
        <a href="car.html#${team.id}"><canvas id="car" aria-hidden="true"></canvas><span class="label plain">See it on the whole car</span></a>
      </div>
      <div class="parts__words">
        <h2 class="huge" id="parts-title">What we ${team.committee ? 'do' : 'make'}.</h2>
        <dl>${page.parts.map(([name, does], i) => `<div><dt data-edit="parts.${i}.name">${esc(name)}</dt><dd data-edit="parts.${i}.text">${esc(does)}</dd></div>`).join('')}</dl>
      </div>
    </section>` : ''}
    ${page.steps.length ? `
    <section class="steps on-paper" aria-labelledby="steps-title">
      <h2 class="huge" id="steps-title">How we work.</h2>
      <ol>${page.steps.map((s, i) => `<li>${photo(s.photo, `steps.${i}.photo`)}<h3 data-edit="steps.${i}.title">${esc(s.title)}</h3><p data-edit="steps.${i}.text">${esc(s.text)}</p></li>`).join('')}</ol>
    </section>` : ''}
    <section class="people" aria-labelledby="people-title">
      <h2 class="huge" id="people-title">Who runs it.</h2>
      <ul>${page.leads.map((l, i) => `<li>${photo(l.photo, `leads.${i}.photo`)}<p data-edit="leads.${i}.name">${esc(l.name)}</p><p class="label" data-edit="leads.${i}.role">${esc(l.role)}</p></li>`).join('')
        || `<li>${photo({ want: 'the lead' })}<p>Name to come</p><p class="label">Lead</p></li>`}</ul>
      <p class="people__how" data-edit="organized">${esc(team.organized || '') || `To come from the lead: how the ${kind} splits up its work.`}</p>
    </section>
    ${friends.length ? `
    <section class="friends on-paper" aria-labelledby="friends-title">
      <h2 class="huge" id="friends-title">Who we work with.</h2>
      <ul>${friends.map(({ other, how, i }) => `<li><a class="plain" href="${pageOf(other)}">${other.name}</a><p data-edit="friends.${i}.text">${esc(how)}</p></li>`).join('')}</ul>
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
}
