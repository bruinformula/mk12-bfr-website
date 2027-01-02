import { same } from './admin-page';
import { SIZES, type Tier } from './admin-logo';
import type { Logo, Sponsor, SponsorList } from './data-sponsors';

/** A sponsor, or a person or family with only a name. `group` is its size, or 'donors'. */
interface Item { group: string; value: Partial<Sponsor> & { name: string } }
/** The same thing in the three versions. Without `base` it's new, and without `mine` or `theirs` that person removed it. */
interface Row { base?: Item; mine?: Item; theirs?: Item }

export type Pick = 'mine' | 'theirs';
export interface Shown { text: string; logo?: Logo }
/** Something both people changed, each in their own way */
export interface Clash { key: string; title: string; mine: Shown; theirs: Shown }

const TIERS = Object.keys(SIZES) as Tier[];
const FIELDS = { name: 'name', href: 'website', about: 'description', logo: 'logo' } as const;
const NONE = { name: 'No name', href: 'No website', about: 'No description', logo: 'No logo' };

const itemsOf = (list: SponsorList): Item[] => [
    ...TIERS.flatMap((group) => list[group].map((value) => ({ group, value }))),
    ...list.donors.map((name) => ({ group: 'donors', value: { name } })),
];

/**
 * Finds each item of `from` in `to`. Nothing in the list has an id, so a sponsor is the one with the same name, or else
 * the same logo, or else the same website. A donor is the same line, or with `byPlace`, the line in the same place.
 */
function pair(from: Item[], to: Item[], byPlace: boolean) {
    const found = new Map<Item, Item>();
    const taken = new Set<Item>();
    const match = (keyOf: (item: Item, all: Item[], isFrom: boolean) => string | undefined) => {
        const open = new Map<string, Item>();
        for (const item of to) {
            const key = taken.has(item) ? undefined : keyOf(item, to, false);
            if (key && !open.has(key)) open.set(key, item);
        }
        // All the keys first, because they can depend on what was found before.
        const wanted = from.filter((item) => !found.has(item)).map((item) => [item, keyOf(item, from, true)] as const);
        for (const [item, key] of wanted) {
            const other = key && open.get(key);
            if (!other || taken.has(other)) continue;
            found.set(item, other);
            taken.add(other);
        }
    };
    const isDonor = ({ group }: Item) => group === 'donors';
    match((item) => `${isDonor(item)} ${item.value.name.toLowerCase()}`);
    match((item) => item.value.logo?.src);
    match((item) => item.value.href);
    if (byPlace) {
        const back = new Map([...found].map(([a, b]) => [b, a]));
        match((item, all, isFrom) => {
            if (!isDonor(item)) return undefined;
            let i = all.indexOf(item);
            let steps = 0;
            const known = (other: Item) => (isFrom ? found.has(other) : back.has(other));
            while (i >= 0 && isDonor(all[i]) && !known(all[i])) { i--; steps++; }
            const before = i >= 0 && isDonor(all[i]) ? all[i] : undefined;
            return `${before ? from.indexOf(isFrom ? before : back.get(before)!) : 'top'} ${steps}`;
        });
    }
    return found;
}

/** The rows that have to move to get from one order to the other. The rest, the longest run already in order, stay. */
function moved(before: Row[], after: Row[]) {
    const places = after.map((row) => before.indexOf(row));
    const runs: number[][] = [];
    places.forEach((place, i) => {
        const best = runs.slice(0, i).filter((run) => places[run.at(-1)!] < place).sort((a, b) => b.length - a.length)[0];
        runs.push([...best ?? [], i]);
    });
    const stay = new Set(runs.sort((a, b) => b.length - a.length)[0]);
    return new Set(after.filter((_, i) => !stay.has(i)));
}

/**
 * Combines two people's changes to `base`, the version both started from. What only one of them changed is kept.
 * What both changed differently comes back in `clashes`. Call it again with the `picks` for those.
 */
