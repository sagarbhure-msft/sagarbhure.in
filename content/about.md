---
title: "About"
layout: about
lede: "I started in aerospace, writing programs that read messy physical signals. Every role since has asked a version of the same question: what does this system do when its inputs stop being friendly?"
pullquote: "I'd rather ship a smaller check that runs everywhere than a perfect one that runs nowhere."
description: "Sagar Bhure's professional journey from IIT Kanpur aerospace engineering through PTC, Qualcomm and F5 to Microsoft, where he works on intelligent retrieval for agentic harnesses, plus his engineering principles and research interests."
---

I studied aerospace engineering at **IIT Kanpur**, finishing a dual degree (B.Tech and M.Tech) in 2017. My thesis used digital image processing to analyze dispersion in composites and the architecture of porous scaffolds. It was my first serious encounter with a pattern I keep returning to: turning noisy measurements into something a program can reason about. The [thesis code is public](https://github.com/sagarbhure/MasterThesis).

At **PTC** (2017 to 2019) I worked on graphics in Creo: graphics performance, the Ansys Live integration, and markerless pose detection. Graphics teaches you to respect the frame budget. Every millisecond is accounted for, and a clever idea that misses the budget is not a clever idea.

At **Qualcomm** (2019 to 2020) I moved down the stack into the Android display pipeline, HIDL inter-process communication, and application security testing. This is where I started reading systems as a set of boundaries between processes, privileges and vendors, and where security stopped being someone else's job.

At **F5** (2020 to 2025) I worked on web application and API protection: network, DNS and application security, and machine-learning-based detection. That period produced a granted US patent on [detecting malicious DNS requests with machine learning](/work/dns-ml-patent/), a related continuation application and a second published application on filtering in oblivious deployments. In all I have filed six US patent applications: one granted, two published and three not yet published. In parallel I started the open-source work I'm most associated with: [OWASP eBPFShield](/work/ebpfshield/) and, with Shain Singh, the initial version of the [OWASP Machine Learning Security Top 10](/work/owasp-ml-security-top-10/).

Since 2025 I've been a Senior Software Engineer at **Microsoft** on [Windows Search](/work/windows-search/), designing and shipping intelligent retrieval and search capabilities: adaptive indexing, on-device AI, semantic search and AI-assisted developer experiences. My focus there is architecture, performance and delivering intelligent systems at Windows scale. I received the Microsoft Pinnacle FY26 Innovation Award for Chronos.

Outside my day job I research how AI systems fail under adversarial pressure, from [deepfake detectors](/work/deepfake-detector-resilience/) to [autonomous agent swarms](/work/agent-swarm-security/), and I present that work at venues including Black Hat, SecTor, Microsoft BlueHat India, NorthSec and HITCON. The full list is on the [speaking](/speaking/) page.

## How I work

**Find the trust boundary first.** Before I look at an algorithm, I want to know which inputs it believes and who controls them. Most of the failures I've studied, in DNS resolvers, ML pipelines and agent swarms, come from a component trusting something it never checked.

**Make failure legible.** A system that fails quietly is worse than one that fails loudly. I prefer designs where the default is to observe and report, and where enforcement is an explicit choice. eBPFShield prints violations out of the box and only kills a process if you ask it to.

**Respect the budget.** Latency, memory, battery, attention. Security and intelligence features that ignore the budget get turned off. I'd rather ship a smaller check that runs everywhere than a perfect one that runs nowhere.

**Write it down so others can build on it.** A taxonomy, a tool or a talk is only useful if someone else can pick it up without me in the room. That's why most of my research ends up as open code, an OWASP document or a public recording.

## Research interests

- Agentic AI security: lateral movement, persistence and consensus failures in multi-agent systems
- Adversarial machine learning and AI supply-chain security
- Intelligent information retrieval: semantic search, adaptive indexing and on-device AI
- eBPF and kernel-level observability for network defense
- Distributed systems
- Applied and post-quantum cryptography, and privacy-preserving computing
