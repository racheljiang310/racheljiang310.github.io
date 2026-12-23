// The Research deck: brings postcards to the front, and opens them. The front card's scene is live; the others rest.
const root = document.getElementById('research')!;
const deck = root.querySelector<HTMLElement>('.cards')!;
const title = root.querySelector<HTMLAnchorElement>('.deck-title')!;
const note = root.querySelector<HTMLElement>('.deck-context')!;
const rows = new Map([...root.querySelectorAll<HTMLElement>('.deck-list li')].map((li) => [li.dataset.id!, li]));
const cards = new Map([...deck.querySelectorAll<HTMLElement>('.card')].map((c) => [c.dataset.id!, c]));
const ids = [...cards.keys()];
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const href = (id: string) => rows.get(id)!.querySelector('a')!.href;

let front = ids.find((id) => !cards.get(id)!.inert) ?? ids[0];
let opening = false;

function show(id: string, dir = 1) {
  if (id === front || opening) return;
  const leaving = cards.get(front)!;
  const start = getComputedStyle(leaving).transform;
  front = id;
  ids.forEach((key, i) => {
    const depth = (i - ids.indexOf(front) + ids.length) % ids.length;
    cards.get(key)!.style.setProperty('--d', String(depth));
    cards.get(key)!.inert = depth > 0;
  });
  if (!calm) {
    // The old front card slides off to the side, then tucks in at the back.
    leaving.animate(
      [
        { transform: start === 'none' ? 'translate(0, 0)' : start, zIndex: 20, easing: 'cubic-bezier(0.4, 0, 0.6, 1)' },
        { transform: `translate(${-46 * dir}%, 3%) rotate(${-5 * dir}deg)`, zIndex: 20, offset: 0.48, easing: 'cubic-bezier(0.4, 0, 0.3, 1)' },
        { transform: `translate(${-44 * dir}%, 2.8%) rotate(${-4.7 * dir}deg)`, zIndex: 0, offset: 0.5, easing: 'cubic-bezier(0.4, 0, 0.3, 1)' },
        { transform: getComputedStyle(leaving).transform, zIndex: 0 },
      ],
      { duration: 760 },
    );
  }
  update();
}
const step = (by: number) => show(ids[(ids.indexOf(front) + by + ids.length) % ids.length], Math.sign(by));

function update() {
  const row = rows.get(front)!;
  title.href = href(front);
  title.textContent = row.querySelector('b')!.textContent;
  note.textContent = row.querySelector('small')!.textContent;
  rows.forEach((li, id) => li.classList.toggle('now', id === front));
}

function open(id: string) {
  if (opening) return;
  const wait = id !== front && !calm ? 620 : 0;
  show(id);
  opening = true;
  setTimeout(() => {
    // Leave a still of the scene for the next page to show until its own copy is running.
    const box = cards.get(id)!.querySelector<HTMLElement & { still?: () => string }>('.stage');
    try {
      const still = box?.still?.();
      if (still) sessionStorage.setItem(`still:${id}`, still);
    } catch {}
    location.href = href(id);
  }, wait);
}
addEventListener('pageshow', (e) => e.persisted && (opening = false));

// Click the front card to open it, or the edge of one behind to bring it forward. On touch, swipe to browse.
let from: { x: number; y: number } | null = null;
let moved = false;
deck.addEventListener('pointerdown', (e) => ((from = { x: e.clientX, y: e.clientY }), (moved = false)));
addEventListener('pointermove', (e) => from && Math.hypot(e.clientX - from.x, e.clientY - from.y) > 8 && (moved = true));
addEventListener('pointerup', (e) => {
  const dx = from ? e.clientX - from.x : 0;
  if (from && e.pointerType !== 'mouse' && Math.abs(dx) > 40) step(dx < 0 ? 1 : -1);
  from = null;
});
addEventListener('pointercancel', () => (from = null));
deck.addEventListener('click', (e) => {
  if (moved) return;
  if ((e.target as Element).closest('.card')) open(front);
  else step(1);
});

root.addEventListener('click', (e) => {
  const a = (e.target as Element).closest<HTMLAnchorElement>('.deck-list a, .deck-title');
  if (!a || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  e.preventDefault();
  open(ids.find((id) => href(id) === a.href)!);
});
root.querySelectorAll<HTMLButtonElement>('[data-step]').forEach((b) => b.addEventListener('click', () => step(Number(b.dataset.step))));
root.querySelector('.deck')!.addEventListener('keydown', (e) => {
  const by = { ArrowLeft: -1, ArrowRight: 1 }[(e as KeyboardEvent).key];
  if (by) step(by);
});
update();
