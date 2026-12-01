import asyncio, sys, pathlib
from playwright.async_api import async_playwright
src = pathlib.Path(sys.argv[1]).resolve(); out = pathlib.Path(sys.argv[2]); out.mkdir(parents=True, exist_ok=True)
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(args=["--allow-file-access-from-files"])
        pg = await b.new_page(viewport={"width": 390, "height": 844}, device_scale_factor=2)
        for f in sorted(src.glob("*.html")):
            await pg.goto(f.as_uri()); await pg.evaluate("document.fonts.ready"); await pg.wait_for_timeout(1200)
            await pg.screenshot(path=str(out / (f.stem + ".png")))
        await b.close()
asyncio.run(main())
