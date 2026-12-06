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
