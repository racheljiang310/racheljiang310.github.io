// Builds a stamp: perforated paper, picture and lettering. The same stamp is drawn as SVG on the page
// (Stamp.astro) and as a texture for the 3D deck (scenes/StampDeck.jsx), so the two always match.
import { ART, FALLBACK } from './art';

export const W = 240;
export const H = 300;
const PAPER = '#fbfcfb';

export interface StampInfo {
  /** The project's file name. */
  id: string;
  /** Short name printed at the bottom. */
  name: string;
  /** The stamp's "price": a number or word that sums the project up. */
  value?: string;
}

/** Outline with a row of round notches along every side. */
export const OUTLINE = (() => {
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

const lettering = ({ name, value }: StampInfo) =>
  [
    { text: value ?? '', x: 27, y: 49, size: 25, weight: 300, track: 0.02, end: false },
    { text: 'RACHEL JIANG', x: 213, y: 40, size: 7.5, weight: 400, track: 0.16, end: true },
    { text: name.toUpperCase(), x: 27, y: 271, size: 13, weight: 400, track: 0.1, end: false },
  ].filter((l) => l.text);

const escape = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');

export function stampSvg(info: StampInfo, letters = true) {
  const art = ART[info.id] ?? FALLBACK;
  const text = lettering(info)
    .map(
      (l) =>
        // Letter spacing also trails the last letter, so right-aligned text is nudged back by one space.
        `<text x="${l.x + (l.end ? l.size * l.track : 0)}" y="${l.y}" font-size="${l.size}" font-weight="${l.weight}" letter-spacing="${(l.size * l.track).toFixed(2)}"${l.end ? ' text-anchor="end"' : ''}>${escape(l.text)}</text>`,
    )
    .join('');
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" aria-hidden="true">` +
    `<path d="${OUTLINE}" fill="${PAPER}"/><rect x="14" y="14" width="212" height="272" fill="${art.field}"/>${art.draw}` +
    (letters ? `<g fill="${art.ink}" font-family="Outfit, sans-serif">${text}</g>` : '') +
    `</svg>`
  );
}

/** Paints the stamp on a canvas. Lettering is drawn separately because web fonts don't load inside an SVG image. */
export async function paintStamp(info: StampInfo, width = 640) {
  const img = new Image();
  img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(stampSvg(info, false))}`;
  await Promise.all([img.decode(), document.fonts.load('300 25px Outfit'), document.fonts.load('400 13px Outfit')]);
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = (width * H) / W;
  const g = canvas.getContext('2d')!;
  g.drawImage(img, 0, 0, canvas.width, canvas.height);
  g.scale(width / W, width / W);
  g.fillStyle = (ART[info.id] ?? FALLBACK).ink;
  for (const l of lettering(info)) {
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
