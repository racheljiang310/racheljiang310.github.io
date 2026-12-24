---
subtitle: Software that prints chip patterns too large for a single exposure
---
Hacker Fab's stepper projects a pattern onto a chip with UV light, one small field at a time. I wrote the multi-layer tiling software that splits a larger design into tiles, exposes them in sequence, and keeps them lined up even though the stage moves imprecisely.

- **Finding the marks:** I trained an RF-DETR model to detect alignment marks, including the faint latent ones in resist that hasn't been developed yet, which the earlier YOLO model missed. It reaches 91.7% precision and 84.6% recall.
- **Correcting each tile:** After every exposure, the software photographs the chip, compares the marks it finds with where they should be, and corrects the offset before the next tile. We demonstrated this with a 2×2 first layer on a real chip.
- **Adding layers:** Once a chip has been removed and reloaded, the software scans and stitches an image of it, then uses Coherent Point Drift to match the next layer's pattern to the marks already there. This part is still in progress.

I also assembled the micromanipulator that will position the stage in the next version of the stepper, and I own it going forward.
