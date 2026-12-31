import { supabase } from "./supabase";
import { TEAMS } from "./data-teams";

const ROLES: Record<string, string> = {
    director: 'Director',
    committee_head: 'Committee head',
    lead: 'Lead',
    re: 'RE',
};

/** Directors and committee heads can edit every page. */
export const canEditAll = (role: string) =>
    role === 'director' || role === 'committee_head';

/** Who can edit. Only directors get it */
export function peoplePage(me: string) {
    const page = document.createElement('section');
    page.className = 'editor';
    page.innerHTML = `
        <h2>Who can edit</h2>
        <ul class="who"></ul>
        <form class="who__add">
            <h2>Add someone</h2>
            <label>Name
                <input name="name" type="text" maxlength="80" required>
            </label>
            <label>Team email
                <input name="email" type="email" required
                    pattern="[^@]+@bruinracing[.]org"
                    title="An address ending in @bruinracing.org">
            </label>
            <label>Role <select name="role"></select></label>
            <label>Subteam <select name="subteam"></select></label>
            <div class="editor__save">
                <button class="go" type="submit">Add</button>
                <p role="status"></p>
            </div>
        </form>`;
    
    const list = page.querySelector('ul')!;
    const form = page.querySelector('form')!;
    const name = form?.querySelector<HTMLInputElement>('[name=name]')!;
    const email = form?.querySelector<HTMLInputElement>('[name=email]')!;
    const role = form?.querySelector<HTMLInputElement>('[name=role]')!;
    const subteam = form?.querySelector<HTMLInputElement>('[name=subteam]')!;
    const add = form?.querySelector('button')!;
    const status = form.querySelector('[role=status]')!;

    role.append(
        ...Object.entries(ROLES).map(([id, text]) => new Option(text, id)),
    );
    role.value = 'lead';
    subteam.append(...TEAMS.map((t) => new Option(t.name, t.id)));
    //Directors can edit every subteam, so they don't have one.
    const matchRole = () => {
        subteam.closest('label')!.hidden = canEditAll(role.value);
    };
    role.addEventListener('change', matchRole);
    matchRole();

    async function load() {
        const { data, error } = await supabase
            .from('people')
            .select('email, name, role, subteam')
            .order('name');
        if (error) {
            status.textContent = `Couldn't load the list: ${error.message}`;
            return;
        }
        list.replaceChildren(...data.map((person) => {
            const row = document.createElement('li');
            const words = document.createElement('div');
            const who = document.createElement('p');
            const details = document.createElement('p');
            const team = TEAMS.find((t) => t.id === person.subteam);
            who.textContent = person.name;
            details.className = 'label';
            details.textContent = [ROLES[person.role], team?.name, person.email]
                .filter(Boolean)
                .join(', ');
            words.append(who, details);
            row.append(words);
            if (person.email !== me) {
                const remove = document.createElement('button');
                remove.type = 'button';
                remove.className = 'key';
                remove.textContent = 'Remove';
                remove.setAttribute('aria-label', `Remove ${person.name}`);
                remove.addEventListener('click', () => {
                    removePerson(person.email, person.name);
                });
                row.append(remove);
            }
            return row;
        }));
    }

    async function removePerson(address: string, called: string) {
        const question = `Remove ${called}? They won’t be able to edit anymore.`;
        if (!confirm(question)) return;
        const { data, error } = await supabase
        .from('people')
        .delete()
        .eq('email', address)
        .select('email');
        // Without permission, no rows change and there is no error.
        if (error) status.textContent = `Couldn’t remove: ${error.message}`;
        else if (!data.length) status.textContent = `Couldn’t remove ${called}.`;
        else status.textContent = `Removed ${called}`;
        await load();
    }

    form.addEventListener('submit', async (event) => {
        event.preventDefault();
        add.disabled = true;
        status.textContent = 'Adding';
        const called = name.value.trim();
        const { error } = await supabase.from('people').insert({
            name: called,
            email: email.value.trim().toLowerCase(),
            role: role.value,
            subteam: canEditAll(role.value) ? null : subteam.value,
        });
        add.disabled = false;
        if (error) {
            // 23505 is the database's code for a duplicate.
            status.textContent = error.code === '23505'
                ? 'That email is already on the list.'
                : `Couldn’t add: ${error.message}`;
            return;
        }
        name.value = email.value = '';
        status.textContent = `Added ${called}`;
        await load();
    });
    load();
    return page;
}