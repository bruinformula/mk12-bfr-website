import './base.css';
import { supabase } from './supabase';

const main = document.querySelector('main')!;

function button(label: string, onClick: () => void) {
    const el = document.createElement('button');
    el.type = 'button';
    el.className = 'go';
    el.textContent = label;
    el.addEventListener('click', onClick);
    return el;
}

async function signIn() {
    const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: { redirectTo: `${location.origin}/admin.html` },
    });
    if (error) main.append(error.message);
}

const signOut = () => button('Sign out', () => supabase.auth.signOut());

async function showPerson() {
    const { data, error } = await supabase.from('people').select('name, role, subteam').maybeSingle();
    if (error) main.replaceChildren(`Something went wrong ${error.message}`, signOut());
    else if (!data) main.replaceChildren('You don\'t have access yet. Ask a director or lead to add you. ', signOut());
    else main.replaceChildren(`${data.name}, ${data.role}${data.subteam ? `, ${data.subteam}` : ''}`, signOut());
}

//Runs on load, and again after sign out
supabase.auth.onAuthStateChange((_event, session) => {
    if (session) {
        setTimeout(showPerson, 0);
    }
    else {
        main.replaceChildren(button('Sign in with Google', signIn));
    }
});