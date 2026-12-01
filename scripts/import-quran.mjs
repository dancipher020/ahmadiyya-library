// Converts the surah files saved from alislam.org's Quran reader (tools/collect-quran.py)
// into the app's compact data files in content/quran/ (committed, then copied into the app at build time).
//   node scripts/import-quran.mjs <dir-with-001.json..114.json>
import fs from "node:fs";
import path from "node:path";
import { SURAHS, jamaatAyahCount } from "../www/js/surahs.js";

const src = process.argv[2];
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const out = path.join(root, "content", "quran");
fs.mkdirSync(out, { recursive: true });

const TR = [
  { id: "ur-tahir", key: "ur", lang: "ur", name: "اردو ترجمہ — حضرت مرزا طاہر احمدؒ" },
  { id: "ur-saghir", key: "ts", lang: "ur", name: "تفسیرِ صغیر — حضرت مرزا بشیر الدین محمود احمدؓ" },
  { id: "en-sherali", key: "en", lang: "en", name: "English — Maulawi Sher Ali (ra)" },
];
const ar = [], intros = [], tr = Object.fromEntries(TR.map(t => [t.id, { verses: [], notes: [] }]));
const problems = [];

for (let s = 1; s <= 114; s++) {
  const file = path.join(src, `${String(s).padStart(3, "0")}.json`);
  const need = jamaatAyahCount(s);
  const data = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, "utf8")) : { verses: [] };
  const byV = new Map(data.verses.map(v => [v.v, v]));
  if (byV.size !== need) problems.push(`surah ${s}: ${byV.size}/${need} verses`);
  ar.push([]); for (const t of TR) { tr[t.id].verses.push([]); tr[t.id].notes.push([]); }
  for (let v = 1; v <= need; v++) {
    const x = byV.get(v) || {};
    // drop the trailing verse-number ornament ﴿۲﴾ — the app draws its own
    ar[s - 1].push((x.ar || "").replace(/\s*﴿[^﴾]*﴾\s*$/, "").trim());
    for (const t of TR) {
      const o = x[t.key] || {};
      tr[t.id].verses[s - 1].push((o.text || "").trim());
      const n = (o.notes || []).map(n => [String(n.ref), n.note]);
      tr[t.id].notes[s - 1].push(n.length ? n : 0);
    }
  }
  const i = data.intro || {};
  intros.push({ en: i.intro_en || "", ur: i.intro_ur || "" });
}

// ---- word-by-word (meaning + Arabic root + dictionary form) aligned to the Arabic words
const isWord = t => /[\u0621-\u064A\u066E-\u06D3\u06FA-\u06FF]/.test(t);
const letters = t => (t.match(/[\u0621-\u064A\u066E-\u06D3\u06FA-\u06FF]/g) || []).length;
const rootList = [], rootIdx = new Map(), lemmaList = [], lemmaIdx = new Map();
const idx = (list, map, x) => { if (!x) return -1; if (!map.has(x)) { map.set(x, list.length); list.push(x); } return map.get(x); };
const wbw = [], topicsById = new Map(), topicsByVerse = {}, titleId = new Map();
let aligned = 0, unaligned = 0;
for (let s = 1; s <= 114; s++) {
  const file = path.join(src, `${String(s).padStart(3, "0")}.json`);
  const data = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, "utf8")) : { verses: [] };
  const byV = new Map(data.verses.map(v => [v.v, v]));
  wbw.push([]);
  for (let v = 1; v <= jamaatAyahCount(s); v++) {
    const x = byV.get(v) || {};
    let toks = (ar[s - 1][v - 1] || "").split(/\s+/).filter(isWord);
    const ws = (x.words || []).filter(w => w.t);
    if (toks.length === ws.length + 1) {            // a one-letter piece written apart (e.g. "یَ"): join it to the word before
      const k = toks.findIndex((t, i) => i > 0 && letters(t) <= 1);
      if (k > 0) { toks[k - 1] += " " + toks[k]; toks.splice(k, 1); }
    }
    if (toks.length === ws.length) {
      aligned++;
      wbw[s - 1].push(ws.map((w, i) => [toks[i], w.t.replace(/<[^>]+>/g, ""), idx(rootList, rootIdx, w.r), idx(lemmaList, lemmaIdx, w.h)]));
    } else { unaligned++; wbw[s - 1].push(0); }
    for (const tp of x.topics || []) {
      // the same topic title appears under several ids (one per group of verses): merge them
      const title = tp.topic.replace(/<[^>]+>/g, "").replace(/:\s*:/g, ":").replace(/\s+/g, " ").trim();
      const id = titleId.get(title) ?? (titleId.set(title, topicsById.size + 1), topicsById.set(topicsById.size + 1, [topicsById.size + 1, title, new Set()]), titleId.get(title));
      for (const part of String(tp.verses || "").split(/[,;]\s*/)) if (part.trim()) topicsById.get(id)[2].add(part.trim());
      topicsById.get(id)[2].add(`${s}:${v}`);
      const arr = (topicsByVerse[`${s}:${v}`] ||= []); if (!arr.includes(id)) arr.push(id);
    }
  }
}

const write = (name, obj) => { fs.writeFileSync(path.join(out, name), JSON.stringify(obj)); return fs.statSync(path.join(out, name)).size; };
let total = write("ar.json", ar) + write("intros.json", intros)
  + write("wbw.json", { roots: rootList, lemmas: lemmaList, v: wbw })
  + write("topics.json", { list: [...topicsById.values()].map(([id, title, set]) => {
      // sort verse references numerically and keep them as "s:v, s:v-w"
      const refs = [...set].sort((a, b) => { const [x1, y1] = a.split(":").map(parseFloat), [x2, y2] = b.split(":").map(parseFloat); return x1 - x2 || y1 - y2; });
      return [id, title, refs.join(", ")];
    }), byVerse: topicsByVerse });
for (const t of TR) total += write(`${t.id}.json`, tr[t.id]);
write("index.json", { source: "alislam.org Quran reader", numbering: "jamaat", translations: TR.map(({ id, lang, name }) => ({ id, lang, name })) });

const verses = ar.reduce((a, x) => a + x.filter(Boolean).length, 0);
console.log(`Quran data: ${verses}/6348 verses with Arabic, ${(total / 1e6).toFixed(1)} MB`);
console.log(`  word-by-word: ${aligned} verses aligned, ${unaligned} without; ${rootList.length} roots; ${topicsById.size} topics`);
for (const t of TR) {
  const n = tr[t.id].verses.flat().filter(Boolean).length;
  const notes = tr[t.id].notes.flat().filter(Boolean).reduce((a, x) => a + x.length, 0);
  console.log(`  ${t.id}: ${n} verses, ${notes} notes`);
}
if (problems.length) { console.log("Problems:"); problems.forEach(p => console.log("  " + p)); process.exitCode = 1; }
