import editingCss from './editing.css?inline';
import { PAGES } from './data-subteams';
import { TEAMS, type Team } from './data-teams';
import { subteamPage } from './subteam-page';
import { supabase } from './supabase';

type Content = (typeof __SUBTEAMS__)[number]['content'];

/** The same limits as the database, in 0005_pages.sql. Change both together. */
const FIELDS: Record<string, { label: string; max: number; optional?: boolean }> = {
    blurb: { label: 'Description', max: 200 },
    makes: { label: 'What it makes', max: 120, optional: true },
    organized: { label: 'How you split up the work', max: 400, optional: true },
    'parts.name': { label: 'Name', max: 40 },
    'parts.text': { label: 'What it’s for', max: 140 },
    'steps.title': { label: 'Step', max: 30 },
    'steps.text': { label: 'What happens in this step', max: 160 },
    'friends.text': { label: 'How you work together', max: 140 },
};
const MOST_PARTS = 6;
const MOST_FRIENDS = 8;

/** Whether leaving now would lose something. admin.ts asks before it does. */
export const editing = { unsaved: false };

/** parts.0.name is limited like every other part's name. */
const fieldOf = (el: HTMLElement) => FIELDS[el.dataset.edit!.replace(/\.\d+/, '')];
const tidy = (text: string) => text.replace(/\s+/g, ' ').trim();
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

function button(label: string, onClick: () => void, className = 'key') {
    const el = document.createElement('button');
    el.type = 'button';
    el.className = className;
    el.textContent = label;
    el.addEventListener('click', onClick);
    return el;
}

