# Turns the collected Tafseer-e-Kabir pages (tools/collect-tk.py) into the app's data in content/tk/:
#   vNN.json    {"offset": front-matter pages, "pages": {pageNum: text}}   one file per volume
#   index.json  {"S:V": [volume, pageNum, exact(1/0)]}                       where each verse's commentary starts
#   meta.json   [{volume, offset, pages, surahs: [[surah, pageNum], ...]}]
# Verse pages are found from the verse headings in the book: the verse's last words followed by its number (e.g. ...۰۰۲).
import json, re, sys, pathlib
src = pathlib.Path(sys.argv[1]); root = pathlib.Path(__file__).resolve().parent.parent
out = root / "content" / "tk"; out.mkdir(parents=True, exist_ok=True)
AR = json.load(open(root / "content" / "quran" / "ar.json", encoding="utf-8"))
U = "۰۱۲۳۴۵۶۷۸۹"

def norm(s):
    s = re.sub("[ؐ-ًؚ-ٰٟۖ-ۭـٴ‌‍]", "", s)
    s = re.sub("[أإآٱ]", "ا", s); s = re.sub("[يىیے]", "ی", s)
    s = re.sub("[هةۃھہ]", "ہ", s); s = re.sub("[كک]", "ک", s)
    s = s.replace("ؤ", "و").replace("ا", "")
    s = re.sub("[^؀-ۿ ]", " ", s); s = re.sub("[۰-۹٠-٩]", " ", s)
    return re.sub(r"\s+", " ", s).strip()

toc = json.load(open(src / "toc.json", encoding="utf-8")) if (src / "toc.json").exists() else []
FRONT = ("title", "copyright", "foreword")
meta, index, problems = [], {}, []
for f in sorted(src.glob("vol-*.json")):
    vol = json.load(open(f, encoding="utf-8")); v = vol["volume"]
    pages = sorted(((p["pageNum"], p.get("content", "") or "") for p in vol["pages"]), key=lambda x: x[0])
    slug = f"quran-urdu-tafseer-e-kabeer-{v}"
    entries = [e["location"] for e in toc if e["location"]["bookSlug"] == slug]
    # surahs in this volume, from the table of contents ("12. Yusuf | ...")
    surahs = []
    for e in entries:
        m = re.match(r"\s*(\d+)\.", e["title"]["en"])
        if m: surahs.append([int(m.group(1)), e["page"]])
    content_start = next((e["page"] for e in entries if not e["title"]["en"].lower().startswith(FRONT)), None)
    offset = (content_start - 1) if content_start else next((n - 1 for n, t in pages if t.strip()), 0)
    (out / f"v{v:02d}.json").write_text(json.dumps({"offset": offset, "pages": {str(n): t for n, t in pages if t.strip()}},
                                                    ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    N = [norm(t) for _, t in pages]
    found = {"marker": 0, "lughat": 0, "near": 0}
    for i, (s, start) in enumerate(surahs):
        pi = next((j for j, (n, _) in enumerate(pages) if n >= start), 0)
        end_page = surahs[i + 1][1] if i + 1 < len(surahs) else 10**9
        last = None
        for vv in range(1, len(AR[s - 1]) + 1):
            if s not in (1, 9) and vv == 1:
                continue
            words = norm(AR[s - 1][vv - 1]).split()
            tails = [" ".join(words[-k:]) for k in (3, 2) if len(words) >= k] or [" ".join(words)]
            marker = "".join(U[int(c)] for c in f"{vv:03d}")
            hit = how = None
            for j in range(pi, len(pages)):
                if pages[j][0] >= end_page: break
                t = pages[j][1]
                for m in re.finditer(marker, t):
                    before = norm(t[max(0, m.start() - len(AR[s - 1][vv - 1]) - 80):m.start()])
                    if any(tl in before[-(len(tl) + 15):] for tl in tails): hit, how = j, "marker"; break
                if hit is not None: break
            if hit is None:
                key = " ".join(words[:4])
                for j in range(pi, len(pages)):
                    if pages[j][0] >= end_page: break
                    k = N[j].find(key)
                    if k >= 0 and "حل لغت" in (N[j][k:] + " " + (N[j + 1][:800] if j + 1 < len(N) else ""))[:1500]:
                        hit, how = j, "lughat"; break
            if hit is None:
                hit, how = (last if last is not None else pi), "near"
            found[how] += 1; pi = last = hit
            index[f"{s}:{vv}"] = [v, pages[hit][0], 0 if how == "near" else 1]
    meta.append({"volume": v, "offset": offset, "pages": len(pages), "surahs": surahs})
    print(f"volume {v}: surahs {[s for s, _ in surahs]} offset {offset} verses {found}")

(out / "index.json").write_text(json.dumps(index, separators=(",", ":")), encoding="utf-8")
(out / "meta.json").write_text(json.dumps(meta, ensure_ascii=False), encoding="utf-8")
size = sum(p.stat().st_size for p in out.glob("*.json"))
print(f"Tafseer-e-Kabir text: {len(meta)} volumes, {len(index)} verses linked, {size/1e6:.1f} MB")
