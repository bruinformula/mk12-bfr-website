import { button } from './admin-page';
import { reducedMotion } from './contract';

/** How often to ask how the update is going, and when to stop, in milliseconds. */
const ASK_EVERY = 5000;
const GIVE_UP = 5 * 60_000;
/** How long good news stays up. */
const STAY = 10_000;

/** The ring is "90-ring-with-bg" from github.com/n3r4zzurr0/svg-spinners. MIT License, Copyright (c) Utkarsh Verma. */
const SPINNER = '<svg class="toast__mark toast__spin" viewBox="0 0 24 24" aria-hidden="true"><path d="M12,1A11,11,0,1,0,23,12,11,11,0,0,0,12,1Zm0,19a8,8,0,1,1,8-8A8,8,0,0,1,12,20Z" opacity=".25"/><path d="M10.14,1.16a11,11,0,0,0-9,8.92A1.59,1.59,0,0,0,2.46,12,1.52,1.52,0,0,0,4.11,10.7a8,8,0,0,1,6.66-6.61A1.42,1.42,0,0,0,12,2.69h0A1.57,1.57,0,0,0,10.14,1.16Z"/></svg>';
const CHECK = '<svg class="toast__mark" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="12"/><path d="m6.5 12.5 3.7 3.7 7.3-8"/></svg>';

/** Chevron down, chevron up and X from lucide.dev. ISC License, Copyright (c) Lucide Icons and Contributors. */
const ICONS = { Minimize: 'm6 9 6 6 6-6', Expand: 'm18 15-6-6-6 6', Close: 'M18 6 6 18M6 6l12 12' };

/** The one notification on the screen. It sits outside the editor, so it stays when you go to another page. */
const box = document.createElement('div');
box.className = 'toast';
box.hidden = true;
box.innerHTML = '<div class="toast__words" role="status"></div>';
const words = box.firstElementChild!;
/** Minimizes while something is going on, because there's more to come. After that, it closes. */
const key = button('', () => {
    if (!busy) return hide();
    small = !small;
    fit();
}, 'key toast__key');
box.append(key);

let busy = false;
/** Whether it was minimized. The next publish starts out the same way. */
let small = false;

function fit() {
    box.classList.toggle('is-small', busy && small);
    const does = !busy ? 'Close' : small ? 'Expand' : 'Minimize';
    key.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${ICONS[does]}"/></svg>`;
    key.title = does;
    key.setAttribute('aria-label', does);
}

/** Stops whatever the last notification was still doing. */
let stop = new AbortController();

function hide() {
    box.hidden = true;
}

