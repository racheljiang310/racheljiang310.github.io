---
title: 6T SRAM in 45nm
category: Hardware
context: CMU Digital Integrated Circuits · Fall 2026
order: 5
stamp: { name: 6T SRAM, value: 45 nm }
tech: [Cadence Virtuoso, 45nm GPDK]
image:
  src: /img/sram.jpg
  alt: "Full SRAM layout in Cadence Virtuoso: two bit-cell arrays flanking the central decoder, with sense amplifiers and I/O along the bottom edge"
---
- 4-Kbit (256 × 16-bit) single-port SRAM co-designed with a partner. I owned the schematics and layout of the predecoders, row and column decoders, and control signal generator.
- Reached an 814 ps cycle time (1.23 GHz) and 53.7% bitcell area efficiency in simulation, with a DRC/LVS-clean layout and post-layout verification across three voltage and temperature corners.
