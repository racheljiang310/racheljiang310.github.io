// The team's own pixel art from the game (MIT licence, github.com/ucsb-cs148-w24/project-pj09-liveordie),
// packed into one small picture at its original pixel size. Every sprite faces left.
// Used by the scene (LiveOrDie.jsx) and by the field guide (components/FieldGuide.astro).
export const SHEET = { src: '/img/live-or-die-sprites.png', w: 147, h: 276 };

/** name: [x, y, frame width, frame height, frames side by side] in pixels. */
export const SPRITES = {
  red: [1, 34, 17, 31, 4],
  green: [70, 34, 17, 31, 4],
  wolf: [1, 191, 30, 20, 4],
  wolfBite: [1, 212, 30, 20, 4],
  ghost: [1, 147, 20, 21, 4],
  ghostBite: [1, 169, 20, 21, 4],
  soul: [1, 97, 15, 25, 5],
  orb: [1, 1, 29, 32, 4],
  talisman: [70, 66, 12, 28, 3],
  peach: [87, 123, 23, 22, 2],
  fire: [1, 248, 17, 13, 4],
  dragonFire: [1, 262, 27, 13, 4],
  sword: [1, 123, 85, 23, 1],
  burner: [1, 66, 17, 30, 4],
  dragonBody: [1, 233, 145, 14, 1],
  dragonHead: [82, 169, 35, 21, 1],
  dragonJaw: [110, 262, 17, 9, 1],
  dragonArm: [122, 212, 10, 17, 1],
};

/** Where the dragon's parts sit: top left corner in pixels, on a picture this big. */
export const DRAGON = {
  w: 167,
  h: 42,
  body: [21, 14],
  head: [1, 1],
  jaw: [1, 15],
  arms: [
    [38, 24],
    [114, 24],
  ],
};
