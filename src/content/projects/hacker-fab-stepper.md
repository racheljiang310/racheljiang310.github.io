---
title: Hacker Fab Lithography Stepper
category: Research
context: CMU Hacker Fab · 2025 to present
order: 1
stamp: { name: Litho Stepper, value: "<2 µm" }
scene: alignment
tech: [Python, RF-DETR, OpenCV, Raspberry Pi Pico]
links:
  - { label: Multi-layer tiling docs, url: "https://docs.hackerfab.org/home/fab-toolkit/lithography-stepper/multi-layer-tiling" }
  - { label: Micromanipulator build, url: "https://docs.hackerfab.org/home/fab-toolkit/nanopositioner/micromanipulator" }
  - { label: Paper, url: "https://arxiv.org/abs/2510.15082" }
image:
  src: /img/micromanipulator.jpg
  alt: The assembled micromanipulator, a white 3D-printed three-axis mechanism on stepper motors, wired to its controller board
---
- Closed-loop multi-layer tiling: an RF-DETR model, trained on latent, developed and digital images with CLAHE preprocessing, finds alignment marks, and an error-correction loop fixes offset and rotation between tiles.
- For later layers, the chip is imaged and stitched, then Coherent Point Drift registers the digital pattern to the marks already on the chip.
- Assembled Hacker Fab's micromanipulator from the open-source MicroManipulatorStepper design (NEMA 17 steppers, magnetic encoders, Raspberry Pi Pico 2). It positions the stage in the next version of our stepper, and I own it going forward.
