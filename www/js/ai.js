// On-phone AI search: a small multilingual model (multilingual-e5-small) turns the question into a
// "meaning vector" and compares it with the pre-computed vectors of all verses. Works fully offline.
const MODEL = "Xenova/multilingual-e5-small";
let ready = null;

async function load() {
  const T = await import("../vendor/transformers/transformers.js");
  T.env.allowRemoteModels = false;
  T.env.allowLocalModels = true;
  T.env.localModelPath = new URL("../models/", import.meta.url).href;
  T.env.backends.onnx.wasm.wasmPaths = new URL("../vendor/transformers/", import.meta.url).href;
  T.env.backends.onnx.wasm.numThreads = 1; // no SharedArrayBuffer inside the app's WebView
  const [extract, meta, bin] = await Promise.all([
    T.pipeline("feature-extraction", MODEL, { dtype: "q8" }),
    fetch(new URL("../data/ai/meta.json", import.meta.url)).then(r => r.json()),
    fetch(new URL("../data/ai/verses.bin", import.meta.url)).then(r => r.arrayBuffer()),
  ]);
  const vecs = new Int8Array(bin);
  // verse order is surah by surah, verse by verse (Jamaat numbering)
  const counts = await fetch(new URL("../data/quran/ar.json", import.meta.url)).then(r => r.json()).then(a => a.map(s => s.length));
  const keys = []; counts.forEach((n, si) => { for (let v = 1; v <= n; v++) keys.push([si + 1, v]); });
  return { extract, meta, vecs, keys };
}

export async function available() {
  try { const r = await fetch(new URL("../data/ai/meta.json", import.meta.url)); return r.ok; } catch { return false; }
}

export async function search(question, top = 30) {
  ready ||= load();
  const { extract, meta, vecs, keys } = await ready;
  const q = (await extract(`query: ${question}`, { pooling: "mean", normalize: true })).data;
  const d = meta.dims, n = meta.count, scores = new Float32Array(n);
  for (let i = 0; i < n; i++) { let s = 0; const o = i * d; for (let k = 0; k < d; k++) s += q[k] * vecs[o + k]; scores[i] = s; }
  const idx = [...scores.keys()].sort((a, b) => scores[b] - scores[a]).slice(0, top);
  return idx.map(i => ({ s: keys[i][0], v: keys[i][1], score: scores[i] * meta.scale }));
}

// warm the model up in the background so the first search is quicker
export function warmUp() { ready ||= load(); return ready.then(() => true, () => false); }
