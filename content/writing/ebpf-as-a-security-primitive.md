---
title: "eBPF as a security primitive, and why it cuts both ways"
date: 2026-07-21
summary: "Small, verified programs at the kernel's own decision points. What building eBPFShield taught me about what that buys a defender, what it doesn't, and why it deserves suspicion."
dek: "What kernel-level visibility buys a defender, what it doesn't, and why the same power deserves suspicion."
tags: ["ebpf", "network-security", "kernel"]
draft: false
review: true
---

Security tooling on a host has always faced a trade-off between context and cost. Tools that sit outside the kernel are easy to build and safe to run, but they see the system secondhand: a packet with no process attached, a log line written after the fact. Tools inside the kernel see everything, but writing kernel modules is risky, hard to ship and harder to maintain.

eBPF changes that trade-off. It lets you load small programs into the Linux kernel, attach them to specific hook points, and have them run when those points are reached. Before a program is accepted, the kernel's verifier checks that it terminates and only accesses memory it's allowed to. Programs share data with each other and with user space through maps and ring or perf buffers.

I built [eBPFShield](/work/ebpfshield/) on top of this, and I've demonstrated it at Black Hat, SecTor and HITB Arsenals. This essay is about what that work taught me: where eBPF is a genuinely good security primitive, where it's easy to fool yourself, and why it cuts both ways.

## Context at the source

The best thing eBPF gives a defender is context at the moment it exists.

Consider the question "which process on this host just connected to a known-bad address?" A packet capture can tell you the address. It can't easily tell you the process, because by the time the packet is on the wire, the link to the process that created the socket is gone. In eBPFShield, a kprobe on the kernel's `tcp_v4_connect` fires inside the context of the process making the connection. At that moment the PID, the command name, the UID and the destination are all available together. The program packages them into an event and hands it to user space.

DNS is subtler, and it's where eBPF's composability shows. The DNS payload is easiest to read from the packet, but the packet doesn't know its process. So eBPFShield uses two programs that cooperate through a map. Kprobes on `tcp_sendmsg` and `udp_sendmsg` record, for each port-53 socket, the owning process, keyed by the connection's 5-tuple. A socket filter sees the DNS packets themselves, looks up the same 5-tuple in the map, and emits the packet together with the process record. User space then decodes the query and prints which program asked for which name.

That join, process context from one hook and packet content from another, is the kind of thing that used to require a kernel module. With eBPF it's a few dozen lines on each side.

## Cheap enough to leave on

The second advantage is cost. Because filtering happens in the kernel, only interesting events cross into user space. eBPFShield's DNS socket filter discards everything that isn't IPv4 traffic on port 53, and returns early for packets whose process it doesn't know. Security tools that are cheap enough to leave running are the ones that are actually running when something happens.

## Observing is not enforcing

Here is where I'd caution anyone building on eBPF, including my past self.

eBPFShield's kernel programs only observe. Every decision, whether to print, suspend, dump or kill, is made in Python after the event arrives in user space. I chose that deliberately. It keeps the kernel code small and easy to reason about, and it puts policy somewhere readable. The default action is just to print, because I'd rather an operator see what the tool would do before letting it do anything.

But it means enforcement is reactive. By the time user space has matched the destination against a feed and sent a signal, the connection attempt is already under way. For many monitoring and forensics uses that's fine; the `dump` action, which suspends the process and captures a core file before killing it, is designed for investigation, not prevention. For actual prevention, the decision has to move into the kernel, at a hook that can refuse the operation. Linux offers those: cgroup socket hooks that can reject a connect, BPF programs attached to Linux Security Module hooks, and XDP or traffic-control programs that can drop packets. They come with their own constraints, and they put more logic where mistakes are more expensive.

The lesson I took is to be explicit about which one you're building. "Detects and reports" and "prevents" are different claims, and eBPF makes it easy to blur them.

## Coverage is a choice, and attackers read it

Every eBPF tool encodes assumptions about what traffic looks like. eBPFShield today handles IPv4 only and looks for DNS on port 53. Its roadmap lists IPv6 and non-standard DNS ports for exactly that reason. Anything outside the hooks you attached to is invisible, and an attacker who knows which hooks you use knows where not to stand.

Hook choice also affects longevity. Kprobes attach to internal kernel functions, which are not a stable interface and can change between kernel versions. Tracepoints and newer portability features like BTF help, but a security tool built on eBPF needs a plan for the kernels it will meet in the field.

## The same power, pointed the other way

The Arsenal talk title I used for eBPFShield was *Unleashing the Power of eBPF for OS Kernel Exploitation and Security*, and both halves of that were intentional. Everything that makes eBPF useful to a defender makes it useful to an attacker who gains enough privilege to load programs: visibility into every process, the ability to read data in flight, and a place to run code that ordinary user-space tools don't inspect.

That leads to a few practical positions. Restrict who can load eBPF programs; treat that capability as close to root. Monitor program loads and attachments the way you would monitor kernel module loads. And when you evaluate an eBPF-based security product, ask what it does to protect its own programs and maps from tampering.

## What I'd tell someone starting out

eBPF is the most useful host security primitive I've worked with. It gives you context where it originates, at a cost low enough to leave on, with a safety model that makes kernel-level tooling realistic for small teams and individual researchers.

Use it with clear eyes. Decide whether you're observing or enforcing, and say so. Write down which hooks you depend on and what falls outside them. Default to reporting before acting. And remember that the attacker can read the same documentation you did.
