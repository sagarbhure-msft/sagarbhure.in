# sagarbhure.in

Source for [sagarbhure.in](https://sagarbhure.in/), the personal site of Sagar Bhure: engineer and security researcher building intelligent retrieval for next-generation agentic harnesses and researching agentic security, AI security and eBPF-based network defense.

The site is a static research notebook: selected work, research and patents, talks, writing, and an advisory page. It is also built to be read by machines: every page has structured data, and the site publishes `/llms.txt` and `/profile.json` for crawlers and AI agents.

## Stack

| Layer | Choice | Why |
| --- | --- | --- |
| Generator | [Hugo](https://gohugo.io/) extended 0.172.2 | One static binary. No npm, no `node_modules`, so no package supply-chain surface. Builds the whole site in well under a second. Content lives in Markdown and YAML. |
| Styling / JS | One hand-written CSS file and one small JS file, processed by Hugo Pipes (minify + fingerprint + SRI) | No framework, no third-party scripts, no external CDNs. Fonts are self-hosted. |
| Hosting | [Azure Static Web Apps](https://learn.microsoft.com/azure/static-web-apps/overview), Free plan | Global edge, managed TLS, two custom domains, PR preview environments, $0. |
| CI/CD | GitHub Actions (`.github/workflows/azure-static-web-apps.yml`) | Checksum-verified Hugo install, build, output checks, deploy. |

Design and decisions are recorded in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md). DNS setup is in [docs/DNS-GODADDY.md](docs/DNS-GODADDY.md).

## Local development

Install Hugo **extended 0.172.2** ([releases](https://github.com/gohugoio/hugo/releases/tag/v0.172.2)) and put it on your `PATH`. Nothing else is needed.

```sh
hugo server            # http://localhost:1313, live reload, drafts excluded
hugo server -D         # include drafts
hugo --gc --minify     # production build into ./public
```

To check the production build locally the way CI does:

```sh
hugo --gc --minify
python -m json.tool public/profile.json > /dev/null
python .github/scripts/csp_hashes.py public   # inline-script CSP hashes in sync?
```

`hugo server` does not apply `staticwebapp.config.json` (redirects, headers, 404 rewrite). To test those, use the [Static Web Apps CLI](https://learn.microsoft.com/azure/static-web-apps/static-web-apps-cli-overview) (`swa start public`), or check a PR preview.

## Authoring content

All facts on the site come from `data/*.yaml` and `content/**`. Only add things that can be verified from a public source.

### Add a talk

Append an entry to `data/talks.yaml`. It feeds `/speaking/`, the home page, JSON-LD and `llms.txt`.

```yaml
- year: 2026
  event: Example Conference
  location: City, Country
  kind: talk            # briefing | talk | arsenal | workshop | training | interview | podcast | video
  title: "Talk title"
  topics: [ai-security]
  featured: false       # true to show on the home page
  links:
    - {label: Schedule, url: "https://example.org/schedule"}
    - {label: Recording, url: "https://www.youtube.com/watch?v=...", video: true}
```

Press and podcast appearances go in `data/media.yaml`; patents, open source, research threads, awards and education in `data/research.yaml`; identity in `data/profile.yaml`.

### Add a case study (work item)

Create `content/work/<slug>.md`. It is published at `/work/<slug>/`.

```markdown
---
title: "Project name"
summary: "One sentence on what it is and why it matters."
weight: 10                    # lower sorts first
kind: "Open source"           # Open source | Research | At Microsoft | At F5
role: "Creator and maintainer"
years: "2023 to present"
stack: [eBPF, Go]
layer: kernel                 # agents | models | apps | network | kernel
featured: true
diagram: ""                   # optional: name of an inline-SVG shortcode
links:
  - {label: Repository, url: "https://github.com/..."}
---

Problem, approach, outcome. Only public facts.
```

### Add an essay

Create `content/writing/<slug>.md`. It is published at `/writing/<slug>/` and in `/writing/index.xml`.

```markdown
---
title: "Essay title"
date: 2026-12-14
summary: "One or two sentences used in lists, RSS and meta description."
tags: [agents, security]
draft: true          # set to false to publish
---
```

### Change advisory services

Services are described on `content/advisory.md` (layout `advisory`). Edit the front matter and body there; the page is published at `/advisory/`.

### Writing rules

First person, precise, calm. Short sentences. US spelling (`-ize`). No hype words, no invented metrics, clients or testimonials. Diagrams are inline SVG shortcodes in `layouts/shortcodes/`, not images.

## Deployment

```
feature branch ──PR──▶ GitHub Actions ──▶ preview environment (URL posted on the PR)
main (merge)   ───────▶ GitHub Actions ──▶ production: https://sagarbhure.in/
PR closed      ───────▶ GitHub Actions ──▶ preview environment deleted
```

1. Open a pull request against `main`. The workflow builds the site, checks the output and deploys a preview. The Free plan allows **3** preview environments at a time; close stale PRs.
2. Review the preview URL that the Azure bot comments on the PR.
3. Merge. The push to `main` deploys to production, usually within two minutes.
4. To redeploy without a change, run the workflow manually (**Actions → Azure Static Web Apps CI/CD → Run workflow**).

The workflow needs one repository secret, `AZURE_STATIC_WEB_APPS_API_TOKEN` (the app's deployment token). PRs from forks are built but not deployed because forks cannot read secrets.

Rollback: revert the commit on `main` (`git revert <sha>` and push). Each deploy replaces the production environment with the build of that commit.

## Repository layout

```
.
├── .github/
│   ├── workflows/azure-static-web-apps.yml   build, check, deploy
│   └── scripts/csp_hashes.py                 keeps CSP inline-script hashes in sync
├── assets/          css/main.css, js/site.js (processed by Hugo Pipes)
├── content/         Markdown pages: about, contact, advisory, work/, writing/, research/, speaking/
├── data/            YAML source of truth: profile, talks, media, research
├── docs/            ARCHITECTURE.md, DNS-GODADDY.md
├── layouts/         templates, partials (incl. seo/), shortcodes, llms.txt and profile.json outputs
├── static/          fonts/, images/, favicon, og.png, .well-known/ (copied as-is)
├── hugo.toml        site configuration and custom output formats
└── staticwebapp.config.json   redirects, headers, caching, 404 (Azure Static Web Apps)
```

## License

See [LICENSE](LICENSE).
