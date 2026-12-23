---
title: Gaucho Racing Accumulator Controller
category: Embedded
context: Formula SAE Electric, UCSB · 2023 to 2025
order: 6
stamp: { name: Accumulator, value: CAN }
tech: [STM32, CAN, C/C++]
links:
  - { label: View code on GitHub, url: "https://github.com/Gaucho-Racing/ACU-25" }
image:
  src: /img/acu.jpg
  alt: The Gaucho Racing accumulator being carried by two team members, with its side panel open to show the control electronics
---
- C/C++ firmware for an STM32/Teensy accumulator control unit with deterministic states and fault handling for high-voltage safety.
- Priority-aware CAN messaging, battery-management checks and HV interlock logic under timing constraints, with tuned sensor acquisition and ISRs.
