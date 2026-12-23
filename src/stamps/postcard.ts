// A paper's postcard: its colors, and the small flat picture used in lists. (The large postcard shows a live scene:
// components/Postcard.astro.) Pictures are keyed by the paper's file name in src/content/research/.
// Coordinates: the card is 420 x 280, the printed area runs from 14,14 to 406,266. Keep the top left clear
// for the headline number and the bottom left for the name. Papers without a picture get FALLBACK_CARD.
import { C, box, dot, line, range, type Art } from './art';
import { PAPER, type Piece } from './piece';

export interface CardInfo {
  /** The paper's file name. */
  id: string;
  /** Short name printed at the bottom. */
  name: string;
  /** Headline number, and a few words under it. */
  value: string;
  caption?: string;
}

// A radio wave comes in on the left and leaves as spikes.
const wave = (amp: number, len: number, shift: number) =>
  'M14 ' +
  range(48)
    .map((i) => {
      const x = 14 + i * 4;
      const fade = Math.min(1, (202 - x) / 60);
      return `${i ? 'L' + x + ' ' : ''}${(168 + Math.sin(x / len + shift) * amp * fade).toFixed(1)}`;
    })
    .join('');
const signal =
  dot(306, 142, 68, C.slate) +
  line(wave(42, 13, 0), C.platinum, 2) + line(wave(30, 9, 1), C.steel, 1.4) + line(wave(20, 19, 2), C.powder, 1.2) +
  range(11)
    .map((r) => {
      const y = 82 + r * 14;
      const ticks = range(7).map((k) => 212 + ((k * 29 + r * r * 2.3 + r * 7) % 178));
      return line(`M206 ${y}H394`, '#33403d', 0.8) + ticks.map((x) => line(`M${x.toFixed(1)} ${y - 4.5}v9`, r === 6 ? '#fff' : C.powder, r === 6 ? 2.6 : 1.5)).join('');
    })
    .join('');

// Exposing a wafer tile by tile.
const tiles =
  `<ellipse cx="282" cy="200" rx="112" ry="46" fill="${C.carbon}" opacity=".28"/><ellipse cx="282" cy="189" rx="112" ry="46" fill="${C.platinum}"/>` +
  `<clipPath id="wafer-wide"><circle r="105"/></clipPath><g transform="translate(282 189) scale(1 .41)"><g clip-path="url(#wafer-wide)">` +
  range(9).map((r) => range(9).map((c) => {
    const done = r >= 2 && r <= 4 && c >= 2 && c <= 6 && (r < 4 || c < 4);
    return r === 4 && c === 4 ? '' : box(-107 + c * 24, -107 + r * 24, 22, 22, done ? C.steel : '#d3dbdc', 1);
  }).join('')).join('') +
  `</g></g><path d="M264 98H300L293 193H271Z" fill="#fff" opacity=".6"/>` + box(271, 184.5, 22, 9, C.carbon, 1) +
  box(242, 46, 80, 14, C.carbon, 2) + box(255, 62, 54, 20, C.carbon, 2) + box(264, 84, 36, 14, C.carbon, 2) +
  line('M172 128v14M165 135h14M392 128v14M385 135h14', C.platinum);

const FALLBACK_CARD: Art = {
  field: C.powder,
  ink: C.carbon,
  draw: dot(300, 122, 54, C.platinum) + range(5).map((i) => line(`M${214 + i * 10} ${196 + i * 11}H${386 - i * 10}`, C.platinum, 1.8)).join(''),
};
const CARDS: Record<string, Art> = {
  'neutnn-rfic': { field: C.carbon, ink: C.platinum, draw: signal },
  'hacker-fab-stepper': { field: C.steel, ink: '#ffffff', draw: tiles },
};

export const cardArt = (id: string) => CARDS[id] ?? FALLBACK_CARD;

export function cardPiece({ id, name, value, caption = '' }: CardInfo): Piece {
  const art = cardArt(id);
  return {
    w: 420,
    h: 280,
    ink: art.ink,
    art: `<rect width="420" height="280" rx="4" fill="${PAPER}"/><rect x="14" y="14" width="392" height="252" fill="${art.field}"/>${art.draw}`,
    letters: [
      { text: value, x: 30, y: 66, size: 42, weight: 300, track: 0 },
      { text: caption, x: 32, y: 88, size: 12.5, weight: 400, track: 0.03 },
      { text: name.toUpperCase(), x: 32, y: 249, size: 14, weight: 400, track: 0.1 },
    ],
  };
}
