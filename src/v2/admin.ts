import './base.css';
import './admin.css';
import { supabase } from './supabase';
import { TEAMS } from './data-teams';
import { homePage } from './admin-home';
import { editing, pageEditor } from './admin-page';
import { canEditAll, peoplePage } from './admin-people';
import { sponsorsEditor } from './admin-sponsors';

interface Person { name: string; role: string; subteam: string | null }

const main = document.querySelector('main')!;
/** Whose page is showing. Undefined until we know who is signed in. */
let shownFor: string | undefined;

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
    if (!editing.unsaved || confirm('Sign out without saving your changes?')) {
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
        showEditor(data, email);
    }
}

/** This only decides what to show. The database decides what can be published. */
function showEditor(person: Person, email: string) {
    const top = document.createElement('div');
    top.className = 'admin__top';
    const who = document.createElement('p');
    who.className = 'label';
    who.textContent = `Website editor: ${person.name}`;
    top.append(who);
    const own = TEAMS.find((t) => t.id === person.subteam);
    if (canEditAll(person.role)) showPages(top, email, [...TEAMS.map((t) => t.id), 'sponsors'], true);
    // Business looks after the sponsors too.
    else if (own?.id === 'business') showPages(top, email, ['business', 'sponsors'], false);
    else if (own) main.replaceChildren(top, pageEditor(own, email));
    top.append(signOut());
}

/** A list of the pages in `ids`, for anyone with more than one. Directors and committee heads get the people too. */
function showPages(top: HTMLElement, email: string, ids: string[], withPeople: boolean) {
    const people = withPeople ? peoplePage(email) : undefined;
    /** The list or the page that's open */
    let pages: HTMLElement;
    let opened: string | null = null;

    const tabs = (people ? ['Pages', 'People'] : []).map((label, i) => button(label, () => openTab(i)));
    top.append(...tabs);
    function openTab(chosen: number) {
        // Hiding a page keeps whatever is typed in it.
        pages.hidden = chosen !== 0;
        if (people) people.hidden = chosen !== 1;
        tabs.forEach((tab, i) => {
            tab.setAttribute('aria-pressed', String(i === chosen));
        })
    }

    /** An open popup has work in it that isn't saved either. */
    const popup = () => document.querySelector<HTMLDialogElement>('dialog[open]');

    /** Shows what the address asks for: admin.html?page=software, or the list */
    function show() {
        const asked = new URLSearchParams(location.search).get('page');
        opened = ids.find((id) => id === asked) ?? null;
        const team = TEAMS.find((t) => t.id === opened);
        const leave = () => go('admin.html');
        editing.unsaved = false;
        // Leaving was confirmed. Close even during an upload, when Escape is disabled.
        popup()?.close();
        document.title = 'Editor | Bruin Formula Racing';
        if (team) pages = pageEditor(team, email, leave);
        else if (opened) pages = sponsorsEditor(email, leave);
        else pages = homePage(email, ids, (id) => go(`?page=${id}`));
        main.replaceChildren(top, pages, ...(people ? [people] : []));
        openTab(0);
        window.scrollTo(0, 0);
    }

    function go(address: string) {
        const left = opened;
        history.pushState(null, '', address);
        show();
        // For the keyboard: on the page you came back from or the first button.
        const next = pages.querySelector<HTMLElement>(`[href="?page=${left}"]`) ?? pages.querySelector('button');
        next?.focus();
    }

    //browser's back and forward buttons
    window.onpopstate = () => {
        if ((!editing.unsaved && !popup()) || confirm('Leave without saving your changes?')) show();
        else history.pushState(null, '', `?page=${opened}`);
    };
    show();
}

window.addEventListener('beforeunload', (event) => {
    if (editing.unsaved) event.preventDefault();
});

// Runs on load, after signing in or out, and on coming back to this tab.
supabase.auth.onAuthStateChange((_event, session) => {
    const email = session?.user.email ?? '';
    // Coming back to the tab must not wipe out what someone is typing.
    if (email === shownFor) return;
    shownFor = email;
    editing.unsaved = false;
    window.onpopstate = null;
    // Supabase can freeze if called again inside this callback, so wait.
    if (session) setTimeout(() => showPerson(email.toLowerCase()), 0);
    else {
        message(
        'Edit the Bruin Formula Racing website.',
        button('Sign in with Google', signIn, 'go'),
        );
    }
});
