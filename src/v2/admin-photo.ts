import { supabase } from './supabase';

/** What the website saves for each photo: a file in the photos bucket, and words for people who can't see it. */
export interface SavedPhoto { src: string; alt: string }

/** `safe` is how much of the width and height every screen shows, measured from 360 to 2560 pixels wide. */
export interface Shape { ratio: number; width: number; safe: [number, number] }
export const SHAPES: Record<string, Shape> = {
    main: { ratio: 3 / 2, width: 1920, safe: [0.43, 0.55] },
    step: { ratio: 4 / 5, width: 1080, safe: [1, 0.53] },
    person: { ratio: 4 / 5, width: 960, safe: [1, 1] },
};
export const PHOTO_TYPES = ['image/jpeg', 'image/png'];
/** The bucket's limit, in 0007_photos.sql. */
const MOST_BYTES = 2097152;
const MOST_WORDS = 200;

/**
 * Opens a popup to crop and describe a photo, then uploads it into the page's folder.
 * Without a file, it only changes the description of `old`. Gives nothing back if they cancel.
 */
export async function askPhoto(folder: string, shape: Shape, file?: File, old?: SavedPhoto) {
    const dialog = document.createElement('dialog');
    dialog.className = 'crop';
    dialog.setAttribute('aria-labelledby', 'crop-title');
    dialog.innerHTML = `
        <form>
            <h2 id="crop-title">${file ? 'Crop the photo' : 'Describe the photo'}</h2>
            ${file ? `
            <div class="crop__frame" tabindex="0" role="group" aria-label="Photo position. Move it with the arrow keys.">
                <img alt="" draggable="false">
                <i aria-hidden="true"></i>
            </div>
            <p class="label" id="crop-hint"></p>
            <div class="crop__zoom">
                <label>Zoom <input name="zoom" type="range" min="-2" max="2" step="0.01" value="0"></label>
                <button class="key" type="button">Fill the frame</button>
            </div>` : ''}
            <label>Description, for people who can’t see the photo
                <textarea name="alt" rows="2" maxlength="${MOST_WORDS}" required placeholder="Two members sanding a wing mold in the shop"></textarea>
            </label>
            <div class="crop__end">
                <p role="status"></p>
                <button class="key" type="button">Cancel</button>
                <button class="go" type="submit">${file ? 'Use photo' : 'Save description'}</button>
            </div>
        </form>`;
    const form = dialog.querySelector('form')!;
    const alt = dialog.querySelector('textarea')!;
    const status = dialog.querySelector('[role=status]')!;
    const cancel = dialog.querySelector<HTMLButtonElement>('.crop__end .key')!;
    const use = dialog.querySelector<HTMLButtonElement>('.go')!;
    alt.value = old?.alt ?? '';

    document.body.append(dialog);
    dialog.showModal();
    let cut: (() => Promise<Blob>) | undefined;
    let address = '';
    if (file) {
        address = URL.createObjectURL(file);
        use.disabled = true;
        cropper(dialog, shape, address).then((ready) => {
            cut = ready;
            use.disabled = false;
        }, () => { status.textContent = 'This file couldn’t be opened. Try another JPEG or PNG.'; });
    }

    const answer = await new Promise<SavedPhoto | undefined>((done) => {
        let sending = false;
        cancel.addEventListener('click', () => dialog.close());
        dialog.addEventListener('close', () => done(undefined));
        dialog.addEventListener('cancel', (event) => {
            if (sending) event.preventDefault();
        });
        form.addEventListener('submit', async (event) => {
            event.preventDefault();
            const words = alt.value.replace(/\s+/g, ' ').trim();
            if (!words) {
                status.textContent = 'Write a description first.';
                alt.focus();
                return;
            }
            if (!cut) {
                if (old) done({ alt: words, src: old.src });
                return;
            }
            sending = true;
            use.disabled = cancel.disabled = true;
            status.textContent = 'Uploading';
            try {
                done({ alt: words, src: await upload(folder, await cut()) });
            } catch (error) {
                status.textContent = `Not uploaded: ${(error as Error).message}`;
            }
            sending = false;
            use.disabled = cancel.disabled = false;
        });
    });
    dialog.close();
    dialog.remove();
    if (address) URL.revokeObjectURL(address);
    return answer;
}

