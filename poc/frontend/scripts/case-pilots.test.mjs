import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {readFile} from "node:fs/promises";
import test from "node:test";
import {pilotDiagram} from "../lib/case-pilots.ts";

const snapshot = JSON.parse(await readFile(new URL("../knowledge.json", import.meta.url), "utf8"));
const approvedSolutions = slug => ["en", "ar"].map(locale =>
  createHash("sha256").update(snapshot[locale].find(item => item.slug === slug).solution).digest("hex")
);

test("seven projects visualize only their approved bilingual solution pair", () => {
  for (const [slug, kind] of [
    ["siteaware-ai", "retrieval"], ["tebiha", "pipeline"], ["dr-solution", "components"],
    ["level-up-pos", "data-flow"], ["wesal-mabrouk", "context"], ["reusable-site-ai", "integrations"],
    ["video-goals-extractor", "pipeline"],
  ]) {
    const diagram = pilotDiagram(slug, approvedSolutions(slug));
    assert.equal(diagram.kind, kind);
    assert.ok(diagram.nodes.length >= 3);
    assert.equal(new Set(diagram.nodes.map(node => node.id)).size, diagram.nodes.length);
    for (const locale of ["en", "ar"]) {
      assert.ok(diagram.title[locale] && diagram.caption[locale]);
      assert.ok(diagram.nodes.every(node => node.label[locale] && node.detail[locale]));
    }
    for (const link of diagram.links ?? []) {
      assert.ok(diagram.nodes.some(node => node.id === link.from));
      assert.ok(diagram.nodes.some(node => node.id === link.to));
      assert.ok(link.label.en && link.label.ar);
    }
  }
  assert.equal(pilotDiagram("fairaid-gaza", approvedSolutions("fairaid-gaza")), undefined);
});

test("a revised or missing approved solution in either language suppresses the pilot diagram", () => {
  const pair = approvedSolutions("siteaware-ai");
  assert.equal(pilotDiagram("siteaware-ai", [pair[0]]), undefined);
  assert.equal(pilotDiagram("siteaware-ai", ["changed", pair[1]]), undefined);
  assert.equal(pilotDiagram("siteaware-ai", [pair[0], "changed"]), undefined);
  assert.equal(pilotDiagram("toString", pair), undefined);
});
