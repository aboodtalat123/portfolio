import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { validateSnapshot } from "./validate-snapshot.mjs";

const snapshot = JSON.parse(await readFile(new URL("../knowledge.json", import.meta.url), "utf8"));
test("the supplied snapshot has stable bilingual identities", () => {
  assert.equal(validateSnapshot(snapshot), snapshot);
});
test("schema rejects divergent, duplicate or unexpected project data", () => {
  const changed = structuredClone(snapshot);
  changed.ar[0].id = changed.ar[1].id;
  assert.throws(() => validateSnapshot(changed));
  const unexpected = structuredClone(snapshot);
  unexpected.en[0].internalNotes = "private fixture";
  assert.throws(() => validateSnapshot(unexpected));
  assert.throws(() => validateSnapshot({...snapshot,digest:"broken"}));
});

test("profile and skills require bilingual public fields", () => {
  const incomplete = structuredClone(snapshot);
  delete incomplete.profile.ar.education;
  assert.throws(() => validateSnapshot(incomplete), /localized profile/);
  const restricted = structuredClone(snapshot);
  restricted.profile.en.internalNotes = "synthetic private field";
  assert.throws(() => validateSnapshot(restricted), /localized profile/);
  assert.throws(() => validateSnapshot({...snapshot, skills: [{en: "Example"}]}), /Invalid skills/);
});

test("evidence requires stable identity, public provenance and exact anchor", () => {
  const project = snapshot.en[0];
  const evidence = {projectId: project.id, projectSlug: project.slug, sourceId: "fixture-source",
    anchor: "evidence-fixture-source", claimEn: "Example", claimAr: "مثال",
    limitEn: "Synthetic", limitAr: "اصطناعي", sourceUrl: "https://example.org/document",
    sourceVersion: "v1", verifiedOn: "2026-12-06"};
  const profile = {identity: "Fixture", profession: "Fixture", bio: "Fixture"};
  const published = {...snapshot, releaseId: project.id, digest: "a".repeat(64),
    profile: {en: profile, ar: profile}, skills: [{en: "Example", ar: "مثال"}],
    aliases: Object.fromEntries(snapshot.en.map(item => ["/work/" + item.slug, item.slug])),
    features: [], architecture: [], evidence: [evidence]};
  assert.equal(validateSnapshot(published), published);
  for (const change of [{anchor: "missing"}, {sourceUrl: "http://127.0.0.1/reference"},
                        {internalReference: "synthetic-private"}, {projectId: snapshot.en[1].id}]) {
    assert.throws(() => validateSnapshot({...published, evidence: [{...evidence, ...change}]}));
  }
});
