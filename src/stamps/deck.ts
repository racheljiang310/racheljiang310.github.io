// What the stamp deck is showing right now. Projects.astro changes it (filters, buttons, list) and
// scenes/StampDeck.jsx draws it, so the page still works when 3D graphics are unavailable.
type Listener = () => void;
const listeners = new Set<Listener>();

export const deck = {
  /** Stamps in the current filter, in order. */
  ids: [] as string[],
  /** The stamp at the front. */
  front: '',
  /** The stamp under the cursor, if any. */
  hover: null as string | null,
  /** Set once a stamp is picked, while it comes forward and its page loads. */
  opening: null as string | null,
  /** True when the flat stamp has taken over from the 3D one, just before the page changes. */
  handed: false,
  /** True once the 3D deck has drawn itself. */
  ready: false,
  /** Set by Projects.astro. */
  open: (_id: string) => {},
};

export function setDeck(change: Partial<typeof deck>) {
  Object.assign(deck, change);
  listeners.forEach((fn) => fn());
}
export function onDeck(fn: Listener) {
  listeners.add(fn);
  return () => void listeners.delete(fn);
}
/** Moves `by` stamps along, wrapping around at the ends. */
export function step(by: number) {
  const n = deck.ids.length;
  if (n) setDeck({ front: deck.ids[(((deck.ids.indexOf(deck.front) + by) % n) + n) % n], hover: null });
}
