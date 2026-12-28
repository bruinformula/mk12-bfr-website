import './base.css';
import { supabase } from './supabase';

const main = document.querySelector('main')!;

//temp
fetch(`${import.meta.env.VITE_SUPABASE_URL}/auth/v1/settings`, {
    headers: { apikey: import.meta.env.VITE_SUPABASE_KEY },
})
.then((r) => { main.textContent = r.ok ? 'Connected' : `Failed: ${r.status}`; })
.catch(() => { main.textContent = `Could not reach Supabase`; });

console.log(supabase);