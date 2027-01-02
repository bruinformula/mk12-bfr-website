import { PHOTO_TYPES, SHAPES, askPhoto, type SavedPhoto } from './admin-photo';
import { notify, notPublished, publishing, wasPublished } from './admin-toast';
import { publisherOf, watchForOthers } from './admin-together';
import { Steps, cursorAfter, label as labelKey, listenForUndo, whereChanged, type Way } from './admin-undo';
import editingCss from './editing.css?inline';
import { PAGES, withContent } from './data-subteams';
import { TEAMS, type Team } from './data-teams';
import { subteamPage } from './subteam-page';
import { supabase } from './supabase';

type Content = (typeof __SUBTEAMS__)[number]['content'];
interface Draft {
    slot: number;
    content: Content;
    /** The published version it was started from. */
    based_on: number;
    saved_by: string;
    saved_at: string;
}

/** The same limits as the database, in 0007_photos.sql. Change both together. */
const FIELDS: Record<string, { label: string; max: number; optional?: boolean }> = {
    blurb: { label: 'Description', max: 200 },
    makes: { label: 'What it makes', max: 120, optional: true },
    organized: { label: 'How you split up the work', max: 400, optional: true },
    'parts.name': { label: 'Name', max: 40 },
    'parts.text': { label: 'What it’s for', max: 140 },
    'steps.title': { label: 'Step', max: 30 },
    'steps.text': { label: 'What happens in this step', max: 160 },
    'leads.name': { label: 'Name', max: 60 },
    'leads.role': { label: 'Role', max: 40 },
    'friends.text': { label: 'How you work together', max: 140 },
};
const MOST_PARTS = 6;
const MOST_FRIENDS = 8;
const MOST_PEOPLE = 6;
const MOST_DRAFTS = 3;

/** Whether leaving now would lose something. admin.ts asks before it does. */
export const editing = { unsaved: false };

/** parts.0.name is limited like every other part's name. */
const fieldOf = (el: HTMLElement) => FIELDS[el.dataset.edit!.replace(/\.\d+/, '')];
export const tidy = (text: string) => text.replace(/\s+/g, ' ').trim();
/** kay, for kay@bruinracing.org. */
export const shortName = (email: string, me: string) => {
    const first = email.split(/[.@]/)[0];
    return email === me ? 'you' : first.charAt(0).toUpperCase() + first.slice(1);
};
/** The database returns things in its own order, so the order inside doesn't count. */
const sorted = (_: string, value: unknown) => (value && typeof value === 'object' && !Array.isArray(value)
    ? Object.fromEntries(Object.entries(value).sort())
    : value);
export const same = (a: unknown, b: unknown) => JSON.stringify(a, sorted) === JSON.stringify(b, sorted);

export function button(label: string, onClick: () => void, className = 'key') {
    const el = document.createElement('button');
    el.type = 'button';
    el.className = className;
    el.textContent = label;
    el.addEventListener('click', onClick);
    return el;
}

/**
 * The real page in a frame, with its words open for typing. `me` is the email of whoever is signed in.
 * `leave` goes back to the list of pages. Leads don't have one.
 */
