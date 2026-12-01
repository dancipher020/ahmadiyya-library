# Generates static UI mockups (design/mockups/*.html) from real app data, for approval before the redesign.
import json, re, pathlib, collections, sys
root = pathlib.Path(__file__).resolve().parent.parent
Q = pathlib.Path(sys.argv[1])  # collected Quran reader data (001.json..114.json)
out = root / "design" / "mockups"
AR = json.load(open(root / "content/quran/ar.json", encoding="utf-8"))
UR = json.load(open(root / "content/quran/ur-tahir.json", encoding="utf-8"))["verses"]
EN = json.load(open(root / "content/quran/en-sherali.json", encoding="utf-8"))["verses"]
U = "۰۱۲۳۴۵۶۷۸۹"; un = lambda n: "".join(U[int(c)] if c.isdigit() else c for c in str(n))
esc = lambda s: (s or "").replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")
NAMES = json.loads(re.search(r"export const SURAHS = (\[.*?\]);", (root / "www/js/surahs.js").read_text(encoding="utf-8"), re.S).group(1))

ICON = {  # simple line icons (24x24)
 "quran": '<path d="M4 5c3-1 5-1 8 1v14c-3-2-5-2-8-1z"/><path d="M20 5c-3-1-5-1-8 1v14c3-2 5-2 8-1z"/>',
 "tafseer": '<path d="M5 4h11l3 3v13H5z"/><path d="M8 9h8M8 12h8M8 15h5"/>',
 "books": '<path d="M5 4h4v16H5zM10 4h4v16h-4z"/><path d="M15.5 5l3.5-1 2 15-3.5 1z"/>',
 "hadith": '<path d="M7 4h10a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H7"/><path d="M7 4a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2"/><path d="M9 9h6M9 13h6"/>',
 "dua": '<path d="M12 3a7 7 0 1 0 6 10A6 6 0 1 1 12 3z"/><path d="M17 4l.7 1.6L19.3 6l-1.6.7L17 8.3l-.7-1.6L14.7 6l1.6-.4z"/>',
 "mic": '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M6 11a6 6 0 0 0 12 0M12 17v4M9 21h6"/>',
 "clock": '<circle cx="12" cy="12" r="8"/><path d="M12 8v4l3 2"/>',
 "qibla": '<circle cx="12" cy="12" r="8"/><path d="M14.5 9.5l-1.6 4.4-4.4 1.6 1.6-4.4z"/>',
 "bookmark": '<path d="M7 4h10v17l-5-4-5 4z"/>',
 "search": '<circle cx="11" cy="11" r="6"/><path d="M20 20l-4.5-4.5"/>',
 "home": '<path d="M4 11l8-7 8 7v9H4z"/><path d="M10 20v-5h4v5"/>',
 "gear": '<circle cx="12" cy="12" r="3"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M5.6 18.4l2.1-2.1M16.3 7.7l2.1-2.1"/>',
 "bell": '<path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4z"/><path d="M10 20a2 2 0 0 0 4 0"/>',
 "copy": '<rect x="8" y="8" width="11" height="12" rx="2"/><path d="M5 16V5a1 1 0 0 1 1-1h9"/>',
 "share": '<circle cx="18" cy="5" r="2.5"/><circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="19" r="2.5"/><path d="M8.2 10.8l7.6-4.4M8.2 13.2l7.6 4.4"/>',
 "spark": '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/><path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z"/>',
 "root": '<path d="M12 3v8"/><path d="M12 11c-3 0-5 2-6 6M12 11c3 0 5 2 6 6M12 11v9"/>',
 "play": '<circle cx="12" cy="12" r="9"/><path d="M10 8.5l5 3.5-5 3.5z"/>',
}
ico = lambda k, cls="": f'<svg class="ic {cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">{ICON[k]}</svg>'

