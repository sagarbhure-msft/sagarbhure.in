# Architecture

Architecture decision record and operating notes for [sagarbhure.in](https://sagarbhure.in/).

Status: accepted (December 2026). Owner: Sagar Bhure.

## 1. Context

The site is a personal research notebook: a small number of pages (home, about, work, research, speaking, writing, advisory, contact), all content known at build time. Requirements:

- Fast everywhere, including on mobile networks in India.
- Very small attack surface. No server code, no third-party scripts, no external CDNs, no dependency tree to audit.
- Content edited as plain files (Markdown and YAML) with Git history and PR review.
- Readable by search engines and AI agents, not only by people.
- Near-zero running cost and near-zero maintenance.

## 2. Decisions

### 2.1 Static site generator: Hugo

| Option | Strengths | Weaknesses for this site |
| --- | --- | --- |
| **Hugo** (chosen) | Single Go binary, pinned by version and checksum. No npm. Builds in milliseconds. First-class Markdown, YAML data files, custom output formats (used for `llms.txt`, `profile.json`). Asset pipeline (minify, fingerprint, SRI) built in. | Go template syntax is terse. Interactive components need hand-written JS. |
| Astro | Component model, islands, good developer experience, zero JS by default. | Requires Node and an npm dependency tree (hundreds of transitive packages) for a site that needs none of it. npm is also blocked on the author's workstation. |
| Next.js (static export) | Large ecosystem, React. | Heaviest toolchain and JS payload; the React runtime is unnecessary for static documents; larger supply-chain and upgrade burden. |

Hugo wins on supply-chain surface (one binary, verified in CI against a pinned SHA-256 and the upstream checksums file), build speed, and long-term maintenance. Nothing on the site needs a client-side framework.

### 2.2 Hosting: Azure Static Web Apps (Free plan)

| Option | Strengths | Weaknesses for this site |
| --- | --- | --- |
| **Azure Static Web Apps, Free** (chosen) | Globally distributed static content, managed TLS certificates, 2 custom domains, PR preview environments, headers and redirects in one JSON file, GitHub Actions integration. $0. | No SLA on Free. 100 GB/month bandwidth with no overage option. Apex domain via an `A` record goes to a single regional host (see section 7). |
| Azure Storage static website + Front Door | Full CDN control, WAF, rules engine. | Front Door has a monthly base fee, more resources to operate, no PR previews, headers via rules engine. Overkill for a personal site. |
| Azure App Service | Runs server code. | Paying for compute to serve static files; runtime patching; no edge distribution by default. |

Static Web Apps is the cheapest option that still gives edge delivery, TLS, custom domains and per-PR previews with no servers to run.

### 2.3 Build and deploy: GitHub Actions

The repo is on GitHub, and Static Web Apps supports preview environments only for GitHub Actions deployments. The workflow builds with Hugo itself (`skip_app_build: true`), so the Static Web Apps build container (Oryx) is not used and the Hugo version is fully controlled by this repo.

## 3. System diagram

```mermaid
flowchart LR
  A[Author<br/>Markdown + YAML] -->|git push / PR| B[GitHub<br/>sagarbhure-msft/sagarbhure.in]
  B -->|push main, PR events| C[GitHub Actions<br/>Hugo 0.172.2, checksum-verified]
  C -->|hugo --gc --minify<br/>output checks, CSP hashes| D[public/ artifact]
  D -->|Azure/static-web-apps-deploy<br/>deployment token| E[(Azure Static Web Apps<br/>Free plan)]
  E --> P[PR preview environments<br/>max 3]
  E --> F[Edge / production<br/>sagarbhure.in]
  F -->|HTML, CSS, fonts| U[People]
  F -->|sitemap.xml, robots.txt,<br/>JSON-LD, RSS| S[Search crawlers]
  F -->|llms.txt, profile.json,<br/>.well-known/| G[AI agents and LLM crawlers]
  R[GoDaddy DNS<br/>TXT @, A @, CNAME www] -.-> F
```

## 4. Request handling (`staticwebapp.config.json`)

Static Web Apps reads `staticwebapp.config.json` from the deployed folder (`app_location`). The file lives at the repo root and the workflow copies it into `public/` after the Hugo build. JSON does not allow comments, so the reasoning is recorded here. Reference: [Configure Azure Static Web Apps](https://learn.microsoft.com/azure/static-web-apps/configuration).

### 4.1 Trailing slash: `auto`, not `always`

Hugo publishes every page as `<path>/index.html` (pretty URLs), so the canonical form of every page is `/path/`. Static Web Apps documents these modes:

- `always`: "all requests that don't include a trailing slash are redirected to a trailing slash URL". Read literally, that also covers files such as `/llms.txt`, `/profile.json`, `/sitemap.xml` and fingerprinted assets, which must never get a slash.
- `auto`: "all requests to folders are redirected to a URL with a trailing slash. All requests to files are redirected to a nontrailing slash URL." So `/about` and `/about/index.html` both 301 to `/about/`, and files are served as-is.

For Hugo pretty URLs `auto` produces the same result as `always` for every page, and is documented as safe for files. The config therefore uses `"trailingSlash": "auto"`. Hugo already emits canonical URLs with the slash.

### 4.2 Redirects and 404

Rules are evaluated in order; first match wins. Both the bare path and the `/*` form are listed because `/blog/*` does not match `/blog`.

| From | To | Status | Reason |
| --- | --- | --- | --- |
| `/blog`, `/blog/*`, `/blogs`, `/blogs/*` | `/writing/` | 301 | Old section names |
| `/gallery`, `/gallery/*` | `/` | 301 | Removed section |
| `/resume`, `/resume/*` | `/about/` | 301 | Resume content lives on About |

Missing paths are rewritten to Hugo's `/404.html` through `responseOverrides`. There is no `navigationFallback`: this is not a single-page app, and a fallback would turn real 404s into soft 200s.

### 4.3 Security headers

Applied to every response through `globalHeaders`:

| Header | Value | Notes |
| --- | --- | --- |
| `Content-Security-Policy` | `default-src 'self'; script-src 'self' 'sha256-…'; style-src 'self' 'unsafe-inline'; img-src 'self' data: https://i.ytimg.com; font-src 'self'; connect-src 'self' https://centralindia-0.in.applicationinsights.azure.com; manifest-src 'self'; media-src 'self'; object-src 'none'; frame-src 'none'; worker-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'; upgrade-insecure-requests` | Everything is self-hosted except YouTube thumbnails (`img-src`) and the analytics ingestion endpoint (`connect-src`, see section 11). No video embeds (`frame-src 'none'`); talks link out instead. |
| `Strict-Transport-Security` | `max-age=31536000; includeSubDomains` | Static Web Apps already serves HTTPS and redirects HTTP. HSTS adds browser-side enforcement. `preload` is deliberately not set; add it only once every subdomain of `sagarbhure.in` is HTTPS-only, then submit to hstspreload.org. |
| `X-Content-Type-Options` | `nosniff` | |
| `X-Frame-Options` | `DENY` | Legacy twin of `frame-ancestors 'none'`. |
| `Referrer-Policy` | `strict-origin-when-cross-origin` | |
| `Permissions-Policy` | `camera=(), microphone=(), geolocation=(), payment=(), usb=(), browsing-topics=()` | The site uses none of these. |
| `Cross-Origin-Opener-Policy` | `same-origin` | Isolates the browsing context from cross-origin openers. |

`/llms.txt` and `/profile.json` also send `Access-Control-Allow-Origin: *` so browser-based agents and tools can fetch them. They contain only public information.

**Inline script decision.** `layouts/_default/baseof.html` has one inline script that sets `data-theme` (and a `js` class) before first paint, so there is no flash of the wrong theme. Options considered:

1. `'unsafe-inline'` in `script-src`: simplest, but gives up most of the XSS protection CSP provides. Rejected.
2. Move it to an external file: keeps CSP at `'self'`, but adds a render-blocking request on first view. Rejected for performance.
3. **Allow it by SHA-256 hash (chosen).** Strict, no extra request. The weakness is brittleness: any edit to the script, or a change in Hugo's minifier output, changes the hash. Hugo's minifier does rewrite this script (renames variables, shortens `catch(e){}` to `catch{}`), so the hash must come from the *built* HTML, not the template.

CI removes the brittleness: `.github/scripts/csp_hashes.py` parses every built HTML page, hashes each executable inline `<script>`, and writes the hashes into `public/staticwebapp.config.json` before deploy. The deployed CSP therefore always matches the deployed HTML. If the committed config is out of date, the job prints a warning; refresh it locally with:

```sh
hugo --gc --minify
python .github/scripts/csp_hashes.py public --write staticwebapp.config.json
```

Inline event handlers (`onclick=` and similar) fail the build, because hashes in `script-src` do not cover them.

JSON-LD blocks (`<script type="application/ld+json">`) are data, not code. Browsers never execute them, so CSP does not block them and they need no hash.

`style-src` keeps `'unsafe-inline'` so inline SVG diagrams and `style=""` attributes work. The main stylesheet is external and loaded with Subresource Integrity. With inline script execution locked down, the residual risk from inline styles is low.

### 4.4 Caching

| Path | `Cache-Control` | Why |
| --- | --- | --- |
| `/css/*`, `/js/*` | `public, max-age=31536000, immutable` | Hugo Pipes fingerprints these files (content hash in the file name), so a new version is a new URL. |
| `/fonts/*`, `/images/*` | `public, max-age=604800` (7 days, no `immutable`) | Files in `static/` keep stable names because content and data files reference them directly, so they are not fingerprinted. A one-week cache without `immutable` keeps repeat visits fast while a replaced photo or font reaches returning visitors within a week. For an urgent swap, use a new file name (for example `portrait-960-v2.webp`). |
| Everything else (HTML, `llms.txt`, `profile.json`, `sitemap.xml`, RSS, `og.png`) | `public, max-age=300, must-revalidate` (global default) | Short browser cache, so updates appear within minutes. Static Web Apps refreshes its own edge content on each deploy. |

Route headers override the global `Cache-Control` for matching paths. Do not put unfingerprinted files under `static/css/` or `static/js/`.

### 4.5 MIME types

Explicit `mimeTypes` entries make text and JSON carry `charset=utf-8` (`llms.txt` can contain non-ASCII characters) and pin the types for `.webp`, `.woff2`, `.svg` and `.webmanifest`.

## 5. SEO and agent discoverability

| Artifact | Purpose |
| --- | --- |
| Title, meta description, canonical URL, Open Graph and Twitter tags (`layouts/partials/seo/head-meta.html`) | Search snippets and link previews. `og.png` is self-hosted. |
| JSON-LD (`layouts/partials/seo/jsonld.html`) | Structured identity (`Person`, `WebSite`, articles) for search engines and knowledge graphs. |
| `/sitemap.xml`, `/robots.txt` | Crawl discovery. |
| `/index.xml`, `/writing/index.xml` | RSS feeds. |
| `/llms.txt` | Plain-text summary and link map for LLMs ([llmstxt.org](https://llmstxt.org/) convention). |
| `/profile.json` | Machine-readable profile generated from `data/*.yaml`. CI validates it as JSON. |
| `/.well-known/*` | Standard well-known files (for example `security.txt`). |

All of these are generated from the same YAML data files as the human pages, so they cannot drift apart.

**Preview environments and `baseURL`.** PR builds use `HUGO_ENVIRONMENT=preview` and keep the production `baseURL` from `hugo.toml`, because the preview hostname (`https://<subdomain>-<PR number>.<region>.azurestaticapps.net`) is only reported after deploy. Trade-off: relative links (`.RelPermalink`) work on the preview, while absolute URLs (canonical, Open Graph, sitemap, JSON-LD, RSS) point at production. That is acceptable, and helps SEO, because the canonical tag tells crawlers the preview is a copy of production. Templates can use `hugo.IsProduction` to add `noindex` on previews. Production builds pass `--baseURL https://sagarbhure.in/` explicitly.

## 6. CI/CD pipeline

`.github/workflows/azure-static-web-apps.yml`:

1. Triggers: push to `main`; PRs against `main` (opened, synchronize, reopened, closed); manual dispatch, which deploys to production and is therefore only accepted when run from `main` (optional `ref` input: a commit SHA on `main` to redeploy).
2. Permissions: workflow default `contents: read`. Only the PR jobs (`deploy_preview`, `close_pull_request`) get `pull-requests: write` for the preview-URL comment. Every third-party action (`actions/checkout`, `actions/upload-artifact`, `actions/download-artifact`, `Azure/static-web-apps-deploy`) is pinned to a commit SHA; checkout does not persist credentials. PRs from forks are not deployed (forks cannot read secrets).
3. Concurrency: one group per PR (`swa-pr-<n>`, superseded runs cancelled) and a single fixed `swa-production` group for pushes and manual redeploys, which queue and are never cancelled mid-deploy. Jobs: `build` (Hugo, CSP hashes, checks, uploads `public/` as an artifact), then `deploy_production` (push/dispatch) or `deploy_preview` (PR).
4. Install Hugo extended 0.172.2 from the GitHub release. The tarball must match both the SHA-256 pinned in the workflow and the upstream checksums file.
5. Build: `hugo --gc --minify --baseURL https://sagarbhure.in/` (production, manual) or `hugo --gc --minify` (PR preview). Full Git history is fetched so `enableGitInfo` can be turned on for accurate `lastmod`.
6. Copy `staticwebapp.config.json` into `public/`, then write the CSP inline-script hashes into that copy.
7. Checks: `index.html`, `404.html`, `llms.txt`, `profile.json`, `sitemap.xml`, `robots.txt` and the config exist and are non-empty; `profile.json` and the config parse as JSON; the config is under the 20 KB limit; `sitemap.xml` and `index.xml` parse as XML; file count and size are reported against Free-plan quotas.
8. Deploy with `Azure/static-web-apps-deploy` (v1, pinned by SHA; `skip_app_build: true`, `app_location: public`).
9. On PR close, the `close_pull_request` job deletes the preview environment.

To upgrade Hugo: change `HUGO_VERSION` and `HUGO_SHA256` together (take the `hugo_extended_<version>_linux-amd64.tar.gz` line from `hugo_<version>_checksums.txt` on the release page), build locally with the same version, then open a PR and review the preview.

## 7. DNS and domains

`sagarbhure.in` (apex) is the default domain; `www.sagarbhure.in` and the `*.azurestaticapps.net` hostname redirect to it. GoDaddy does not support `ALIAS`/`ANAME` records at the apex, so the apex uses an `A` record to the app's `stableInboundIP`. Microsoft notes that an `A` record sends apex traffic to a single regional host, so the apex loses global distribution; `www` (CNAME) keeps it. For a site this small the difference is tens of milliseconds on first byte for distant visitors. If it ever matters, move the zone to Azure DNS, which supports alias records at the apex. Step-by-step: [DNS-GODADDY.md](DNS-GODADDY.md). Reference: [Set up an apex domain](https://learn.microsoft.com/azure/static-web-apps/apex-domain-external).

## 8. Cost

Sources (checked December 2026): [Static Web Apps quotas](https://learn.microsoft.com/azure/static-web-apps/quotas), [Static Web Apps pricing](https://azure.microsoft.com/pricing/details/app-service/static/), [hosting plans](https://learn.microsoft.com/azure/static-web-apps/plans).

| Item | Free plan (current) | Standard plan (only if needed) |
| --- | --- | --- |
| Hosting | $0 | About $9 per app per month (confirm on the pricing page for your currency) |
| Included bandwidth | 100 GB per month, per subscription | 100 GB per month, per subscription |
| Bandwidth overage | Not available. Microsoft states that if a Free site exceeds its quotas it will not be served. | $0.20 per GB |
| Custom domains | 2 per app (apex + www) | 6 per app on the quotas page (the pricing page lists 5) |
| TLS certificates | Managed, free | Managed or bring your own |
| Preview environments | 3 | 10 |
| Storage | 250 MB per environment, 500 MB total | 500 MB per environment, 2 GB total |
| File count | 15,000 | 15,000 |
| Private endpoint, IP restrictions | Not available | Available |
| SLA | None | Yes (see the [SLA page](https://www.microsoft.com/licensing/docs/view/Service-Level-Agreements-SLA-for-Online-Services)) |
| GitHub Actions | Free for public repos; private repos use the account's included minutes | Same |
| DNS (GoDaddy) | Included with the domain registration | Same |

Expected total today: **$0 per month** plus the yearly domain renewal. The site is a few MB, and pages are tens of KB, so 100 GB per month is far beyond expected traffic.

Visitor analytics (section 11) add **$0**: a page view is under 2 KB, and the Log Analytics workspace has a 0.1 GB daily cap, well inside the free 5 GB per month.

## 9. Scaling path

Change only when a concrete need appears.

| Need | Change | Cost impact |
| --- | --- | --- |
| Contact form or newsletter signup | Add an `api/` folder with managed Azure Functions, served same-origin under `/api/*`, so CSP needs no change. | $0 at personal-site volume |
| `advisory.sagarbhure.in` | The Free plan allows 2 custom domains per app and both are used (apex, www). Option A: a second Free Static Web App for the subdomain (CNAME to its default hostname). Option B: keep advisory at `/advisory/` in this app (current design) and point the subdomain at it with registrar forwarding. Option C: Standard plan for more domains on one app. | A, B: $0. C: Standard price |
| SLA, private endpoint, IP restrictions, bandwidth beyond 100 GB, more previews | Switch the app to Standard in the portal. No code change. | About $9 per month plus any overage |
| WAF, DDoS protection, advanced rules | Standard plus enterprise-grade edge (Azure Front Door). | Front Door pricing |
| Global apex performance | Move DNS to Azure DNS and use an alias record at the apex. | Azure DNS zone pricing (small) |

## 10. Operations

- **Rollback (one click):** Actions → "Azure Static Web Apps CI/CD" → Run workflow, branch `main`, and paste the last good commit SHA into `ref`. The build verifies the SHA is an ancestor of `origin/main`, rebuilds it with the current workflow and redeploys production. Follow up with a `git revert` on `main` so the next push does not redeploy the bad change.
- **Deployment token rotation:** reset the token in the portal (Static Web App, Overview, Manage deployment token), then update the `AZURE_STATIC_WEB_APPS_API_TOKEN` repository secret.
- **Checking headers:** `curl -sI https://sagarbhure.in/ | grep -iE 'content-security|strict-transport|cache-control'`.
- **CSP violations:** open DevTools on any page; violations are logged to the console. There is no reporting endpoint, by design (no third-party services).

## 11. Visitor analytics

- **What:** `assets/js/insights.js` (about 1.7 KB gzipped, deferred, runs after `load`) posts telemetry directly to Azure Application Insights `appi-sagarbhure-site` (Central India), backed by Log Analytics workspace `law-sagarbhure-site`. There is no SDK and no third-party script. Only `connect-src` in the CSP was widened, to the regional ingestion host.
- **Collected:** page views (page, title, load time), referrer host, UTM tags, device class, viewport, language, time zone, engaged seconds and scroll depth per page, outbound and email clicks. Azure derives city, region, country, browser and OS at ingestion. The client IP is masked and not stored.
- **Privacy:** no cookies and no persistent identifier. A random per-tab visit ID lives in `sessionStorage` and disappears when the tab closes. Nothing is sent when Global Privacy Control or Do Not Track is on, for automated browsers, or off the production hosts. The script is included only in production builds (`hugo.IsProduction`) when `params.insights.ikey` is set. The instrumentation key is public by design.
- **Dashboard:** Azure portal → Monitor → Workbooks → "sagarbhure.in visitors" (resource group `rg-sagarbhure-site`). Retention is 90 days.
- **Turn off:** delete `[params.insights]` from `hugo.toml`.
