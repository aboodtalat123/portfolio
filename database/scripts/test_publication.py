"""Run against a fresh, disposable PostgreSQL 16+ cluster. Never use a hosted DSN."""
import concurrent.futures
import json
import os
from pathlib import Path
import subprocess
import sys

ROOT = Path(__file__).resolve().parents[2]
port = os.environ.get("M01B_TEST_PORT", "55491")
if not port.isdecimal() or port == "5432":
    raise SystemExit("Use a dedicated local test port")
prefix = ["wsl", "-d", "Ubuntu-24.04", "--"] if os.name == "nt" else []
database = os.environ.get("M01B_TEST_DB", "postgres")
if not database.replace("_", "").isalnum():
    raise SystemExit("Invalid test database name")
admin = os.environ.get("M01B_TEST_ADMIN", "")
roles = {role: "m01b_test_" + role for role in ("editor", "reviewer", "publisher", "reader", "restricted")}

def sql(text, role=None, fail=None):
    user = roles.get(role, admin)
    cmd = prefix + ["psql", "-XqAt", "-h", "127.0.0.1", "-p", port, "-d", database, "-v", "ON_ERROR_STOP=1"]
    if user:
        cmd += ["-U", user]
    result = subprocess.run(cmd, input=text.encode("utf-8"), capture_output=True, check=False)
    error = result.stderr.decode("utf-8", errors="replace")
    if fail:
        assert result.returncode and fail in error, error
    else:
        assert result.returncode == 0, error
    return result.stdout.decode("utf-8").strip()

for path in sorted((ROOT / "database/migrations").glob("*.sql")) * 2:
    sql(path.read_text(encoding="utf-8"))
assert sql("SELECT count(*) FROM knowledge_private.release") == "0", "Use an empty disposable database"
for role, login in roles.items():
    if sql(f"SELECT count(*) FROM pg_roles WHERE rolname='{login}'") == "0":
        sql(f"CREATE ROLE {login} LOGIN NOBYPASSRLS")
    if role != "restricted":
        sql(f"GRANT talatai_{role} TO {login}")

data = subprocess.check_output([sys.executable, "-X", "utf8", ROOT / "database/scripts/import_m01.py"]).decode("utf-8")
sql(data)
read = """SELECT json_build_object('id',s.release_id,'digest',s.digest,'payload',s.payload)
FROM knowledge_delivery.snapshot s JOIN knowledge_delivery.active_release a ON a.release_id=s.release_id"""
baseline = json.loads(sql(read, "reader"))
expected = json.loads((ROOT / "poc/frontend/knowledge.json").read_text(encoding="utf-8"))
assert all(baseline["payload"][locale] == expected[locale] for locale in ("ar","en"))
assert baseline["payload"]["evidence"] == []
assert sql("SELECT rolsuper OR rolbypassrls FROM pg_roles WHERE rolname=current_user","reader") == "f"
sql("SELECT * FROM knowledge_private.evidence", "reader", "permission denied")
sql(read, "restricted", "permission denied")
sql("UPDATE knowledge_delivery.active_release SET release_id=NULL", "reader", "permission denied")

base = baseline["id"]
old = sql("SELECT r.id FROM knowledge_private.revision r JOIN knowledge_private.project p ON p.id=r.project_id WHERE p.slug='siteaware-ai'")
new = "81648518-05cd-4f06-a98f-cb8eee7b7bc1"
sql(f"""INSERT INTO knowledge_private.revision (id,project_id,completed_year,featured,preview_url,repository_url,technologies,sort_order)
SELECT '{new}',project_id,completed_year,featured,preview_url,repository_url,technologies,sort_order
FROM knowledge_private.revision WHERE id='{old}';
INSERT INTO knowledge_private.translation SELECT '{new}',locale,title,category,summary,challenge,solution,role,outcome
FROM knowledge_private.translation WHERE revision_id='{old}' AND locale='en';""")
sql(f"SELECT knowledge_private.submit_revision('{new}')", "editor", "Both locales")
sql(f"""INSERT INTO knowledge_private.translation SELECT '{new}',locale,title,category,summary,challenge,solution,role,outcome
FROM knowledge_private.translation WHERE revision_id='{old}' AND locale='ar';""")
sql(f"INSERT INTO knowledge_private.feature VALUES ('{new}','fixture-feature','Synthetic feature','ميزة اختبار')",
    "editor")
if "--case-study-notes" in sys.argv:
    for group in ("audience", "team", "decision", "test", "limit", "roadmap"):
        sql(f"INSERT INTO knowledge_private.feature VALUES ('{new}','case-{group}-fixture',"
            f"'Synthetic {group} note','ملاحظة اختبار {group}')", "editor")
sql(f"INSERT INTO knowledge_private.architecture VALUES ('{new}','fixture-architecture','Synthetic architecture','معمارية اختبار')",
    "editor")