export function combine(base: SponsorList, mine: SponsorList, theirs: SponsorList, picks: Map<string, Pick> = new Map()) {
    const [b, m, t] = [base, mine, theirs].map(itemsOf);
    const clashes: Clash[] = [];
    /** Which of the two to use when they clash. Yours until someone picks. */
    const ask = (key: string, title: string, yours: Shown, others: Shown): Pick => {
        clashes.push({ key, title, mine: yours, theirs: others });
        return picks.get(key) ?? 'mine';
    };

    const inMine = pair(b, m, true);
    const inTheirs = pair(b, t, true);
    const rows: Row[] = b.map((item) => ({ base: item, mine: inMine.get(item), theirs: inTheirs.get(item) }));
    const known = new Set([...inMine.values(), ...inTheirs.values()]);
    const [newMine, newTheirs] = [m, t].map((all) => all.filter((item) => !known.has(item)));
    // Both may have added the same one.
    const twice = pair(newMine, newTheirs, false);
    const met = new Set(twice.values());
    rows.push(...newMine.map((item) => ({ mine: item, theirs: twice.get(item) })));
    rows.push(...newTheirs.filter((item) => !met.has(item)).map((item) => ({ theirs: item })));

    const kept = new Map<Row, Item>();
    rows.forEach((row, n) => {
        const { base: old, mine: my, theirs: their } = row;
        if (!my || !their) {
            const left = my ?? their;
            if (!left) return;
            if (!old) kept.set(row, left);
            else if (!same(left, old)) {
                const changed = { text: 'Keep it, with the changes', logo: left.value.logo };
                const gone = { text: 'Remove it' };
                const pick = ask(`${n}.gone`, `${old.value.name}: removed by one of you, changed by the other`, my ? changed : gone, their ? changed : gone);
                if ((pick === 'mine') === !!my) kept.set(row, left);
            }
            return;
        }
        /** Takes the one that changed. */
        const settle = <T>(was: T, yours: T, others: T, clash: () => Pick) => {
            if (same(yours, others) || same(others, was)) return yours;
            return same(yours, was) || clash() === 'theirs' ? others : yours;
        };
        const { name } = old?.value ?? my.value;
        const value = { ...my.value };
        for (const field of Object.keys(FIELDS) as (keyof typeof FIELDS)[]) {
            const show = (item: Item): Shown => (field === 'logo'
                ? { text: '', logo: item.value.logo }
                : { text: item.value[field] ?? NONE[field] });
            const chosen = settle<unknown>(old?.value[field], my.value[field], their.value[field], () =>
                ask(`${n}.${field}`, `${name}: ${my.group === 'donors' ? 'how it reads' : FIELDS[field]}`, show(my), show(their)));
            if (chosen === undefined) delete value[field];
            else Object.assign(value, { [field]: chosen });
        }
        const size = (item: Item) => ({ text: SIZES[item.group as Tier]?.name ?? '' });
        const group = settle(old?.group, my.group, their.group, () => ask(`${n}.size`, `${name}: size on the page`, size(my), size(their)))!;
        kept.set(row, { group, value });
    });

    const ordered = (group: string) => {
        const members = new Set(rows.filter((row) => kept.get(row)?.group === group));
        const orderIn = (all: Item[], which: keyof Row) => {
            const rowOf = new Map(rows.map((row) => [row[which], row]));
            return all.filter((item) => item.group === group).map((item) => rowOf.get(item)!).filter((row) => members.has(row));
        };
        const [was, my, their] = [orderIn(b, 'base'), orderIn(m, 'mine'), orderIn(t, 'theirs')];
        const common = (order: Row[]) => order.filter((row) => [was, my, their].every((all) => all.includes(row)));
        const myMoves = moved(common(was), common(my));
        const theirMoves = moved(common(was), common(their));
        const agree = common(my).every((row, i) => row === common(their)[i]);
        if (!agree && [...myMoves].some((row) => theirMoves.has(row))) {
            const what = group === 'donors' ? 'People and families' : `${SIZES[group as Tier].name} sponsors`;
            const names = (order: Row[]) => ({ text: order.filter((row) => myMoves.has(row) || theirMoves.has(row))
                .map((row) => `${kept.get(row)!.value.name} (number ${order.indexOf(row) + 1})`).join(', ') });
            if (ask(`${group}.order`, `${what}: the order`, names(my), names(their)) === 'theirs') {
                theirMoves.forEach((row) => myMoves.delete(row));
            }
        }
        // Their order, with what I moved or added put back behind whatever it follows in mine.
        const result = their.filter((row) => !myMoves.has(row));
        my.forEach((row, i) => {
            if (result.includes(row)) return;
            const before = my.slice(0, i).reverse().find((other) => result.includes(other));
            result.splice(before ? result.indexOf(before) + 1 : 0, 0, row);
        });
        return result.map((row) => kept.get(row)!.value);
    };

    const content = {
        ...Object.fromEntries(TIERS.map((tier) => [tier, ordered(tier)])),
        donors: ordered('donors').map(({ name }) => name),
    } as SponsorList;
    return { content, clashes };
}
