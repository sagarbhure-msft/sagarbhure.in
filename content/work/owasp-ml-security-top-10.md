---
title: "OWASP Machine Learning Security Top 10"
summary: "Ten named attack classes that give ML teams a shared threat-modeling vocabulary. I wrote the initial version with Shain Singh and co-lead the OWASP project."
dek: "A shared vocabulary for attacks on machine learning systems."
weight: 2
kind: "Open source"
role: "Initial author and co-lead"
years: "2023 – present"
stack: ["Threat modeling", "Adversarial ML", "OWASP", "CC BY-SA 4.0"]
layer: "models"
featured: true
links:
  - {label: "OWASP project page", url: "https://owasp.org/projects/machine-learning-security-top-ten/"}
  - {label: "Project repository", url: "https://github.com/OWASP/www-project-machine-learning-security-top-10"}
  - {label: "OWASP MLSVS", url: "https://owasp.org/projects/machine-learning-security-verification-standard"}
---

## Problem

Teams shipping machine learning had good vocabulary for web vulnerabilities and almost none for attacks on the model itself. Research papers named dozens of techniques, each with its own terminology. Engineers and reviewers needed something shorter: a list of attack classes that maps onto how an ML system is actually built, so that a threat model has a place to start.

## Approach

The OWASP Machine Learning Security Top 10 describes ten attack classes. Each entry explains the attack, gives an example scenario, and discusses how to prevent it. The published categories (2023 draft) are:

1. **ML01 Input Manipulation Attack**
2. **ML02 Data Poisoning Attack**
3. **ML03 Model Inversion Attack**
4. **ML04 Membership Inference Attack**
5. **ML05 Model Theft**
6. **ML06 AI Supply Chain Attacks**
7. **ML07 Transfer Learning Attack**
8. **ML08 Model Skewing**
9. **ML09 Output Integrity Attack**
10. **ML10 Model Poisoning**

The list is most useful when you place each category on the lifecycle of a real system. Some attacks land before a model exists, in the data and the components it is built from. Others only need query access to a deployed endpoint. One, model skewing, lives in the feedback loop that quietly turns production traffic into tomorrow's training data.

{{< diagram-owasp-ml-top10 >}}

Drawn this way, the list stops being ten separate warnings and becomes a map of where trust enters the pipeline: data sources, pre-trained components, the model artifact, the inference interface, and whoever consumes the output.

The project is an OWASP Lab project. Its own page notes that the current version is a draft that changes frequently. It is licensed under Creative Commons Attribution-ShareAlike 4.0.

## My role

Shain Singh and I contributed the initial version of the list. I co-lead the project with Shain Singh and Ben Kereopa-Yorke, which means reviewing community contributions, shaping category definitions, and keeping the list consistent as the field moves. I'm also a project leader of the related [OWASP Machine Learning Security Verification Standard (MLSVS)](https://owasp.org/projects/machine-learning-security-verification-standard), which turns the same concerns into testable requirements.

## Outcomes

- Published as an OWASP Lab project, with an open repository and public contribution process ([project page](https://owasp.org/projects/machine-learning-security-top-ten/)).
- I've taught the attack classes hands-on in the training *Machine Learning for Security Professionals: Building and Hacking ML Systems* at [NorthSec 2024](https://cfp.nsec.io/2024/talk/998BPC/) and [HITCON CMT 2024](https://hitcon.org/2024/CMT/agenda/ae836f89-3606-4715-8589-1177482e991c/). The materials are public ([NorthSec](https://github.com/sagarbhure/NorthSec-2024), [HITCON](https://github.com/sagarbhure/HITCON-CMT-2024)).
- Discussed in an F5 DevCentral interview at SecTor 2024 ([video](https://www.youtube.com/watch?v=CwmqcCF-rZ4)).
- What the work taught me about threat-modeling ML is in [an essay](/writing/what-the-owasp-ml-top-10-taught-me/).
