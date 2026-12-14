---
title: "eBPFShield"
summary: "Packet captures tell you which address; eBPFShield tells you which process. An OWASP tool that ties connections and DNS queries to the binary behind them."
dek: "Kernel-level context that links each connection and DNS query to a process."
weight: 3
kind: "Open source"
role: "Author and OWASP project lead"
years: "2023 – present"
stack: ["eBPF", "BCC", "Python", "kprobes", "socket filters", "dnslib"]
layer: "kernel"
featured: true
links:
  - {label: "Source on GitHub", url: "https://github.com/sagarbhure/eBPFShield"}
  - {label: "OWASP project page", url: "https://owasp.org/projects/ebpfshield/"}
  - {label: "Black Hat USA 2023 Arsenal", url: "https://www.blackhat.com/us-23/arsenal/schedule/index.html"}
  - {label: "Black Hat Asia 2024 Arsenal", url: "https://blackhat.com/archive/asia/2024/arsenal/schedule/"}
---

## Problem

When a host talks to a known-bad address, the question that matters is not only *which* address but *which process*. Packet captures answer the first question and make the second hard: by the time you see the packet in `tcpdump`, the link to the process that created the socket is gone. DNS has the same problem. You can log every query on the wire and still not know which binary asked for that domain.

I wanted a small tool that keeps that link, runs with low overhead on a normal Linux host, and lets an operator decide how aggressive to be.

## Architecture

eBPFShield has two features, selected with `--feature`, and both follow the same shape: small eBPF programs in the kernel collect context, and a Python control loop built on [BCC](https://github.com/iovisor/bcc) makes decisions in user space.

{{< diagram-ebpfshield >}}

**IP intelligence** (`ebpf_ipintelligence`). A kprobe on the kernel's `tcp_v4_connect` captures the PID, command name, UID and IPv4 destination of every outbound TCP connection and sends the event up through a perf buffer. In user space, the destination is checked against every list in `ip_feeds/`. A bundled script, `update_feeds.sh`, pulls two public feeds (active Tor exit nodes and the Talos IP blocklist) and can run from cron; you can drop your own lists in the same directory.

On a match, the `--block` flag decides what happens:

- `print` (the default) reports the violation and does nothing else
- `suspend` sends `SIGSTOP`, leaving the process frozen for inspection
- `dump` suspends, writes a core dump with `gcore` for forensics, then kills
- `kill` sends `SIGKILL`

**DNS monitoring** (`ebpf_monitor`). This path uses two cooperating programs. Kprobes on `tcp_sendmsg` and `udp_sendmsg` watch for sockets on port 53 and record the owning process (PID, TGID, UID, GID, command) in a shared BPF hash map keyed by the connection 5-tuple. A socket filter attached to a raw socket inspects IPv4 UDP and TCP traffic on port 53, looks up the matching 5-tuple in that map, and forwards the packet together with the process record through a second perf buffer. User space parses the DNS payload with `dnslib` and prints one line per A or AAAA question and answer, with the process, interface, addresses and ports attached.

The split matters. The kernel side only gathers facts and never blocks; every enforcement decision lives in readable Python. That keeps the eBPF code small enough to reason about, at the cost of acting after the connection attempt has begun rather than preventing it inside the kernel.

### Current limits

I'd rather be precise about what ships. The main branch handles IPv4 only, watches DNS on port 53 only, and decodes A and AAAA records. The roadmap in the README lists ML-based IP reputation analysis, IPv6 and non-standard DNS ports, SIEM integration and JSON output for a dashboard. Those are plans, not features.

## What I built

I wrote eBPFShield and lead it as an OWASP project. That covers the eBPF programs, the user-space control loop and enforcement actions, the feed tooling, and the documentation. It is MIT licensed.

## Outcomes

- Accepted as an OWASP project with me as project leader ([project page](https://owasp.org/projects/ebpfshield/)).
- Demonstrated at Black Hat Asia 2023 Arsenal, Black Hat USA 2023 Arsenal, Black Hat Asia 2024 Arsenal, SecTor 2024 Arsenal and HITB SecConf in 2023 and 2024. Details are on the [speaking](/speaking/) page.
- I wrote up what building it taught me about eBPF as a security primitive in [an essay](/writing/ebpf-as-a-security-primitive/).
