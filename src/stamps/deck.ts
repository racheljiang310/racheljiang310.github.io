// What the stamp deck is showing right now. Projects.astro changes it (buttons, filters, list) and
// scenes/Deck.jsx draws it, so the page still works when 3D graphics are unavailable.
type Listener = () => void;

class DeckState {
  /** Stamps in the current filter, in order. */
  ids: string[] = [];
  /** The stamp at the front. */
  front = '';
  /** The stamp under the cursor, if any. */
  hover: string | null = null;
  /** Set once a stamp is picked, while it comes forward and its page loads. */
  opening: string | null = null;
  /** True when the flat stamp has taken over from the 3D one, just before the page changes. */
  handed = false;
  /** True once the 3D deck has drawn itself. */
  ready = false;
  /** Set by Projects.astro. */
  open = (_id: string) => {};

  #listeners = new Set<Listener>();

  set(change: Partial<Pick<DeckState, 'ids' | 'front' | 'hover' | 'opening' | 'handed' | 'ready' | 'open'>>) {
    Object.assign(this, change);
    this.#listeners.forEach((fn) => fn());
  }
  listen(fn: Listener) {
    this.#listeners.add(fn);
  }
  /** Moves `by` stamps along, wrapping around at the ends. */
  step(by: number) {
    const n = this.ids.length;
    if (n) this.set({ front: this.ids[(((this.ids.indexOf(this.front) + by) % n) + n) % n], hover: null });
  }
}

export const deck = new DeckState();
