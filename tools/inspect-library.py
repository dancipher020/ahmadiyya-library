import asyncio, json, sys, pathlib
from playwright.async_api import async_playwright
out = pathlib.Path(sys.argv[1]); out.mkdir(parents=True, exist_ok=True)
async def main():
    log = []
    async with async_playwright() as p:
        b = await p.chromium.launch(); pg = await b.new_page(viewport={"width": 1300, "height": 1600})
        step = {"name": "load"}
        async def on_resp(r):
            if "/api/" in r.url and "authors" not in r.url and "collections" not in r.url and "visit" not in r.url:
                body = ""
                try: body = await r.text()
                except Exception: pass
                log.append({"step": step["name"], "url": r.url, "status": r.status, "len": len(body), "head": body[:2500]})
        pg.on("response", on_resp)
        await pg.goto("https://new.alislam.org/library/books/quran-urdu-tafseer-e-kabeer-15?page=20", wait_until="networkidle", timeout=120000)
        await pg.wait_for_timeout(3000)
        async def act(name, fn):
            step["name"] = name
            try: await fn()
            except Exception as e: log.append({"step": name, "error": str(e)[:300]})
            await pg.wait_for_timeout(3500)
            await pg.screenshot(path=str(out / f"{name}.png"))
        await act("text-mode", lambda: pg.get_by_text("Selectable Text").first.click(timeout=8000))
        log.append({"step": "text-mode", "visible_text": (await pg.inner_text("body"))[:3000]})
        await act("toc", lambda: pg.get_by_text("TOC", exact=True).first.click(timeout=8000))
        log.append({"step": "toc", "visible_text": (await pg.inner_text("body"))[:3000]})
        await pg.keyboard.press("Escape")
        # list controls that look like paging
        ctrls = await pg.evaluate("""() => [...document.querySelectorAll('button,[role=button],a')].map(e => (e.getAttribute('aria-label')||e.title||e.innerText||'').trim()).filter(x => x && x.length < 40)""")
        log.append({"step": "controls", "list": ctrls[:120]})
        await act("next", lambda: pg.keyboard.press("ArrowRight"))
        log.append({"step": "next", "url": pg.url})
        await b.close()
    (out / "library.json").write_text(json.dumps(log, ensure_ascii=False, indent=1))
asyncio.run(main())