export function pageEditor(team: Team, me: string, leave?: () => void) {
    const desk = document.createElement('section');
    desk.className = 'desk';
    desk.innerHTML = `
        <div class="desk__bar">
            <p class="desk__title">Editing: ${team.name}</p>
            <div class="desk__views" role="group" aria-label="View"></div>
            <p class="label">Changes go live a minute or two after you publish.</p>
            <a class="plain label" target="_blank">View public page</a>
        </div>
        <div class="desk__page"></div>
        <div class="desk__drafts" id="drafts" hidden>
            <p></p>
            <ul class="who"></ul>
        </div>
        <div class="desk__bar">
            <div class="desk__feedback">
                <p role="status"></p>
                <p class="desk__count label"></p>
            </div>
        </div>`;
    const publicPage = desk.querySelector('a')!;
    const holder = desk.querySelector('.desk__page')!;
    const status = desk.querySelector('[role=status]')!;
    const count = desk.querySelector('.desk__count')!;
    const undo = button('Undo', () => step('undo', true));
    const redo = button('Redo', () => step('redo', true));
    const discard = button('Discard all', discardAll);
    const panel = desk.querySelector<HTMLElement>('.desk__drafts')!;
    const draftsButton = button('Drafts', () => { showDrafts(panel.hidden === true); });
    draftsButton.setAttribute('aria-controls', 'drafts');
    draftsButton.setAttribute('aria-expanded', 'false');
    const save = button('Save draft', saveDraft);
    const publish = button('Publish', publishPage, 'go');
    desk.lastElementChild!.append(undo, redo, discard, draftsButton, save, publish);
    const views = [
        button('Edit', () => look(false)),
        button('Preview', () => look(true)),
    ];
    desk.querySelector('.desk__views')!.append(...views);
    const back = button('All pages', () => { if (mayLeave()) leave?.(); });
    if (leave) desk.firstElementChild!.prepend(back);

    let doc: Document;
    /** What's on the screen, what it was when last opened or saved, and what's published. */
    let content: Content;
    let saved: Content;
    let published: Content;
    /** What was done since the page or draft was opened. */
    const steps = new Steps<Content>();
    let version = 0;
    let drafts: Draft[] = [];
    /** The draft that's open. Empty while working from the published page. */
    let draft: Draft | undefined;
    /** Opening a page, or waiting for the database to save something. */
    let loading = true;
    let working = false;
    /** Looking at the page as visitors will, without the outlines and tools. */
    let preview = false;
    /** The outlines. Off in a preview. */
    let style: HTMLStyleElement;

    const say = (text: string) => { status.textContent = text; };

    function refresh() {
        const busy = loading || working;
        const changed = !loading && !same(content, saved);
        // Something can still finish saving after you've left. That's not this page's business anymore.
        if (desk.isConnected) editing.unsaved = changed;
        discard.disabled = save.disabled = busy || !changed;
        labelKey(undo, 'Undo', steps.undoes, busy);
        labelKey(redo, 'Redo', steps.redoes, busy);
        publish.disabled = busy || same(content, published);
        back.disabled = working;
        draftsButton.disabled = busy;
        views.forEach((b, i) => {
            b.disabled = loading;
            b.setAttribute('aria-pressed', String(preview === (i === 1)));
        });
        draftsButton.textContent = `Drafts (${drafts.length})`;
        panel.querySelectorAll('button').forEach((b) => { b.disabled = busy; });
    }

    /** Holds the buttons still while the database answers. Typing goes on. */
    async function work(what: string, job: () => Promise<string>) {
        working = true;
        refresh();
        say(what);
        const result = await job();
        working = false;
        refresh();
        say(result);
    }

    async function open() {
        document.title = `Editing ${team.name} | Bruin Formula Racing`;
        publicPage.href = `subteam.html?team=${team.id}`;
        count.textContent = '';
        loading = true;
        drafts = [];
        draft = undefined;
        steps.clear();
        preview = false;
        holder.classList.remove('is-preview');
        panel.hidden = true;
        draftsButton.setAttribute('aria-expanded', 'false');
        refresh();
        say('Loading');

        // A new frame each time, so the Back button doesn't step through old ones.
        const frame = document.createElement('iframe');
        frame.title = `${team.name} page, open for editing`;
        frame.src = publicPage.href;
        frame.style.visibility = 'hidden';
        const loaded = new Promise((done) => frame.addEventListener('load', done, { once: true }));
        holder.replaceChildren(frame);
        const [{ data, error }] = await Promise.all([
            supabase.from('pages').select('content, version').eq('id', team.id).single(),
            loaded,
            loadDrafts(),
        ]);
        const inside = frame.contentDocument;
        if (error || !inside?.querySelector('main > .top')) {
            say(`Couldn’t load this page: ${error?.message ?? 'reload to try again.'}`);
            return;
        }

        doc = inside;
        // Pages from before there were people don't have a list of them.
        published = { leads: [], ...data.content };
        saved = published;
        content = structuredClone(published);
        version = data.version;
        style = doc.createElement('style');
        style.textContent = editingCss;
        doc.head.append(style);
        listen();
        draw();
        frame.style.visibility = '';
        loading = false;
        refresh();
        say('Click any outlined text to change it.');
    }

    async function loadDrafts() {
        const { data, error } = await supabase
            .from('drafts')
            .select('slot, content, based_on, saved_by, saved_at')
            .eq('page', team.id)
            .order('slot');
        if (!error) drafts = data;
        return error;
    }

    const nameOfDraft = ({ saved_by, saved_at }: Draft) => {
        const when = new Date(saved_at).toLocaleString(undefined, {
            dateStyle: 'medium',
            timeStyle: 'short',
        });
        return `Saved by ${shortName(saved_by, me)}, ${when}`;
    };

    /** Opens or closes the list. `replacing` turns it into a choice of which draft to save over. */
    async function showDrafts(on: boolean, replacing = false) {
        draftsButton.setAttribute('aria-expanded', String(on));
        panel.hidden = !on;
        if (!on) return;
        const error = await loadDrafts();
        const top = panel.querySelector('p')!;
        if (error) top.textContent = `Couldn’t load the drafts: ${error.message}`;
        else if (replacing) top.textContent = `All ${MOST_DRAFTS} drafts are taken. Which one should yours replace?`;
        else top.textContent = `Up to ${MOST_DRAFTS} drafts, shared by everyone who edits this page. Visitors never see them.`;

        const row = (text: string, isOpen: boolean, ...buttons: HTMLButtonElement[]) => {
            const li = document.createElement('li');
            const words = document.createElement('p');
            words.textContent = isOpen ? `${text} (open now)` : text;
            buttons.forEach((b) => b.setAttribute('aria-label', `${b.textContent}: ${text}`));
            const box = document.createElement('div');
            box.append(...buttons);
            li.append(words, box);
            return li;
        };
        const rows = drafts.map((d) => (replacing
            ? row(nameOfDraft(d), false, button('Replace', () => replaceDraft(d)))
            : row(
                nameOfDraft(d),
                d.slot === draft?.slot,
                button('Open', () => openDraft(d)),
                button('Delete', () => deleteDraft(d)),
            )));
        if (!replacing) rows.unshift(row('The published page', !draft, button('Open', openPublished)));
        panel.querySelector('ul')!.replaceChildren(...rows);
        refresh();
        panel.querySelector('button')?.focus();
    }

    const mayLeave = () => !editing.unsaved || confirm('Leave without saving your changes?');

    function openPublished() {
        // Loads it again, in case someone published since.
        if (mayLeave()) open();
    }

    function openDraft(chosen: Draft) {
        if (!mayLeave()) return;
        draft = chosen;
        saved = { leads: [], ...chosen.content };
        content = structuredClone(saved);
        steps.clear();
        showDrafts(false);
        draw();
        say(chosen.based_on === version
            ? 'Draft opened'
            : 'Draft opened. The page was published after this draft was started, so publishing it replaces those newer words.');
    }

    /** Saves over a draft, but only if nobody changed it since we loaded it. */
    async function writeOver(old: Draft) {
        const sent = structuredClone(content);
        const { data, error } = await supabase
            .from('drafts')
            .update({ content: sent, based_on: old === draft ? old.based_on : version })
            .eq('page', team.id)
            .eq('slot', old.slot)
            .eq('saved_at', old.saved_at)
            .select('slot, content, based_on, saved_by, saved_at');
        if (error) return `Not saved: ${error.message}`;
        if (!data.length) {
            // From here on this is new work, so saving again can't undo theirs.
            draft = undefined;
            await loadDrafts();
            return 'Not saved: someone else changed or deleted that draft. Save again to keep yours as a separate draft.';
        }
        return kept(data[0], sent);
    }

    async function writeNew() {
        const sent = structuredClone(content);
        await loadDrafts();
        const slot = [1, 2, 3].find((n) => !drafts.some((d) => d.slot === n));
        if (!slot) {
            await showDrafts(true, true);
            return 'Not saved yet: choose a draft to replace.';
        }
        const { data, error } = await supabase
            .from('drafts')
            .insert({ page: team.id, slot, content: sent, based_on: version })
            .select('slot, content, based_on, saved_by, saved_at');
        // 23505: someone else took that slot a moment ago.
        if (error?.code === '23505') return 'Not saved: someone else saved a draft at the same moment. Save again.';
        if (error) return `Not saved: ${error.message}`;
        return kept(data[0], sent);
    }

    async function kept(fresh: Draft, sent: Content) {
        draft = fresh;
        saved = sent;
        await loadDrafts();
        return same(content, saved) ? 'Draft saved' : 'Draft saved, except what you typed since.';
    }

    async function saveDraft() {
        if (stopAt((text, max) => text.length > max)) return;
        showDrafts(false);
        await work('Saving', () => (draft ? writeOver(draft) : writeNew()));
        // Still open means there's a draft to choose.
        if (!panel.hidden) panel.querySelector('button')?.focus();
    }

    function replaceDraft(old: Draft) {
        showDrafts(false);
        work('Saving', () => writeOver(old));
    }

    /** Deletes a draft if it's still the one we know. Says whether it did. */
    async function removeDraft(old: Draft) {
        const { data, error } = await supabase
            .from('drafts')
            .delete()
            .eq('page', team.id)
            .eq('slot', old.slot)
            .eq('saved_at', old.saved_at)
            .select('slot');
        await loadDrafts();
        return !error && data.length > 0;
    }

    function deleteDraft(old: Draft) {
        if (!confirm(`Delete this draft? ${nameOfDraft(old)}`)) return;
        showDrafts(false);
        work('Deleting', async () => {
            if (!await removeDraft(old)) return 'Not deleted: someone else changed or deleted that draft.';
            if (old.slot === draft?.slot) {
                // Its words stay on the screen, as changes that aren't saved.
                draft = undefined;
                saved = published;
            }
            return 'Draft deleted';
        });
    }

    /** Builds the page again from `content`, with the editing tools on it. */
    function draw() {
        const own = PAGES[team.id];
        Object.assign(team, {
            blurb: content.blurb,
            makes: content.makes,
            organized: content.organized,
        });
        const main = doc.querySelector('main')!;
        const place = whereAmI();
        // The 3D car and the footer are already running, so they move over as they are.
        const running = ['#car', 'footer'].map((name) => [name, main.querySelector(name)] as const);
        main.innerHTML = subteamPage(team, withContent(own, content));
        for (const [name, old] of running) {
            const fresh = main.querySelector(name);
            if (old) fresh?.replaceWith(old);
            else fresh?.remove();
        }

        style.disabled = preview;
        if (!preview) addTools(main);
        // Set here, so the page is measured again at its new width.
        holder.classList.toggle('is-preview', preview);
        place();
        refresh();
    }

    /** Remembers which section is at the top of the screen. Call what it returns to go back there. */
    function whereAmI() {
        const page = doc.defaultView!;
        const y = page.scrollY;
        const sections = () => [...doc.querySelectorAll('main > section[aria-labelledby]')];
        const now = sections().find((el) => el.getBoundingClientRect().bottom > 80);
        const name = now?.getAttribute('aria-labelledby');
        const top = now?.getBoundingClientRect().top ?? 0;
        return () => {
            const again = sections().find((el) => el.getAttribute('aria-labelledby') === name);
            const goal = again ? page.scrollY + again.getBoundingClientRect().top - top : y;
            page.scrollTo({ top: goal, behavior: 'instant' });
        };
    }

    function look(on: boolean) {
        if (on === preview) return;
        preview = on;
        draw();
        say(preview
            ? 'This is what visitors will see once you publish.'
            : 'Click any outlined text to change it.');
    }

    function addTools(main: HTMLElement) {
        main.querySelector('.top')!.after(extra(
            'What it makes. This shows on the Subteams list and the Car page, not here.',
            '<p data-edit="makes"></p>',
        ));
        addPartTools(main);
        addFriendTools(main);
        addPeopleTools(main);
        main.querySelectorAll<HTMLElement>('[data-photo]').forEach(addPhotoTools);
        main.querySelectorAll<HTMLElement>('[data-edit]').forEach(openField);
    }

    /** A strip that only the editor shows. */
    function extra(text: string, html = '') {
        const strip = doc.createElement('section');
        strip.className = 'extra';
        strip.innerHTML = `<p class="label">${text}</p>${html}`;
        return strip;
    }

    function tools(...items: HTMLElement[]) {
        const row = doc.createElement('div');
        row.className = 'tools';
        row.append(...items);
        return row;
    }

    const sayWhere = () => say(editing.unsaved ? 'Not saved yet' : 'No changes');

    /** Undoes or redoes one step, and goes to where it happened. `pressed` is for the buttons, which keep the keyboard. */
    function step(way: Way, pressed = false) {
        if (loading || working) return;
        const key = way === 'undo' ? undo : redo;
        const result = steps.go(way);
        if (!result) {
            say(`Nothing to ${way}`);
            return;
        }
        const before = content;
        content = result.content;
        draw();
        const path = whereChanged(before, content);
        const spotAt = doc.querySelector<HTMLElement>(`[data-edit="${path}"], [data-photo="${path}"], [data-edit^="${path}."]`);
        // A list that's empty now has no row to go to, but it has a section.
        const section = { parts: '.parts', leads: '.people', friends: '.friends' }[path];
        const place = spotAt ?? (section ? doc.querySelector<HTMLElement>(section) : null);
        const box = place?.getBoundingClientRect();
        if (box && (box.top < 0 || box.bottom > doc.defaultView!.innerHeight)) {
            place!.scrollIntoView({ block: 'center', behavior: 'instant' });
        }
        // With the shortcut, the cursor goes back into the words. Pressing the button leaves the keyboard there.
        if (!pressed && !preview && spotAt?.dataset.edit === path) {
            spotAt.focus({ preventScroll: true });
            const was = path.split('.').reduce((at: any, part) => at?.[part], before);
            const words = spotAt.firstChild;
            if (words) doc.getSelection()?.collapse(words, cursorAfter(String(was ?? ''), spotAt.textContent!));
        }
        // A button that just turned off would drop the keyboard.
        if (pressed && key.disabled) (way === 'undo' ? redo : undo).focus();
        const base = draft ? 'This is the saved draft.' : 'This is what’s published.';
        say(`${result.words}. ${editing.unsaved ? 'Not saved yet.' : base}`);
    }

    /** Changes a list or a photo, then puts the keyboard on what changed. `what` is for undoing it: "removed Front wing". */
    function change(what: string, edit: () => void, focusOn: string) {
        const before = structuredClone(content);
        edit();
        steps.add(before, content, what);
        draw();
        doc.querySelector<HTMLElement>(`[data-edit="${focusOn}"], [data-photo="${focusOn}"] button`)?.focus();
        sayWhere();
    }

    /** Move and Remove, for each row of a list. `least` rows always stay. */
    function addRowTools(rows: Iterable<Element>, name: 'parts' | 'leads', least: number) {
        const list: { name: string }[] = content[name]!;
        const called = (i: number) => list[i].name || (name === 'parts' ? 'a part' : 'a person');
        const move = (from: number, to: number) => change(`moved ${called(from)}`, () => {
            list.splice(to, 0, ...list.splice(from, 1));
        }, `${name}.${to}.name`);
        [...rows].forEach((row, i) => {
            const up = button('Move up', () => move(i, i - 1));
            const down = button('Move down', () => move(i, i + 1));
            const remove = button('Remove', () => change(`removed ${called(i)}`, () => {
                list.splice(i, 1);
            }, `${name}.${Math.max(0, i - 1)}.name`));
            up.disabled = i === 0;
            down.disabled = i === list.length - 1;
            remove.disabled = list.length <= least;
            [up, down, remove].forEach((b) => {
                b.setAttribute('aria-label', `${b.textContent}: ${list[i].name || 'new'}`);
            });
            row.append(tools(up, down, remove));
        });
    }

    function addPeopleTools(main: HTMLElement) {
        const leads = content.leads!;
        // With nobody listed, the page shows one open spot. It isn't a person, so it gets no tools.
        if (leads.length) addRowTools(main.querySelectorAll('.people li'), 'leads', 0);
        const add = button('Add a person', () => change('added a person', () => {
            leads.push({ name: '', role: 'Lead' });
        }, `leads.${leads.length}.name`));
        add.disabled = leads.length >= MOST_PEOPLE;
        main.querySelector('.people ul')!.append(tools(add));
    }

    /** Click a frame or drop a photo on it. */
    function addPhotoTools(frame: HTMLElement) {
        const path = frame.dataset.photo!;
        const { get, set } = spot<SavedPhoto | undefined>(path);
        const old = get();
        const shape = SHAPES[path === 'photo' ? 'main' : path.startsWith('steps') ? 'step' : 'person'];

        async function put(file?: File) {
            if (file && !PHOTO_TYPES.includes(file.type)) {
                say('Choose a JPEG or PNG photo.');
                return;
            }
            const photo = await askPhoto(team.id, shape, file, old);
            // The page may be closed by now, with the browser's Back button.
            if (photo && desk.isConnected) change(!old ? 'added a photo' : file ? 'replaced a photo' : 'described a photo', () => set(photo), path);
        }
        function choose() {
            const input = document.createElement('input');
            input.type = 'file';
            input.accept = PHOTO_TYPES.join();
            input.addEventListener('change', () => {
                if (input.files?.[0]) put(input.files[0]);
            });
            input.click();
        }

        const row = tools(button(old ? 'Replace' : 'Add a photo', choose));
        if (old) {
            row.append(
                button('Description', () => put()),
                button('Remove', () => change('removed a photo', () => set(undefined), path)),
            );
            row.querySelectorAll('button').forEach((b) => {
                b.setAttribute('aria-label', `${b.textContent}: photo of ${old.alt}`);
            });
        }
        frame.append(row);
        frame.addEventListener('click', (event) => {
            if (!(event.target as Element).closest('button')) choose();
        });
        // Dragging over a button inside the frame also counts as leaving it, so this counts both ways.
        let over = 0;
        const light = (by: number) => {
            over += by;
            frame.classList.toggle('is-over', over > 0);
        };
        frame.addEventListener('dragenter', () => light(1));
        frame.addEventListener('dragleave', () => light(-1));
        frame.addEventListener('drop', (event) => {
            light(-over);
            if (event.dataTransfer?.files[0]) put(event.dataTransfer.files[0]);
        });
    }

    function addPartTools(main: HTMLElement) {
        const { parts } = content;
        addRowTools(main.querySelectorAll('.parts dl > div'), 'parts', 1);
        const add = button('Add a part', () => change('added a part', () => {
            parts.push({ name: '', text: '' });
        }, `parts.${parts.length}.name`));
        add.disabled = parts.length >= MOST_PARTS;
        const list = main.querySelector('.parts dl');
        if (list) list.after(tools(add));
        else {
            const strip = extra(`This page has no “What we ${team.committee ? 'do' : 'make'}” part yet.`);
            strip.append(tools(add));
            main.querySelector('.people')!.before(strip);
        }
    }

    function addFriendTools(main: HTMLElement) {
        const { friends } = content;
        const nameOf = (id: string) => TEAMS.find((t) => t.id === id)?.name ?? id;
        main.querySelectorAll('.friends li').forEach((row) => {
            const path = row.querySelector<HTMLElement>('[data-edit]')!.dataset.edit!;
            const i = Number(path.split('.')[1]);
            const remove = button('Remove', () => change(`removed ${nameOf(friends[i].team)}`, () => {
                friends.splice(i, 1);
            }, `friends.${Math.max(0, i - 1)}.text`));
            remove.setAttribute('aria-label', `Remove: ${nameOf(friends[i].team)}`);
            row.append(tools(remove));
        });

        const who = doc.createElement('select');
        who.setAttribute('aria-label', 'Who to add');
        const free = TEAMS.filter((t) => t.id !== team.id && !friends.some((f) => f.team === t.id));
        who.append(...free.map((t) => new Option(t.name, t.id)));
        const add = button('Add', () => change(`added ${nameOf(who.value)}`, () => {
            friends.push({ team: who.value, text: '' });
        }, `friends.${friends.length}.text`));
        who.disabled = add.disabled = friends.length >= MOST_FRIENDS;
        const list = main.querySelector('.friends ul');
        if (list) list.after(tools(who, add));
        else {
            const strip = extra('This page doesn’t say who you work with yet.');
            strip.append(tools(who, add));
            main.querySelector('.end')!.before(strip);
        }
    }

    /** Finds where something is kept: parts.0.name is content.parts[0].name. */
    function spot<T = string>(path: string) {
        const keys = path.split('.');
        const last = keys.pop()!;
        const box = keys.reduce((at: any, key) => at[key], content);
        return {
            get: () => box[last] as T,
            set: (value: T) => {
                if (value === undefined) delete box[last];
                else box[last] = value;
            },
        };
    }

    function openField(el: HTMLElement) {
        const { label, max } = fieldOf(el);
        // Also clears the "To come from the lead" line the public page shows.
        el.textContent = spot(el.dataset.edit!).get();
        // Plain text only: pasted bold, colors and links don't come along.
        el.setAttribute('contenteditable', 'plaintext-only');
        el.setAttribute('role', 'textbox');
        el.setAttribute('aria-label', `${label}, up to ${max} characters`);
        el.dataset.hint = label;
    }

    const fieldAt = (event: Event) =>
        (event.target as Element).closest?.<HTMLElement>('[data-edit]') ?? null;

    /** How many more characters fit, counting what's selected as replaced. */
    function room(el: HTMLElement) {
        const selected = doc.getSelection()?.toString().length ?? 0;
        return fieldOf(el).max - el.textContent!.length + selected;
    }

    function showCount(el: HTMLElement | null) {
        count.textContent = el
            ? `${tidy(el.textContent!).length} of ${fieldOf(el).max}`
            : '';
    }

    function listen() {
        listenForUndo(doc, desk, step);
        // Links stay on the page, so a click never leaves the editor.
        doc.addEventListener('click', (event) => {
            if (!(event.target as Element).closest('a')) return;
            event.preventDefault();
            event.stopPropagation();
        }, true);

        // The public page's own shortcuts stay off here.
        doc.addEventListener('keydown', (event) => event.stopPropagation());

        doc.addEventListener('beforeinput', (event) => {
            const el = fieldAt(event);
            if (!el) return;
            const newLine = /^insert(Paragraph|LineBreak)$/.test(event.inputType);
            const tooLong = event.inputType === 'insertText'
                && !event.isComposing
                && (event.data?.length ?? 0) > room(el);
            if (tooLong) say(`That’s the limit: ${fieldOf(el).max} characters.`);
            if (newLine || tooLong) event.preventDefault();
        });

        doc.addEventListener('paste', (event) => {
            const el = fieldAt(event);
            if (!el) return;
            event.preventDefault();
            const text = (event.clipboardData?.getData('text/plain') ?? '').replace(/\s+/g, ' ');
            // The second part drops half an emoji, if the cut lands in the middle of one.
            const fits = text.slice(0, Math.max(0, room(el))).replace(/[\uD800-\uDBFF]$/, '');
            steps.pause();
            // Old, but it puts the cursor in the right place and counts as typing.
            if (fits) doc.execCommand('insertText', false, fits);
            if (fits.length < text.length) say(`Cut to fit ${fieldOf(el).max} characters.`);
        });
        // Otherwise a photo dropped beside a frame opens in place of the page.
        ['dragover', 'drop'].forEach((type) => {
            doc.addEventListener(type, (event) => event.preventDefault());
            desk.addEventListener(type, (event) => event.preventDefault());
        });

        doc.addEventListener('input', (event) => {
            const el = fieldAt(event);
            if (!el) return;
            // Browsers leave a line break behind in an emptied field.
            if (!el.textContent) el.replaceChildren();
            const path = el.dataset.edit!;
            const before = structuredClone(content);
            spot(path).set(tidy(el.textContent!));
            steps.add(before, content, `typed in “${fieldOf(el).label}”`, path);
            showCount(el);
            refresh();
            sayWhere();
        });
        doc.addEventListener('focusin', (event) => showCount(fieldAt(event)));
        doc.addEventListener('focusout', () => {
            steps.pause();
            showCount(null);
        });
    }

    /** Doesn't ask first, because it can be undone. */
    function discardAll() {
        change('discarded all changes', () => { content = structuredClone(saved); }, '');
        undo.focus();
        say(`Went back to ${draft ? 'the saved draft' : 'what’s published'}. Undo brings your changes back.`);
    }

    /** Goes to the first field with a problem, and says what it is. */
    function stopAt(isWrong: (text: string, max: number, optional?: boolean) => boolean) {
        let wrong = [...doc.querySelectorAll<HTMLElement>('[data-edit]')].find((el) => {
            const { max, optional } = fieldOf(el);
            return isWrong(spot(el.dataset.edit!).get(), max, optional);
        });
        if (!wrong) return false;
        if (preview) {
            look(false);
            wrong = doc.querySelector<HTMLElement>(`[data-edit="${wrong.dataset.edit}"]`)!;
        }
        wrong.focus();
        wrong.scrollIntoView({ block: 'center' });
        const { label, max } = fieldOf(wrong);
        say(spot(wrong.dataset.edit!).get() ? `“${label}” is over ${max} characters.` : `Fill in “${label}” first.`);
        return true;
    }

    function publishPage() {
        if (stopAt((text, max, optional) => text.length > max || (!text && !optional))) return;
        if (draft && draft.based_on !== version
            && !confirm('The page was published after this draft was started. Replace those newer words with this draft?')) return;
        showDrafts(false);
        const fail = (why: string) => {
            notPublished(why);
            return 'Not published';
        };
        publishing(team.name);
        work('Publishing', async () => {
            const sent = structuredClone(content);
            const { data, error } = await supabase.rpc('publish_page', {
                page_id: team.id,
                new_content: sent,
                from_version: version,
            });
            if (error?.code === 'PT409') {
                return fail('Someone else published this page while you were editing. Save yours as a draft, then open the published page under Drafts to compare.');
            }
            if (error?.code === '42501') return fail('You can’t edit this page.');
            // Only the database gives codes, so without one it was never reached.
            if (error && !error.code) return fail('Couldn’t reach the database. Check your connection, then publish again. Your changes are still here.');
            if (error) return fail(error.message);
            version = data;
            wasPublished(team.name, team.id, version, publicPage.href);
            published = saved = sent;
            // It's live now, so the draft has done its job.
            const left = draft && !await removeDraft(draft);
            draft = undefined;
            if (!same(content, published)) return 'Published, except what you typed since.';
            return left
                ? 'Published. Its draft is still in the list, because someone else changed it.'
                : 'Everything is published.';
        });
    }

    listenForUndo(document, desk, step);
    watchForOthers(team.id, desk, () => (loading || working ? undefined : version), async (newer) => {
        const who = await publisherOf(team.id, newer, me);
        return notify(`${who} just published changes to this page`, editing.unsaved || draft
            ? 'Yours are still here. Save them as a draft, then open the published page under Drafts to compare.'
            : 'Open the published page under Drafts to see them.');
    });
    open();
    return desk;
}
