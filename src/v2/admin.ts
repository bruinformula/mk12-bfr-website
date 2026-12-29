import './base.css';
import './admin.css';
import { supabase } from './supabase';
import { TEAMS } from './data-teams';
import { canEditAll, peoplePage } from './admin-people';

interface Person { name: string; role: string; subteam: string | null }

const main = document.querySelector('main')!;
/** Whose page is showing. Undefined until we know who is signed in. */
let shownFor: string | undefined;
/** There are edits that haven't been saved. */
let unsaved = false;

function button(label: string, onClick: () => void, className = 'key') {
    const el = document.createElement('button');
    el.type = 'button';
    el.className = className;
    el.textContent = label;
    el.addEventListener('click', onClick);
    return el;
}

function message(text: string, ...actions: HTMLElement[]) {
    const box = document.createElement('div');
    box.className = 'editor';
    const p = document.createElement('p');
    p.textContent = text;
    box.append(p, ...actions);
    main.replaceChildren(box);
}

async function signIn() {
    const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: { redirectTo: `${location.origin}/admin.html` },
    });
    if (error) message(error.message, button('Try again', signIn, 'go'));
}

const signOut = () => button('Sign out', () => {
    if (!unsaved || confirm('Sign out without saving your changes?')) {
        supabase.auth.signOut();
    }
});

async function showPerson(email: string) {
    const { data, error } = await supabase
        .from('people')
        .select('name, role, subteam')
        .eq('email', email)
        .maybeSingle();
    if (error) message(`Something went wrong: ${error.message}`, signOut());
    else if (!data) {
        message(`${email} doesn't have access yet. Ask a director to add you.`, signOut());
    } else {
        showEditor(data);
        if (canEditAll(data.role)) addTabs(email);
    }
}

/** Directors switch between the subteam text and the list of people. */
function addTabs(email: string) {
    const editor = main.querySelector('form')!;
    const people = peoplePage(email);
    const tabs = document.createElement('div');
    tabs.className = 'tabs';
    const pages = [editor, people];
    const buttons = ['Subteams', 'People'].map(
        (label, i) => button(label, () => open(i)),
    );
    // Hiding a page keeps whatever is typed in it.
    function open(chosen: number) {
        pages.forEach((page, i) => { page.hidden = i !== chosen; });
        buttons.forEach((b, i) => {
        b.setAttribute('aria-pressed', String(i === chosen));
        });
    }
    tabs.append(...buttons);
    main.prepend(tabs);
    main.append(people);
    open(0);
}

function showEditor(person: Person) {
    // This only decides what to show. The database decides what can be saved.
    const teams = TEAMS.filter(
        (t) => canEditAll(person.role) || t.id === person.subteam,
    );

    main.innerHTML = `
        <form class="editor">
        <div class="editor__top"><p class="editor__who"></p></div>
        <label>Subteam
            <select name="team"></select>
        </label>
        <label>What it does
            <textarea name="blurb" rows="3" maxlength="200" required></textarea>
        </label>
        <label>What it makes
            <input name="makes" type="text" maxlength="120">
        </label>
        <label>How it splits up its work
            <textarea name="organized" rows="4" maxlength="400"></textarea>
        </label>
        <div class="editor__save">
            <button class="go" type="submit">Save</button>
            <p role="status"></p>
        </div>
        </form>`;

    const form = main.querySelector('form')!;
    const team = form.querySelector('select')!;
    const blurb = form.querySelector<HTMLTextAreaElement>('[name=blurb]')!;
    const makes = form.querySelector<HTMLInputElement>('[name=makes]')!;
    const organized = form.querySelector<HTMLTextAreaElement>('[name=organized]')!;
    const save = form.querySelector<HTMLButtonElement>('[type=submit]')!;
    const status = form.querySelector('[role=status]')!;

    form.querySelector('.editor__who')!.textContent = person.name;
    form.querySelector('.editor__top')!.append(signOut());
    team.append(...teams.map((t) => new Option(t.name, t.id)));

    let current = team.value;

    async function load() {
        current = team.value;
        unsaved = false;
        save.disabled = true;
        status.textContent = 'Loading';
        const { data, error } = await supabase
            .from('subteams')
            .select('blurb, makes, organized')
            .eq('id', current)
            .single();
        if (error) {
            status.textContent = `Couldn’t load: ${error.message}`;
            return;
        }
        blurb.value = data.blurb;
        makes.value = data.makes;
        organized.value = data.organized;
        status.textContent = '';
        save.disabled = false;
    }

    team.addEventListener('change', () => {
        if (unsaved && !confirm('Leave without saving your changes?')) {
            team.value = current;
        } else load();
    });

    form.addEventListener('input', (event) => {
        if (event.target === team) return;
        unsaved = true;
        status.textContent = 'Not saved yet';
    });

    form.addEventListener('submit', async (event) => {
        event.preventDefault();
        save.disabled = team.disabled = true;
        unsaved = false;
        status.textContent = 'Saving';
        const { data, error } = await supabase
            .from('subteams')
            .update({
                blurb: blurb.value.trim(),
                makes: makes.value.trim(),
                organized: organized.value.trim(),
            })
            .eq('id', current)
            .select('id');
        save.disabled = team.disabled = false;
        // Without permission, no rows change and there is no error.
        if (error || !data.length) {
            unsaved = true;
            status.textContent = error
                ? `Couldn’t save: ${error.message}`
                : 'You can’t edit this subteam.';
        } else if (!unsaved) status.textContent = 'Saved';
    });

    load();
}

window.addEventListener('beforeunload', (event) => {
    if (unsaved) event.preventDefault();
});

// Runs on load, after signing in or out, and on coming back to this tab.
supabase.auth.onAuthStateChange((_event, session) => {
    const email = session?.user.email ?? '';
    // Coming back to the tab must not wipe out what someone is typing.
    if (email === shownFor) return;
    shownFor = email;
    unsaved = false;
    // Supabase can freeze if called again inside this callback, so wait.
    if (session) setTimeout(() => showPerson(email.toLowerCase()), 0);
    else {
        message(
        'Edit the Bruin Formula Racing website.',
        button('Sign in with Google', signIn, 'go'),
        );
    }
});