CSS = """
@font-face { font-family: JN; src: url("../../www/fonts/JameelNooriNastaleeq.ttf"); }
@font-face { font-family: MN; src: url("../../www/fonts/ManzoorNaskh.ttf"); }
:root { --g1:#0b4d33; --g2:#127a50; --g3:#1aa06a; --gold:#d4a72c; --bg:#f3f6f4; --card:#fff; --ink:#1b2620; --mut:#6d7a73; --line:#e3e9e5; }
* { box-sizing: border-box; margin: 0; padding: 0; }
body { width: 390px; height: 844px; overflow: hidden; background: var(--bg); color: var(--ink); font: 15px/1.45 system-ui, Roboto, sans-serif; position: relative; }
.ur { font-family: JN, serif; direction: rtl; line-height: 1.9; font-size: 1.22em; }
.nav .ur, .chip.ur, .sec.ur { font-size: 1.1em; }
.ar { font-family: MN, serif; direction: rtl; }
.ic { width: 24px; height: 24px; }
.status { background: var(--g1); height: 26px; display: flex; justify-content: space-between; align-items: center; padding: 0 18px; font-size: 12px; color: #fff; font-weight: 600; }
.hdr { background: linear-gradient(160deg, var(--g1), var(--g2)); color: #fff; padding-bottom: 18px; border-radius: 0 0 26px 26px; }
.bar { display: flex; align-items: center; gap: 10px; padding: 8px 16px 4px; }
.bar .t { flex: 1; font-size: 30px; }
.round { width: 38px; height: 38px; border-radius: 50%; background: rgba(255,255,255,.14); display: grid; place-items: center; color: #fff; }
.pill { border: 1px solid rgba(255,255,255,.5); border-radius: 16px; padding: 2px 12px; font-size: 13px; }
.prayer { margin: 10px 16px 0; background: rgba(255,255,255,.12); border: 1px solid rgba(255,255,255,.18); border-radius: 18px; padding: 12px 16px; display: flex; align-items: center; gap: 12px; }
.prayer .big { font-size: 30px; font-weight: 700; letter-spacing: .5px; }
.prayer .cd { font-size: 12px; opacity: .85; }
.times { display: flex; justify-content: space-between; margin: 12px 16px 0; font-size: 11px; text-align: center; opacity: .95; }
.times div b { display: block; font-size: 13px; }
.times .on { background: rgba(255,255,255,.2); border-radius: 10px; padding: 2px 6px; }
.wrap { padding: 14px 16px 0; }
.card { background: var(--card); border-radius: 18px; box-shadow: 0 2px 10px rgba(16,60,40,.07); padding: 14px; margin-bottom: 12px; }
.row { display: flex; align-items: center; gap: 12px; }
.grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; }
.tile { text-align: center; font-size: 12px; }
.tile .bub { width: 56px; height: 56px; margin: 0 auto 6px; border-radius: 18px; display: grid; place-items: center; color: #fff; box-shadow: 0 4px 10px rgba(0,0,0,.12); }
.tile .bub .ic { width: 28px; height: 28px; }
.tile .ur { font-size: 15px; line-height: 1.7; }
.c1{background:linear-gradient(135deg,#12a066,#0b6e45)} .c2{background:linear-gradient(135deg,#f0a43a,#d07a12)} .c3{background:linear-gradient(135deg,#4a8de0,#2862b8)}
.c4{background:linear-gradient(135deg,#9a6be0,#6c3fc0)} .c5{background:linear-gradient(135deg,#e0607e,#b93359)} .c6{background:linear-gradient(135deg,#2bb5b0,#14807c)}
.c7{background:linear-gradient(135deg,#7f9c3a,#58731c)} .c8{background:linear-gradient(135deg,#d6a634,#a57c12)}
.sec { font-size: 13px; color: var(--mut); margin: 4px 2px 8px; }
.nav { position: absolute; bottom: 0; left: 0; right: 0; height: 64px; background: #fff; display: flex; border-top: 1px solid var(--line); box-shadow: 0 -2px 10px rgba(0,0,0,.04); }
.nav a { flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: center; color: #8a968f; font-size: 11px; gap: 2px; }
.nav a.on { color: var(--g2); } .nav a.on .ic { background: #e3f3ea; border-radius: 12px; padding: 3px 10px; width: 44px; height: 28px; }
.nav .ur { font-size: 13px; line-height: 1.5; }
.badge8 { width: 40px; height: 40px; display: grid; place-items: center; position: relative; color: var(--g2); font-weight: 700; font-size: 13px; }
.badge8::before, .badge8::after { content: ""; position: absolute; inset: 6px; border: 1.6px solid var(--gold); border-radius: 6px; }
.badge8::after { transform: rotate(45deg); }
.chips { display: flex; gap: 8px; overflow: hidden; padding: 2px 0 10px; }
.chip { white-space: nowrap; border-radius: 16px; padding: 4px 12px; background: #fff; border: 1px solid var(--line); font-size: 13px; }
.chip.on { background: var(--g2); color: #fff; border-color: var(--g2); }
.searchbox { margin: 10px 16px 0; background: #fff; border-radius: 14px; padding: 10px 14px; display: flex; align-items: center; gap: 10px; color: var(--mut); }
.sheet { position: absolute; left: 0; right: 0; bottom: 0; background: #fff; border-radius: 24px 24px 0 0; box-shadow: 0 -8px 30px rgba(0,0,0,.18); padding: 10px 18px 22px; }
.grab { width: 44px; height: 5px; border-radius: 3px; background: #d5ddd8; margin: 0 auto 10px; }
.wbw { display: flex; flex-wrap: wrap; flex-direction: row-reverse; gap: 6px 10px; justify-content: flex-start; }
.wbw .w { text-align: center; padding: 4px 6px; border-radius: 10px; }
.wbw .w .a { font-family: MN, serif; font-size: 26px; line-height: 1.7; }
.wbw .w .m { font-size: 10.5px; color: var(--mut); max-width: 86px; }
.wbw .w.sel { background: #e3f3ea; outline: 1.5px solid var(--g3); }
.acts { display: flex; gap: 18px; color: var(--mut); padding-top: 8px; border-top: 1px dashed var(--line); margin-top: 8px; }
.acts .ic { width: 20px; height: 20px; }
.tkchip { display: inline-flex; align-items: center; gap: 6px; background: #fdf6e3; color: #8a6510; border-radius: 12px; padding: 0 10px; font-size: 13px; }
.ring { width: 190px; height: 190px; margin: 6px auto 0; border-radius: 50%; display: grid; place-items: center; text-align: center;
  background: conic-gradient(var(--gold) 0 68%, rgba(255,255,255,.18) 68% 100%); position: relative; }
.ring::before { content: ""; position: absolute; inset: 9px; border-radius: 50%; background: var(--g2); }
.ring > div { position: relative; }
.anim { position: absolute; left: 12px; bottom: 72px; background: rgba(0,0,0,.65); color: #fff; font-size: 10px; padding: 3px 8px; border-radius: 8px; z-index: 9; }
"""
def page(name, body, lang="ur"):
    (out / f"{name}.html").write_text(f'<!doctype html><html lang="{lang}"><head><meta charset="utf-8"><style>{CSS}</style></head><body>{body}</body></html>', encoding="utf-8")

