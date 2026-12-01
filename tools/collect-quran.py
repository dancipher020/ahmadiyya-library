# Opens each surah in alislam.org's Quran reader in a normal browser, scrolls through it like a reader,
# and saves the verse data the page loads (Arabic text, Urdu, English, Tafseer-e-Sagheer, notes). Runs on GitHub.
import asyncio, json, sys, pathlib, re
from playwright.async_api import async_playwright
out = pathlib.Path(sys.argv[1]); out.mkdir(parents=True, exist_ok=True)
surahs = [int(x) for x in sys.argv[2].split(",")] if len(sys.argv) > 2 and sys.argv[2] != "all" else list(range(1, 115))
COUNTS = [7,286,200,176,120,165,206,75,129,109,123,111,43,52,99,128,111,110,98,135,112,78,118,64,77,227,93,88,69,60,34,30,73,54,45,83,182,88,75,85,54,53,89,59,37,35,38,29,18,45,60,49,62,55,78,96,29,22,24,13,14,11,11,18,12,12,30,52,52,44,28,28,20,56,40,31,50,40,46,42,29,19,36,25,22,17,19,26,30,20,15,21,11,8,8,19,5,8,8,11,11,8,3,9,5,4,7,3,6,3,5,4,5,6]
jcount = lambda s: COUNTS[s-1] + (0 if s in (1, 9) else 1)

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(); pg = await b.new_page(viewport={"width": 1200, "height": 1600})
        verses = {}
        async def on_resp(r):
            if "api.readquran.app/chapter/" in r.url and "/intro/" not in r.url and r.status == 200:
                try:
                    for v in await r.json():
                        verses[(v["ch"], v["v"])] = v
                except Exception: pass
        intros = {}
        async def on_intro(r):
            if "api.readquran.app/chapter/intro/" in r.url and r.status == 200:
                try: d = await r.json(); intros[d["ch"]] = d
                except Exception: pass
        pg.on("response", on_resp); pg.on("response", on_intro)
        for s in surahs:
            await pg.goto(f"https://www.alislam.org/quran/app/{s}?options=ur,ts,en", wait_until="networkidle", timeout=120000)
            need, stall, last = jcount(s), 0, -1
            while stall < 12:
                have = sum(1 for (c, _) in verses if c == s)
                if have >= need: break
                stall = stall + 1 if have == last else 0; last = have
                # scroll whichever element holds the verse list to its end, like a reader reaching the bottom
                await pg.evaluate("""() => { const els = [document.scrollingElement, ...document.querySelectorAll('*')];
                    for (const el of els) { if (!el) continue; const st = getComputedStyle(el).overflowY;
                      if (el === document.scrollingElement || ((st === 'auto' || st === 'scroll') && el.scrollHeight > el.clientHeight + 50))
                        el.scrollTop = el.scrollHeight; } }""")
                await pg.mouse.move(600, 800); await pg.mouse.wheel(0, 3000); await pg.wait_for_timeout(1500)
            got = sorted([v for (c, _), v in verses.items() if c == s], key=lambda v: v["v"])
            (out / f"{s:03d}.json").write_text(json.dumps({"intro": intros.get(s), "verses": got}, ensure_ascii=False))
            print(f"surah {s}: {len(got)}/{need} verses", flush=True)
        await b.close()
asyncio.run(main())
