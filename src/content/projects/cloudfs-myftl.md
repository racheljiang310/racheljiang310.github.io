---
title: CloudFS & MyFTL
category: Systems
context: CMU Storage Systems · Fall 2025
order: 3
stamp: { name: CloudFS & MyFTL, value: S3 }
tech: [C++, FUSE, AWS S3]
---
- C++ FUSE file system tiering data between local SSD and Amazon S3, with write-back caching, Rabin-fingerprint deduplication and crash recovery.
- Log-structured NAND flash translation layer with garbage collection and wear leveling under tight memory limits, tuned for write amplification, endurance and throughput.