def nav(active, lang="ur"):
    items = [("home", "ہوم", "Home"), ("quran", "قرآن", "Quran"), ("search", "تلاش", "Search"), ("bookmark", "محفوظ", "Saved"), ("gear", "ترتیبات", "Settings")]
    if lang == "ur": items = items[::-1]
    return '<div class="nav">' + "".join(f'<a class="{"on" if k == active else ""}">{ico(k)}<span class="{"ur" if lang == "ur" else ""}">{u if lang == "ur" else e}</span></a>' for k, u, e in items) + "</div>"
status = '<div class="status"><span>9:41</span><span>● ● ▮</span></div>'

def home(lang):
    L = (lambda u, e: u) if lang == "ur" else (lambda u, e: e)
    tiles = [("quran","c1","قرآن کریم","Holy Quran"),("tafseer","c2","تفاسیر","Tafseer"),("books","c3","روحانی خزائن","Ruhani Khazain"),("hadith","c4","احادیث","Hadith"),
             ("dua","c5","دعائیں","Duas"),("mic","c6","خطبہ جمعہ","Friday Sermon"),("qibla","c7","قبلہ","Qibla"),("search","c8","مادہ تلاش","Root Search")]
    if lang == "ur": tiles = [tiles[i] for i in (3,2,1,0,7,6,5,4)]
    names = [("فجر","Fajr","5:32"),("ظہر","Zuhr","12:04"),("عصر","Asr","3:31"),("مغرب","Maghrib","5:16"),("عشاء","Isha","6:38")]
    if lang == "ur": names = names[::-1]
    v = AR[1][255].split("۔")[0]
    body = f'''{status}<div class="hdr"><div class="bar" {'dir="rtl"' if lang=="ur" else ""}>
      <span class="t {'ur' if lang=='ur' else ''}" style="{'' if lang=='ur' else 'font-size:21px;font-weight:700'}">{L("الاحمدیہ","Al-Ahmadiyyah")}</span>
      <span class="pill {'ur' if lang!='ur' else ''}">{L("EN","اردو")}</span><span class="round">{ico("bell")}</span></div>
      <div class="prayer" {'dir="rtl"' if lang=="ur" else ""}><div style="flex:1"><div class="{'ur' if lang=='ur' else ''}" style="font-size:13px;opacity:.85">{L("اگلی نماز · ربوہ","Next prayer · Rabwah")}</div>
        <div class="big"><span class="{'ur' if lang=='ur' else ''}">{L("عصر","Asr")}</span> &nbsp;3:31</div><div class="cd">{L("۱ گھنٹہ ۲۴ منٹ باقی","in 1 h 24 min")}</div></div>
        <div style="text-align:center;font-size:12px"><div class="{'ur' if lang=='ur' else ''}">{L("۱۱ جمادی الثانی","11 Jumada II")}</div><div>1448</div></div></div>
      <div class="times">{"".join(f'<div class="{"on" if n[1]=="Asr" else ""}"><span class="{"ur" if lang=="ur" else ""}">{L(n[0],n[1])}</span><b>{n[2]}</b></div>' for n in names)}</div></div>
    <div class="wrap">
      <div class="card row" {'dir="rtl"' if lang=="ur" else ""}><div class="badge8">۲</div><div style="flex:1"><div class="sec {'ur' if lang=='ur' else ''}" style="margin:0">{L("تلاوت جاری رکھیں","Continue reading")}</div>
        <b>Al-Baqarah 2:45</b></div><span class="ar" style="font-size:24px;color:var(--g2)">سُوۡرَۃُ الۡبَقَرَۃِ</span></div>
      <div class="grid" {'dir="rtl"' if lang=="ur" else ""}>{"".join(f'<div class="tile"><div class="bub {c}">{ico(k)}</div><div class="{"ur" if lang=="ur" else ""}">{L(u,e)}</div></div>' for k,c,u,e in tiles)}</div>
      <div class="card" style="margin-top:14px"><div class="row" {'dir="rtl"' if lang=="ur" else ""}><span class="{'ur' if lang=='ur' else ''}" style="flex:1;color:var(--g2);font-weight:600">{L("آج کی آیت","Verse of the day")}</span><span class="sec" style="margin:0">2:256</span></div>
        <div class="ar" style="font-size:22px;line-height:1.9;margin-top:4px">{esc(v)}</div></div></div>{nav("home", lang)}'''
    page(f"1-home-{lang}", body, lang)

