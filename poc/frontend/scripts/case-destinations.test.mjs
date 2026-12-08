import assert from "node:assert/strict";
import test from "node:test";
import { assistantDestination } from "../lib/destination.ts";

const fixture = {
  slugs: ["siteaware-ai", "tebiha"],
  aliases: { "/work/fixture-alias": "siteaware-ai" },
  evidenceAnchors: { "siteaware-ai": ["#evidence-verified-fixture"] },
  sections: { "siteaware-ai": ["#architecture", "#evidence"] },
};

test("case navigation preserves aliased paths, locale and reviewed fragments", () => {
  for (const [path, target] of [
    ["/work/fixture-alias?lang=ar#architecture", "/ar/work/siteaware-ai#architecture"],
    ["/work/siteaware-ai#evidence-verified-fixture", "/ar/work/siteaware-ai#evidence-verified-fixture"],
    ["/work/tebiha#contribution", "/ar/work/tebiha#contribution"],
    ["/work/tebiha#story-title", "/ar/work/tebiha#story-title"],
  ]) {
    assert.equal(assistantDestination(path, "ar", fixture), target);
  }
});

test("case navigation rejects unavailable sections and untrusted destinations", () => {
  for (const path of [
    "/work/tebiha#evidence-verified-fixture", "/work/tebiha#architecture",
    "/work/siteaware-ai#evidence-withdrawn", "/work/siteaware-ai?unknown=1#stack",
    "/work/unknown#contribution", "//example.org/work/siteaware-ai", "/\\[",
  ]) {
    assert.equal(assistantDestination(path, "en", fixture), null, path);
  }
});
