// The picture on each project's stamp, keyed by the project's file name in src/content/projects/.
// Coordinates: the stamp is 240 x 300, the printed area runs from 14,14 to 226,286. Keep pictures
// between y = 62 and y = 246 so they clear the value (top) and the title (bottom).
// Projects without an entry here get FALLBACK.
export const C = { carbon: '#1c2321', steel: '#7d98a1', slate: '#5e6572', powder: '#a9b4c2', platinum: '#eef1ef' };

export interface Art {
  /** Color of the printed area. */
  field: string;
  /** Color of the lettering. */
  ink: string;
  /** SVG markup, without text (web fonts don't load inside an SVG image). */
  draw: string;
}

const range = (n: number) => Array.from({ length: n }, (_, i) => i);
const line = (d: string, stroke: string, w = 1.5, extra = '') =>
  `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${extra}/>`;
const dot = (x: number, y: number, r: number, fill: string, extra = '') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" ${extra}/>`;
const box = (x: number, y: number, w: number, h: number, fill: string, r = 0, extra = '') =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" ${extra}/>`;

// Wafer on its stage, seen at an angle, with one die being exposed from above.
const stepper =
  `<ellipse cx="120" cy="204" rx="88" ry="40" fill="${C.carbon}" opacity=".28"/><ellipse cx="120" cy="194" rx="88" ry="40" fill="${C.platinum}"/>` +
  `<clipPath id="wafer"><circle r="82"/></clipPath><g transform="translate(120 194) scale(1 .455)"><g clip-path="url(#wafer)">` +
  range(9).map((r) => range(9).map((c) => (r === 4 && c === 4 ? '' : box(-94 + c * 21, -94 + r * 21, 19, 19, (r * 4 + c * 3) % 7 === 0 ? C.powder : '#d3dbdc', 1))).join('')).join('') +
  `</g></g><path d="M104 118H136L129.5 198H110.5Z" fill="#fff" opacity=".62"/>` +
  box(110.5, 189.6, 19, 8.6, C.carbon, 1) +
  box(84, 66, 72, 14, C.carbon, 2) + box(96, 82, 48, 20, C.carbon, 2) + box(104, 104, 32, 14, C.carbon, 2) +
  line('M44 122v12M38 128h12M196 122v12M190 128h12', C.platinum);

// Spike raster: each row fires a little later than the last.
const spikes =
  dot(150, 128, 50, C.slate) +
  range(12)
    .map((r) => {
      const y = 78 + r * 14;
      const ticks = range(7).map((k) => 34 + ((k * 31 + r * r * 1.7 + r * 5) % 172));
      return line(`M28 ${y + 5}H212`, '#33403d', 0.8) + ticks.map((x) => line(`M${x.toFixed(1)} ${y - 4}v8`, r === 6 ? '#fff' : C.powder, r === 6 ? 2.4 : 1.5)).join('');
    })
    .join('');

// A cloud resting on stacked flash layers.
const slab = (y: number, fill: string) => `<path d="M120 ${y}L190 ${y + 28}L120 ${y + 56}L50 ${y + 28}Z" fill="${fill}"/>`;
const cloud =
  slab(186, C.carbon) + slab(172, C.slate) + slab(158, C.steel) + slab(144, '#dfe5e6') +
  `<g fill="#fff"><circle cx="92" cy="122" r="24"/><circle cx="122" cy="104" r="33"/><circle cx="154" cy="124" r="21"/><rect x="70" y="118" width="104" height="28" rx="14"/></g>` +
  line('M120 154v14M106 158v9M134 158v9', C.carbon, 1.6);

// Instructions enter in order, run out of order.
const issue = [3, 0, 5, 1, 4, 2];
const reorder =
  issue
    .map((to, i) => {
      const [a, b] = [86 + i * 28, 86 + to * 28];
      const hot = i === 2;
      return line(`M52 ${a}C120 ${a} 120 ${b} 188 ${b}`, hot ? '#fff' : C.powder, hot ? 3 : 1.5) + dot(52, a, 6, hot ? '#fff' : C.powder) + box(182, b - 6, 12, 12, hot ? '#fff' : C.powder, 2);
    })
    .join('');

// Bit cells around a central decoder, one word line lit.
const bits = [0b10110010, 0b01101001, 0b11010110, 0b00101101, 0b10011010, 0b01110100, 0b11001011, 0b00110110];
const cells =
  bits
    .map((row, r) =>
      range(8)
        .map((c) => {
          const lit = r === 3;
          const on = (row >> c) & 1;
          return box(35 + c * 19 + (c > 3 ? 20 : 0), 76 + r * 20, 16, 16, on ? (lit ? C.carbon : C.steel) : lit ? C.powder : '#d3dadb', 2);
        })
        .join(''),
    )
    .join('') + box(113, 76, 14, 156, C.slate, 2) + line('M28 144H212', C.carbon, 1.2);