def quran_list():
    rows = ""
    for i in range(0, 7):
        a, e, n, t = NAMES[i]; cnt = n + (0 if i in (0, 8) else 1)
        rows += f'''<div class="card row" dir="rtl" style="padding:10px 14px;margin-bottom:8px"><div class="badge8">{un(i+1)}</div>
          <div style="flex:1"><div class="ur" style="font-size:18px">{a} </div><div class="sec ur" style="margin:0;font-size:12px">{"مکی" if t=="M" else "مدنی"} · {un(cnt)} آیات</div></div>
          <div style="text-align:left"><div style="font-weight:600">{e}</div><div class="sec" style="margin:0">{i+1}</div></div></div>'''
    body = f'''{status}<div class="hdr" style="padding-bottom:14px"><div class="bar" dir="rtl"><span class="t ur">قرآن کریم</span><span class="round">{ico("search")}</span></div>
      <div class="chips" dir="rtl" style="padding:8px 16px 0"><span class="chip on ur">سورتیں</span><span class="chip ur" style="color:var(--ink)">پارے</span><span class="chip ur" style="color:var(--ink)">محفوظ آیات</span><span class="chip ur" style="color:var(--ink)">موضوعات</span></div></div>
      <div class="wrap">{rows}</div>{nav("quran")}'''
    page("2-quran-list", body)

def reader():
    q = json.load(open(Q / "001.json", encoding="utf-8"))["verses"]
    def words_html(v, sel=None):
        toks = [w for w in AR[0][v-1].split() if re.search(r"[ء-يٱ-ۓ]", w)]
        ms = [w.get("t") for w in q[v-1]["words"] if w.get("t")]
        return '<div class="wbw">' + "".join(f'<div class="w {"sel" if j==sel else ""}"><div class="a">{esc(a)}</div><div class="m">{esc(re.sub("<[^>]+>","",m))}</div></div>' for j,(a,m) in enumerate(zip(toks, ms))) + "</div>"
    verse = lambda v, sel=None: f'''<div class="card"><div class="row" style="justify-content:space-between;margin-bottom:4px"><span class="badge8">{un(v)}</span><span class="sec" style="margin:0">1:{v} · Para 1</span></div>
      {words_html(v, sel)}<div class="ur" style="font-size:17px;margin-top:6px">{esc(UR[0][v-1])}</div>
      <div class="acts" dir="rtl">{ico("bookmark")}{ico("copy")}{ico("share")}{ico("play")}<span class="tkchip ur">📖 تفسیر کبیر · جلد ۱</span></div></div>'''
    body = f'''{status}<div class="hdr" style="padding-bottom:10px"><div class="bar" dir="rtl"><span class="round" style="transform:scaleX(-1)">‹</span><span class="t ur" style="font-size:22px">سورۃ الفاتحہ</span><span class="pill">لفظی ترجمہ ✓</span></div></div>
      <div class="wrap" style="padding-top:10px">{verse(2, sel=0)}{verse(3)}</div>
      <div class="sheet"><div class="grab"></div><div class="row" dir="rtl"><span class="ar" style="font-size:40px;color:var(--g2)">اَلۡحَمۡدُ</span>
        <div style="flex:1"><div style="font-weight:600">all praise</div><div class="ur" style="font-size:16px">سب تعریف</div></div></div>
        <div class="row" dir="rtl" style="gap:8px;margin:8px 0 12px"><span class="chip">{ico("root")} مادہ <b class="ar" style="font-size:18px">ح م د</b></span><span class="chip">dictionary: حَمِدَ</span></div>
        <div class="card row" dir="rtl" style="background:#f2faf5;box-shadow:none;margin:0"><span class="ur" style="flex:1">یہ مادہ قرآن میں <b>۶۳</b> آیات میں آیا ہے</span><span class="chip on">دیکھیں ›</span></div></div>
      <div class="anim">animation: sheet slides up</div>'''
    page("3-reader-wbw", body)

