import asyncio, json, sys, pathlib
from playwright.async_api import async_playwright
out = pathlib.Path(sys.argv[1]); out.mkdir(parents=True, exist_ok=True)
async def main():
    log = []
    async with async_playwright() as p:
        b = await p.chromium.launch(); pg = await b.new_page(viewport={"width": 1200, "height": 1600})
        async def on_resp(r):
            if r.request.resource_type in ("xhr", "fetch"):
                body = ""
                try: body = (await r.text())
                except Exception: pass
                log.append({"url": r.url, "status": r.status, "len": len(body), "head": body[:1500]})
        pg.on("response", on_resp)
        await pg.goto("https://new.alislam.org/library/books/quran-urdu-tafseer-e-kabeer-15?page=20", wait_until="networkidle", timeout=120000)
        await pg.wait_for_timeout(4000)
        text = await pg.inner_text("body")
        log.append({"page_text": text[:4000]})
        # go to the next page the way a reader would, to see what loads
        try:
            await pg.get_by_role("link", name="Page 17").first.click(timeout=8000)
        except Exception as e:
            log.append({"click_error": str(e)[:200]})
        await pg.wait_for_timeout(4000)
        log.append({"after_click_url": pg.url})
        await b.close()
    (out / "library.json").write_text(json.dumps(log, ensure_ascii=False, indent=1))
asyncio.run(main())
