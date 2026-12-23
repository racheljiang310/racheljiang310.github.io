// A project's stamp: perforated paper, picture and lettering.
import { ART, FALLBACK } from './art';
import { PAPER, type Piece } from './piece';

const W = 240;
const H = 300;

export interface StampInfo {
  /** The project's file name. */
  id: string;
  /** Short name printed at the bottom. */
  name: string;
  /** The stamp's "price": a number or word that sums the project up. */
  value?: string;
}

/** Outline with a row of round notches along every side. */
const OUTLINE = (() => {
  const r = 4.3;
  const step = 15;
  const side = (n: number, at: (v: number) => string, dir: 1 | -1) =>
    Array.from({ length: n - 1 }, (_, i) => {
      const c = dir === 1 ? (i + 1) * step : (n - 1 - i) * step;
      return `L${at(c - dir * r)}A${r} ${r} 0 0 0 ${at(c + dir * r)}`;
    }).join('');
  const [nx, ny] = [W / step, H / step];
  return (
    `M0 0${side(nx, (v) => `${v} 0`, 1)}L${W} 0${side(ny, (v) => `${W} ${v}`, 1)}L${W} ${H}` +
    `${side(nx, (v) => `${v} ${H}`, -1)}L0 ${H}${side(ny, (v) => `0 ${v}`, -1)}Z`
  );
})();

export function stampPiece({ id, name, value }: StampInfo): Piece {
  const art = ART[id] ?? FALLBACK;
  return {
    w: W,
    h: H,
    ink: art.ink,
    art: `<path d="${OUTLINE}" fill="${PAPER}"/><rect x="14" y="14" width="212" height="272" fill="${art.field}"/>${art.draw}`,
    letters: [
      { text: value ?? '', x: 27, y: 49, size: 25, weight: 300, track: 0.02 },
      { text: 'RACHEL JIANG', x: 213, y: 40, size: 7.5, weight: 400, track: 0.16, end: true },
      { text: name.toUpperCase(), x: 27, y: 271, size: 13, weight: 400, track: 0.1 },
    ],
  };
}
