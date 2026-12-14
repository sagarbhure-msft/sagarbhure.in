---
title: "Deepfake Detector Resilience"
summary: "A deepfake detector is itself a model, so it can be attacked. An open framework for testing detectors against white-box and black-box adversarial attacks."
dek: "Testing whether deepfake detectors hold up against an attacker who knows they're there."
weight: 5
kind: "Research"
role: "Researcher and author"
years: "2024 – 2025"
stack: ["Python", "PyTorch", "Adversarial ML", "Image forensics"]
layer: "models"
featured: false
links:
  - {label: "Source on GitHub", url: "https://github.com/sagarbhure/Deepfake-Detector-Resilience"}
  - {label: "SecTor 2024 briefing", url: "https://www.blackhat.com/sector/2024/briefings/schedule/#hacking-deepfake-image-detection-system-with-white-and-black-box-attacks-40909"}
  - {label: "BlueHat India 2025 recording", url: "https://www.youtube.com/watch?v=UxWu7d58CgE"}
  - {label: "ITSPmagazine conversation", url: "https://www.itspmagazine.com/blog?p=hacking-deepfake-image-detection-system-with-white-and-black-box-attacks-a-sector-cybersecurity-conference-toronto-2024-conversation-with-sagar-bhure-on-location-coverage-with-sean"}
---

## Problem

Generators can now produce convincing faces of people who don't exist, and those images have been used for fake social media profiles. The common defense is a forensic classifier: a neural network trained to tell real images from synthetic ones. That defense is itself a machine learning model, which means it inherits every weakness in the [OWASP ML Top 10](/work/owasp-ml-security-top-10/), starting with input manipulation.

The research question was simple: if an attacker knows a detector is in the way, how much effort does it take to get a synthetic image past it?

## Approach

I studied two threat models.

- **White-box.** The attacker has the detector's weights and gradients. Small, targeted changes to pixels, perturbations of image regions, or noise patterns introduced in the generator's latent space can push a synthetic image across the decision boundary.
- **Black-box.** The attacker can only submit images and observe the verdict. The attack has to find a successful perturbation through queries alone, without access to the model internals.

The tool packages both as modules around a common evaluation harness, so the same detector and dataset can be measured clean and under attack.

{{< diagram-deepfake >}}

## What I built

I wrote the [Deepfake Detector Resilience](https://github.com/sagarbhure/Deepfake-Detector-Resilience) tool: a loader and evaluator for PyTorch detectors, a white-box attack module, a black-box attack module, and an evaluation module that compares metrics on clean and adversarial inputs. It is MIT licensed.

## Outcomes

- Presented as a Briefing at **SecTor 2024** in Toronto. The published abstract reports that the attacks reduced the targeted classifier's accuracy to nearly zero in the case studies, including against a classifier trained on images from thispersondoesnotexist.com, and that the black-box attack achieved similar results without access to the classifier.
- Presented as a research talk at **Microsoft BlueHat India 2025** in Hyderabad ([recording](https://www.youtube.com/watch?v=UxWu7d58CgE)).
- Discussed with Sean Martin on ITSPmagazine's *Redefining CyberSecurity* during SecTor ([listen](https://www.itspmagazine.com/blog?p=hacking-deepfake-image-detection-system-with-white-and-black-box-attacks-a-sector-cybersecurity-conference-toronto-2024-conversation-with-sagar-bhure-on-location-coverage-with-sean), [video](https://www.youtube.com/watch?v=dlM-QGqi8ys)).
- A related talk, *The Living Dead: Exploiting Mobile Face Recognition SDKs through Non-Deepfake Intrusions*, at BSides Goa 2024.

The takeaway I keep repeating: a detector is a model, so treat it as part of the attack surface rather than a wall in front of it.
