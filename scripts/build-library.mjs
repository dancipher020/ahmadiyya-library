// Turns content-manifest.json into www/data/library.json (what the app reads)
// and www/data/sermon-config.json. A book is marked "bundled" only if its PDF
// really exists in www/books/, so a failed download never shows a broken "Open" button.
import fs from "node:fs";
import path from "node:path";

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const manifest = JSON.parse(fs.readFileSync(path.join(root, "content-manifest.json"), "utf8"));
const booksDir = path.join(root, "www", "books");
const exists = id => fs.existsSync(path.join(booksDir, `${id}.pdf`));

export function expandBooks(sec) {
  const books = [...sec.books];
  const g = sec.generate;
  if (g) {
    for (let n = g.from; n <= g.to; n++) {
      if (g.skip?.includes(n)) continue;
      const NN = String(n).padStart(2, "0");
      books.push({
        id: `${g.id_prefix || sec.id}-${NN}`,
        title_en: g.title_en.replace("{N}", n),
        title_ur: g.title_ur.replace("{N}", n.toString().replace(/\d/g, d => "۰۱۲۳۴۵۶۷۸۹"[d])),
        bundle: g.bundle, url: g.url_pattern.replace("{NN}", NN).replace("{N}", String(n)), verify: g.verify,
      });
    }
    const pre = g.id_prefix || sec.id;
    const vol = b => { const m = b.id.match(new RegExp(`^${pre}-(\\d+)$`)); return m ? +m[1] : (b.id.startsWith('quran-') || b.id === 'tafseer-e-sagheer' ? -1 : 1e9); };
    books.sort((a, b) => vol(a) - vol(b));
  }
  return books;
}

if (process.argv[1] === new URL(import.meta.url).pathname) {
  const report = [];
  const library = {
    generated: new Date().toISOString(),
    sections: manifest.sections.map(sec => ({
      id: sec.id, title_en: sec.title_en, title_ur: sec.title_ur,
      books: expandBooks(sec).map(b => {
        const bundled = !!b.bundle && exists(b.id);
        if (b.bundle && !bundled) report.push(`MISSING (should be bundled): ${b.id}`);
        return { id: b.id, title_en: b.title_en, title_ur: b.title_ur, bundled, url: bundled ? "" : (b.url || "") };
      }),
    })),
  };
  fs.mkdirSync(path.join(root, "www", "data"), { recursive: true });
  fs.writeFileSync(path.join(root, "www", "data", "library.json"), JSON.stringify(library));
  const fsCfg = manifest.friday_sermon;
  fs.writeFileSync(path.join(root, "www", "data", "sermon-config.json"),
    JSON.stringify({ en_summary_url: fsCfg.en_summary_url, ur_summary_url: fsCfg.ur_summary_url }));
  const n = library.sections.reduce((a, s) => a + s.books.length, 0);
  console.log(`library.json: ${library.sections.length} sections, ${n} books`);
  report.forEach(r => console.warn(r));
}
