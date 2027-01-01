import { upload } from './admin-photo';
import { button, tidy } from './admin-page';
import { BUCKET, type Logo, type Sponsor, type SponsorList } from './data-sponsors';

export type Tier = Exclude<keyof SponsorList, 'donors'>;
/** Size is the only thing that shows the tier, so that's what the editor calls it. `most` is in 0009_sponsors.sql too. */
export const SIZES: Record<Tier, { name: string; most: number }> = {
    first: { name: 'Largest', most: 10 },
    second: { name: 'Medium', most: 60 },
    third: { name: 'Small', most: 100 },
};
/** The same limits as the database, in 0009_sponsors.sql. Change both together. */
const MOST = { name: 80, href: 300, about: 160 };
const ADDRESS = /^https?:\/\/([a-z0-9-]+\.)+[a-z]{2,}([/?#][^\s"<>]*)?$/i;
const TYPES = ['image/svg+xml', 'image/png', 'image/webp', 'image/jpeg'];
/** Enough for the largest size on a sharp screen. */
const LONGEST = 1100;

/** Uploaded logos need the bucket's address in front. The ones that came with the site don't. */
export const addressOf = ({ src }: Logo) => (src.startsWith('/') ? src : BUCKET + src);

interface Cut { file: Blob; w: number; h: number; blurry: boolean }

/** Cuts off the empty space, so every logo really gets the same area. White counts as empty: the poster is white. */
async function cutOut(chosen: File): Promise<Cut> {
    const address = URL.createObjectURL(chosen);
    try {
        const img = new Image();
        img.src = address;
        await img.decode();
        const longest = Math.max(img.naturalWidth, img.naturalHeight);
        if (!longest) throw new Error('This file doesn’t say how big it is. Try a PNG.');
        // An SVG is sharp at any size.
        const vector = chosen.type === 'image/svg+xml';
        const by = vector ? 2000 / longest : Math.min(1, 2000 / longest);
        const whole = document.createElement('canvas');
        whole.width = Math.max(1, Math.round(img.naturalWidth * by));
        whole.height = Math.max(1, Math.round(img.naturalHeight * by));
        const pen = whole.getContext('2d', { willReadFrequently: true })!;
        pen.imageSmoothingQuality = 'high';
        pen.drawImage(img, 0, 0, whole.width, whole.height);

        const { data } = pen.getImageData(0, 0, whole.width, whole.height);
        let [left, top, right, bottom] = [whole.width, whole.height, -1, -1];
        for (let i = 0; i < data.length; i += 4) {
            if (data[i + 3] < 12 || Math.min(data[i], data[i + 1], data[i + 2]) > 246) continue;
            const x = (i / 4) % whole.width;
            const y = Math.floor(i / 4 / whole.width);
            left = Math.min(left, x);
            right = Math.max(right, x);
            top = Math.min(top, y);
            bottom = Math.max(bottom, y);
        }
        if (right < 0) throw new Error('This logo is white, so it wouldn’t show on the white page. Use the version in color or black.');

        const [w, h] = [right - left + 1, bottom - top + 1];
        const smaller = Math.min(1, LONGEST / Math.max(w, h));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(w * smaller));
        canvas.height = Math.max(1, Math.round(h * smaller));
        const out = canvas.getContext('2d')!;
        out.imageSmoothingQuality = 'high';
        out.drawImage(whole, left, top, w, h, 0, 0, canvas.width, canvas.height);
        // Safari can't make WebP and gives a PNG instead. Both can be see-through.
        const file = await new Promise<Blob | null>((done) => { canvas.toBlob(done, 'image/webp', 0.92); });
        if (!file) throw new Error('This browser couldn’t save the logo.');
        return { file, w: canvas.width, h: canvas.height, blurry: !vector && Math.max(w, h) < 400 };
    } finally {
        URL.revokeObjectURL(address);
    }
}

/** Opens a popup to add a sponsor, or to change `old`. Sizes in `full` can't be chosen. Gives nothing back if they cancel. */
export async function askSponsor(tier: Tier, full: Tier[], old?: Sponsor) {
    const dialog = document.createElement('dialog');
    dialog.className = 'crop';
    dialog.setAttribute('aria-labelledby', 'sponsor-title');
    dialog.innerHTML = `
        <form novalidate>
            <h2 id="sponsor-title">${old ? 'Change this sponsor' : 'Add a sponsor'}</h2>
            <div class="logo"><img alt="" hidden><p class="label">No logo yet</p></div>
            <div class="logo__choose"><p class="label" id="logo-hint">SVG is best. A large PNG works too. Empty space around the logo is cut off for you.</p></div>
            <label>Name <input name="name" type="text" maxlength="${MOST.name}" autocomplete="off"></label>
            <label>Size on the page <select name="tier"></select></label>
            <label>Website, if they have one <input name="href" type="text" inputmode="url" maxlength="${MOST.href}" autocomplete="off" placeholder="https://"></label>
            <label>What they do, in one plain sentence (optional)
                <textarea name="about" rows="2" maxlength="${MOST.about}" placeholder="Makes test and measurement equipment."></textarea>
            </label>
            <div class="crop__end"><p role="status"></p></div>
        </form>`;
    const form = dialog.querySelector('form')!;
    const field = <T extends HTMLElement = HTMLInputElement>(name: string) => form.querySelector<T>(`[name=${name}]`)!;
    const [name, href] = [field('name'), field('href')];
    const about = field<HTMLTextAreaElement>('about');
    const size = field<HTMLSelectElement>('tier');
    const status = form.querySelector('[role=status]')!;
    const img = form.querySelector('img')!;
    const none = form.querySelector<HTMLElement>('.logo p')!;
    const say = (text: string) => { status.textContent = text; };

    size.append(...Object.entries(SIZES).map(([id, { name: text, most }]) => {
        // Changing a sponsor without moving it always fits.
        const noRoom = full.includes(id as Tier) && !(old && id === tier);
        const option = new Option(noRoom ? `${text} (full, ${most} at most)` : text, id);
        option.disabled = noRoom;
        return option;
    }));
    size.value = tier;
    name.value = old?.name ?? '';
    href.value = old?.href ?? '';
    about.value = old?.about ?? '';

    let cut: Cut | undefined;
    let shown = '';
    function show(address: string) {
        img.src = address;
        img.hidden = false;
        none.hidden = true;
    }
    if (old) show(addressOf(old.logo));

    const pick = button(old ? 'Replace logo' : 'Choose a logo', () => {
        const input = document.createElement('input');
        input.type = 'file';
        input.accept = TYPES.join();
        input.addEventListener('change', () => { if (input.files?.[0]) take(input.files[0]); });
        input.click();
    });
    pick.setAttribute('aria-describedby', 'logo-hint');
    form.querySelector('.logo__choose')!.prepend(pick);

    /** Only the newest file counts, if they choose another before the first is ready. */
    let newest: File | undefined;
    async function take(file: File) {
        if (!TYPES.includes(file.type)) {
            say('Choose an SVG, PNG, WebP or JPEG.');
            return;
        }
        newest = file;
        use.disabled = true;
        say('Opening the logo');
        try {
            const ready = await cutOut(file);
            if (!dialog.open || newest !== file) return;
            cut = ready;
            if (shown) URL.revokeObjectURL(shown);
            shown = URL.createObjectURL(ready.file);
            show(shown);
            say(ready.blurry ? 'This logo is small, so it may look blurry. Use a bigger one if you can.' : '');
        } catch (error) {
            if (newest !== file) return;
            // A file the browser can't read fails with a message that wouldn't help anyone.
            say(error instanceof DOMException ? 'This file couldn’t be opened. Try another one.' : (error as Error).message);
        }
        use.disabled = false;
    }
    // A logo can be dropped anywhere on the popup.
    ['dragover', 'drop'].forEach((type) => dialog.addEventListener(type, (event) => event.preventDefault()));
    dialog.addEventListener('drop', (event) => {
        const file = event.dataTransfer?.files[0];
        if (file && !sending) take(file);
    });

    let sending = false;
    const cancel = button('Cancel', () => {});
    const use = button(old ? 'Done' : 'Add sponsor', () => {}, 'go');
    use.type = 'submit';
    form.querySelector('.crop__end')!.append(cancel, use);

    document.body.append(dialog);
    dialog.showModal();
    (old ? name : pick).focus();

    // Until Done, these changes live only in the popup.
    function warnBeforeLeaving(event: BeforeUnloadEvent) {
        if (dialog.open && (cut || use.disabled || size.value !== tier ||
            name.value !== (old?.name ?? '') || href.value !== (old?.href ?? '') ||
            about.value !== (old?.about ?? ''))) event.preventDefault();
    }
    window.addEventListener('beforeunload', warnBeforeLeaving);

    const answer = await new Promise<{ sponsor: Sponsor; tier: Tier } | undefined>((done) => {
        cancel.addEventListener('click', () => dialog.close());
        dialog.addEventListener('close', () => done(undefined));
        dialog.addEventListener('cancel', (event) => {
            if (sending) event.preventDefault();
        });
        form.addEventListener('submit', async (event) => {
            event.preventDefault();
            if (sending || use.disabled) return;
            const stop = (el: HTMLElement, text: string) => { say(text); el.focus(); };
            const called = tidy(name.value);
            const words = tidy(about.value);
            let link = href.value.trim();
            if (link && !/^[a-z][a-z0-9+.-]*:/i.test(link)) link = `https://${link}`;
            if (!cut && !old) return stop(pick, 'Choose a logo first.');
            if (!called) return stop(name, 'Write their name first.');
            if (link && (!ADDRESS.test(link) || !URL.canParse(link) || link.length > MOST.href)) {
                return stop(href, 'That isn’t a web address. It should look like https://example.com');
            }
            sending = true;
            use.disabled = cancel.disabled = pick.disabled = true;
            try {
                if (cut) say('Uploading');
                const logo = cut ? { src: await upload('sponsors', cut.file), w: cut.w, h: cut.h } : old!.logo;
                done({
                    sponsor: { name: called, ...(link && { href: link }), ...(words && { about: words }), logo },
                    tier: size.value as Tier,
                });
            } catch (error) {
                say(`Not uploaded: ${(error as Error).message}`);
            }
            sending = false;
            use.disabled = cancel.disabled = pick.disabled = false;
        });
    });
    window.removeEventListener('beforeunload', warnBeforeLeaving);
    dialog.close();
    dialog.remove();
    if (shown) URL.revokeObjectURL(shown);
    return answer;
}
