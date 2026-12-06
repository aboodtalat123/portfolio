import { writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";
const origin = process.env.INTELLIGENCE_ORIGIN ?? "http://127.0.0.1:5301";
const response = await fetch(new URL("/api/v1/knowledge", origin), {signal: AbortSignal.timeout(5000)});
if (!response.ok) throw new Error("Knowledge API unavailable");
const data = await response.json();
const valid = projects => Array.isArray(projects) && projects.length === 8 &&
  new Set(projects.map(item => item.slug)).size === projects.length &&
  projects.every(item => /^[a-z0-9-]+$/.test(item.slug) && item.title && item.summary && item.id);
if (data.schemaVersion !== 1 || !valid(data.en) || !valid(data.ar) ||
    JSON.stringify(data.en.map(item => [item.slug,item.id])) !== JSON.stringify(data.ar.map(item => [item.slug,item.id])))
  throw new Error("Invalid bilingual knowledge snapshot");
const revision = createHash("sha256").update(JSON.stringify(data)).digest("hex");
await writeFile(new URL("../knowledge.json", import.meta.url), JSON.stringify({...data, revision}, null, 2) + String.fromCharCode(10));
