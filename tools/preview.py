# Screenshots of the main screens with real fonts and data (run on GitHub by preview.yml).
import asyncio, subprocess, time, sys
from playwright.async_api import async_playwright
www, out = sys.argv[1], sys.argv[2]
srv = subprocess.Popen(["python3", "-m", "http.server", "8099", "-d", www], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
SHOTS = [("01-home", "#/"), ("02-quran", "#/quran"), ("03-reader", "#/quran/1"), ("05-root", "#/search/root/صبر"),
         ("06-smart", "#/search/smart/patience"), ("07-prayer", "#/prayer"), ("08-topics", "#/search/topic/patience"),
         ("09-tafseer", "#/section/tafseer"), ("10-sermon", "#/sermon"), ("11-ai", "#/search/smart/مشکل وقت میں صبر اور دعا")]
async def run(pg, lang):
    base = "http://localhost:8099/index.html"
    await pg.goto(base)
    await pg.evaluate(f"localStorage.clear(); localStorage.setItem('settings', JSON.stringify({{lang:'{lang}',langChosen:true,shownTr:['ur-tahir','en-sherali'],wbw:true}})); localStorage.setItem('lastRead', JSON.stringify({{s:2,v:45}}))")
    for name, h in SHOTS:
        await pg.goto(base + h); await pg.reload(); await pg.wait_for_timeout(9000 if "sermon" in name else 25000 if "ai" in name or "smart" in name else 2500)
        await pg.screenshot(path=f"{out}/{name}-{lang}.png")
        if name == "03-reader":
            await pg.locator(".wbw .w").nth(4).click(); await pg.wait_for_timeout(800)
            await pg.screenshot(path=f"{out}/04-word-{lang}.png")
    await pg.goto(base); await pg.evaluate("localStorage.clear()"); await pg.reload(); await pg.wait_for_timeout(1500)
    await pg.screenshot(path=f"{out}/00-picker.png")
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(args=["--disable-web-security"])  # like the app's native HTTP: no CORS
        pg = await b.new_page(viewport={"width": 390, "height": 844}, device_scale_factor=2)
        pg.on("console", lambda m: print("console:", m.type, m.text[:300]) if m.type in ("error", "warning") else None)
        pg.on("pageerror", lambda e: print("pageerror:", str(e)[:300]))
        for lang in ("ur", "en"): await run(pg, lang)
        await b.close()
asyncio.run(main()); srv.terminate()