// Battery cells from above, joined by one bus bar.
const pack =
  range(5)
    .map((r) => range(r % 2 ? 4 : 5).map((c) => { const x = 48 + c * 36 + (r % 2 ? 18 : 0), y = 90 + r * 32; return dot(x, y, 15, C.platinum) + dot(x, y, 5.5, C.slate); }).join(''))
    .join('') + line('M48 90L102 122L84 154L138 186L120 218L192 218', C.carbon, 4);

// A flat sign on a staff that opens into a syntax tree.
const flat =
  range(5).map((i) => line(`M14 ${98 + i * 26}H226`, C.powder, 1)).join('') +
  line('M58 78V188C80 178 92 160 84 148C77 139 64 146 58 156', C.carbon, 4.5) +
  line('M154 98L128 150M154 98L184 150M128 150L112 202M128 150L146 202M184 150L200 202', C.slate, 1.6) +
  dot(154, 98, 9, C.carbon) + dot(128, 150, 7.5, C.steel) + dot(184, 150, 7.5, C.steel) + dot(112, 202, 6, C.slate) + dot(146, 202, 6, C.slate) + dot(200, 202, 6, C.slate);

// A bug sealed inside nested containers.
const ring = (i: number) => `<rect x="${42 + i * 15}" y="${76 + i * 15}" width="${156 - i * 30}" height="${156 - i * 30}" rx="${26 - i * 5}" fill="none" stroke="${[C.slate, C.steel, C.powder][i]}" stroke-width="1.5"/>`;
const bug =
  range(3).map(ring).join('') +
  line('M106 142L92 132M104 156H88M106 170L93 181M134 142L148 132M136 156H152M134 170L147 181M114 131L108 121M126 131L132 121', C.platinum, 2) +
  `<ellipse cx="120" cy="157" rx="17" ry="24" fill="${C.platinum}"/>` + dot(120, 134, 9, C.platinum) + line('M120 142V181', C.carbon, 2);

// An orca's tail going under a sea of grid dots.
const orca =
  dot(170, 104, 24, C.platinum) +
  `<path d="M110 216C112 176 111 154 104 136C92 134 66 126 52 98C76 98 100 104 114 122C128 104 152 98 176 98C162 126 136 134 124 136C119 154 122 176 130 216Z" fill="${C.carbon}"/>` +
  range(5).map((r) => range(12).map((c) => dot(32 + c * 16, Number((190 + r * 13 + Math.sin(c * 0.9 + r) * 3).toFixed(1)), 2.3, C.platinum)).join('')).join('');

// Two friends on a rope bridge between misty peaks.
const bridge =
  dot(152, 104, 30, '#fff') +
  `<path d="M14 170L58 112L92 158L130 122L176 172L226 128V286H14Z" fill="${C.steel}" opacity=".55"/>` +
  `<path d="M14 150L46 134L74 184L84 286H14ZM226 142L196 150L172 190L160 286H226Z" fill="${C.slate}"/>` +
  `<path d="M14 246L70 226L130 250L226 220V286H14Z" fill="${C.carbon}"/>` +
  line('M62 166Q120 206 182 172', C.carbon, 2) + line('M58 148Q120 186 188 156', C.carbon, 0.9) +
  line('M80 159v17M100 167v18M120 171v18M140 169v18M160 164v15', C.carbon, 0.9) +
  line('M106 183v-13M134 183v-13', C.carbon, 5) + dot(106, 162, 4, C.carbon) + dot(134, 162, 4, C.carbon) + line('M108 175Q120 184 132 175', '#fff', 1.4);

// Used by projects without their own picture: a sun over still water.
const still = dot(120, 124, 46, C.platinum) + range(5).map((i) => line(`M${44 + i * 9} ${190 + i * 11}H${196 - i * 9}`, C.platinum, 1.6)).join('');
export const FALLBACK: Art = { field: C.steel, ink: C.platinum, draw: still };

export const ART: Record<string, Art> = {
  'hacker-fab-stepper': { field: C.steel, ink: '#ffffff', draw: stepper },
  'neutnn-rfic': { field: C.carbon, ink: C.platinum, draw: spikes },
  'cloudfs-myftl': { field: C.powder, ink: C.carbon, draw: cloud },
  'ooo-cpu': { field: C.slate, ink: C.platinum, draw: reorder },
  'sram-45nm': { field: '#e3e8e8', ink: C.carbon, draw: cells },
  'gaucho-racing-acu': { field: C.steel, ink: '#ffffff', draw: pack },
  'c-flat-compiler': { field: '#e3e8e8', ink: C.carbon, draw: flat },
  cvex: { field: C.carbon, ink: C.platinum, draw: bug },
  orcaduino: { field: C.slate, ink: C.platinum, draw: orca },
  'live-or-die': { field: '#cdd5dc', ink: C.carbon, draw: bridge },
};
