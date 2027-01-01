/** One thing someone did. `what` finishes the sentence "Undid: ". */
interface Step<T> { before: T; after: T; what: string; typing?: string }

const MOST_STEPS = 100;
/** Typing in the same place counts as one step, until a pause this long. */
const PAUSE = 1000;

/**
 * Everything done since the page was opened, so it can be undone and done again. Both editors use it.
 * It keeps copies of the whole content, and never touches the database.
 */
export class Steps<T> {
    private past: Step<T>[] = [];
    private future: Step<T>[] = [];
    private typedAt = 0;

    /** What the buttons would undo and redo. Empty when there's nothing. */
    get undoes() { return this.past.at(-1)?.what; }
    get redoes() { return this.future.at(-1)?.what; }

    /** `typing` says where someone is typing. Leave it out for anything that's always a step of its own. */
    add(before: T, after: T, what: string, typing?: string) {
        if (alike(before, after)) return;
        const last = this.past.at(-1);
        const now = Date.now();
        if (typing && last?.typing === typing && !this.future.length && now - this.typedAt < PAUSE) {
            last.after = structuredClone(after);
            // Typed and deleted again: nothing happened.
            if (alike(last.before, last.after)) this.past.pop();
        } else {
            this.past.push({ before: structuredClone(before), after: structuredClone(after), what, typing });
            if (this.past.length > MOST_STEPS) this.past.shift();
        }
        this.typedAt = now;
        this.future = [];
    }

    /** The next thing typed starts a new step. */
    pause() { this.typedAt = 0; }

    /** Gives back how things should be now, and what was undone or redone. */
    go(way: Way) {
        const [from, to] = way === 'undo' ? [this.past, this.future] : [this.future, this.past];
        const step = from.pop();
        if (!step) return undefined;
        to.push(step);
        this.pause();
        return {
            content: structuredClone(way === 'undo' ? step.before : step.after),
            words: `${way === 'undo' ? 'Undid' : 'Redid'}: ${step.what}`,
        };
    }

    clear() {
        this.past = [];
        this.future = [];
    }
}

export type Way = 'undo' | 'redo';
const alike = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

/** Sets a button to what it would do next, with the words for pointing at it. */
export function label(button: HTMLButtonElement, name: string, what: string | undefined, off: boolean) {
    button.disabled = off || !what;
    button.title = what ? `${name}: ${what}` : '';
}

/** Cmd+Z and Shift+Cmd+Z, or with Ctrl. Ctrl+Y too, as on Windows. */
function wayOf(event: KeyboardEvent): Way | undefined {
    if (!(event.metaKey || event.ctrlKey) || event.altKey) return undefined;
    const key = event.key.toLowerCase();
    if (key === 'z') return event.shiftKey ? 'redo' : 'undo';
    return key === 'y' && event.ctrlKey ? 'redo' : undefined;
}

/**
 * Listens for the shortcuts in `doc`, which is the editor's own page or the one in its frame.
 * They replace the browser's undo, which forgets everything each time the page is drawn again.
 * A popup's fields keep the browser's.
 */
export function listenForUndo(doc: Document, desk: HTMLElement, go: (way: Way) => void) {
    const off = new AbortController();
    const act = (event: Event, way: Way | undefined) => {
        if (!desk.isConnected) off.abort();
        else if (way && !desk.hidden && !document.querySelector('dialog[open]')) {
            event.preventDefault();
            go(way);
        }
    };
    doc.addEventListener('keydown', (event) => act(event, wayOf(event)), { signal: off.signal });
    // Undo from the browser's Edit menu, or from shaking an iPhone.
    doc.addEventListener('beforeinput', (event) => {
        act(event, ({ historyUndo: 'undo', historyRedo: 'redo' } as const)[event.inputType as 'historyUndo']);
    }, { signal: off.signal });
}

/** Where two versions first differ, as a path like parts.2.name. A photo or a whole row counts as one thing. */
export function whereChanged(from: any, to: any): string {
    for (const key of new Set([...Object.keys(to), ...Object.keys(from)])) {
        const [a, b] = [from[key], to[key]];
        if (alike(a, b)) continue;
        if (!Array.isArray(a) || !Array.isArray(b)) return key;
        const i = b.findIndex((row, n) => !alike(row, a[n]));
        // Something was taken off the end, so the row that's now last is the closest.
        const at = i < 0 ? b.length - 1 : i;
        if (at < 0) return key;
        const inside = a.length === b.length && typeof b[at] === 'object' ? `.${whereChanged(a[at], b[at])}` : '';
        return `${key}.${at}${inside}`;
    }
    return '';
}

/** Where the cursor belongs after `from` turned into `to`: right behind what changed. */
export function cursorAfter(from: string, to: string) {
    let same = 0;
    while (same < Math.min(from.length, to.length) && from.at(-1 - same) === to.at(-1 - same)) same++;
    return to.length - same;
}
