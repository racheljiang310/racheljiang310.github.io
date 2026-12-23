// A printed piece of paper (a stamp or a postcard). The same piece is drawn as SVG on the page and as a
// texture for the 3D stamp deck (scenes/StampDeck.jsx), so the two always match.
export const PAPER = '#fbfcfb';

export interface Letters {
  text: string;
  x: number;
  y: number;
  size: number;
  weight: number;
  /** Letter spacing, in ems. */
  track: number;
  /** Right-aligned to x. */
  end?: boolean;
}
export interface Piece {
  w: number;
  h: number;
  /** Color of the lettering. */
  ink: string;
  /** SVG markup of the paper and picture, without text. */
  art: string;
  letters: Letters[];
}

const escape = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');

export function pieceSvg({ w, h, ink, art, letters }: Piece, withLetters = true) {
  const text = letters
    .filter((l) => l.text)
    .map(
      (l) =>
        // Letter spacing also trails the last letter, so right-aligned text is nudged back by one space.
        `<text x="${l.x + (l.end ? l.size * l.track : 0)}" y="${l.y}" font-size="${l.size}" font-weight="${l.weight}" letter-spacing="${(l.size * l.track).toFixed(2)}"${l.end ? ' text-anchor="end"' : ''}>${escape(l.text)}</text>`,
    )
    .join('');
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" aria-hidden="true">${art}` +
    (withLetters ? `<g fill="${ink}" font-family="Outfit, sans-serif">${text}</g>` : '') +
    `</svg>`
  );
}

/** Paints a piece on a canvas. Lettering is drawn separately because web fonts don't load inside an SVG image. */
export async function paintPiece(piece: Piece, width: number) {
  const { w, h, ink, letters } = piece;
  const img = new Image();
  img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(pieceSvg(piece, false))}`;
  await Promise.all([img.decode(), document.fonts.load('300 25px Outfit'), document.fonts.load('400 13px Outfit')]);
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = Math.round((width * h) / w);
  const g = canvas.getContext('2d')!;
  g.drawImage(img, 0, 0, canvas.width, canvas.height);
  g.scale(width / w, width / w);
  g.fillStyle = ink;
  for (const l of letters) {
    g.font = `${l.weight} ${l.size}px Outfit, sans-serif`;
    const gap = l.size * l.track;
    const widths = [...l.text].map((ch) => g.measureText(ch).width + gap);
    let x = l.end ? l.x + gap - widths.reduce((a, b) => a + b, 0) : l.x;
    [...l.text].forEach((ch, i) => {
      g.fillText(ch, x, l.y);
      x += widths[i];
    });
  }
  return canvas;
}