function show(title: string, detail: string, { mark = '', link = '', linkWords = 'View page', note = '' } = {}) {
    stop.abort();
    stop = new AbortController();
    if (!box.isConnected) document.body.append(box);
    const wasHidden = box.hidden;
    box.hidden = false;
    busy = mark === SPINNER;
    fit();
    box.classList.toggle('has-mark', !!mark);
    box.classList.toggle('is-still', reducedMotion());
    words.innerHTML = `${mark}<p></p><p class="label"></p>${note ? '<p class="label"></p>' : ''}`;
    const [first, second, third] = words.querySelectorAll('p');
    first.textContent = title;
    second.textContent = detail;
    if (third) third.textContent = note;
    if (link) {
        const a = document.createElement('a');
        a.className = 'toast__link';
        a.href = link;
        a.target = '_blank';
        a.rel = 'noopener';
        a.textContent = linkWords;
        second.append(' ', a);
    }
    if (wasHidden && !reducedMotion()) {
        box.animate([{ transform: 'translateY(1rem)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 200, easing: 'ease-out' });
    }
    return stop.signal;
}

/** Hides it after a while, but not while it's being pointed at, used, or in a tab nobody is looking at. */
function hideLater(signal: AbortSignal) {
    let left = STAY;
    const timer = setInterval(() => {
        if (document.hidden || box.matches(':hover, :focus-within')) return;
        left -= 500;
        if (left <= 0) {
            hide();
            clearInterval(timer);
        }
    }, 500);
    signal.addEventListener('abort', () => clearInterval(timer));
}

/** The version of each page on the site, which the build writes down. Undefined if it can't be read, as in `npm run dev`. */
async function liveVersions(): Promise<Record<string, number> | undefined> {
    try {
        const response = await fetch('/published.json', { cache: 'no-store' });
        return response.ok ? await response.json() : undefined;
    } catch {
        return undefined;
    }
}

interface Run { id: number; created_at: string; status: string; conclusion: string | null; html_url: string }
interface Step { name: string; status: string }

/**
 * Asks GitHub. Anyone may, because the repo is public, but only 60 times an hour for each network, and a publish
 * takes about a dozen. Throws once that runs out.
 */
async function github<T>(path: string): Promise<T> {
    const response = await fetch(`https://api.github.com/repos/bruinformula/mk12-bfr-website/actions/${path}`, { cache: 'no-store' });
    if (!response.ok) throw new Error(`GitHub said ${response.status}`);
    return response.json();
}

/** The Deploy run that a publish at `since` started. A cancelled one was replaced by a newer one. */
async function findRun(since: number) {
    const { workflow_runs: runs } = await github<{ workflow_runs: Run[] }>('workflows/deploy.yml/runs?per_page=5');
    // This computer's clock can be a little off.
    return runs.find((run) => Date.parse(run.created_at) > since - 20_000 && run.conclusion !== 'cancelled');
}

/** What a run is doing now, in our words, and how it ended if it did. */
async function stateOf(run: Run) {
    const { jobs: [job] } = await github<{ jobs: { status: string; conclusion: string | null; steps: Step[] }[] }>(`runs/${run.id}/jobs`);
    // GitHub's own tidying up afterwards doesn't count.
    const steps = job?.steps.filter(({ name }) => !/^(Post |Complete job)/.test(name)) ?? [];
    const current = steps.find(({ status }) => status !== 'completed')?.name ?? '';
    const words = !steps.length ? 'Waiting to start'
        : /wrangler deploy/.test(current) ? 'Putting it live'
        : /build/.test(current) ? 'Building the site'
        : current ? 'Getting ready' : 'Almost there';
    return { words, conclusion: job?.conclusion ?? null };
}

/** From the press of the button until the database answers. Only then is it safe to leave. */
export function publishing(name: string) {
    show(`${name}: publishing`, 'Stay on this page for a moment.', { mark: SPINNER });
}

/** For news that isn't about your own publish. Says no while that's still being followed. */
export function notify(title: string, detail: string) {
    if (busy && !box.hidden) return false;
    show(title, detail);
    return true;
}

export function nothingToPublish(why: string) {
    hideLater(show('Nothing left to publish', why, { mark: CHECK }));
}

export function notPublished(why: string) {
    show('Not published', why);
}

/**
 * Says a page was published, then follows GitHub's deploy until the live site has the change.
 * If GitHub won't say, it only waits for the site.
 */
export async function wasPublished(name: string, page: string, version: number, link: string) {
    const SAFE = 'Saved. You can close this tab.';
    const signal = show(`${name}: going live`, 'Waiting to start', { mark: SPINNER, note: SAFE });
    const doing = words.querySelector('.label')!;
    const started = Date.now();
    const pause = () => new Promise((done) => { setTimeout(done, ASK_EVERY); });

    const isLive = (here: boolean) => {
        hideLater(show(`${name}: live`, 'Visitors can see your changes now.', { mark: CHECK, link: here ? link : '' }));
    };

    let run: Run | undefined;
    let asking = true;
    while (Date.now() - started < GIVE_UP) {
        await pause();
        if (signal.aborted) return;
        let finished = false;
        if (asking) {
            try {
                run ??= await findRun(started);
                if (run) {
                    const { words: now, conclusion } = await stateOf(run);
                    if (signal.aborted) return;
                    if (conclusion === 'cancelled') run = undefined;
                    else if (conclusion && conclusion !== 'success') {
                        show(`${name}: published, but not live`, 'Your changes are saved, but updating the site failed. Send this link to whoever looks after the website.', { link: run.html_url, linkWords: 'View on GitHub' });
                        return;
                    }
                    finished = conclusion === 'success';
                    // No more to ask GitHub. What's left is seeing it on the site.
                    if (finished) asking = false;
                    if (doing.textContent !== now) doing.textContent = now;
                }
            } catch {
                asking = false;
                doing.textContent = 'This usually takes about a minute';
            }
        }
        const live = await liveVersions();
        if (signal.aborted) return;
        if (live ? (live[page] ?? 0) >= version : finished) return isLive(!!live);
        if (!live && !asking) {
            hideLater(show(`${name}: published`, 'The live site updates in a minute or two.', { mark: CHECK }));
            return;
        }
    }
    show(`${name}: published, but not live yet`, 'Your changes are saved, but the site hasn’t updated. Ask whoever looks after the website to run the Deploy workflow on GitHub.');
}
