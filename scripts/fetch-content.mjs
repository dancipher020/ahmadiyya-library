// Runs on GitHub during the build (needs internet). Downloads:
//   1. Quran Arabic text (Tanzil, Uthmani) -> www/data/quran/ar.json  (standard numbering, Bismillah removed from verse 1)
//   2. Jamaat Quran translations          -> www/data/quran/<id>.json (Jamaat numbering) — via scripts/importers/
//   3. Every book marked bundle=true       -> www/books/<id>.pdf
// Failures are reported but don't stop the build; build-library.mjs hides anything that didn't download.
import fs from "node:fs";
import path from "node:path";
import { expandBooks } from "./build-library.mjs";

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const manifest = JSON.parse(fs.readFileSync(path.join(root, "content-manifest.json"), "utf8"));
const out = p => { const f = path.join(root, "www", p); fs.mkdirSync(path.dirname(f), { recursive: true }); return f; };
const problems = [];

async function download(url, dest, tries = 3) {
  for (let i = 1; i <= tries; i++) {
    try {
      const r = await fetch(url, { headers: { "User-Agent": "AhmadiyyaLibraryBuild/1.0" } });
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      const buf = Buffer.from(await r.arrayBuffer());
      fs.writeFileSync(dest, buf);
      return buf.length;
    } catch (e) {
      if (i === tries) throw e;
      await new Promise(res => setTimeout(res, 2000 * i));
    }
  }
}

async function quranArabic() {
  const src = manifest.quran.arabic.source;
  const r = await fetch(src);
  if (!r.ok) throw new Error(`Tanzil HTTP ${r.status}`);
  const lines = (await r.text()).split("\n").filter(l => /^\d+\|\d+\|/.test(l));
  const quran = Array.from({ length: 114 }, () => []);
  for (const l of lines) { const [s, v, ...rest] = l.split("|"); quran[+s - 1][+v - 1] = rest.join("|").trim(); }
  // Tanzil prefixes Bismillah to verse 1 of most surahs; the app shows it as its own verse (Jamaat numbering).
  const bism = quran[0][0];
  for (let s = 2; s <= 114; s++) {
    if (s === 9) continue;
    if (quran[s - 1][0].startsWith(bism)) quran[s - 1][0] = quran[s - 1][0].slice(bism.length).trim();
  }
  const total = quran.reduce((a, s) => a + s.length, 0);
  if (total !== 6236) throw new Error(`Unexpected verse count ${total}`);
  fs.writeFileSync(out("data/quran/ar.json"), JSON.stringify(quran));
  console.log("✓ Quran Arabic: 6236 verses");
}

async function quranTranslations() {
  const index = { translations: [] };
  for (const tr of manifest.quran.translations) {
    const importer = path.join(root, "scripts", "importers", `${tr.id}.mjs`);
    if (!fs.existsSync(importer)) { problems.push(`translation ${tr.id}: no importer yet`); continue; }
    try {
      const { default: load } = await import(importer);
      const verses = await load(); // [114][jamaatAyahCount] strings
      fs.writeFileSync(out(`data/quran/${tr.id}.json`), JSON.stringify({ verses }));
      index.translations.push({ id: tr.id, lang: tr.lang, name: tr.name });
      console.log(`✓ translation ${tr.id}`);
    } catch (e) { problems.push(`translation ${tr.id}: ${e.message}`); }
  }
  fs.writeFileSync(out("data/quran/index.json"), JSON.stringify(index));
}

async function books() {
  let total = 0;
  for (const sec of manifest.sections) {
    for (const b of expandBooks(sec).filter(b => b.bundle)) {
      if (!b.url) { problems.push(`book ${b.id}: no URL in manifest`); continue; }
      try {
        const n = await download(b.url, out(`books/${b.id}.pdf`));
        total += n; console.log(`✓ ${b.id} (${(n / 1e6).toFixed(1)} MB)`);
      } catch (e) { problems.push(`book ${b.id}: ${e.message} — ${b.url}`); }
    }
  }
  console.log(`Books bundled: ${(total / 1e9).toFixed(2)} GB`);
}

// Tafseer-e-Kabir as text (content/tk, made by tools/build-tk.py)
const tkDir = path.join(root, "content", "tk");
if (fs.existsSync(path.join(tkDir, "meta.json"))) {
  for (const f of fs.readdirSync(tkDir)) fs.copyFileSync(path.join(tkDir, f), out(`data/tk/${f}`));
  console.log("✓ Tafseer-e-Kabir text from content/tk");
}

// On-phone AI search data (content/ai, made by scripts/ai-embed.mjs)
const aiDir = path.join(root, "content", "ai");
if (fs.existsSync(path.join(aiDir, "meta.json"))) {
  for (const f of fs.readdirSync(aiDir)) fs.copyFileSync(path.join(aiDir, f), out(`data/ai/${f}`));
  console.log("✓ AI search data from content/ai");
}

// Jamaat Quran data (Arabic, translations, notes, intros) collected from alislam.org's reader, kept in content/quran/
const jamaatDir = path.join(root, "content", "quran");
if (fs.existsSync(path.join(jamaatDir, "index.json"))) {
  for (const f of fs.readdirSync(jamaatDir)) fs.copyFileSync(path.join(jamaatDir, f), out(`data/quran/${f}`));
  console.log("✓ Quran: Jamaat text and translations from content/quran");
} else {
  try { await quranArabic(); } catch (e) { problems.push(`Quran Arabic: ${e.message}`); }
  await quranTranslations();
}
if (!process.argv.includes("--no-books")) await books();

if (problems.length) {
  console.log("\n⚠ Content problems (app still builds, these items are hidden):");
  problems.forEach(p => console.log("  - " + p));
  if (process.env.GITHUB_STEP_SUMMARY)
    fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, "### Content problems\n" + problems.map(p => `- ${p}`).join("\n") + "\n");
}
