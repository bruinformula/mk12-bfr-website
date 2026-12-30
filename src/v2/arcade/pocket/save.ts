import type { MapId } from './maps';
import type { Dir } from './people';

// One saved game, kept in the browser.

export interface State {
  you: string;
  rival: string;
  /** Where you are. */
  at: { map: MapId; x: number; y: number; dir: Dir };
  /** Blake and Palm have told you there is only one car left. */
  told: boolean;
  /** The sheet is off. */
  lifted: boolean;
  /** Mk 11 is yours. */
  car: boolean;
  /** How the race against your rival went. */
  race: 'won' | 'lost' | null;
  level: number;
  /** Zip ties in your bag. */
  ties: number;
  /** How much Mk 11 likes you. */
  trust: number;
}
const KEY = 'arcade-pocket';
export const fresh = (): State => ({ you: 'ROOKIE', rival: 'BLAKE', at: { map: 'room', x: 3, y: 4, dir: 'down' }, told: false, lifted: false, car: false, race: null, level: 5, ties: 0, trust: 0 });
/** Some browsers block storage. The game then simply starts over each time. */
export function save(s: State) { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* Storage is blocked. */ } }
export function load(): State | null {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) ?? 'null') as State | null;
    return s && typeof s.you === 'string' && ['room', 'town', 'shop'].includes(s.at?.map) ? { ...fresh(), ...s } : null;
  } catch { return null; }
}
