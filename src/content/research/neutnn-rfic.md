---
title: "NeuTNN-RFIC: Neuromorphic Processor for RF Interference Classification"
status: In review, ICASSP 2026
lab: With Aidan Sawyer and John Paul Shen · CMU NeuroAI Computer Architecture Lab · Jan 2026 to present
order: 1
scene: spikes
card: { name: NeuTNN-RFIC, caption: multiplications }
highlight:
  value: "0"
  label: multiplications to classify RF interference at 90.6% accuracy
comparison:
  caption: Parameter storage per model, log scale
  unit: kB
  rows:
    - { name: NeuTNN-RFIC, detail: "90.6%", value: 10.0, mine: true }
    - { name: Baseline FC-NN, detail: "92.5%", value: 41.3 }
    - { name: Modified ResNet, detail: "99.8%", value: 43631.8 }
links:
  - { label: Code on GitHub, url: "https://github.com/racheljiang310/neutnn-rf" }
note: preprint not yet public
---
- A neuromorphic temporal neural network that classifies interference straight from an 802.15.4 receiver's correlator outputs, learning with local STDP instead of backprop.
- Introduces a lossless two-rail spike encoding for correlator outputs and a synthetic RF interference benchmark dataset.
- Earlier work: sparse temporal encoders on the MIT Single-Channel RF Challenge dataset reached up to 99% accuracy.