/**
 * Lets the photo be moved and zoomed behind the frame, past its edges too. What's left empty is see-through.
 * Gives back a function that cuts out what's in the frame.
 */
async function cropper(dialog: HTMLElement, { ratio, width, safe }: Shape, address: string) {
    const frame = dialog.querySelector<HTMLElement>('.crop__frame')!;
    const img = frame.querySelector('img')!;
    const slider = dialog.querySelector<HTMLInputElement>('[name=zoom]')!;
    const hint = dialog.querySelector('#crop-hint')!;
    frame.style.setProperty('--ratio', String(ratio));
    const guide = frame.querySelector('i')!;
    guide.hidden = safe[0] === 1 && safe[1] === 1;
    guide.style.width = `${safe[0] * 100}%`;
    guide.style.height = `${safe[1] * 100}%`;

    img.src = address;
    await img.decode();
    const full = { w: img.naturalWidth, h: img.naturalHeight };
    /** How much of the photo fits the frame with no empty space, in the photo's own pixels. */
    const filled = Math.min(full.w, full.h * ratio);
    /** The middle of the frame, in the photo's own pixels. */
    let x = full.w / 2;
    let y = full.h / 2;
    /** 0 fills the frame. Each step of 1 doubles or halves the photo. */
    let zoom = 0;

    /** What the frame holds. It sticks to the photo's edges when it's close, so no thin gap is left by accident. */
    function held() {
        const w = filled / 2 ** (Math.abs(zoom) < 0.04 ? 0 : zoom);
        const h = w / ratio;
        const stick = (start: number, size: number, end: number) => {
            if (Math.abs(start) < size * 0.03) return 0;
            return Math.abs(start + size - end) < size * 0.03 ? end - size : start;
        };
        return { w, h, left: stick(x - w / 2, w, full.w), top: stick(y - h / 2, h, full.h) };
    }

    function place() {
        zoom = Math.min(2, Math.max(-2, zoom));
        // The middle of the frame stays on the photo, so it can't get lost.
        x = Math.min(full.w, Math.max(0, x));
        y = Math.min(full.h, Math.max(0, y));
        const { w, h, left, top } = held();
        img.style.width = `${(full.w / w) * 100}%`;
        img.style.left = `${(-left / w) * 100}%`;
        img.style.top = `${(-top / h) * 100}%`;
        slider.value = String(zoom);
        const words = ['Drag to move, pinch or use the slider to zoom.'];
        if (!guide.hidden) words.push('Screens cut this photo differently. The bright part always shows, so keep faces there.');
        if (w < width / 2) words.push('It may look blurry this close: zoom out or use a bigger photo.');
        hint.textContent = words.join(' ');
    }

    /** Moves by pixels on the screen. */
    function move(right: number, down: number) {
        const size = held().w / frame.clientWidth;
        x -= right * size;
        y -= down * size;
    }
    /** Zooms, and keeps what's under the fingers or the mouse where it is. */
    function zoomAt(change: number, at: { clientX: number; clientY: number }) {
        const box = frame.getBoundingClientRect();
        const right = at.clientX - box.left - box.width / 2;
        const down = at.clientY - box.top - box.height / 2;
        move(-right, -down);
        zoom = Math.min(2, Math.max(-2, zoom + change));
        move(right, down);
    }
    /** Starts the next move from what's on the screen. */
    function settle() {
        const { w, h, left, top } = held();
        x = left + w / 2;
        y = top + h / 2;
    }

    // One finger or the mouse moves the photo. Two fingers move and zoom it.
    const fingers = new Map<number, { clientX: number; clientY: number }>();
    const middle = () => {
        const all = [...fingers.values()];
        const clientX = all.reduce((sum, f) => sum + f.clientX, 0) / all.length;
        const clientY = all.reduce((sum, f) => sum + f.clientY, 0) / all.length;
        return { clientX, clientY, apart: Math.hypot(all[0].clientX - clientX, all[0].clientY - clientY) };
    };
    frame.addEventListener('pointerdown', (event) => {
        if (event.button || fingers.size === 2) return;
        frame.setPointerCapture(event.pointerId);
        fingers.set(event.pointerId, event);
        frame.classList.add('is-held');
    });
    frame.addEventListener('pointermove', (event) => {
        if (!fingers.has(event.pointerId)) return;
        const before = middle();
        fingers.set(event.pointerId, event);
        const now = middle();
        move(now.clientX - before.clientX, now.clientY - before.clientY);
        if (before.apart && now.apart) zoomAt(Math.log2(now.apart / before.apart), now);
        place();
    });
    ['pointerup', 'pointercancel'].forEach((type) => {
        frame.addEventListener(type, (event) => {
            if (!fingers.delete((event as PointerEvent).pointerId)) return;
            settle();
            frame.classList.toggle('is-held', fingers.size > 0);
        });
    });

    // On a trackpad, browsers send a pinch as scrolling with Ctrl held. Two fingers without a pinch move the photo.
    frame.addEventListener('wheel', (event) => {
        event.preventDefault();
        const lines = event.deltaMode ? 16 : 1;
        if (event.ctrlKey || event.metaKey) {
            // A mouse wheel turns in big jumps, so each one counts for less.
            zoomAt(Math.max(-0.25, Math.min(0.25, -event.deltaY * lines * 0.012)), event);
        } else move(-event.deltaX * lines, -event.deltaY * lines);
        place();
    }, { passive: false });
    // Safari on a Mac has events of its own for a pinch. On an iPhone they come on top of the fingers, which already count.
    let scale = 1;
    ['gesturestart', 'gesturechange'].forEach((type) => {
        frame.addEventListener(type, (event) => {
            event.preventDefault();
            const pinch = event as MouseEvent & { scale: number };
            if (type === 'gesturechange' && !fingers.size) {
                zoomAt(Math.log2(pinch.scale / scale), pinch);
                place();
            }
            scale = pinch.scale;
        });
    });

    frame.addEventListener('keydown', (event) => {
        const step = frame.clientWidth / 40;
        const [right, down, closer] = {
            ArrowLeft: [-1, 0, 0], ArrowRight: [1, 0, 0], ArrowUp: [0, -1, 0], ArrowDown: [0, 1, 0],
            '+': [0, 0, 1], '=': [0, 0, 1], '-': [0, 0, -1],
        }[event.key] ?? [0, 0, 0];
        if (event.metaKey || event.ctrlKey || (!right && !down && !closer)) return;
        event.preventDefault();
        move(right * step, down * step);
        zoom += closer * 0.1;
        place();
    });
    slider.addEventListener('input', () => {
        zoom = Number(slider.value);
        place();
    });
    dialog.querySelector('.crop__zoom button')!.addEventListener('click', () => {
        x = full.w / 2;
        y = full.h / 2;
        zoom = 0;
        place();
    });
    place();

    return async () => {
        const { w, left, top } = held();
        const canvas = document.createElement('canvas');
        const save = (type: string) => new Promise<Blob | null>((done) => {
            canvas.toBlob(done, type, 0.82);
        });
        // Never bigger than the photo itself.
        let size = Math.min(width, w);
        for (let tries = 0; tries < 4; tries++) {
            canvas.width = Math.round(size);
            canvas.height = Math.round(size / ratio);
            const pen = canvas.getContext('2d')!;
            pen.imageSmoothingQuality = 'high';
            const by = canvas.width / w;
            pen.drawImage(img, -left * by, -top * by, full.w * by, full.h * by);
            // A new file drawn from pixels, so the location and camera details don't come along.
            let blob = await save('image/webp');
            if (blob?.type !== 'image/webp') {
                // Safari can't make WebP. JPEG is far smaller than PNG, but only PNG can be see-through.
                const { data } = pen.getImageData(0, 0, canvas.width, canvas.height);
                const clear = data.some((value, i) => i % 4 === 3 && value < 250);
                blob = await save(clear ? 'image/png' : 'image/jpeg');
            }
            if (!blob) break;
            if (blob.size <= MOST_BYTES) return blob;
            // Rare: too big, so draw it again at about the size that fits.
            size *= Math.sqrt(MOST_BYTES / blob.size) * 0.95;
        }
        throw new Error('this browser couldn’t save the photo.');
    };
}

/** Every photo gets a new random name, because drafts and older versions may still use the last one. */
export async function upload(folder: string, photo: Blob) {
    const ending = { 'image/webp': 'webp', 'image/png': 'png' }[photo.type] ?? 'jpg';
    const path = `${folder}/${crypto.randomUUID()}.${ending}`;
    const { error } = await supabase.storage.from('photos').upload(path, photo, {
        contentType: photo.type,
        cacheControl: '31536000',
    });
    if (error) throw error;
    return path;
}
