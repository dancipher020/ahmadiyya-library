import asyncio, json, sys, pathlib
from playwright.async_api import async_playwright
out = pathlib.Path(sys.argv[1]); out.mkdir(parents=True, exist_ok=True)
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(); pg = await b.new_page(viewport={"width": 1200, "height": 1600})
        reqs = []
        pg.on("request", lambda r: "readquran" in r.url and reqs.append(r.url))
        await pg.goto("https://www.alislam.org/quran/app/2?options=ur,ts,en", wait_until="networkidle", timeout=120000)
        await pg.screenshot(path=str(out / "top.png"))
        info = await pg.evaluate("""() => {
          const sc = [...document.querySelectorAll('*')].filter(el => { const st = getComputedStyle(el).overflowY; return (st==='auto'||st==='scroll') && el.scrollHeight > el.clientHeight + 50; })
            .map(el => ({tag: el.tagName, id: el.id, cls: String(el.className).slice(0,80), sh: el.scrollHeight, ch: el.clientHeight}));
          const btns = [...document.querySelectorAll('button,a[role=button],[role=button]')].map(b => (b.innerText||b.getAttribute('aria-label')||'').trim()).filter(Boolean).slice(0,80);
          return {sc, btns, docH: document.documentElement.scrollHeight, winH: innerHeight};
        }""")
        for i in range(6):
            await pg.keyboard.press("End"); await pg.wait_for_timeout(1500)
        await pg.screenshot(path=str(out / "after-end.png"), full_page=False)
        info["requests"] = reqs
        (out / "info.json").write_text(json.dumps(info, ensure_ascii=False, indent=1))
        await b.close()
asyncio.run(main())
