import { addressOf, askSponsor, SIZES, type Tier } from './admin-logo';
import { dragRows } from './admin-drag';
import { button, editing, same, tidy } from './admin-page';
import { combine } from './admin-merge';
import { nothingToPublish, notify, notPublished, publishing, wasPublished } from './admin-toast';
import { askWhich, publisherOf, watchForOthers } from './admin-together';
import { Steps, cursorAfter, label, listenForUndo, whereChanged, type Way } from './admin-undo';
import { BUCKET, withLogos, type Sponsor, type SponsorList } from './data-sponsors';
import { lineup } from './sponsor-lineup';
import { supabase } from './supabase';

const TIERS = Object.keys(SIZES) as Tier[];
/** The same limits as the database, in 0009_sponsors.sql. */
const MOST_DONORS = 100;
const LONGEST_DONOR = 80;
/** The handle has no words, so this finds it among a row's buttons. */
const GRIP = '';

/** The sponsor list as rows to change, with the real page as a preview. `me` is the email of whoever is signed in. `leave` goes back to the list of pages. */
export function sponsorsEditor(me: string, leave: () => void) {
    const desk = document.createElement('section');
    desk.className = 'desk';
    desk.innerHTML = `
        <div class="desk__bar">
            <p class="desk__title">Editing: Sponsors</p>
            <div class="desk__views" role="group" aria-label="View"></div>
            <p class="label">Changes go live a minute or two after you publish.</p>
            <a class="plain label" href="sponsors.html" target="_blank">View public page</a>
        </div>
        <div class="desk__page"><div class="editor backing"></div><iframe title="Preview of the Sponsors page" hidden></iframe></div>
        <div class="desk__bar"><p role="status"></p></div>`;
    const holder = desk.querySelector('.desk__page')!;
    const rows = desk.querySelector<HTMLElement>('.backing')!;
    const frame = desk.querySelector('iframe')!;
    const status = desk.querySelector('[role=status]')!;
    const back = button('All pages', () => {
        if (!editing.unsaved || confirm('Leave without publishing your changes?')) leave();
    });
    const views = [button('Edit', () => look(false)), button('Preview', () => look(true))];
    const undo = button('Undo', () => step('undo', true));
    const redo = button('Redo', () => step('redo', true));
    const discard = button('Discard all', discardAll);
    const publish = button('Publish', publishList, 'go');
    desk.firstElementChild!.prepend(back);
    desk.querySelector('.desk__views')!.append(...views);
    desk.lastElementChild!.append(undo, redo, discard, publish);

    /** What's on the screen, and what's published. Empty until it has loaded. */
    let content: SponsorList | undefined;
    let published: SponsorList | undefined;
    /** The donors as typed, with the empty lines the list leaves out. */
    let typed = '';
    const steps = new Steps<{ content: SponsorList; typed: string }>();
    let version = 0;
    let working = false;
    let preview = false;

    const say = (text: string) => { status.textContent = text; };

    function refresh() {
        const changed = !!content && !same(content, published);
        // Something can still finish after you've left. That's not this page's business anymore.
        if (desk.isConnected) editing.unsaved = changed;
        discard.disabled = publish.disabled = working || !changed;
        label(undo, 'Undo', steps.undoes, working);
        label(redo, 'Redo', steps.redoes, working);
        back.disabled = working;
        views.forEach((b, i) => {
            b.disabled = !content;
            b.setAttribute('aria-pressed', String(preview === (i === 1)));
        });
    }

    async function load() {
        refresh();
        say('Loading');
        const { data, error } = await supabase
            .from('pages').select('content, version').eq('id', 'sponsors').maybeSingle();
        if (!data) {
            say(error
                ? `Couldn’t load the sponsors: ${error.message}`
                : 'The sponsor list isn’t in the database yet. Someone has to run 0009_sponsors.sql in Supabase.');
            return;
        }
        takeOver(data);
        say('Nothing changes on the site until you publish.');
    }

    /** Puts a list on the screen, based on what's published now. Older steps don't know that version, so undo starts over. */
    function takeOver(newest: { content: SponsorList; version: number }, list = newest.content) {
        published = newest.content;
        version = newest.version;
        content = structuredClone(list);
        typed = content.donors.join('\n');
        steps.clear();
        draw();
    }

    const newestList = () => supabase.from('pages').select('content, version').eq('id', 'sponsors').single();

    /** Someone else published while this was open. */
    async function othersPublished(newer: number) {
        const who = await publisherOf('sponsors', newer, me);
        const title = `${who} just published changes to the sponsors`;
        if (!same(content, published)) return notify(title, 'Yours are still here. When you publish, both are combined.');
        const { data } = await newestList();
        // Not under someone's hands. It's tried again later.
        if (!data || working || !same(content, published) || rows.matches('.is-sorting') || document.activeElement instanceof HTMLTextAreaElement
            || document.querySelector('dialog[open]')) return false;
        if (!notify(title, 'You’re looking at the newest version now.')) return false;
        takeOver(data);
        return true;
    }

    const now = () => structuredClone({ content: content!, typed });
    const sayWhere = () => say(editing.unsaved ? 'Not published yet' : 'No changes');

    /** Changes the list, then puts the keyboard on what changed. `what` is for undoing it: "removed Tesla". */
    function change(what: string, edit: () => void, focusOn?: () => HTMLElement | null | undefined) {
        const before = now();
        edit();
        steps.add(before, now(), what);
        draw();
        focusOn?.()?.focus();
        sayWhere();
    }

    /** Undoes or redoes one step, and goes to where it happened. `pressed` is for the buttons, which keep the keyboard. */
    function step(way: Way, pressed = false) {
        if (working || !content) return;
        const key = way === 'undo' ? undo : redo;
        const inDonors = document.activeElement instanceof HTMLTextAreaElement;
        const before = now();
        const result = steps.go(way);
        if (!result) {
            say(`Nothing to ${way}`);
            return;
        }
        ({ content, typed } = result.content);
        draw();
        const path = whereChanged(before.content, content);
        const [tier, i] = path.split('.');
        const isList = (TIERS as string[]).includes(tier);
        if (preview) {
            const first = TIERS.slice(0, TIERS.indexOf(tier as Tier)).reduce((sum, t) => sum + content![t].length, 0);
            const poster = frame.contentDocument;
            (isList ? poster?.querySelector(`[data-i="${first + Number(i)}"]`) : poster?.querySelector('.donors'))
                ?.scrollIntoView({ block: 'center', behavior: 'instant' });
        } else if (isList) {
            rows.querySelector(`[data-row="${tier}.${i}"], [data-add=${tier}]`)?.scrollIntoView({ block: 'nearest', behavior: 'instant' });
        } else {
            const names = rows.querySelector('textarea')!;
            names.scrollIntoView({ block: 'nearest', behavior: 'instant' });
            if (inDonors) {
                names.focus({ preventScroll: true });
                const at = cursorAfter(before.typed, typed);
                names.setSelectionRange(at, at);
            }
        }
        // A button that just turned off would drop the keyboard.
        if (pressed && key.disabled) (way === 'undo' ? redo : undo).focus();
        say(`${result.words}. ${editing.unsaved ? 'Not published yet.' : 'This is what’s published.'}`);
    }
    const rowOf = (sponsor: Sponsor) => {
        for (const tier of TIERS) {
            const i = content![tier].indexOf(sponsor);
            if (i >= 0) return rows.querySelector<HTMLElement>(`[data-row="${tier}.${i}"]`);
        }
        return null;
    };
    const keyIn = (sponsor: Sponsor, label: string) => () => {
        const keys = [...rowOf(sponsor)?.querySelectorAll('button') ?? []];
        rowOf(sponsor)?.scrollIntoView({ block: 'nearest' });
        // Move up is off at the top of a list.
        return keys.find((b) => b.textContent === label && !b.disabled) ?? keys[0];
    };

    const isFull = (tier: Tier) => content![tier].length >= SIZES[tier].most;

    async function ask(tier: Tier, old?: Sponsor) {
        const answer = await askSponsor(tier, TIERS.filter(isFull), old);
        // The page may be closed by now, with the browser's Back button.
        if (!answer || !desk.isConnected) return;
        const { sponsor, tier: chosen } = answer;
        change(`${old ? 'changed' : 'added'} ${sponsor.name}`, () => {
            if (old && chosen === tier) content![tier].splice(content![tier].indexOf(old), 1, sponsor);
            else {
                if (old) content![tier].splice(content![tier].indexOf(old), 1);
                content![chosen].push(sponsor);
            }
        }, keyIn(sponsor, 'Change'));
    }

    /** `key` is the button that keeps the keyboard. */
    function moveTo(from: Tier, i: number, to: Tier, at: number, key: string) {
        const sponsor = content![from][i];
        change(`moved ${sponsor.name}`, () => {
            content![from].splice(i, 1);
            content![to].splice(at, 0, sponsor);
        }, keyIn(sponsor, key));
        const where = `${sponsor.name} is now ${at + 1} of ${content![to].length} in ${SIZES[to].name}`;
        say(`${where}. ${editing.unsaved ? 'Not published yet.' : 'This is what’s published.'}`);
    }

    function row(tier: Tier, sponsor: Sponsor, i: number) {
        const list = content![tier];
        const li = document.createElement('li');
        li.dataset.row = `${tier}.${i}`;
        const grip = document.createElement('button');
        grip.type = 'button';
        grip.className = 'grip';
        grip.title = 'Drag to move';
        grip.setAttribute('aria-label', `Move ${sponsor.name}. Drag it, or press the up and down arrow keys.`);
        grip.innerHTML = '<svg viewBox="0 0 12 20" aria-hidden="true"><path d="M3 3h.01M9 3h.01M3 10h.01M9 10h.01M3 17h.01M9 17h.01"/></svg>';
        const logo = document.createElement('div');
        logo.className = 'logo logo--small';
        const img = document.createElement('img');
        img.src = addressOf(sponsor.logo);
        img.alt = '';
        img.draggable = false;
        logo.append(img);
        const words = document.createElement('div');
        words.className = 'backing__words';
        const name = document.createElement('p');
        name.textContent = sponsor.name;
        const about = document.createElement('p');
        about.className = 'label';
        about.textContent = [sponsor.about, !sponsor.href && 'No website'].filter(Boolean).join(' ');
        words.append(name, about);

        const move = (to: number, label: string) => moveTo(tier, i, tier, to, label);
        grip.addEventListener('keydown', (event) => {
            const to = i + ({ ArrowUp: -1, ArrowDown: 1 }[event.key] ?? 0);
            if (to === i || working) return;
            event.preventDefault();
            if (list[to]) move(to, GRIP);
        });
        dragRows([grip, logo], li, {
            list: rows,
            canLand: (to) => to === tier || !isFull(to as Tier),
            land: (to, at) => moveTo(tier, i, to as Tier, at, GRIP),
            landed: () => rowOf(sponsor),
        });
        const up = button('Move up', () => move(i - 1, 'Move up'));
        const down = button('Move down', () => move(i + 1, 'Move down'));
        up.disabled = i === 0;
        down.disabled = i === list.length - 1;
        const edit = button('Change', () => ask(tier, sponsor));
        const remove = button('Remove', () => change(`removed ${sponsor.name}`, () => { list.splice(i, 1); }, () =>
            rows.querySelector<HTMLElement>(`[data-row="${tier}.${Math.max(0, i - 1)}"] button, [data-add=${tier}]`)));
        const keys = document.createElement('div');
        keys.className = 'backing__keys';
        keys.append(edit, up, down, remove);
        keys.querySelectorAll('button').forEach((b) => b.setAttribute('aria-label', `${b.textContent}: ${sponsor.name}`));
        li.append(grip, logo, words, keys);
        return li;
    }

    function draw() {
        const scrolled = rows.scrollTop;
        const parts = TIERS.flatMap((tier) => {
            const title = document.createElement('h2');
            title.textContent = `${SIZES[tier].name} (${content![tier].length})`;
            title.dataset.top = tier;
            const list = document.createElement('ul');
            list.className = 'who';
            list.append(...content![tier].map((s, i) => row(tier, s, i)));
            const add = button('Add a sponsor', () => ask(tier));
            add.dataset.add = tier;
            add.disabled = isFull(tier);
            if (add.disabled) title.textContent += ', full';
            add.setAttribute('aria-label', `Add a sponsor: ${SIZES[tier].name}`);
            return [title, list, add];
        });
        const donors = document.createElement('label');
        donors.textContent = 'People and families who gave, one on each line, as they should read in a sentence';
        const names = document.createElement('textarea');
        names.rows = Math.max(4, typed.split('\n').length + 1);
        names.value = typed;
        names.addEventListener('input', () => {
            const before = now();
            typed = names.value;
            content!.donors = typed.split('\n').map(tidy).filter(Boolean);
            steps.add(before, now(), 'edited the people and families', 'donors');
            refresh();
            sayWhere();
        });
        names.addEventListener('blur', () => steps.pause());
        donors.append(names);
        rows.replaceChildren(...parts, donors);
        rows.scrollTop = scrolled;
        refresh();
        if (preview) paint();
    }

    /** Puts the list on the real page, in the frame. */
    function paint() {
        const page = frame.contentDocument?.querySelector<HTMLElement>('.lineup');
        if (page) page.innerHTML = lineup(withLogos(content!, BUCKET));
    }

    async function look(on: boolean) {
        if (on === preview) return;
        preview = on;
        rows.hidden = on;
        frame.hidden = !on;
        holder.classList.toggle('is-preview', on);
        refresh();
        say(on ? 'This is what visitors will see once you publish.' : 'Nothing changes on the site until you publish.');
        if (!on) return;
        if (!frame.src) {
            const loaded = new Promise((done) => { frame.addEventListener('load', done, { once: true }); });
            frame.src = 'sponsors.html';
            await loaded;
            const doc = frame.contentDocument!;
            // Nothing in a preview leads anywhere, and the page's own script still knows only the old list.
            const poster = doc.querySelector<HTMLElement>('.lineup');
            if (!poster) {
                say('Couldn’t load the preview. Reload to try again.');
                return;
            }
            poster.inert = true;
            listenForUndo(doc, desk, step);
            doc.addEventListener('click', (event) => {
                if ((event.target as Element).closest('a')) event.preventDefault();
            }, true);
        }
        paint();
    }

    /** Doesn't ask first, because it can be undone. */
    function discardAll() {
        change('discarded all changes', () => {
            content = structuredClone(published!);
            typed = content.donors.join('\n');
        }, () => undo);
        say('Went back to what’s published. Undo brings your changes back.');
    }

    /** What's over a limit. Two people's changes can each fit and still be too much together. */
    function tooMuch() {
        const long = content!.donors.find((d) => d.length > LONGEST_DONOR);
        if (long) return `“${long.slice(0, 30)}…” is over ${LONGEST_DONOR} characters. Put each name on its own line.`;
        if (content!.donors.length > MOST_DONORS) return `There’s only room for ${MOST_DONORS} people and families.`;
        const tier = TIERS.find((t) => content![t].length > SIZES[t].most);
        return tier && `There’s only room for ${SIZES[tier].most} sponsors in ${SIZES[tier].name}.`;
    }

    async function publishList() {
        const problem = tooMuch();
        if (problem) return say(problem);
        working = true;
        refresh();
        say('Publishing');
        publishing('Sponsors');
        const result = await send();
        working = false;
        refresh();
        say(result);
    }

    /** `others` is whoever's changes were combined with these on the way. */
    async function send(others = ''): Promise<string> {
        const sent = structuredClone(content!);
        const fail = (why: string) => {
            notPublished(why);
            return 'Not published';
        };
        const { data, error } = await supabase.rpc('publish_page', {
            page_id: 'sponsors', new_content: sent, from_version: version,
        });
        if (error?.code === 'PT409') {
            const newest = await newestList();
            if (newest.error) return fail(newest.error.message);
            const who = await publisherOf('sponsors', newest.data.version, me);
            const theirs = newest.data.content as SponsorList;
            let both = combine(published!, content!, theirs);
            if (both.clashes.length) {
                const picks = await askWhich(both.clashes, who);
                if (!picks) return fail(`${who} changed the same things. Yours are still here. Publish again to choose.`);
                both = combine(published!, content!, theirs, picks);
            }
            takeOver(newest.data, both.content);
            const problem = tooMuch();
            if (problem) return fail(`Your changes and ${who === 'You' ? 'the ones from your other tab' : `${who}’s`} are combined here, but ${problem.charAt(0).toLowerCase()}${problem.slice(1)}`);
            if (same(content, published)) {
                nothingToPublish(`${who} already published the same changes.`);
                return 'Everything is published.';
            }
            return send(who);
        }
        if (error?.code === '42501') return fail('You can’t edit the sponsors.');
        // Only the database gives codes, so without one it was never reached.
        if (error && !error.code) return fail('Couldn’t reach the database. Check your connection, then publish again. Your changes are still here.');
        if (error) return fail(error.message);
        version = data;
        published = sent;
        wasPublished('Sponsors', 'sponsors', version, 'sponsors.html');
        return same(content, sent)
            ? others ? `Published, together with ${others === 'You' ? 'the changes from your other tab' : `${others}’s changes`}.` : 'Everything is published.'
            : 'Published, except what you changed since.';
    }

    listenForUndo(document, desk, step);
    watchForOthers('sponsors', desk, () => (working || !content ? undefined : version), othersPublished);
    load();
    return desk;
}
