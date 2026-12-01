# Loads alislam.org's Quran reader in a browser and records the data requests it makes (run on GitHub).
import asyncio, json, sys
from playwright.async_api import async_playwright
out = sys.argv[1]
async def main():
    log = []
    async with async_playwright() as p:
        b = await p.chromium.launch(); pg = await b.new_page()
        async def on_resp(r):
            if r.request.resource_type in ("xhr", "fetch", "script", "document"):
                body = ""
                try:
                    if r.request.resource_type != "script": body = (await r.text())[:1500]
                except Exception: pass
                log.append({"url": r.url, "type": r.request.resource_type, "status": r.status, "body": body})
        pg.on("response", on_resp)
        for opt in ["ur", "en", "ts"]:
            await pg.goto(f"https://www.alislam.org/quran/app/112?options={opt}", wait_until="networkidle", timeout=90000)
            await pg.wait_for_timeout(4000)
            log.append({"page_text_" + opt: (await pg.inner_text("body"))[:3000]})
        await b.close()
    json.dump(log, open(f"{out}/probe.json", "w"), ensure_ascii=False, indent=1)
asyncio.run(main())
