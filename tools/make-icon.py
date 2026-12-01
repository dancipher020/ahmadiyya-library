# Renders the app icon / splash with the word الاحمدیہ in Jameel Noori Nastaleeq (run on GitHub, needs www/fonts).
import asyncio, sys, pathlib
from playwright.async_api import async_playwright
root = pathlib.Path(sys.argv[1]).resolve(); out = pathlib.Path(sys.argv[2]); out.mkdir(parents=True, exist_ok=True)
font = (root / "www/fonts/JameelNooriNastaleeq.ttf").as_uri()
def page(size, text_px, bg, star=True, ring=True):
    star_svg = f'''<svg viewBox="0 0 100 100" style="position:absolute;inset:0;width:100%;height:100%">
      <g fill="none" stroke="#c9a227" stroke-width="1.3" opacity=".55">
        <rect x="20" y="20" width="60" height="60"/><rect x="20" y="20" width="60" height="60" transform="rotate(45 50 50)"/></g></svg>''' if star else ""
    ring_css = "border:%dpx solid #c9a227;" % max(2, size // 90) if ring else ""
    return f'''<html><head><style>
      @font-face {{ font-family: JN; src: url("{font}"); }}
      html,body {{ margin:0; width:{size}px; height:{size}px; background:{bg}; }}
      .box {{ position:relative; width:{size}px; height:{size}px; display:flex; align-items:center; justify-content:center; }}
      .disc {{ position:absolute; width:{int(size*0.74)}px; height:{int(size*0.74)}px; border-radius:50%; {ring_css} box-sizing:border-box; }}
      .t {{ position:relative; font-family:JN; font-size:{text_px}px; color:#e8c55a; direction:rtl; line-height:1; padding-top:{int(text_px*0.35)}px;
            text-shadow:0 {max(1,size//256)}px {max(2,size//128)}px rgba(0,0,0,.35); }}
    </style></head><body><div class="box">{star_svg}<div class="disc"></div><div class="t">الاحمدیہ</div></div></body></html>'''
async def shot(p, name, size, text_px, bg, transparent=False, **kw):
    b = await p.chromium.launch(); pg = await b.new_page(viewport={"width": size, "height": size})
    await pg.set_content(page(size, text_px, bg, **kw)); await pg.evaluate("document.fonts.ready"); await pg.wait_for_timeout(800)
    await pg.screenshot(path=str(out / name), omit_background=transparent); await b.close()
async def main():
    async with async_playwright() as p:
        await shot(p, "icon-only.png", 1024, 250, "#0f5132")
        await shot(p, "icon-foreground.png", 1024, 190, "transparent", transparent=True, star=False, ring=False)
        await shot(p, "splash.png", 2732, 420, "#0f5132", star=False, ring=False)
        await shot(p, "icon-192.png", 192, 47, "#0f5132")
asyncio.run(main())
