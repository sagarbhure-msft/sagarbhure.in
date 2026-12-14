---
title: "Agreement isn't evidence: secure agent swarms like distributed systems"
date: 2026-11-12
summary: "Once agents delegate, share memory and hold tool credentials, a swarm is an internal network. Distributed systems already taught us the hard lesson: agreement isn't evidence."
dek: "Agents that delegate, share memory and hold credentials form an internal network. Secure the swarm like one."
tags: ["agentic-ai", "ai-security", "distributed-systems"]
draft: false
review: true
---

Most conversations about agent security still start from a single model. Can it be jailbroken? Will it follow an injected instruction hidden in a web page? Those are fair questions, and they are no longer the interesting ones.

The systems being built today are teams. A planner breaks a goal into tasks. Workers carry those tasks out, often with tools that touch real data and real infrastructure. A reviewer checks the result before anything is acted on. They share a memory store so that context survives between steps and sessions. Look at that description without the word "agent" and you have a distributed system: independent processes, passing messages, sharing state, holding credentials, and making decisions together.

We have spent decades learning how distributed systems fail and how to defend them. My argument in this essay is simple. Most of those lessons transfer directly to agent swarms, and most agent frameworks behave as if they don't.

## Every message is input

In a well-run network, a service does not trust a request just because it arrived from inside the perimeter. It authenticates the caller, validates the payload, and limits what the caller can make it do. We learned that the hard way, after years of flat internal networks where one compromised host meant every host.

Agent swarms are built like those flat networks. One agent's output becomes another agent's instructions with no boundary in between. A worker that summarizes an untrusted document passes its summary to a planner, which treats it as part of the plan. If the document carried an injected instruction, the planner now carries it too.

This is the starting point of the research I presented at Black Hat India this year, *One Agent to Own Them All*. Prompt-inject one over-trusted agent in a planner, worker and reviewer setup, and you don't get a jailbroken chatbot. You get initial access to a swarm. From there the familiar post-exploitation questions apply: persistence, privilege escalation, lateral movement, command and control.

The defensive lesson is the old one. Treat every inter-agent message as untrusted input, whatever its source. The planner should not execute what a worker says simply because the worker is part of the same team.

## Shared state is the persistence layer

Distributed systems treat shared mutable state with suspicion. It needs an owner, access control, and a record of who changed it and when. Without those, a single bad write becomes everyone's problem, and it stays a problem after the writer is gone.

Agent memory is shared mutable state with almost none of those properties. Scratchpads, long-term memory and shared context stores are designed to make agents more capable across steps and sessions. That same design makes them the natural place for an attacker to persist. One case I showed at Black Hat India: two users' agents that share a memory key can read or poison each other's context, and the poisoned memory survives a harness session restart, with nothing telling the agent who wrote it or when. No login bypass and no stolen credentials. Just memory doing the wrong kind of sharing.

The fix is not exotic. Scope memory to a principal. Record provenance on every write. Let a reader see where a memory came from before acting on it. These are the controls we already expect from a database or a message queue.

## Agreement is not independence

This is the lesson I think matters most, and it is the subject of *The Corroboration Trap*, a talk provisionally scheduled at BSides Mumbai 2026.

Multi-agent designs often use agreement as a safety mechanism. Ask several agents the same question and accept the majority answer. Have a reviewer confirm a worker's output. If they concur, proceed. It feels like redundancy, and redundancy feels like safety.

Distributed-systems engineers know that redundancy only helps when failures are independent enough. Byzantine fault-tolerant protocols are built for hostile participants: with 3f+1 replicas, they tolerate up to f that fail arbitrarily, including by lying. What they can't survive is more than f failing together. The guarantee assumes failures aren't correlated beyond that bound, and that each vote comes from a distinct participant. Sybil attacks break the second assumption: one adversary shows up as many voters. Common-mode failures break the first without any adversary, which is why we spread replicas across racks, power domains and regions.

Agents are about as correlated as participants can be. They often run on the same base model, receive overlapping context, and retrieve from the same sources. A shared model or a shared prompt is a common-mode failure: when it is wrong, every replica is wrong at once. If three workers read the same poisoned page, their agreement tells you about the page, not about the world. A reviewer that checks the workers' consistency with each other is checking whether the poison was applied evenly.

I call the result consensus laundering. An unverified claim enters the system once, passes through several agents, and comes out the other side looking corroborated. Each agent adds confidence and none adds evidence. By the time a human sees it, the claim carries the authority of a committee.

Defending against this starts by asking, for every agreement the system relies on, what independent information each participant had. If the answer is "the same input," then the agreement is one vote, however many agents cast it. Provenance has to travel with claims, so that a reviewer can tell whether three supporting statements trace back to three sources or to one.

## Least privilege and segmentation

In a network, we segment. The hosts that process untrusted content from the internet do not sit next to the hosts that hold production credentials, and the path between them is narrow and monitored.

In many agent designs, the planner holds the broadest capability and is also the agent that reads every worker's output. That is a privileged host with an open port to the internet. Better patterns separate the agents that touch untrusted content from the agents that hold sensitive tools, and make capability delegation explicit and narrowing: a worker receives only the permissions its task requires, for only as long as it requires them, and cannot pass on more than it was given.

## Watch integrity, not just success

The Black Hat India abstract has a phrase I keep coming back to: all of this happens "while dashboards stay green." Agent observability today mostly measures whether tasks complete, how long they take and what they cost. A compromised swarm can complete tasks quickly and cheaply. It just completes the attacker's version of them.

Useful monitoring for a swarm looks more like network security monitoring. Which agent wrote to which memory? Which agent invoked which tool, under whose delegated authority? Did a low-privilege agent's output end up shaping a high-privilege agent's action? Those are the questions an incident responder will ask, and the logs should be able to answer them.

## Questions for any agent design review

When I review an agent architecture, these are the questions I start with:

1. Where does untrusted content enter, and which agents read it?
2. Which agents hold which tools and credentials, and can those be delegated?
3. Who can write to shared memory, and is every write attributed?
4. Where does the system rely on agreement, and how independent are the participants really?
5. If one agent is fully controlled by an attacker, what is the furthest it can reach?

None of these questions are new. We have asked them of networks, clusters and microservices for years. What's new is how quickly we have built a fresh class of distributed system and forgotten to ask them. Agent swarms have become internal networks. It's time to defend them like one.
