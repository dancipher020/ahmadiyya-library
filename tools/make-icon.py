# Renders the app icon / splash: the word الاحمدیہ in Jameel Noori Nastaleeq, gold on green (run on GitHub, needs www/fonts).
import asyncio, sys, pathlib
from playwright.async_api import async_playwright
root = pathlib.Path(sys.argv[1]).resolve(); out = pathlib.Path(sys.argv[2]).resolve(); out.mkdir(parents=True, exist_ok=True)
html_file = root / "www" / "_icon.html"   # next to fonts/, so the file:// font is allowed to load

def page(size, width_frac, bg, star):
    star_svg = '''<svg viewBox="0 0 100 100" style="position:absolute;inset:0;width:100%;height:100%">
      <g fill="none" stroke="#c9a227" stroke-width="0.9" opacity=".45">
        <rect x="17" y="17" width="66" height="66"/><rect x="17" y="17" width="66" height="66" transform="rotate(45 50 50)"/></g></svg>''' if star else ""
    return f'''<!doctype html><html><head><meta charset="utf-8"><style>
      @font-face {{ font-family: JN; src: url("fonts/JameelNooriNastaleeq.ttf"); }}
      html,body {{ margin:0; width:{size}px; height:{size}px; background:{bg}; overflow:hidden; }}
      .box {{ position:relative; width:{size}px; height:{size}px; }}
      .t {{ position:absolute; left:50%; top:50%; font-family:JN; font-size:100px; color:#e8c55a; direction:rtl;
            white-space:nowrap; line-height:1; text-shadow:0 2px 6px rgba(0,0,0,.35); }}
    </style></head><body><div class="box">{star_svg}<span class="t" id="t">الاحمدیہ</span></div>
    <script>
      document.fonts.load('100px JN').then(() => {{
        const t = document.getElementById('t'); const target = {size} * {width_frac};
        t.style.fontSize = (100 * target / t.getBoundingClientRect().width) + 'px';
        // centre on the ink box (Nastaleeq ink sits low in its line box)
        const r = t.getBoundingClientRect();
        t.style.transform = `translate(-50%, -50%) translateY(${{-r.height * 0.06}}px)`;
        document.title = document.fonts.check('100px JN') ? 'ready' : 'nofont';
      }});
    </script></body></html>'''

async def shot(p, name, size, width_frac, bg, star=True, transparent=False):
    html_file.write_text(page(size, width_frac, bg, star), encoding="utf-8")
    b = await p.chromium.launch(args=["--allow-file-access-from-files"])
    pg = await b.new_page(viewport={"width": size, "height": size})
    await pg.goto(html_file.as_uri()); await pg.wait_for_function("document.title !== ''", timeout=20000)
    print(name, await pg.title())
    await pg.screenshot(path=str(out / name), omit_background=transparent); await b.close()

async def main():
    async with async_playwright() as p:
        await shot(p, "icon-only.png", 1024, 0.70, "#0f5132", star=False)
        await shot(p, "icon-foreground.png", 1024, 0.50, "transparent", star=False, transparent=True)  # inside Android's safe zone
        await shot(p, "splash.png", 2732, 0.34, "#0f5132", star=False)
        await shot(p, "icon-192.png", 192, 0.74, "#0f5132", star=False)
    html_file.unlink(missing_ok=True)
asyncio.run(main())
