"""Verify an owner-local M02 review bundle without printing private record data."""
import argparse
import json
import re
from datetime import date
from pathlib import Path
from urllib.parse import urlparse

def read(directory, name):
    return json.loads((directory / name).read_text(encoding="utf-8"))

def validate(directory, baseline):
    identities = {item["slug"]: item["id"] for item in baseline["en"]}
    inventory = read(directory, "PRIVATE_SOURCE_INVENTORY.json")
    ledger = read(directory, "PRIVATE_EVIDENCE_LEDGER.json")
    proposed = read(directory, "PROPOSED_PUBLIC_KNOWLEDGE.json")
    media = read(directory, "PRIVATE_MEDIA_INVENTORY.json")

    def require(condition, message):
        if not condition:
            raise ValueError(message)

    require(len(identities) == 8, "Unexpected accepted project count")
    require({p["slug"] for p in inventory["projects"]} == set(identities), "Incomplete source inventory")
    require({p["project_slug"]: p["project_id"] for p in proposed["projects"]} == identities,
            "Proposed project manifest differs from M01")
    for document in (inventory, ledger, proposed):
        require(document["approved_count"] == 0, "M02 cannot authorize publication")
    require(ledger["access"] == "owner_local_only" and proposed["access"] == "owner_review_only",
            "Incorrect artifact access labels")
    by_id = {}
    facts = ("claim_en", "claim_ar", "limit_en", "limit_ar")
    for item in ledger["evidence"]:
        source = item["original_source"]
        slug = item["project_slug"]
        identity = item["source_id"]
        require(identity not in by_id and bool(re.fullmatch(r"[a-z0-9]+(?:-[a-z0-9]+)*", identity)),
                "Duplicate or malformed evidence source ID")
        require(item["project_id"] == identities.get(slug) and identity.startswith(slug + "-m02-"),
                "Evidence identity is incompatible with the accepted catalog")
        require(bool(re.fullmatch(r"[a-f0-9]{40}", source["commit"])) and bool(source["path"].strip()),
                "Missing pinned source")
        require(bool(item["verification_method"].strip()) and bool(item["verification_scope"].strip()),
                "Missing verification scope")
        require(date.fromisoformat(item["verified_on"]).isoformat() == ledger["review_date"],
                "Unexpected verification date")
        require(all(isinstance(item[field], str) and item[field].strip() for field in facts),
                "Missing bilingual claim or limits")
        require(item["publication_permission"] == "not_granted", "Unexpected publication permission")
        by_id[identity] = item
    require({item["project_slug"] for item in by_id.values()} == set(identities), "Missing ledger project")

    allowed = {"source_id", "project_id", "project_slug", "claim_en", "claim_ar", "limit_en", "limit_ar",
               "verified_on", "verification_scope", "source_url", "source_version", "verification_method",
               "approval", "anchor", "publication_permission"}
    candidate_ids = set()
    for item in proposed["evidence"]:
        require(set(item) == allowed, "Candidate contains unexpected or private fields")
        identity = item["source_id"]
        require(identity in by_id and identity not in candidate_ids, "Invalid candidate evidence identity")
        candidate_ids.add(identity)
        private = by_id[identity]
        require(private["disposition"] == "proposed_owner_review", "Excluded evidence entered the candidate set")
        require(all(item[field] == private[field] for field in (*facts,"project_slug","project_id","verified_on")),
                "Ledger and candidate facts disagree")
        require(item["approval"] == "pending" and item["publication_permission"] == "not_granted",
                "Candidate unexpectedly approved")
        require(item["anchor"] == "evidence-" + identity, "Unstable candidate anchor")
        if item["source_url"] is not None:
            source = private["original_source"]
            url = urlparse(item["source_url"])
            require(source["visibility"] == "public source" and url.scheme == "https" and
                    url.netloc == "github.com" and not url.query and not url.fragment and
                    url.path.startswith(f"/{source['repository']}/blob/{source['commit']}/"),
                    "Candidate links to an unapproved source location")
            require(item["source_version"] == source["commit"], "Candidate source version mismatch")
        else:
            require(item["source_version"] is None, "Private source version leaked to candidate")
    require(candidate_ids == {key for key, item in by_id.items()
                              if item["disposition"] == "proposed_owner_review"}, "Candidate review coverage differs")
    require(not any(item["project_slug"] == "fairaid-gaza" for item in proposed["evidence"]),
            "FairAid compatibility promotion requires separate authorization")
    require(all(item["permission"] == "not_granted_for_new_use" and
                re.fullmatch(r"[a-f0-9]{64}", item["sha256"]) for item in media),
            "Media is missing fingerprints or has unexpected publication permission")
    return len(by_id), len(candidate_ids), len(media)

if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("directory", type=Path)
    args = parser.parse_args()
    root = Path(__file__).resolve().parents[3]
    baseline = json.loads((root / "poc/frontend/knowledge.json").read_text(encoding="utf-8"))
    counts = validate(args.directory, baseline)
    print(f"PASS: {counts[0]} ledger records, {counts[1]} pending candidates, {counts[2]} media entries, zero authorized publications")
