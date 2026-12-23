---
title: A low-cost, open-source maskless photolithography stepper for microfabrication
status: arXiv 2510.15082 · co-author
url: "https://arxiv.org/abs/2510.15082"
lab: CMU Hacker Fab · Aug 2025 to present
order: 2
scene: stepper
card: { name: Hacker Fab Stepper, caption: maskless lithography }
highlight:
  value: "$3,000"
  label: stepper with sub-2-micron optical resolution
image:
  src: /img/stepper.jpg
  alt: "The Hacker Fab stepper on a lab bench: DLP projector and camera on a motorized stage, wired to controller boards and a tablet running the control GUI"
links:
  - { label: Read the paper on arXiv, url: "https://arxiv.org/abs/2510.15082" }
  - { label: Open-source code on GitHub, url: "https://github.com/hacker-fab/stepper" }
---
- Wrote multi-layer tiling and autofocus software for the stepper's Python GUI, enabling larger, multi-layer patterns such as NMOS transistors.
- Trained an RF-DETR object-detection transformer to find on-chip fiducials for automated alignment between layers.
- Designed and simulated a Pierce oscillator and wrote C++ firmware for a quartz crystal microbalance that turns frequency shifts into real-time sputtering thickness estimates.
