# Screenshots of key screens with the real fonts and Quran text (run on GitHub by preview.yml).
import asyncio, subprocess, time, sys
from playwright.async_api import async_playwright
www, out = sys.argv[1], sys.argv[2]
srv = subprocess.Popen(["python3", "-m", "http.server", "8099", "-d", www], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(args=["--disable-web-security"]);  # like the app's native HTTP: no CORS
        pg = await b.new_page(viewport={"width": 390, "height": 844}, device_scale_factor=2)
        base = "http://localhost:8099/index.html"
        await pg.goto(base); await pg.wait_for_timeout(1500); await pg.screenshot(path=f"{out}/0-picker.png")
        await pg.evaluate("localStorage.setItem('settings', JSON.stringify({lang:'en',langChosen:true,shownTr:['ur-tahir','ur-saghir','en-sherali']}))")
        for name, h in [("1-fatiha", "#/quran/1"), ("2-baqarah", "#/quran/2"), ("3-ikhlas", "#/quran/112")]:
            await pg.goto(base + h); await pg.reload(); await pg.wait_for_timeout(2500); await pg.screenshot(path=f"{out}/{name}.png")
        # extra English screens: home with continue-reading, Juz list, search, settings
        await pg.evaluate("localStorage.setItem('lastRead', JSON.stringify({s:2,v:45})); localStorage.setItem('quranTab', '\"juz\"')")
        for name, h in [("a-home-en", "#/"), ("b-juz-en", "#/quran"), ("d-settings-en", "#/settings")]:
            await pg.goto(base + h); await pg.reload(); await pg.wait_for_timeout(2500); await pg.screenshot(path=f"{out}/{name}.png")
        await pg.goto(base + "#/search"); await pg.reload(); await pg.wait_for_timeout(2500)
        await pg.fill("#q", "kabir"); await pg.wait_for_timeout(1500); await pg.screenshot(path=f"{out}/c-search-en.png")
        await pg.evaluate("localStorage.setItem('quranTab', '\"surah\"')")
        await pg.evaluate("localStorage.setItem('settings', JSON.stringify({lang:'ur',langChosen:true}))")
        for name, h in [("4-home-ur", "#/"), ("5-rk-ur", "#/section/ruhani-khazain"), ("6-prayer-ur", "#/prayer"), ("7-sermon-ur", "#/sermon"), ("8-duas-ur", "#/section/duas")]:
            await pg.goto(base + h); await pg.reload(); await pg.wait_for_timeout(9000 if "sermon" in name else 2500); await pg.screenshot(path=f"{out}/{name}.png")
        await pg.evaluate("localStorage.setItem('settings', JSON.stringify({lang:'en',langChosen:true}))")
        await pg.goto(base + "#/sermon"); await pg.reload(); await pg.wait_for_timeout(9000); await pg.screenshot(path=f"{out}/9-sermon-en.png")
        await pg.goto(base + "#/quran/1"); await pg.reload(); await pg.wait_for_timeout(3000)
        await pg.locator("button.fn").first.click(); await pg.wait_for_timeout(500); await pg.screenshot(path=f"{out}/e-note.png")
        await pg.locator("details.intro summary").first.click(); await pg.wait_for_timeout(500); await pg.screenshot(path=f"{out}/f-intro.png")
        await b.close()
asyncio.run(main()); srv.terminate()
