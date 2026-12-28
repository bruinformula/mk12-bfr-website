import type { CarId, Type } from './cars';

// The rules of a battle. Nothing here draws or waits.

export type MoveId = 'bump' | 'launch' | 'regen' | 'downforce' | 'air';
export interface Move { name: string; type?: Type; power: number; uses?: number; heals?: number; /** Half of the other car's hits miss for this many turns. */ haze?: number }
export const MOVES: Record<MoveId, Move> = {
  bump: { name: 'Bump', power: 4 },
  launch: { name: 'Launch', type: 'POWER', power: 6 },
  regen: { name: 'Regen', power: 0, heals: 6, uses: 3 },
  downforce: { name: 'Downforce', type: 'AERO', power: 6 },
  air: { name: 'Dirty Air', power: 0, haze: 2, uses: 2 },
};
const TYPES: Record<CarId, Type> = { mk7: 'GRIP', mk8: 'AERO', mk11: 'POWER' };
const KNOWN: Record<CarId, MoveId[]> = { mk11: ['bump', 'launch', 'regen'], mk8: ['bump', 'downforce', 'air'], mk7: ['bump'] };
/** What each type is good against. */
const BEATS: Record<Type, Type> = { POWER: 'AERO', AERO: 'GRIP', GRIP: 'POWER' };

export interface Fighter { car: CarId; level: number; hp: number; most: number; moves: { id: MoveId; left: number }[]; /** Turns left of having trouble hitting. */ haze: number }
export const mostAt = (level: number) => 20 + (level - 5) * 3;
export function fighter(car: CarId, level: number): Fighter {
  return { car, level, hp: mostAt(level), most: mostAt(level), haze: 0, moves: KNOWN[car].map((id) => ({ id, left: MOVES[id].uses ?? Infinity })) };
}
/** 1 is a good match, -1 a bad one. */
export const match = (move: Move, against: CarId) => (!move.type ? 0 : BEATS[move.type] === TYPES[against] ? 1 : BEATS[TYPES[against]] === move.type ? -1 : 0);

export type Outcome = { kind: 'hit'; damage: number; match: number } | { kind: 'miss' } | { kind: 'heal'; by: number } | { kind: 'haze' };
/** Uses a move and changes both cars. */
export function use(a: Fighter, b: Fighter, id: MoveId, random = Math.random): Outcome {
  const move = MOVES[id];
  const slot = a.moves.find((m) => m.id === id)!;
  slot.left--;
  if (move.heals) { const by = Math.min(move.heals, a.most - a.hp); a.hp += by; return { kind: 'heal', by }; }
  if (move.haze) { b.haze = move.haze; return { kind: 'haze' }; }
  if (a.haze > 0) { a.haze--; if (random() < 0.5) return { kind: 'miss' }; }
  const m = match(move, b.car);
  const base = (move.power + a.level - 5) * (m > 0 ? 1.5 : m < 0 ? 2 / 3 : 1);
  const damage = Math.max(1, Math.round(base * (0.85 + random() * 0.3)));
  b.hp = Math.max(0, b.hp - damage);
  return { kind: 'hit', damage, match: m };
}
/** Your rival likes its own type of move, and doesn't blow dirty air at a car that already has it. */
export function choose(a: Fighter, b: Fighter, random = Math.random): MoveId {
  const free = a.moves.filter((m) => m.left > 0 && !(MOVES[m.id].haze && b.haze));
  const own = free.filter((m) => MOVES[m.id].type);
  const from = own.length && random() < 0.5 ? own : free;
  return from[Math.floor(random() * from.length)].id;
}
