// Pre-computes the meaning ("embedding") of every verse for the on-phone AI search.
// Runs on GitHub (needs the model in www/models). Output: content/ai/verses.bin (int8) + content/ai/meta.json
import fs from "node:fs";
import path from "node:path";
import { pipeline, env } from "@huggingface/transformers";
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
env.allowRemoteModels = false; env.localModelPath = path.join(root, "www", "models") + "/";
const MODEL = "Xenova/multilingual-e5-small";
const q = f => JSON.parse(fs.readFileSync(path.join(root, "content", "quran", f), "utf8"));
const ur = q("ur-tahir.json").verses, en = q("en-sherali.json").verses, topics = q("topics.json");
const clean = x => String(x || "").replace(/<[^>]+>/g, "").replace(/\[[^\]]{1,4}\]/g, "").replace(/\s+/g, " ").trim();
const titles = new Map(topics.list.map(x => [x[0], x[1]]));
const passages = [];
ur.forEach((sv, si) => sv.forEach((_, vi) => {
  const tp = (topics.byVerse[`${si + 1}:${vi + 1}`] || []).slice(0, 4).map(id => titles.get(id)).join("; ");
  passages.push(`passage: ${clean(en[si][vi])} ${clean(ur[si][vi])} ${tp}`.slice(0, 1200));
}));
const extract = await pipeline("feature-extraction", MODEL, { dtype: "q8" });
const dims = 384, out = new Int8Array(passages.length * dims);
const B = 32; const t0 = Date.now();
for (let i = 0; i < passages.length; i += B) {
  const res = await extract(passages.slice(i, i + B), { pooling: "mean", normalize: true });
  const data = res.data;
  for (let k = 0; k < data.length; k++) out[i * dims + k] = Math.max(-127, Math.min(127, Math.round(data[k] * 127 / 0.25)));
  if (i % 640 === 0) console.log(`${i}/${passages.length} (${((Date.now() - t0) / 1000).toFixed(0)}s)`);
}
fs.mkdirSync(path.join(root, "content", "ai"), { recursive: true });
fs.writeFileSync(path.join(root, "content", "ai", "verses.bin"), Buffer.from(out.buffer));
fs.writeFileSync(path.join(root, "content", "ai", "meta.json"), JSON.stringify({ model: MODEL, dims, count: passages.length, scale: 0.25 / 127 }));
console.log(`done: ${passages.length} verses, ${(out.length / 1e6).toFixed(1)} MB`);
