---
title: "Detecting Malicious DNS Requests with Machine Learning"
summary: "A granted US patent (US12341786B1, F5): classify each DNS request with a trained model at the traffic manager and block malicious ones before resolution."
dek: "Blocking malicious DNS requests with a trained model, before they resolve."
weight: 4
kind: "At F5"
role: "Inventor"
years: "Filed 2022, granted 2025"
stack: ["DNS", "Machine learning", "Neural networks", "Traffic management"]
layer: "network"
featured: true
links:
  - {label: "US12341786B1 (granted)", url: "https://patents.google.com/patent/US12341786B1/en"}
  - {label: "US20250294038A1 (continuation, published)", url: "https://patents.google.com/patent/US20250294038A1/en"}
---

<p class="label">Employer work · summarized from the public patent text</p>

This summary is drawn only from the published patent. It doesn't describe any F5 product or internal implementation.

## Problem

DNS is how almost every connection begins, which makes it an attractive target. The patent describes, among other abuse, attackers sending floods of requests for fake domain names. Each request for a name the server doesn't recognize can push the server to contact other DNS servers, such as authoritative servers, to try to resolve it, so a stream of invented names can overwhelm the resolver. Fixed rules struggle with this because the names are cheap to vary.

## Approach

The claimed method is short: a network traffic management system **receives a DNS request, determines using a machine learning model that the request is malicious, and blocks it**.

{{< diagram-dns-ml >}}

The description fills in how that can work. Features are extracted from data in the request, such as the domain name and the source address, and passed to a machine learning model that predicts whether the request is malicious. The model can be a neural network, for example a convolutional neural network, trained on a corpus of known malicious and non-malicious DNS requests. Because the decision happens where traffic is already being managed, a malicious request can be dropped before it costs the resolver any upstream work.

## My role

I'm the named inventor. The patent was filed in June 2022 while I was at F5 and is assigned to F5, Inc.

## Outcomes

- **Granted:** US12341786B1, published June 24, 2025.
- **Published application:** US20250294038A1, a continuation of the same family.
- The family also has international filings listed on the patent record (PCT WO2024006688A1 and European application EP4548235A4).

A separate published application from my time at F5, *System and Methods for Filtering in Oblivious Deployments* (US20240223533A1), is listed with my other [research](/research/).