for source, claim in (("excluded-pending","PENDING_CANARY"),("excluded-private","PRIVATE_CANARY"),("verified-fixture","APPROVED_CANARY")):
    sql(f"""INSERT INTO knowledge_private.evidence
    (revision_id,source_id,claim_en,claim_ar,limit_en,limit_ar,source_url,source_version)
    VALUES ('{new}','{source}','{claim}','{claim}','Fixture','Fixture','https://example.org/fixture','v1')""","editor")
sql(f"SELECT knowledge_private.verify_evidence('{new}','excluded-private','private',NULL,NULL)", "reviewer")
sql(f"SELECT knowledge_private.verify_evidence('{new}','verified-fixture','approved',NULL,NULL)", "reviewer", "check constraint")
sql(f"SELECT knowledge_private.verify_evidence('{new}','verified-fixture','approved','local fixture',CURRENT_DATE)", "reviewer")
sql(f"SELECT knowledge_private.submit_revision('{new}')","editor")
sql(f"SELECT knowledge_private.approve_revision('{new}')","editor","permission denied")
sql(f"SELECT knowledge_private.approve_revision('{new}')","reviewer")
ids = sql(f"SELECT array_agg(CASE WHEN revision_id='{old}' THEN '{new}'::uuid ELSE revision_id END) FROM knowledge_private.release_revision WHERE release_id='{base}'")
publish = f"SELECT knowledge_private.publish_release('{ids}'::uuid[],'{base}')"
sql(f"SELECT knowledge_private.publish_release(ARRAY['{new}']::uuid[],'{base}')",
    "publisher", "required project manifest")
sql(f"SELECT knowledge_private.publish_release(array_append('{ids}'::uuid[],'{new}'::uuid),'{base}')",
    "publisher", "approved, unique")
sql(f"SELECT knowledge_private.publish_release(array_append(array_remove('{ids}'::uuid[],'{new}'::uuid),"
    f"'00000000-0000-0000-0000-000000000001'::uuid),'{base}')",
    "publisher", "approved, unique")
sql(f"BEGIN; UPDATE knowledge_private.profile SET identity='' WHERE locale='ar'; {publish}; COMMIT;",
    fail="Incomplete bilingual profile")
assert json.loads(sql(read,"reader")) == baseline

for invalid in ("preview_url='http://example.org/path'", "technologies='[123]'::jsonb",
                "repository_url='https://127.0.0.1/repo'"):
    sql(f"BEGIN; UPDATE knowledge_private.revision SET {invalid} WHERE id='{new}'; {publish}; COMMIT;",
        fail="Invalid localized project fields")
    assert json.loads(sql(read,"reader")) == baseline

sql(f"BEGIN; {publish}; ROLLBACK;", "publisher")
assert json.loads(sql(read,"reader")) == baseline
with concurrent.futures.ThreadPoolExecutor(max_workers=2) as executor:
    results = list(executor.map(lambda _: sql("DO $$ BEGIN " + publish.replace("SELECT", "PERFORM", 1) +
        "; EXCEPTION WHEN serialization_failure THEN RAISE NOTICE 'stale'; END $$; " +
        "SELECT 1", "publisher"), range(2)))
assert results == ["1", "1"]
assert sql("SELECT count(*) FROM knowledge_private.release") == "2"
active = json.loads(sql(read, "reader"))
assert active["id"] != base and active["digest"] != baseline["digest"]
assert [item["sourceId"] for item in active["payload"]["evidence"]] == ["verified-fixture"]
assert "PENDING_CANARY" not in str(active) and "PRIVATE_CANARY" not in str(active)
assert sql("SELECT count(*) FROM knowledge_delivery.snapshot","reader") == "1"
sql(f"UPDATE knowledge_private.revision SET completed_year=9999 WHERE id='{new}'", fail="Published revisions are immutable")
sql(f"UPDATE knowledge_delivery.snapshot SET digest=repeat('0',64) WHERE release_id='{active['id']}'", fail="Published snapshots are immutable")
assert sql(f"SELECT count(*) FROM knowledge_private.evidence WHERE revision_id='{new}'", "reviewer") == "3"
sql(f"UPDATE knowledge_private.translation SET title='changed' WHERE revision_id='{new}'", fail="Revision content is frozen")
evidence = active["payload"]["evidence"][0]
assert evidence["anchor"] == "evidence-verified-fixture" and evidence["projectSlug"] == "siteaware-ai"
assert evidence["sourceUrl"] == "https://example.org/fixture" and evidence["sourceVersion"] == "v1"
assert any(item["id"] == "fixture-feature" for item in active["payload"]["features"])
assert active["payload"]["architecture"][0]["id"] == "fixture-architecture"
if "--keep-fixture" in sys.argv:
    print(f"Published synthetic evidence fixture {active['id']}")
    sys.exit(0)

