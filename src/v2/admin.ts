import './base.css';
import './admin.css';
import { supabase } from './supabase';
import { TEAMS } from './data-teams';
import { editing, pageEditor } from './admin-page';
import { canEditAll, peoplePage } from './admin-people';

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
    const all = canEditAll(person.role);
    const pages = [pageEditor(TEAMS.filter((t) => all || t.id === person.subteam), email)];
    if (all) pages.push(peoplePage(email));

    const top = document.createElement('div');
    top.className = 'admin__top';
    const who = document.createElement('p');
    who.className = 'label';
    who.textContent = `Website editor: ${person.name}`;
    top.append(who);
    if (all) {
        const tabs = ['Pages', 'People'].map((label, i) => button(label, () => open(i)));
        //Hiding a page keeps whatever is typed in it.
        const open = (chosen: number) => {
            pages.forEach((page, i) => { page.hidden = i !== chosen; });
            tabs.forEach((tab, i) => {
                tab.setAttribute('aria-pressed', String(i === chosen));
            });
        };
        top.append(...tabs);
        open(0);
    }
    top.append(signOut());
    main.replaceChildren(top, ...pages);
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
    // Supabase can freeze if called again inside this callback, so wait.
    if (session) setTimeout(() => showPerson(email.toLowerCase()), 0);
    else {
        message(
        'Edit the Bruin Formula Racing website.',
        button('Sign in with Google', signIn, 'go'),
        );
    }
});