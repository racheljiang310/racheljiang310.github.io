// Connects a section's deck to its caption, buttons and list, and opens pages.
import { decks, type DeckName } from './deck';

export function wireDeck(name: DeckName) {
  const deck = decks[name];
  const root = document.getElementById(name)!;
  const stage = root.querySelector<HTMLElement>('.deck-stage')!;
  const flat = root.querySelector<HTMLElement>('.deck-front')!;
  const title = root.querySelector<HTMLAnchorElement>('.deck-title')!;
  const context = root.querySelector<HTMLElement>('.deck-context')!;
  const rows = new Map([...root.querySelectorAll<HTMLElement>('.deck-list li')].map((li) => [li.dataset.id!, li]));
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const link = (id: string) => rows.get(id)!.querySelector('a')!;

  // Keep the caption, the flat piece and the list in step with the deck.
  deck.listen(() => {
    const id = deck.opening ?? deck.hover ?? deck.front;
    if (title.href !== link(id).href) {
      title.href = link(id).href;
      title.textContent = link(id).querySelector('b')!.textContent;
      context.textContent = link(id).querySelector('small')!.textContent;
    }
    const top = deck.opening ?? deck.front;
    if (flat.dataset.id !== top) {
      flat.dataset.id = top;
      flat.replaceChildren(link(top).querySelector('.piece')!.cloneNode(true));
    }
    rows.forEach((li, key) => li.classList.toggle('now', key === id));
    stage.classList.toggle('ready', deck.ready);
  });

  const inView = () => {
    const r = stage.getBoundingClientRect();
    return r.top > -r.height * 0.3 && r.bottom < innerHeight + r.height * 0.3;
  };
  const open = (id: string) => {
    if (deck.opening) return;
    const url = link(id).href;
    const wait = deck.ready && !calm && inView() ? 380 : 0;
    deck.set({ opening: id, hover: null });
    // The 3D piece comes forward and lies flat, the flat piece takes its place, then the page changes.
    setTimeout(() => {
      stage.classList.add('leaving');
      if (!wait) return void (location.href = url);
      setTimeout(() => deck.set({ handed: true }), 90);
      setTimeout(() => (location.href = url), 140);
    }, wait);
  };
  // Returning with the browser's back button can bring this page back exactly as it was left.
  addEventListener('pageshow', (e) => {
    if (!e.persisted) return;
    deck.set({ front: deck.opening ?? deck.front, opening: null, handed: false, hover: null });
    setTimeout(() => stage.classList.remove('leaving'), 650);
  });

  root.addEventListener('click', (e) => {
    const a = (e.target as Element).closest<HTMLAnchorElement>('.deck-list a, .deck-title');
    if (!a || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const id = [...rows.keys()].find((key) => link(key).href === a.href);
    if (!id) return;
    e.preventDefault();
    open(id);
  });
  rows.forEach((li, id) => {
    const show = () => !deck.opening && deck.set({ front: id, hover: null });
    li.addEventListener('pointerenter', (e) => e.pointerType === 'mouse' && show());
    li.addEventListener('focusin', show);
  });
  root.querySelectorAll<HTMLButtonElement>('[data-step]').forEach((b) => b.addEventListener('click', () => deck.step(Number(b.dataset.step))));
  root.querySelector('.deck')!.addEventListener('keydown', (e) => {
    const by = { ArrowLeft: -1, ArrowRight: 1 }[(e as KeyboardEvent).key];
    if (by) deck.step(by);
  });

  deck.set({ open, ids: [...rows.keys()], front: flat.dataset.id ?? [...rows.keys()][0] });

  return {
    /** Shows only the pieces for which `keep` is true. */
    filter(keep: (li: HTMLElement) => boolean) {
      rows.forEach((li) => (li.hidden = !keep(li)));
      const ids = [...rows.keys()].filter((id) => !rows.get(id)!.hidden);
      deck.set({ ids, front: ids.includes(deck.front) ? deck.front : ids[0], hover: null });
    },
  };
}