def search():
    hits = []
    for s in range(1, 115):
        for x in json.load(open(Q / f"{s:03d}.json", encoding="utf-8"))["verses"]:
            if any(w.get("r") == "صبر" for w in x.get("words") or []): hits.append((s, x["v"]))
    rows = "".join(f'''<div class="card" style="padding:10px 14px;margin-bottom:8px"><div class="row" dir="rtl" style="justify-content:space-between"><span class="sec ur" style="margin:0">{NAMES[s-1][0]} · {un(s)}:{un(v)}</span><span class="chip" style="font-size:11px;padding:0 8px">صبر</span></div>
        <div class="ar" style="font-size:20px;line-height:1.8">{esc(" ".join(AR[s-1][v-1].split()[:7]))}…</div>
        <div class="ur" style="font-size:14px;color:var(--mut)">{esc(UR[s-1][v-1][:70])}…</div></div>''' for s, v in hits[1:4])
    body = f'''{status}<div class="hdr" style="padding-bottom:12px"><div class="bar" dir="rtl"><span class="t ur">تلاش</span></div>
      <div class="searchbox" dir="rtl">{ico("spark")}<span class="ur" style="color:var(--ink);font-size:16px;flex:1">مشکل میں صبر کے بارے میں آیات</span></div></div>
      <div class="wrap" style="padding-top:12px"><div class="chips" dir="rtl"><span class="chip on ur">{ico("spark")} سمارٹ تلاش</span><span class="chip ur">مادہ</span><span class="chip ur">موضوع</span><span class="chip ur">الفاظ</span><span class="chip ur">کتب</span></div>
      <div class="card" style="background:linear-gradient(135deg,#eef8f2,#fdf9ec)"><div class="row" dir="rtl"><span style="color:var(--g2)">{ico("spark")}</span><b class="ur" style="flex:1;font-size:16px">آپ کے سوال سے متعلق</b></div>
        <div class="ur" style="font-size:15px">موضوع <b>"صبر"</b> کی ۵ اقسام · مادہ <b class="ar">ص ب ر</b> ({un(len(hits))} آیات) · تفسیر کبیر میں ۱۲ مقامات</div></div>
      {rows}</div>{nav("search")}'''
    page("4-search", body)

def prayer():
    names = [("فجر","4:58","5:32"),("طلوع","6:41",""),("ظہر","12:04",""),("عصر","3:31",""),("مغرب","5:16",""),("عشاء","6:38","")]
    rows = "".join(f'''<div class="card row" dir="rtl" style="padding:12px 16px;margin-bottom:8px;{"outline:2px solid var(--g3)" if n=="عصر" else ""}">
        <span class="ur" style="flex:1;font-size:19px">{n}</span><b style="font-size:17px">{t}</b><span style="color:{"var(--g2)" if n!="طلوع" else "#bbb"}">{ico("bell")}</span></div>''' for n,t,_ in names)
    body = f'''{status}<div class="hdr" style="padding-bottom:20px"><div class="bar" dir="rtl"><span class="t ur">اوقاتِ نماز</span><span class="pill ur">ربوہ ▾</span></div>
      <div class="ring"><div><div class="ur" style="font-size:20px">عصر</div><div style="font-size:34px;font-weight:700">01:24:10</div><div class="ur" style="font-size:13px;opacity:.85">باقی</div></div></div></div>
      <div class="wrap">{rows}</div>{nav("home")}<div class="anim">animation: countdown ring fills live</div>'''
    page("5-prayer", body)

home("ur"); home("en"); quran_list(); reader(); search(); prayer()
print("mockups:", sorted(p.name for p in out.glob("*.html")))
