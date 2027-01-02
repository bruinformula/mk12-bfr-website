import { addressOf } from './admin-logo';
import type { Clash, Pick, Shown } from './admin-merge';
import { button, shortName } from './admin-page';
import { supabase } from './supabase';

/** How often to look whether someone else published, in milliseconds. Coming back to the tab looks too. */
const LOOK_EVERY = 30_000;

/** Who published a version: "Kay", or "You" from another tab. */
export async function publisherOf(page: string, version: number, me: string) {
    const { data } = await supabase
        .from('page_history').select('published_by').eq('page', page).eq('version', version).maybeSingle();
    const name = data ? shortName(data.published_by, me) : 'someone else';
    return name.charAt(0).toUpperCase() + name.slice(1);
}

/**
 * Calls `tell` when someone publishes this page while it's open in `desk`. `known` is the version on the screen, or
 * undefined while that's about to change. If `tell` says no, it's called again later.
 */
export function watchForOthers(page: string, desk: HTMLElement, known: () => number | undefined, tell: (version: number) => Promise<boolean>) {
    const off = new AbortController();
    let told = 0;
    let looking = false;
    async function look() {
        if (!desk.isConnected) {
            clearInterval(timer);
            off.abort();
            return;
        }
        if (looking || document.hidden || !known()) return;
        looking = true;
        try {
            const { data } = await supabase.from('pages').select('version').eq('id', page).maybeSingle();
            const mine = known();
            if (data && mine && desk.isConnected && data.version > Math.max(mine, told) && await tell(data.version)) told = data.version;
        } finally {
            looking = false;
        }
    }
    const timer = setInterval(look, LOOK_EVERY);
    document.addEventListener('visibilitychange', look, { signal: off.signal });
}

/** Shows what both people changed, side by side. Gives back a pick for each, or nothing if they cancel. */
export async function askWhich(clashes: Clash[], who: string) {
    const dialog = document.createElement('dialog');
    dialog.className = 'crop clash';
    dialog.setAttribute('aria-labelledby', 'clash-title');
    dialog.innerHTML = `
        <form>
            <h2 id="clash-title"></h2>
            <p class="label">Everything else from both of you is kept. Nothing is published until you choose.</p>
            <div class="crop__end"></div>
        </form>`;
    const form = dialog.querySelector('form')!;
    dialog.querySelector('h2')!.textContent = clashes.length === 1
        ? `${who} changed the same thing. Which one should stay?`
        : `${who} changed the same ${clashes.length} things. Which ones should stay?`;
    const end = form.querySelector('.crop__end')!;

    const option = (name: string, value: Pick, whose: string, { text, logo }: Shown) => {
        const label = document.createElement('label');
        const input = document.createElement('input');
        input.type = 'radio';
        input.name = name;
        input.value = value;
        input.required = true;
        const words = document.createElement('span');
        const by = document.createElement('b');
        by.textContent = whose;
        words.append(by, text);
        label.append(input, words);
        if (logo) {
            const img = document.createElement('img');
            img.src = addressOf(logo);
            img.alt = text ? '' : `${whose} logo`;
            const frame = document.createElement('span');
            frame.className = 'logo logo--small';
            frame.append(img);
            label.append(frame);
        }
        return label;
    };
    for (const { key, title, mine, theirs } of clashes) {
        const set = document.createElement('fieldset');
        const legend = document.createElement('legend');
        legend.textContent = title;
        set.append(legend, option(key, 'mine', 'Yours', mine), option(key, 'theirs', who === 'You' ? 'Other tab' : who, theirs));
        end.before(set);
    }
    const cancel = button('Cancel', () => dialog.close());
    const use = button('Publish', () => {}, 'go');
    use.type = 'submit';
    end.append(cancel, use);

    document.body.append(dialog);
    dialog.showModal();
    const picks = await new Promise<Map<string, Pick> | undefined>((done) => {
        dialog.addEventListener('close', () => done(undefined));
        form.addEventListener('submit', (event) => {
            event.preventDefault();
            done(new Map([...new FormData(form)] as [string, Pick][]));
        });
    });
    dialog.close();
    dialog.remove();
    return picks;
}
