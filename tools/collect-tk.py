# Reads Tafseer-e-Kabir volumes in alislam.org's online library ("Selectable Text" view) in a normal browser,
# scrolling through each volume like a reader, and saves the page text the reader loads. Runs on GitHub.
import asyncio, json, re, sys, pathlib
from playwright.async_api import async_playwright
out = pathlib.Path(sys.argv[1]); out.mkdir(parents=True, exist_ok=True)
vols = [int(x) for x in sys.argv[2].split(",")] if sys.argv[2] != "all" else list(range(1, 16))
SCROLL_JS = """() => { const els = [document.scrollingElement, ...document.querySelectorAll('*')];
  for (const el of els) { if (!el) continue; const st = getComputedStyle(el).overflowY;
    if (el === document.scrollingElement || ((st === 'auto' || st === 'scroll') && el.scrollHeight > el.clientHeight + 50))
      el.scrollTop = el.scrollTop + el.clientHeight * 0.9; } }"""
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(); pg = await b.new_page(viewport={"width": 1300, "height": 1600})
        pages, toc = {}, {}
        async def on_resp(r):
            try:
                if "/api/books/text?" in r.url and r.status == 200:
                    m = re.search(r"id=([\w-]+)", r.url)
                    for x in await r.json():
                        pages.setdefault(m.group(1), {})[x["pageNum"]] = x
                elif "/api/books/toc?" in r.url and r.status == 200:
                    toc["all"] = await r.json()
            except Exception: pass
        pg.on("response", on_resp)
        for v in vols:
            await pg.goto(f"https://new.alislam.org/library/books/quran-urdu-tafseer-e-kabeer-{v}?page=1", wait_until="networkidle", timeout=120000)
            await pg.wait_for_timeout(2500)
            try: await pg.get_by_text("Selectable Text").first.click(timeout=8000)
            except Exception: pass
            await pg.wait_for_timeout(2500)
            body = await pg.inner_text("body")
            total = int((re.search(r"of\s+(\d+)", body) or [0, 0])[1])
            book_id = None; stall = 0; last = -1
            while stall < 15:
                if not book_id and pages: book_id = max(pages, key=lambda k: len(pages[k]))
                have = len(pages.get(book_id, {})) if book_id else 0
                if total and have >= total: break
                stall = stall + 1 if have == last else 0; last = have
                await pg.evaluate(SCROLL_JS); await pg.mouse.move(650, 900); await pg.mouse.wheel(0, 1400)
                await pg.wait_for_timeout(900)
            got = pages.get(book_id, {})
            (out / f"vol-{v:02d}.json").write_text(json.dumps({"volume": v, "bookId": book_id, "total": total,
                "pages": [got[k] for k in sorted(got)]}, ensure_ascii=False))
            print(f"volume {v}: {len(got)}/{total} pages ({book_id})", flush=True)
            if not toc:  # table of contents (all volumes), loaded when the TOC panel is opened
                try:
                    await pg.get_by_text("TOC", exact=True).first.click(timeout=8000); await pg.wait_for_timeout(3000)
                except Exception: pass
        if toc: (out / "toc.json").write_text(json.dumps(toc["all"], ensure_ascii=False))
        await b.close()
asyncio.run(main())
