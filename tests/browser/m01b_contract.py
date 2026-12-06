import json
import os
from pathlib import Path
import urllib.error
import urllib.request
import sys

ROOT = Path(__file__).resolve().parents[2]
backend = os.environ.get("M01B_BACKEND", "http://127.0.0.1:5302")
frontend = os.environ.get("POC_FRONTEND", "http://127.0.0.1:3302")
snapshot = json.loads((ROOT / "poc/frontend/knowledge.json").read_text(encoding="utf-8"))
version = f"{snapshot['releaseId']}:{snapshot['digest']}"
offline = "--database-offline" in sys.argv
changed = "--release-changed" in sys.argv

def request(origin, path, payload=None, headers=None):
    body = json.dumps(payload).encode() if payload is not None else None
    try:
        req = urllib.request.Request(origin + path, data=body, headers=headers or {})
        with urllib.request.urlopen(req, timeout=12) as result:
            return result.status, json.load(result)
    except urllib.error.HTTPError as error:
        return error.code, json.load(error)

assert request(backend, "/api/health")[0] == 200
status, published = request(backend, "/api/v1/knowledge")
if offline:
    assert status == 503
else:
    assert status == 200
    for locale in ("ar", "en"):
        assert published[locale] == snapshot[locale]
        status, cards = request(backend, f"/api/projects?lang={locale}")
        assert status == 200 and len(cards) == 8
        for card, expected in zip(cards, snapshot[locale], strict=True):
            assert all(card[key] == expected[key] for key in ("id", "slug", "title", "summary"))
            assert request(backend, f"/api/projects/{card['slug']}?lang={locale}") == (200, expected)
    assert ("APPROVED_CANARY" not in str(published) and "PENDING_CANARY" not in str(published)
            and "PRIVATE_CANARY" not in str(published))
    assert (published["releaseId"] != snapshot["releaseId"]) == changed

question = {"question":"How does the architecture work?", "language":"en", "path":"/work/siteaware-ai"}
headers = {"Content-Type":"application/json","Origin":backend,"X-Knowledge-Version":version}
assert request(backend,"/api/v1/assistant/chat",question,headers)[0] == 403
headers["Origin"] = frontend
if not offline and not changed:
    assert request(frontend,"/api/v1/assistant",question,headers) [0] == 200
    headers["X-Knowledge-Version"] = "stale"
assert request(frontend,"/api/v1/assistant",question,headers)[0] == (503 if offline else 409)
print("M01-B API/snapshot isolation and release pinning PASS")
