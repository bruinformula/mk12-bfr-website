import { shortName } from './admin-page';
import { TEAMS } from './data-teams';
import { supabase } from './supabase';

/** The pages someone can edit, with who last published each. `ids` says which. */
export function homePage(me: string, ids: string[], openPage: (id: string) => void) {
    const home = document.createElement('section');
    home.className = 'editor';
    const status = document.createElement('p');
    status.setAttribute('role', 'status');
    const details = new Map<string, HTMLElement>();

    const groups = [
        { name: 'Subteams', pages: TEAMS.filter((t) => !t.committee) },
        { name: 'Committees', pages: TEAMS.filter((t) => t.committee) },
        { name: 'Other pages', pages: [{ id: 'sponsors', name: 'Sponsors' }] },
    ];
    for (const { name, pages } of groups) {
        const mine = pages.filter(({ id }) => ids.includes(id));
        if (!mine.length) continue;
        const title = document.createElement('h2');
        title.textContent = name;
        const list = document.createElement('ul');
        list.className = 'who';
        list.append(...mine.map((team) => {
            const row = document.createElement('li');
            const link = document.createElement('a');
            link.className = 'plain';
            link.href = `?page=${team.id}`;
            link.textContent = team.name;
            link.addEventListener('click', (event) => {
                // Cmd-click still opens a new tab.
                if (event.metaKey || event.ctrlKey || event.shiftKey) return;
                event.preventDefault();
                openPage(team.id);
            });
            const detail = document.createElement('p');
            detail.className = 'label';
            details.set(team.id, detail);
            row.append(link, detail);
            return row;
        }));
        home.append(title, list);
    }
    home.prepend(status);

    async function load() {
        status.textContent = 'Loading';
        // Each page with its newest published version and its drafts.
        const { data, error } = await supabase
            .from('pages')
            .select('id, page_history(published_by, published_at), drafts(slot)')
            .order('published_at', { referencedTable: 'page_history', ascending: false })
            .limit(1, { referencedTable: 'page_history' });
        if (error) {
            status.textContent = `Couldn’t load who published what: ${error.message}`;
            return;
        }
        status.textContent = 'Choose a page to edit.';
        for (const { id, page_history: [last], drafts } of data) {
            const words = [last
                ? `Published by ${shortName(last.published_by, me)}, ${new Date(last.published_at).toLocaleDateString(undefined, { dateStyle: 'medium' })}`
                : 'Not edited yet'];
            if (drafts.length) words.push(drafts.length === 1 ? '1 draft' : `${drafts.length} drafts`);
            const detail = details.get(id);
            if (detail) detail.textContent = words.join('. ');
        }
    }
    load();
    return home;
}
