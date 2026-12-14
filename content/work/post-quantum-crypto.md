---
title: "pyoqs_sdk: Post-Quantum Cryptography for Python"
summary: "Post-quantum experiments stall where C libraries meet Python apps. pyoqs_sdk wraps liboqs in one API for KEMs and signatures, shown at Black Hat Asia 2023 Arsenal."
dek: "One Python API for post-quantum key encapsulation and signatures."
weight: 7
kind: "Open source"
role: "Author"
years: "2021 – 2023"
stack: ["Python", "liboqs", "ctypes", "Post-quantum cryptography", "PyPI"]
layer: "apps"
featured: false
links:
  - {label: "Source on GitHub", url: "https://github.com/sagarbhure/pyoqs_sdk"}
  - {label: "PyPI package", url: "https://pypi.org/project/pyoqs-sdk/"}
  - {label: "Black Hat Asia 2023 demo video", url: "https://www.youtube.com/watch?v=wxPBmWPWl0U"}
---

## Problem

Data encrypted today with classical public-key schemes may be recorded now and decrypted later, once large quantum computers exist. Post-quantum algorithms are the answer, and the [Open Quantum Safe](https://openquantumsafe.org/) project's `liboqs` collects open implementations of them in C. For an application developer working in Python, though, the distance between a C library and a usable API is where experiments stall.

## Approach

`pyoqs_sdk` is a thin Python 3 layer over `liboqs`. It exposes two main classes:

- `KeyEncapsulation`, for post-quantum key encapsulation mechanisms (KEMs)
- `Signature`, for post-quantum digital signatures

Each is instantiated with the name of a mechanism that `liboqs` supports. Helper functions, `get_enabled_KEM_mechanisms()` and `get_enabled_sig_mechanisms()`, list what the local build of `liboqs` offers, so code can discover algorithms rather than hard-code them. A separate module exposes the random number generators from `liboqs` through its `randombytes` functions. The repository's example walks through a full key exchange: list the enabled KEMs, generate a client key pair, encapsulate a secret on the server side, decapsulate it on the client, and check that both shared secrets match.

The design choice was to stay close to `liboqs` rather than invent a new abstraction. When the underlying library adds or retires an algorithm, the Python layer follows without an API change.

## What I built

I'm the author and maintainer of the package: the `ctypes` binding to `liboqs`, the RNG module, the example, the PyPI packaging and a Dockerfile. The README is explicit that the project is for demonstration and not intended for production use, and I'd repeat that here: it is a way to learn and prototype with post-quantum primitives, not a vetted cryptographic product.

## Outcomes

- Published on [PyPI](https://pypi.org/project/pyoqs-sdk/) as `pyoqs_sdk`, MIT licensed.
- Demonstrated at **Black Hat Asia 2023 Arsenal** in Singapore as *Post-Quantum Cryptography Library* ([demo video](https://www.youtube.com/watch?v=wxPBmWPWl0U)).
