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

//Runs on load, and again after sign out
supabase.auth.onAuthStateChange((_event, session) => {
    if (session) {
        main.replaceChildren(`Signed in as ${session.user.email} `, button('Sign out', () => supabase.auth.signOut()));
    }
    else {
        main.replaceChildren(button('Sign in with Google', signIn));
    }
});