/** The real page in a frame, with its words open for typing. */
export function pageEditor(teams: Team[]) {
    const desk = document.createElement('section');
    desk.className = 'desk';
    desk.innerHTML = `
        <div class="desk__bar">
            <label>Editing: <select></select></label>
            <p class="label">Visitors see your changes after you publish and the site updates.</p>
            <a class="plain label" target="_blank">View public page</a>
        </div>
        <div class="desk__page"></div>
        <div class="desk__bar">
            <p role="status"></p>
            <p class="desk__count label"></p>
        </div>`;
    const select = desk.querySelector('select')!;
    const publicPage = desk.querySelector('a')!;
    const holder = desk.querySelector('.desk__page')!;
    const status = desk.querySelector('[role=status]')!;
    const count = desk.querySelector('.desk__count')!;
    const undo = button('Undo changes', undoAll);
    const publish = button('Publish', publishPage, 'go');
    desk.lastElementChild!.append(undo, publish);
    select.append(...teams.map((t) => new Option(t.name, t.id)));

    let team = teams[0];
    let doc: Document;
    /** What's on the screen, and what was last published. */
    let content: Content;
    let published: Content;
    let version = 0;
    let busy = true;

    const say = (text: string) => { status.textContent = text; };

    function refresh() {
        editing.unsaved = !busy && !same(content, published);
        undo.disabled = publish.disabled = !editing.unsaved;
        select.disabled = busy;
    }

    async function open() {
        team = teams.find((t) => t.id === select.value)!;
        document.title = `Editing ${team.name} | Bruin Formula Racing`;
        publicPage.href = `subteam.html?team=${team.id}`;
        count.textContent = '';
        busy = true;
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
        ]);
        const inside = frame.contentDocument;
        if (error || !inside?.querySelector('main > .top')) {
            say(`Couldn’t load this page: ${error?.message ?? 'reload to try again.'}`);
            select.disabled = false;
            return;
        }

        doc = inside;
        published = data.content;
        content = structuredClone(published);
        version = data.version;
        const style = doc.createElement('style');
        style.textContent = editingCss;
        doc.head.append(style);
        listen();
        draw();
        frame.style.visibility = '';
        busy = false;
        refresh();
        say('Click any outlined text to change it.');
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
        const scrolled = doc.defaultView!.scrollY;
        // The 3D car and the footer are already running, so they move over as they are.
        const running = ['#car', 'footer'].map((name) => [name, main.querySelector(name)] as const);
        main.innerHTML = subteamPage(team, {
            ...own,
            parts: content.parts.map(({ name, text }) => [name, text]),
            steps: content.steps.map((step, i) => ({
                ...step,
                photo: own.steps[i]?.photo ?? { want: 'This step' },
            })),
            friends: content.friends,
        });
        for (const [name, old] of running) {
            const fresh = main.querySelector(name);
            if (old) fresh?.replaceWith(old);
            else fresh?.remove();
        }

        main.querySelector('.top')!.after(extra(
            'What it makes. This shows on the Subteams list and the Car page, not here.',
            '<p data-edit="makes"></p>',
        ));
        addPartTools(main);
        addFriendTools(main);
        main.querySelectorAll<HTMLElement>('[data-edit]').forEach(openField);
        doc.defaultView!.scrollTo({ top: scrolled, behavior: 'instant' });
        refresh();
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

    /** Changes a list, then puts the keyboard on what changed. */
    function change(edit: () => void, focusOn: string) {
        edit();
        draw();
        doc.querySelector<HTMLElement>(`[data-edit="${focusOn}"]`)?.focus();
    }

    function addPartTools(main: HTMLElement) {
        const { parts } = content;
        const move = (from: number, to: number) => change(() => {
            parts.splice(to, 0, ...parts.splice(from, 1));
        }, `parts.${to}.name`);
        main.querySelectorAll('.parts dl > div').forEach((row, i) => {
            const up = button('Move up', () => move(i, i - 1));
            const down = button('Move down', () => move(i, i + 1));
            const remove = button('Remove', () => change(() => {
                parts.splice(i, 1);
            }, `parts.${Math.max(0, i - 1)}.name`));
            up.disabled = i === 0;
            down.disabled = i === parts.length - 1;
            remove.disabled = parts.length === 1;
            [up, down, remove].forEach((b) => {
                b.setAttribute('aria-label', `${b.textContent}: ${parts[i].name || 'new part'}`);
            });
            row.append(tools(up, down, remove));
        });

        const add = button('Add a part', () => change(() => {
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
            const remove = button('Remove', () => change(() => {
                friends.splice(i, 1);
            }, `friends.${Math.max(0, i - 1)}.text`));
            remove.setAttribute('aria-label', `Remove: ${nameOf(friends[i].team)}`);
            row.append(tools(remove));
        });

        const who = doc.createElement('select');
        who.setAttribute('aria-label', 'Who to add');
        const free = TEAMS.filter((t) => t.id !== team.id && !friends.some((f) => f.team === t.id));
        who.append(...free.map((t) => new Option(t.name, t.id)));
        const add = button('Add', () => change(() => {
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

    /** Finds where a field's words are kept: parts.0.name is content.parts[0].name. */
    function spot(el: HTMLElement) {
        const keys = el.dataset.edit!.split('.');
        const last = keys.pop()!;
        const box = keys.reduce((at: any, key) => at[key], content);
        return {
            get: () => box[last] as string,
            set: (text: string) => { box[last] = text; },
        };
    }

    function openField(el: HTMLElement) {
        const { label, max } = fieldOf(el);
        // Also clears the "To come from the lead" line the public page shows.
        el.textContent = spot(el).get();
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
        // Links stay on the page, so a click never leaves the editor.
        doc.addEventListener('click', (event) => {
            if (!(event.target as Element).closest('a')) return;
            event.preventDefault();
            event.stopPropagation();
        }, true);

        // The public page's own shortcuts, like the hidden arcade, stay off here.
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
            // Old, but the only way that keeps Cmd+Z working.
            if (fits) doc.execCommand('insertText', false, fits);
            if (fits.length < text.length) say(`Cut to fit ${fieldOf(el).max} characters.`);
        });
        doc.addEventListener('drop', (event) => event.preventDefault());

        doc.addEventListener('input', (event) => {
            const el = fieldAt(event);
            if (!el) return;
            // Browsers leave a line break behind in an emptied field.
            if (!el.textContent) el.replaceChildren();
            spot(el).set(tidy(el.textContent!));
            showCount(el);
            refresh();
            say(editing.unsaved ? 'Not published yet' : 'No changes');
        });
        doc.addEventListener('focusin', (event) => showCount(fieldAt(event)));
        doc.addEventListener('focusout', () => showCount(null));
    }

    function undoAll() {
        if (!confirm('Go back to what’s published? This loses your changes.')) return;
        content = structuredClone(published);
        draw();
        say('Changes undone');
    }

    async function publishPage() {
        const fields = [...doc.querySelectorAll<HTMLElement>('[data-edit]')];
        const wrong = fields.find((el) => {
            const { length } = spot(el).get();
            return length > fieldOf(el).max || (!length && !fieldOf(el).optional);
        });
        if (wrong) {
            wrong.focus();
            wrong.scrollIntoView({ block: 'center' });
            const { label, max } = fieldOf(wrong);
            say(spot(wrong).get() ? `“${label}” is over ${max} characters.` : `Fill in “${label}” first.`);
            return;
        }

        const sent = structuredClone(content);
        publish.disabled = undo.disabled = select.disabled = true;
        say('Publishing');
        const { data, error } = await supabase.rpc('publish_page', {
            page_id: team.id,
            new_content: sent,
            from_version: version,
        });
        if (!error) {
            version = data;
            published = sent;
        }
        refresh();
        if (!error) {
            say(editing.unsaved
                ? 'Published, except what you typed since.'
                : 'Published. It goes live at the next site update.');
        } else if (error.code === 'PT409') {
            say('Not published: someone else published this page while you were editing. Copy your changes, then reload.');
        } else if (error.code === '42501') {
            say('Not published: you can’t edit this page.');
        } else say(`Not published: ${error.message}`);
    }

    select.addEventListener('change', () => {
        if (editing.unsaved && !confirm('Leave without publishing your changes?')) {
            select.value = team.id;
        } else open();
    });

    open();
    return desk;
}
