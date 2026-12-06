import json
from pathlib import Path
import re
import sys
import uuid

ROOT = Path(__file__).resolve().parents[2]
snapshot = json.loads((ROOT / "poc/frontend/knowledge.json").read_text(encoding="utf-8"))
editorial = (ROOT / "src/Portfolio.Web/Editorial.cs").read_text(encoding="utf-8")

def quote(value):
    if value is None:
        return "NULL"
    if isinstance(value, bool):
        return str(value).lower()
    return "'" + str(value).replace("'", "''") + "'"

def insert(table, columns, values):
    print(f"INSERT INTO knowledge_private.{table} ({', '.join(columns)}) VALUES ({', '.join(map(quote, values))});")

print("BEGIN;")
print("SET LOCAL standard_conforming_strings = on;")
profile = {}
for field in ("Identity", "Profession", "Bio", "AppliedSkills"):
    match = re.search(rf'{field} = new\(\s*"([^"]+)",\s*"([^"]+)"\)', editorial)
    if not match:
        sys.exit(f"Missing bilingual profile field {field}")
    profile[field] = match.groups()
for index, locale in enumerate(("en", "ar")):
    insert("profile", ("locale", "identity", "profession", "bio"), [locale] + [profile[field][index] for field in ("Identity","Profession","Bio")])
insert("skill", ("skill_id","en","ar","category"), ["applied-ai",*profile["AppliedSkills"],"applied-ai"])
revision_ids = []
for index, (en, ar) in enumerate(zip(snapshot["en"], snapshot["ar"], strict=True)):
    assert en["id"] == ar["id"] and en["slug"] == ar["slug"]
    project = en["id"]
    revision = str(uuid.uuid5(uuid.UUID(project), "M01 accepted baseline"))
    revision_ids.append(revision)
    insert("project", ("id","slug"), (project,en["slug"]))
    insert("route_alias", ("alias","project_id"), ("/work/" + en["slug"],project))
    insert("revision", ("id","project_id","completed_year","featured","preview_url","repository_url","technologies","sort_order"),
        (revision,project,en["completedYear"],en["isFeatured"],en["previewUrl"],en["repositoryUrl"],json.dumps(en["technologies"]),index))
    for locale, record in (("en",en),("ar",ar)):
        fields = ("title","category","summary","challenge","solution","role","outcome")
        insert("translation", ("revision_id","locale",*fields), [revision,locale] + [record[field] for field in fields])
    for left,right in zip(en["media"],ar["media"],strict=True):
        assert left["path"] == right["path"]
        insert("media", ("revision_id","path","alt_en","alt_ar","thumbnail","sort_order"),
            (revision,left["path"],left["altText"],right["altText"],left["isThumbnail"],left["sortOrder"]))
    print(f"SELECT knowledge_private.submit_revision({quote(revision)});")
    print(f"SELECT knowledge_private.approve_revision({quote(revision)});")
print("SELECT knowledge_private.publish_release(ARRAY[" + ",".join(map(quote,revision_ids)) + "]::uuid[], NULL);")
print("COMMIT;")
