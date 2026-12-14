#!/usr/bin/env python3
"""Keep the Content-Security-Policy script-src in sync with inline scripts.

The site has one intentional inline script (pre-paint theme in baseof.html).
CSP allows it by sha256 hash, which changes whenever the script (or Hugo's
minifier output for it) changes. This tool scans the built site, hashes every
executable inline <script>, and either verifies or rewrites the script-src
directive in a staticwebapp.config.json.

  python .github/scripts/csp_hashes.py public                 # verify against ./staticwebapp.config.json
  python .github/scripts/csp_hashes.py public --write FILE    # rewrite FILE's script-src

Non-executable data blocks (application/ld+json etc.) are ignored: browsers
never execute them, so CSP does not apply. Inline event handler attributes
(onclick=...) are reported as errors because script-src does not allow them.
Exit code: 0 ok, 1 drift or inline handlers found, 2 usage error.
Standard library only.
"""
import base64
import hashlib
import json
import re
import sys
from html.parser import HTMLParser
from pathlib import Path

JS_TYPES = {"", "text/javascript", "application/javascript", "module"}


class InlineScripts(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=False)
        self.scripts, self.handlers = [], []
        self._buf = None

    def handle_starttag(self, tag, attrs):
        a = {k.lower(): (v or "") for k, v in attrs}
        self.handlers += [k for k in a if k.startswith("on")]
        if tag == "script" and "src" not in a and a.get("type", "").strip().lower() in JS_TYPES:
            self._buf = []

    def handle_data(self, data):
        if self._buf is not None:
            self._buf.append(data)

    def handle_endtag(self, tag):
        if tag == "script" and self._buf is not None:
            self.scripts.append("".join(self._buf))
            self._buf = None


def collect(root: Path):
    hashes, handlers = {}, set()
    for page in sorted(root.rglob("*.html")):
        p = InlineScripts()
        p.feed(page.read_text(encoding="utf-8"))
        rel = page.relative_to(root).as_posix()
        for s in p.scripts:
            digest = base64.b64encode(hashlib.sha256(s.encode("utf-8")).digest()).decode()
            hashes.setdefault(f"'sha256-{digest}'", rel)
        handlers.update(f"{rel}: {h}" for h in p.handlers)
    return hashes, sorted(handlers)


def csp_key(headers):
    return next((k for k in headers if k.lower() == "content-security-policy"), None)


def current_hashes(csp):
    m = re.search(r"script-src([^;]*)", csp)
    return set(re.findall(r"'sha256-[^']+'", m.group(1))) if m else set()


def rewrite(csp, hashes):
    src = " ".join(["'self'"] + sorted(hashes))
    if re.search(r"script-src[^;]*", csp):
        return re.sub(r"script-src[^;]*", lambda _: f"script-src {src}", csp, count=1)
    return f"{csp.rstrip('; ')}; script-src {src}"


def main(argv):
    if len(argv) not in (2, 4) or (len(argv) == 4 and argv[2] != "--write"):
        print(__doc__)
        return 2
    root = Path(argv[1])
    hashes, handlers = collect(root)
    for h, page in hashes.items():
        print(f"inline script {h} (first seen in {page})")
    for h in handlers:
        print(f"::error::inline event handler not allowed by CSP: {h}")

    if len(argv) == 4:
        cfg_path = Path(argv[3])
        cfg = json.loads(cfg_path.read_text(encoding="utf-8"))
        key = csp_key(cfg.get("globalHeaders", {}))
        if not key:
            print("::error::no Content-Security-Policy in globalHeaders")
            return 2
        cfg["globalHeaders"][key] = rewrite(cfg["globalHeaders"][key], hashes)
        cfg_path.write_text(json.dumps(cfg, indent=2) + "\n", encoding="utf-8")
        print(f"wrote script-src with {len(hashes)} hash(es) to {cfg_path}")
        return 1 if handlers else 0

    cfg = json.loads(Path("staticwebapp.config.json").read_text(encoding="utf-8"))
    committed = current_hashes(cfg["globalHeaders"][csp_key(cfg["globalHeaders"])])
    if committed != set(hashes):
        print("::warning::CSP script-src hashes in staticwebapp.config.json are out of date. "
              "Run: python .github/scripts/csp_hashes.py public --write staticwebapp.config.json")
        return 1
    print("CSP script-src hashes are in sync")
    return 1 if handlers else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
