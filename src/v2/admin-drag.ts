import { reducedMotion } from './contract';

interface Moves {
    /** What scrolls. Its children are a heading, a list and an Add button for each group. */
    list: HTMLElement;
    /** Whether a group has room. */
    canLand: (group: string) => boolean;
    land: (group: string, at: number) => void;
    /** The row after the list was drawn again. */
    landed: () => HTMLElement | null;
}

/** How close to the edge the pointer starts scrolling the list, and how fast at most, in pixels a frame. */
const EDGE = 70;
const FASTEST = 16;

/**
 * Lets `row` be dragged up and down by its `handles`, also into another group. Nothing in the page moves until it's let go:
 * the rows, headings and buttons it passes only slide out of its way.
 */
export function dragRows([grip, ...others]: HTMLElement[], row: HTMLElement, { list, canLand, land, landed }: Moves) {
    const start = (event: PointerEvent) => {
        const handle = event.currentTarget as HTMLElement;
        // On touch, only the grip drags, so a finger anywhere else still scrolls.
        if (event.button || !event.isPrimary || (handle !== grip && event.pointerType === 'touch')) return;
        // Keeps the browser from selecting text. That also stops it from focusing the handle.
        event.preventDefault();
        grip.focus({ preventScroll: true });
        handle.setPointerCapture(event.pointerId);

        const middleOf = (el: Element) => {
            const { top, height } = el.getBoundingClientRect();
            return top + height / 2 + list.scrollTop;
        };
        const stops = [...list.querySelectorAll<HTMLElement>('[data-top], [data-row], [data-add]')];
        const middles = stops.map(middleOf);
        const from = stops.indexOf(row);
        const height = row.offsetHeight;
        const grabbed = event.clientY + list.scrollTop;
        const home = middles[from];
        let pointer = event.clientY;
        /** Where it would land, counted in `stops`. */
        let to = from;
        let frame = 0;

        const groupOf = ({ dataset }: HTMLElement) => dataset.top ?? dataset.add ?? dataset.row!.split('.')[0];
        /** Under a heading, above an Add button, or beside another row, in a group with room. */
        const fits = (at: number) => at === from
            || (!(at > from ? stops[at].dataset.add : stops[at].dataset.top) && canLand(groupOf(stops[at])));

        function follow() {
            const { top, bottom } = list.getBoundingClientRect();
            const near = Math.max(0, pointer - (bottom - EDGE)) - Math.max(0, top + EDGE - pointer);
            if (near) list.scrollTop += Math.sign(near) * Math.min(FASTEST, Math.abs(near) / 4);

            const first = list.firstElementChild!;
            const lowest = middles[middles.length - 1] - home;
            const by = Math.max(middleOf(first) - home, Math.min(lowest, pointer + list.scrollTop - grabbed));
            row.style.transform = `translateY(${by}px)`;
            to = from;
            while (to < stops.length - 1 && home + by + height / 2 > middles[to + 1]) to++;
            if (to === from) while (to > 0 && home + by - height / 2 < middles[to - 1]) to--;
            while (!fits(to)) to += to > from ? -1 : 1;
            stops.forEach((el, i) => {
                if (el === row) return;
                const shift = i > from && i <= to ? -height : i < from && i >= to ? height : 0;
                el.style.transform = shift ? `translateY(${shift}px)` : '';
            });
            frame = requestAnimationFrame(follow);
        }

        const off = new AbortController();
        function end(keep: boolean) {
            off.abort();
            cancelAnimationFrame(frame);
            const was = row.getBoundingClientRect().top;
            list.classList.remove('is-sorting');
            row.classList.remove('is-held');
            stops.forEach((el) => { el.style.transform = ''; });
            // Undo can draw the list again in the middle of a drag. Then this row is gone.
            if (keep && to !== from && row.isConnected) {
                const group = groupOf(stops[to]);
                const isRow = stops[to].dataset.row;
                const beside = Number(isRow?.split('.')[1]);
                const size = stops.filter((el) => el.dataset.row && groupOf(el) === group).length;
                // Past a row further down, it goes below it. In its own group, the gap it left already counts for that.
                const below = to > from && group !== groupOf(row) ? 1 : 0;
                land(group, isRow ? beside + below : to > from ? 0 : size);
            }
            const now = landed();
            if (!now || reducedMotion()) return;
            const gap = was - now.getBoundingClientRect().top;
            now.animate([{ transform: `translateY(${gap}px)` }, { transform: 'none' }], { duration: 180, easing: 'cubic-bezier(.2, .8, .2, 1)' });
        }

        const { signal } = off;
        handle.addEventListener('pointermove', (e) => { pointer = e.clientY; }, { signal });
        handle.addEventListener('pointerup', () => end(true), { signal });
        handle.addEventListener('pointercancel', () => end(false), { signal });
        handle.addEventListener('lostpointercapture', () => end(false), { signal });
        document.addEventListener('keydown', (e) => {
            if (e.key !== 'Escape') return;
            e.preventDefault();
            end(false);
        }, { signal });
        list.classList.add('is-sorting');
        row.classList.add('is-held');
        frame = requestAnimationFrame(follow);
    };
    [grip, ...others].forEach((handle) => handle.addEventListener('pointerdown', start));
}