deploy_only = sql(f"SELECT knowledge_private.publish_release('{ids}'::uuid[],'{active['id']}')","publisher")
sql(f"SELECT knowledge_private.change_release('{deploy_only}','{active['id']}','{deploy_only}')","publisher")
second = sql(f"SELECT knowledge_private.publish_release('{ids}'::uuid[],'{active['id']}')","publisher")
sql(f"SELECT knowledge_private.withdraw_evidence('verified-fixture','{second}','{base}')","publisher")
assert json.loads(sql(read,"reader")) == baseline
sql(publish, "publisher", "withdrawn public evidence")
sql(f"SELECT knowledge_private.change_release('{base}','{active['id']}')","publisher","unavailable")
sql(f"SELECT knowledge_private.change_release('{base}','{second}')","publisher","unavailable")
sql(f"SELECT knowledge_private.reinstate_evidence('verified-fixture','{new}')","reviewer",
    "new approved revision")
assert sql("SELECT count(*) FROM knowledge_private.audit WHERE action='withdraw_evidence:verified-fixture'") == "1"
replacement = "de0489d6-226d-484c-a0b5-8a946a2c3ace"
sql(f"""INSERT INTO knowledge_private.revision (id,project_id,completed_year,featured,preview_url,repository_url,technologies,sort_order)
SELECT '{replacement}',project_id,completed_year,featured,preview_url,repository_url,technologies,sort_order
FROM knowledge_private.revision WHERE id='{new}';
INSERT INTO knowledge_private.translation SELECT '{replacement}',locale,title,category,summary,challenge,solution,role,outcome
FROM knowledge_private.translation WHERE revision_id='{new}';
INSERT INTO knowledge_private.evidence (revision_id,source_id,claim_en,claim_ar,limit_en,limit_ar,source_url,source_version)
SELECT '{replacement}',source_id,claim_en,claim_ar,limit_en,limit_ar,source_url,source_version
FROM knowledge_private.evidence WHERE revision_id='{new}' AND source_id='verified-fixture';""")
sql(f"SELECT knowledge_private.verify_evidence('{replacement}','verified-fixture','approved','new fixture review',CURRENT_DATE)", "reviewer")
sql(f"SELECT knowledge_private.submit_revision('{replacement}')","editor")
sql(f"SELECT knowledge_private.approve_revision('{replacement}')","reviewer")
reinstate_ids = sql(f"SELECT array_replace('{ids}'::uuid[],'{new}'::uuid,'{replacement}'::uuid)")
republish = f"SELECT knowledge_private.publish_release('{reinstate_ids}'::uuid[],'{base}')"
sql(republish,"publisher","withdrawn public evidence")
sql(f"SELECT knowledge_private.reinstate_evidence('verified-fixture','{replacement}')","publisher","permission denied")
sql(f"SELECT knowledge_private.reinstate_evidence('verified-fixture','{replacement}')","reviewer")
restored = sql(republish,"publisher")
assert json.loads(sql(read,"reader"))["payload"]["evidence"][0]["sourceId"] == "verified-fixture"
sql(f"SELECT knowledge_private.change_release('{restored}','{base}')","publisher")

# A future route requires both reviewer registration and a full subsequent release.
future_id = "5bf653b1-06ea-401b-9e17-4a97d3aa30a9"
future_rev = "0038259c-e064-4b93-8f69-1b84d161518d"
sql(f"""INSERT INTO knowledge_private.project VALUES ('{future_id}','future-fixture');
INSERT INTO knowledge_private.route_alias VALUES ('/work/future-fixture','{future_id}');
INSERT INTO knowledge_private.revision(id, project_id, technologies) VALUES ('{future_rev}','{future_id}','["Fixture"]');
INSERT INTO knowledge_private.translation SELECT '{future_rev}',locale,title,category,summary,challenge,solution,role,outcome
  FROM knowledge_private.translation WHERE revision_id='{old}';
SELECT knowledge_private.submit_revision('{future_rev}'); SELECT knowledge_private.approve_revision('{future_rev}');""")
extra = sql(f"SELECT array_append(array_agg(revision_id),'{future_rev}'::uuid) FROM knowledge_private.release_revision WHERE release_id='{base}'")
add = f"SELECT knowledge_private.publish_release('{extra}'::uuid[],'{base}')"
sql(add,"publisher","required project manifest")
sql(f"SELECT knowledge_private.include_required_project('{future_id}')","publisher","permission denied")
sql(f"SELECT knowledge_private.include_required_project('{future_id}')","reviewer")
sql(add,"publisher")
assert len(json.loads(sql(read,"reader"))["payload"]["en"]) == 9
current = json.loads(sql(read,"reader"))["id"]
sql(f"SELECT knowledge_private.change_release('{current}','{base}')","publisher","unavailable")

print("PostgreSQL integrity, required manifest, locale parity, distinct roles, evidence isolation, race, withdrawal, rollback and controlled addition PASS")
