---
title: "A list is a vocabulary, not a checklist: threat-modeling ML after the OWASP Top 10"
date: 2026-09-15
summary: "Writing the OWASP ML Top 10 taught me less about the attacks than about where to look for them: lifecycles, overlaps and the limits of lists."
dek: "Ten attack names taught me to draw the ML lifecycle before naming a single attack."
tags: ["adversarial-ml", "ai-security", "threat-modeling", "owasp"]
draft: false
review: true
---

Shain Singh and I contributed the initial version of the [OWASP Machine Learning Security Top 10](https://owasp.org/projects/machine-learning-security-top-ten/), and I've co-led the project since, with Shain and Ben Kereopa-Yorke. The goal was practical. Engineers building with machine learning had a well-worn vocabulary for web vulnerabilities and very little for attacks on the model itself. We wanted ten names that a team could put on a whiteboard and reason about.

Writing a list like that turns out to be a better education than reading one. Every category has to justify its place, every boundary between categories has to hold up, and every example has to survive the question "isn't that the same as the other one?" What follows is what that process taught me about threat-modeling ML systems in general, beyond the list itself.

For reference, the ten categories in the current draft are: input manipulation (ML01), data poisoning (ML02), model inversion (ML03), membership inference (ML04), model theft (ML05), AI supply chain attacks (ML06), transfer learning attacks (ML07), model skewing (ML08), output integrity attacks (ML09) and model poisoning (ML10).

## Place attacks where they land

The most common ML threat model I see begins and ends at the inference endpoint. Someone sends a crafted input, the model misbehaves, and the mitigation is input validation or adversarial training. Input manipulation is real, and it's first on the list for a reason. But when you lay the ten categories across a system's lifecycle, a large share of them land before the model is ever deployed.

Data poisoning happens in the training data. Supply-chain and transfer-learning attacks arrive through pre-trained models, datasets and packages you didn't build. Model poisoning targets the model artifact itself. Model skewing works through the feedback loop that turns production traffic into future training data. Only then do you reach the inference interface, where input manipulation, model inversion, membership inference and model theft all operate, and finally the path from the model to whatever consumes its output, where output integrity attacks sit.

I now draw that lifecycle first, before naming a single attack. Data sources, training data, pre-trained components, training, the model artifact, the inference interface, the consumers, and the loop back. Then I ask, for each arrow, who controls what flows along it. The [case study page](/work/owasp-ml-security-top-10/) has a diagram of exactly that. The attacks follow naturally from the trust boundaries, and the threat model stops being a list of techniques and becomes a map.

## Overlaps are information

The categories I find most instructive are the ones that seem to overlap. Data poisoning and model poisoning both corrupt what the model learns. Transfer-learning attacks and supply-chain attacks both arrive through components someone else made. Model inversion and membership inference both leak information about training data through queries.

At first these overlaps felt like a flaw in the taxonomy. Over time I came to see them as a signal. When several categories cluster around the same point in the lifecycle, that point is a high-value control.

Take the cluster around pre-trained components. Whether an attacker tampers with a dataset, a base model or a dependency, the question is the same: do you know where this artifact came from, and can you verify that it is what it claims to be? One provenance and verification practice addresses several categories at once.

Or take the cluster at the inference interface. Inversion, membership inference and theft all depend on an attacker being able to query the model, often many times, and observe detailed outputs. Decisions about who can query, how often, and how much the response reveals (a label, a score, a full probability vector) shape exposure to all three.

When I threat-model a system now, I look for these clusters deliberately. They tell me where a single control buys the most.

## The model is not the system

Two categories taught me to look past the model entirely.

Output integrity attacks don't touch the model at all. They target what happens between the model producing a result and something acting on it. That's a classic integrity problem, and it's solved with classic tools: authenticated channels, signed results, and consumers that validate what they receive. ML teams sometimes miss it precisely because it isn't an ML problem.

Model skewing works through the feedback loop. If production data flows back into training, then anyone who can shape your production traffic can, slowly, shape your next model. The attacker doesn't need access to your pipeline. They only need to be your users.

Both point to the same lesson. An ML system includes the data pipelines, the serving infrastructure, the consumers and the retraining loop. Most of it is ordinary software, and ordinary security engineering still applies. The model is one component with unusual failure modes, inside a system with many usual ones.

## A detector is a model too

My later research on [deepfake detectors](/work/deepfake-detector-resilience/) made this concrete. A forensic classifier that flags synthetic images is deployed as a defense. It is also a machine learning model, which means it inherits the whole list. The white-box and black-box attacks I presented at SecTor 2024 and BlueHat India 2025 are input manipulation against a security control.

I think this generalizes. Any time ML is used as a defense, whether it's classifying DNS requests, spotting malware or detecting synthetic media, the defense becomes part of the attack surface. Threat-model it like any other model in the system.

## A list is a vocabulary, not a checklist

The project page says plainly that the current version is a draft and changes frequently. I think that's the honest position for any list in this field. Since we started, the center of gravity has moved toward large language models and agents, and OWASP now has a separate Top 10 for LLM applications. My own research has moved to [multi-agent systems](/work/agent-swarm-security/), where the most interesting failures are about trust between models rather than inside one.

A team that works through ten categories and declares itself done has misused the list. Ten names are a starting vocabulary. They help you ask better questions and communicate findings. They do not tell you that the eleventh thing, the one specific to your system, isn't there.

## How I threat-model an ML system now

Putting it together, my process has settled into a few steps:

1. Draw the lifecycle, including the feedback loop and the consumers.
2. Mark every point where something you didn't create enters: data, models, packages, user traffic.
3. For each point, ask who controls it and how you would know if it changed.
4. Look for clusters of attack categories and put controls there first.
5. Treat any ML used as a defense as an asset to protect, not just a control.
6. Use the list to check your coverage, then ask what it doesn't cover.

None of that is novel. It's the same discipline we apply to any system with untrusted inputs. What the OWASP work taught me is that machine learning doesn't need a different discipline. It needs the same one, applied to a pipeline that is longer and more trusting than it looks.
