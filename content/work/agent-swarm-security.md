---
title: "Security of Autonomous Agent Swarms"
summary: "Compromise one over-trusted agent and you don't get a jailbroken chatbot; you get initial access to a swarm. This research maps what happens next."
dek: "Treating multi-agent AI like the internal network it has become."
weight: 1
kind: "Research"
role: "Researcher and speaker"
years: "2026"
stack: ["Multi-agent AI", "Prompt injection", "Threat modeling", "ATT&CK-style matrices"]
layer: "agents"
featured: true
links:
  - {label: "Black Hat India 2026 Briefings", url: "https://www.blackhat-india.com/briefings-schedule"}
  - {label: "Black Hat India announcement", url: "https://www.linkedin.com/posts/blackhat-india_blackhatindia-bhindia-infosec-activity-7495034187943706624-ZaPc"}
  - {label: "BSides Mumbai 2026 schedule (provisional)", url: "https://www.bsidesmumbai.in/schedule"}
---

## Problem

Agent systems are increasingly built as teams: a planner breaks a goal into tasks, workers carry them out with tools, and a reviewer checks the result before anything is acted on. Most security work on these systems still asks a single-agent question: can this model be jailbroken? I think that question is now too small.

Once agents delegate to each other, share memory, and hold credentials for tools, a swarm behaves less like a chatbot and more like an internal network. The useful questions become the ones we ask about networks. Where is initial access? How does an attacker persist? Can they move from a low-privilege component to a high-privilege one? What does the monitoring actually see?

## Framing

{{< diagram-agent-swarm >}}

The threat model above is how I frame the work. It is a picture of assumptions, not of results. Every arrow in it is a place where one agent trusts another agent's output, or trusts a shared store, without independent verification.

The research is organized around two talks.

**One Agent to Own Them All: Lateral Movement and Persistence in Autonomous Agent Swarms** (Black Hat India 2026 Briefings). The starting point, as the published abstract puts it: prompt-inject one over-trusted agent in a planner, worker and reviewer setup, and you don't get a jailbroken chatbot, you get initial access to a swarm. The talk follows a post-exploitation kill chain through that swarm: persistence through shared-memory implants, hijacking planners, escalating capabilities, moving laterally into privileged agents, and covert command and control while dashboards stay green. According to the abstract, it also introduces SWARM-ATT&CK, an ATT&CK-style matrix for multi-agent AI, and a research harness called SwarmBreaker, and closes with a defensive blueprint for treating agent swarms like the internal networks they have become.

**The Corroboration Trap: Consensus Laundering in Multi-Agent AI** (BSides Mumbai 2026, provisionally scheduled). Multi-agent designs often use agreement as a safety signal: if several agents or a reviewer concur, the output is trusted. This talk asks when that agreement is real evidence and when it is the same unverified input echoed through several agents. If three workers read the same poisoned source, their agreement says more about the shared input than about the truth.

## What I did

I designed and carried out the research and wrote both talks. My contribution is the threat framing that treats a swarm as a network, the kill-chain analysis across planner, worker, reviewer and memory roles, and the defensive guidance.

## Outcomes

- Accepted and presented as a **Briefing at Black Hat India 2026** in Bengaluru.
- *The Corroboration Trap* is provisionally scheduled at **BSides Mumbai 2026**.
- The distributed-systems argument behind this work is in [an essay on agent security boundaries](/writing/agent-systems-need-security-boundaries/).

Detailed findings belong to the talks themselves. I'll link recordings and material here as they become public.
