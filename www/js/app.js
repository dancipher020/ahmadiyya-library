import { STR } from "./i18n.js";
import { SURAHS, JUZ, hasSeparateBismillah, jamaatAyahCount, toJamaatAyah } from "./surahs.js";
import { prayerTimes, formatTime, qiblaBearing, METHODS, CITIES } from "./prayer.js";
import { ico } from "./icons.js";
import { skyScene } from "./sky.js";
import { datesLine } from "./calendars.js";

/* ---------- state ---------- */
const store = {
  get(k, d) { try { const v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} },
};
const S = Object.assign({
  lang: "en", arSize: 28, shownTr: null, method: "Karachi", asr: "Hanafi",
  loc: CITIES[0], twelve: true,
}, store.get("settings", {}));
const save = () => store.set("settings", S);
// Default translations: Urdu readers get the Urdu translation + Tafseer-e-Sagheer, English readers the English one.
// Once someone ticks their own choice in Settings, that choice is kept.
const DEFAULT_TR = { ur: ["ur-tahir", "ur-saghir"], en: ["en-sherali"] };
if (!S.shownTr || !S.trCustom) S.shownTr = DEFAULT_TR[S.lang] || DEFAULT_TR.en;
// Theme: "auto" = light from sunrise to Maghrib, dark at night (for the chosen city); or fixed light/dark
function applyTheme() {
  const theme = S.theme || "auto";
  let dark = theme === "dark";
  if (theme === "auto") {
    try { const now = new Date(), tm = prayerTimes(now, S.loc.lat, S.loc.lng, S.loc.tz, S), h = now.getHours() + now.getMinutes() / 60;
      dark = h < tm.sunrise || h >= tm.maghrib; } catch { dark = false; }
  }
  document.body.classList.toggle("dark", dark);
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", dark ? "#0f1513" : "#0b4d33");
}
setInterval(applyTheme, 5 * 60 * 1000);
function setLang(lang) {
  S.lang = lang; S.langChosen = true;
  if (!S.trCustom) S.shownTr = DEFAULT_TR[lang] || DEFAULT_TR.en;
  save(); applyChrome();
}
const t = k => (STR[S.lang] && STR[S.lang][k]) || STR.en[k] || k;
const isNative = () => !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform());
const plugin = name => window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins[name];

const $view = document.getElementById("view"), $title = document.getElementById("title");
const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const urNum = n => String(n);   // numbers are always shown as 1, 2, 3 …
const arNum = n => String(n);
const juzOf = (s, v) => { let j = 1; JUZ.forEach(([js, jv], i) => { if (s > js || (s === js && v >= toJamaatAyah(js, jv))) j = i + 1; }); return j; };

const cache = {};
async function loadJSON(path) {
  if (path in cache) return cache[path];
  try { const r = await fetch(path); cache[path] = r.ok ? await r.json() : null; } catch { cache[path] = null; }
  return cache[path];
}

function applyChrome() {
  document.body.classList.toggle("lang-ur", S.lang === "ur");
  document.documentElement.lang = S.lang;
  document.documentElement.style.setProperty("--ar-size", S.arSize + "px");
  document.querySelectorAll("[data-t]").forEach(el => el.textContent = t(el.dataset.t));
  document.querySelectorAll("[data-ico]").forEach(el => { if (!el.firstChild) el.innerHTML = ico(el.dataset.ico); });
  applyTheme();
  const lb = document.getElementById("langBtn");
  if (lb) { lb.textContent = S.lang === "ur" ? "EN" : "اردو"; lb.classList.toggle("ur", S.lang !== "ur"); }
}
const setExtra = html => { document.getElementById("barExtra").innerHTML = html || ""; };
// give list children an index so they animate in one after another
const stagger = root => root.querySelectorAll(".stagger").forEach(el => [...el.children].forEach((c, i) => c.style.setProperty("--i", Math.min(i, 14))));
function setTitle(text, { back = true } = {}) {
  $title.textContent = text;
  document.getElementById("backBtn").style.visibility = back ? "visible" : "hidden";
}
document.getElementById("backBtn").onclick = () => history.length > 1 ? history.back() : (location.hash = "#/");
document.getElementById("searchBtn").onclick = () => location.hash = "#/search";
// One-tap switch between the two interface languages
const $langBtn = document.getElementById("langBtn");
$langBtn.onclick = () => { setLang(S.lang === "ur" ? "en" : "ur"); route(); };

// First launch: choose the interface language
function languagePicker() {
  setTitle("Ahmadiyya Library", { back: false });
  $view.innerHTML = `<div class="lang-pick">
      <div class="lang-logo">الاحمدیہ</div>
      <p class="center sub">Choose app language · ایپ کی زبان منتخب کریں</p>
      <button class="lang-choice" data-l="ur"><span class="ur">اردو</span></button>
      <button class="lang-choice" data-l="en">English</button>
      <p class="center sub" style="font-size:13px">You can change it any time from the button at the top.<br><span class="ur">زبان اوپر والے بٹن سے کسی بھی وقت بدلی جا سکتی ہے۔</span></p>
    </div>`;
  $view.querySelectorAll(".lang-choice").forEach(b => b.onclick = () => {
    setLang(b.dataset.l); location.hash = isNative() && !S.permsDone ? "#/permissions" : "#/"; route();
  });
}

/* ---------- home ---------- */
const TILES = [
  ["#/quran", "quran", "c1", "quran"], ["#/section/tafseer", "tafseer", "c2", "tafseer"], ["#/section/ruhani-khazain", "books", "c3", "ruhani-khazain"],
  ["#/section/hadith", "hadith", "c4", "hadith"], ["#/section/duas", "dua", "c5", "duas"], ["#/sermon", "mic", "c6", "sermon"],
  ["#/qibla", "qibla", "c7", "qibla"], ["#/search/root", "root", "c8", "rootSearch"],
];
const PRAYERS = ["fajr", "dhuhr", "asr", "maghrib", "isha"];
function nextPrayer(now = new Date()) {
  const tm = prayerTimes(now, S.loc.lat, S.loc.lng, S.loc.tz, S);
  const h = now.getHours() + now.getMinutes() / 60 + now.getSeconds() / 3600;
  let k = PRAYERS.find(k => tm[k] > h), prevK = [...PRAYERS].reverse().find(k => tm[k] <= h) || "isha";
  let at = k ? tm[k] : prayerTimes(new Date(now.getTime() + 864e5), S.loc.lat, S.loc.lng, S.loc.tz, S).fajr + 24;
  if (!k) k = "fajr";
  const prevAt = tm[prevK] <= h ? tm[prevK] : tm[prevK] - 24;
  const left = Math.max(0, at - h), span = Math.max(0.01, at - prevAt);
  return { k, time: formatTime(at % 24, S.twelve), left, progress: Math.min(100, 100 * (1 - left / span)), tm };
}
const fmtLeft = left => { const m = Math.round(left * 60), hh = Math.floor(m / 60), mm = m % 60;
  return S.lang === "ur" ? `${hh ? urNum(hh) + " گھنٹے " : ""}${urNum(mm)} منٹ باقی` : `in ${hh ? hh + " h " : ""}${mm} min`; };
function hijri(d = new Date()) {
  for (const cal of ["islamic-umalqura", "islamic-civil"]) {
    try {
      const loc = (S.lang === "ur" ? "ur-PK" : "en-GB") + "-u-ca-" + cal;
      if (new Intl.DateTimeFormat(loc).resolvedOptions().calendar !== cal) continue;
      return new Intl.DateTimeFormat(loc, { day: "numeric", month: "long", year: "numeric" }).format(d);
    } catch {}
  }
  return "";
}
// Well-known verses for "Verse of the day" (standard numbering; converted to the Jamaat's)
const DAILY = [[2,153],[2,186],[2,255],[2,286],[3,8],[3,103],[3,190],[4,36],[7,23],[13,28],[14,7],[16,90],[17,23],[17,24],[20,114],[21,87],
  [23,1],[25,63],[29,69],[33,56],[39,53],[40,60],[49,10],[49,13],[55,13],[59,22],[65,2],[65,3],[94,5],[94,6],[103,3],[112,1],[2,201],[3,139],[8,46],[24,35]];
async function verseOfDay() {
  const ar = await loadJSON("data/quran/ar.json"); if (!ar) return null;
  const tr = await loadJSON(`data/quran/${S.lang === "ur" ? "ur-tahir" : "en-sherali"}.json`);
  const [s0, v0] = DAILY[Math.floor(Date.now() / 864e5) % DAILY.length];
  const s = s0, v = toJamaatAyah(s0, v0);
  return { s, v, ar: ar[s - 1][v - 1], tr: tr?.verses?.[s - 1]?.[v - 1] || "" };
}
async function home() {
  setTitle(t("appName"), { back: false });
  document.body.classList.add("home");
  const np = nextPrayer(), last = store.get("lastRead", null), vod = await verseOfDay();
  const sky = skyScene(np.tm);
  document.body.style.setProperty("--skyTop", sky.top);
  $view.innerHTML = `
    <section class="hero">${sky.html}
      <a class="prayer-card" href="#/prayer">
        <div class="grow"><div class="cd">${esc(t("next"))} · ${esc(S.loc.name)}</div>
          <div class="big"><span class="pname">${esc(t(np.k))}</span> &nbsp;<span dir="ltr" style="white-space:nowrap">${esc(np.time.replace(/ (AM|PM)$/, ""))}<small style="font-size:14px;font-weight:500"> ${esc((np.time.match(/AM|PM/) || [""])[0])}</small></span></div>
          <div class="cd">${esc(fmtLeft(np.left))}</div></div>
        </a>
      <div class="dates">${(() => { const d = datesLine(S.lang); return [["hijri", d.hijri], ["bikrami", d.bikrami], ["gregorian", d.gregorian.replace(/^[^,،]+[,،]\s*/, "")]]
        .map(([k, v]) => `<div><span>${esc(t(k))}</span><b>${esc(v)}</b></div>`).join(""); })()}</div>
      <div class="times">${PRAYERS.map(k => `<div class="${k === np.k ? "on" : ""}"><span>${esc(t(k))}</span><b dir="ltr">${formatTime(np.tm[k], false)}</b></div>`).join("")}</div>
    </section>
    ${last && last.v ? `<a class="item" href="#/quran/${last.s}/${last.v}" style="margin-bottom:14px"><div class="num"><span>${urNum(last.s)}</span></div>
      <div class="grow"><div class="sub">${esc(t("continueReading"))}</div><b>${esc(SURAHS[last.s - 1][1])} ${urNum(last.s)}:${urNum(last.v)}</b></div>
      <div class="ar" style="font-size:22px">${esc(SURAHS[last.s - 1][0])}</div></a>` : ""}
    <div class="grid stagger">${TILES.map(([h, ic, c, k]) => `<a class="tile" href="${h}"><div class="bub ${c}">${ico(ic)}</div><b>${esc(t(k))}</b></a>`).join("")}</div>
    ${vod ? `<a class="card" href="#/quran/${vod.s}/${vod.v}" style="display:block;color:inherit;text-decoration:none">
      <div class="row"><b class="grow ${S.lang === "ur" ? "ur" : ""}" style="color:var(--g2)">${esc(t("verseOfDay"))}</b><span class="sub">${urNum(vod.s)}:${urNum(vod.v)}</span></div>
      <div class="ar" style="font-size:24px">${esc(vod.ar)}</div>
      <div class="${S.lang === "ur" ? "ur" : "en"}" style="color:var(--muted)">${escItalic(noMarks(vod.tr))}</div></a>` : ""}`;
  stagger($view);
  clearInterval(ticker);
  ticker = setInterval(() => { if (document.body.classList.contains("home") && !document.querySelector(".sheet")) {
    const x = nextPrayer(), sk = skyScene(x.tm), cur = $view.querySelector(".hero .sky");
    if (cur) { cur.outerHTML = sk.html; document.body.style.setProperty("--skyTop", sk.top); }
    const cd = $view.querySelectorAll(".prayer-card .cd")[1]; if (cd) cd.textContent = fmtLeft(x.left);
  } }, 60000);
}

/* ---------- Quran ---------- */
async function surahList(mode = store.get("quranTab", "surah")) {
  setTitle(t("quran"));
  store.set("quranTab", mode);
  const tabs = `<div class="chips">${[["surah", "surahs"], ["juz", "paras"], ["saved", "savedVerses"], ["topics", "topics"]].map(([m, k]) =>
    `<button class="chip ${mode === m ? "on" : ""}" data-m="${m}">${t(k)}</button>`).join("")}</div>`;
  let body = "";
  if (mode === "juz") {
    body = JUZ.map(([js, jv, name], i) => `<a class="item" href="#/quran/${js}/${toJamaatAyah(js, jv)}">
        <div class="num"><span>${urNum(i + 1)}</span></div>
        <div class="grow"><b>${t("juz")} ${urNum(i + 1)}</b><div class="sub">${esc(SURAHS[js - 1][1])} ${urNum(js)}:${urNum(toJamaatAyah(js, jv))}</div></div>
        <div class="ar">${esc(name)}</div></a>`).join("");
  } else if (mode === "saved") {
    const bm = store.get("bookmarks", []);
    body = bm.length ? bm.map(b => `<a class="item" href="${b.href}"><span style="color:var(--gold)">${ico("bookmark")}</span><div class="grow">${esc(b.label)}</div></a>`).join("")
      : `<p class="center sub">${t("noBookmarks")}</p>`;
  } else if (mode === "topics") {
    $view.innerHTML = tabs + `<div class="searchbox">${ico("tag")}<input type="search" id="tq" placeholder="${esc(t("topics"))}…"></div><div class="list" id="tl"></div>`;
    $view.querySelectorAll("[data-m]").forEach(b => b.onclick = () => surahList(b.dataset.m));
    const tp = await loadJSON("data/quran/topics.json");
    const show = q => {
      const nq = q.trim().toLowerCase();
      const list = (tp?.list || []).filter(x => !nq || x[1].toLowerCase().includes(nq)).slice(0, 80);
      $view.querySelector("#tl").innerHTML = list.map(x => `<a class="item" href="#/topic/${x[0]}"><span style="color:var(--g2)">${ico("tag")}</span>
        <div class="grow" dir="ltr">${esc(x[1])}<div class="sub">${parseVerseList(x[2]).length} ${t("topicVerses")}</div></div></a>`).join("") || `<p class="center sub">${t("noResults")}</p>`;
    };
    $view.querySelector("#tq").oninput = e => show(e.target.value); show("");
    return;
  } else {
    body = SURAHS.map(([ar, en, , type], i) => `<a class="item" href="#/quran/${i + 1}">
      <div class="num"><span>${urNum(i + 1)}</span></div>
      <div class="grow"><b>${esc(en)}</b><div class="sub">${t(type === "M" ? "meccan" : "medinan")} · ${urNum(jamaatAyahCount(i + 1))} ${t("verses")}</div></div>
      <div class="ar">${esc(ar)}</div></a>`).join("");
  }
  $view.innerHTML = tabs + `<div class="list stagger">${body}</div>`;
  $view.querySelectorAll("[data-m]").forEach(b => b.onclick = () => surahList(b.dataset.m));
  stagger($view);
  window.scrollTo(0, 0);
}

// "2:24, 3:4-6" -> [[2,24],[3,4],[3,5],[3,6]]
function parseVerseList(str) {
  const out = [];
  for (const part of String(str || "").split(/[,;]\s*/)) {
    const m = part.match(/(\d+):(\d+)(?:-(\d+))?/); if (!m) continue;
    for (let v = +m[2]; v <= +(m[3] || m[2]) && v - +m[2] < 300; v++) out.push([+m[1], v]);
  }
  const seen = new Set();
  return out.filter(([s, v]) => !seen.has(s + ":" + v) && seen.add(s + ":" + v));
}
async function topicView(id) {
  const tp = await loadJSON("data/quran/topics.json");
  const x = tp?.list.find(y => String(y[0]) === String(id));
  if (!x) return notFound();
  setTitle(t("topics"));
  const verses = parseVerseList(x[2]);
  $view.innerHTML = `<div class="card" dir="ltr"><b>${esc(x[1])}</b><div class="sub">${verses.length} ${t("topicVerses")}</div></div>
    <div class="list stagger" id="vl"></div>`;
  $view.querySelector("#vl").innerHTML = await verseRows(verses.slice(0, 120));
  stagger($view);
}
// compact verse rows for search results / topic lists
async function verseRows(list, mark) {
  const ar = await loadJSON("data/quran/ar.json");
  const tr = await loadJSON(`data/quran/${S.lang === "ur" ? "ur-tahir" : "en-sherali"}.json`);
  return list.map(([s, v]) => { const a = ar?.[s - 1]?.[v - 1] || "", x = noMarks(tr?.verses?.[s - 1]?.[v - 1] || "");
    return `<a class="item" href="#/quran/${s}/${v}" style="display:block"><div class="row"><span class="sub grow">${esc(SURAHS[s - 1][1])} · ${urNum(s)}:${urNum(v)}</span>${mark ? `<span class="chip" style="padding:0 8px">${esc(mark)}</span>` : ""}</div>
      <div class="ar" style="font-size:21px;line-height:1.8">${esc(a)}</div>
      <div class="${S.lang === "ur" ? "ur" : ""}" style="color:var(--muted);font-size:${S.lang === "ur" ? "16px" : "14px"}">${escItalic(x.length > 160 ? x.slice(0, 160) + "…" : x)}</div></a>`; }).join("");
}

async function loadTranslations() {
  const meta = (await loadJSON("data/quran/index.json")) || { translations: [] };
  const out = [];
  for (const tr of meta.translations.filter(x => S.shownTr.includes(x.id))) {
    const d = await loadJSON(`data/quran/${tr.id}.json`);
    if (d) out.push({ ...tr, verses: d.verses, notes: d.notes || [] });
  }
  return out;
}

async function surahView(s, focus) {
  const [ar, en] = SURAHS[s - 1];
  setTitle(S.lang === "ur" ? `${ar} · ${urNum(s)}` : `${s}. ${en}`);
  setExtra(`<button class="pill-toggle ${S.wbw ? "on" : ""}" id="wbwBtn">${S.wbw ? "✓ " : ""}${t("wbw")}</button>`);
  document.getElementById("wbwBtn").onclick = () => { S.wbw = !S.wbw; save(); surahView(s, +(store.get("lastRead", {}).s === s ? store.get("lastRead", {}).v : 0) || undefined); };
  $view.innerHTML = `<p class="center sub">…</p>`;
  const wbwData = S.wbw ? await loadJSON("data/quran/wbw.json") : null;
  const meta = (await loadJSON("data/quran/index.json")) || {};
  const jamaat = meta.numbering === "jamaat";
  const arabic = await loadJSON("data/quran/ar.json");
  const trs = await loadTranslations();
  const intro = jamaat ? (await loadJSON("data/quran/intros.json"))?.[s - 1] : null;
  const tkIndex = (await loadJSON("data/tk/index.json")) || {};
  const tkMeta = (await loadJSON("data/tk/meta.json")) || [];
  const bm = store.get("bookmarks", []);
  const n = jamaatAyahCount(s);
  let html = "";
  if (!arabic) html += `<div class="notice">${esc(t("notYet"))}</div>`;
  const introHtml = intro && (S.lang === "ur" ? intro.ur || intro.en : intro.en || intro.ur);
  if (introHtml) html += `<details class="intro ${S.lang === "ur" && intro.ur ? "ur" : ""}"><summary>${t("introduction")}</summary>${safeHtml(introHtml)}</details>`;
  if (!trs.length) html += `<div class="tabs" style="flex-wrap:wrap">
      <a class="btn ghost ur" style="line-height:1.6" href="#/book/quran-urdu-tahir">${esc(t("trUrdu"))}</a>
      <a class="btn ghost ur" style="line-height:1.6" href="#/book/tafseer-e-sagheer">${esc(t("trSagheer"))}</a>
      <a class="btn ghost" href="#/book/quran-english-sherali">${esc(t("trEnglish"))}</a></div>`;
  for (let v = 1; v <= n; v++) {
    const isBism = hasSeparateBismillah(s) && v === 1;
    const std = hasSeparateBismillah(s) ? v - 1 : v;
    const arText = !arabic ? "" : jamaat ? (arabic[s - 1][v - 1] || "") : (isBism ? arabic[0][0] : arabic[s - 1][std - 1]);
    const key = `q:${s}:${v}`, marked = bm.some(b => b.key === key);
    const trHtml = trs.map((tr, ti) => {
      const txt = tr.verses?.[s - 1]?.[v - 1];
      const notes = tr.notes?.[s - 1]?.[v - 1] || null;
      if (!txt) return "";
      const k = `${ti}-${v}`;
      return `<div class="${tr.lang === "ur" ? "ur" : "en"}">${withNoteMarkers(txt, notes, k)}
        ${notes ? `<div class="notes" id="n${k}" hidden>${notes.map(([r, h]) => `<div class="note" data-r="${esc(r)}"><b>${esc(r)}</b> ${safeHtml(h)}</div>`).join("")}</div>` : ""}</div>`;
    }).join("");
    const words = wbwData?.v?.[s - 1]?.[v - 1];
    const arHtml = words
      ? `<div class="wbw">${words.map((w, wi) => `<button class="w" data-v="${v}" data-w="${wi}"><span class="a">${esc(w[0])}</span><span class="m">${esc(w[1])}</span></button>`).join("")}<span class="ayah-end ar" style="font-size:var(--ar-size)">﴿${arNum(v)}﴾</span></div>`
      : `<div class="ar ${isBism ? "bismillah" : ""}">${esc(arText)}${arText ? ` <span class="ayah-end">﴿${arNum(v)}﴾</span>` : ""}</div>`;
    const tk = tkIndex[`${s}:${v}`];
    const tkHtml = tk ? (() => { const [tv, tp, exact] = tk; const off = (tkMeta.find(m => m.volume === tv) || {}).offset || 0;
        return `<a class="tk-link" href="#/tk/${tv}/${tp}">${ico("tafseer")} ${t("tkName")} · ${t("vol")} ${urNum(tv)} · ${t("page")} ${urNum(tp - off)}${exact ? "" : ` (${t("near")})`}</a>`; })() : "";
    html += `<div class="verse" id="v${v}">
      <div class="meta"><span class="num"><span>${urNum(v)}</span></span><span>${urNum(s)}:${urNum(v)} · ${t("juz")} ${urNum(juzOf(s, v))}</span></div>
      ${arHtml}
      ${trHtml ? `<div class="tr">${trHtml}</div>` : ""}
      <div class="acts">
        <button class="star ${marked ? "on" : ""}" data-key="${key}" data-label="${esc(SURAHS[s - 1][1])} ${s}:${v}" aria-label="Bookmark">${ico("bookmark")}</button>
        <button class="cp" data-v="${v}" aria-label="${t("copy")}">${ico("copy")}</button>
        <button class="sh" data-v="${v}" aria-label="${t("share")}">${ico("share")}</button>
        <span class="grow"></span>${tkHtml}</div>
    </div>`;
  }
  $view.innerHTML = html;
  $view.querySelectorAll(".fn").forEach(b => b.onclick = () => {
    const box = document.getElementById("n" + b.dataset.k); if (!box) return;
    box.hidden = false; box.querySelectorAll(".note").forEach(nn => nn.classList.toggle("on", nn.dataset.r === b.dataset.r));
  });
  $view.querySelectorAll(".star").forEach(b => b.onclick = () => toggleBookmark(b, `#/quran/${s}/${b.dataset.key.split(":")[2]}`));
  const verseText = v => [arabic?.[s - 1]?.[v - 1] || "", ...trs.map(tr => (tr.verses?.[s - 1]?.[v - 1] || "").replace(/<[^>]+>|\[[^\]]{1,4}\]/g, ""))]
    .filter(Boolean).join("\n\n") + `\n\n— ${SURAHS[s - 1][1]} ${s}:${v}`;
  $view.querySelectorAll(".cp").forEach(b => b.onclick = async () => { try { await navigator.clipboard.writeText(verseText(+b.dataset.v)); toast(t("copied")); } catch {} });
  $view.querySelectorAll(".sh").forEach(b => b.onclick = () => shareText(verseText(+b.dataset.v)));
  $view.querySelectorAll(".wbw .w").forEach(b => b.onclick = () => wordSheet(wbwData, s, +b.dataset.v, +b.dataset.w, b));
  if (focus) document.getElementById("v" + focus)?.scrollIntoView({ block: "start" });
  // Remember the verse at the top of the screen, for "Continue reading"
  const seen = new IntersectionObserver(entries => {
    const top = entries.filter(e => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
    if (top) store.set("lastRead", { s, v: +top.target.id.slice(1), at: Date.now() });
  }, { rootMargin: "0px 0px -70% 0px" });
  $view.querySelectorAll(".verse").forEach(el => seen.observe(el));
}

function safeHtml(html) {
  const doc = new DOMParser().parseFromString(`<div>${html || ""}</div>`, "text/html");
  const walk = node => [...node.childNodes].map(n => {
    if (n.nodeType === 3) return esc(n.textContent);
    if (n.nodeType !== 1) return "";
    const tag = n.tagName.toLowerCase(), inner = walk(n);
    if (["p", "br", "i", "b", "em", "strong", "h3", "h4", "ul", "ol", "li", "sup"].includes(tag)) return tag === "br" ? "<br>" : `<${tag}>${inner}</${tag}>`;
    if (tag === "span" && n.classList.contains("quranic")) return `<span class="quranic">${inner}</span>`;
    return inner;
  }).join("");
  return walk(doc.body.firstChild);
}
// "text[4] more[5]" -> text with tappable note markers
// keep the translators' italics (words supplied for clarity) — everything else stays plain text
const noMarks = x => String(x || "").replace(/\[[^\]]{1,4}\]/g, "");
const escItalic = x => esc(x).replace(/&lt;(\/?)(i|em|b)&gt;/g, "<$1$2>");
function withNoteMarkers(text, notes, key) {
  if (!notes || !notes.length) return escItalic(text);
  const refs = new Set(notes.map(n => n[0]));
  return escItalic(text).replace(/\[([^\]]{1,4})\]/g, (m, r) => refs.has(r) ? `<button class="fn" data-k="${key}" data-r="${esc(r)}">${esc(r)}</button>` : m);
}

function toggleBookmark(btn, href) {
  let bm = store.get("bookmarks", []);
  const key = btn.dataset.key;
  if (bm.some(b => b.key === key)) { bm = bm.filter(b => b.key !== key); btn.classList.remove("on"); }
  else { bm.unshift({ key, label: btn.dataset.label, href, at: Date.now() }); btn.classList.add("on"); }
  store.set("bookmarks", bm);
}

// small toast message
function toast(msg) {
  const el = Object.assign(document.createElement("div"), { textContent: msg });
  el.style.cssText = "position:fixed;left:50%;bottom:90px;transform:translateX(-50%);background:#1b2620;color:#fff;padding:8px 16px;border-radius:20px;z-index:60;font-size:14px;animation:fadeIn .2s";
  document.body.appendChild(el); setTimeout(() => el.remove(), 1600);
}
async function shareText(text) {
  const Share = plugin("Share");
  try { if (Share) return await Share.share({ text }); if (navigator.share) return await navigator.share({ text }); await navigator.clipboard.writeText(text); toast(t("copied")); } catch {}
}

// Word sheet: meaning, root, dictionary form, how often the root occurs
let rootIndexCache = null;
function rootIndex(wbwData) {
  if (rootIndexCache) return rootIndexCache;
  const idx = new Map();
  wbwData.v.forEach((sv, si) => sv.forEach((words, vi) => { if (!words) return;
    for (const w of words) if (w[2] >= 0) { const set = idx.get(w[2]) || new Set(); set.add(`${si + 1}:${vi + 1}`); idx.set(w[2], set); } }));
  return (rootIndexCache = idx);
}
function closeSheet() { document.querySelectorAll(".sheet,.sheet-bg").forEach(e => e.remove()); document.querySelectorAll(".wbw .w.sel").forEach(e => e.classList.remove("sel")); }
function wordSheet(wbwData, s, v, wi, btn) {
  closeSheet(); btn.classList.add("sel");
  const [arw, mean, ri, li] = wbwData.v[s - 1][v - 1][wi];
  const root = ri >= 0 ? wbwData.roots[ri] : "", lemma = li >= 0 ? wbwData.lemmas[li] : "";
  const count = ri >= 0 ? rootIndex(wbwData).get(ri).size : 0;
  const bg = Object.assign(document.createElement("div"), { className: "sheet-bg", onclick: closeSheet });
  const sh = document.createElement("div"); sh.className = "sheet";
  sh.innerHTML = `<div class="grab"></div>
    <div class="row"><span class="ar" style="font-size:40px;color:var(--g2);line-height:1.6">${esc(arw)}</span><div class="grow" dir="ltr" style="text-align:${S.lang === "ur" ? "right" : "left"}"><b>${esc(mean)}</b></div></div>
    ${root ? `<div class="chips" style="padding-top:8px"><span class="chip">${ico("root")} ${t("root")}: <b class="ar" style="font-size:18px">${esc([...root].join(" "))}</b></span>
      ${lemma ? `<span class="chip">${t("dictionary")}: <span class="ar" style="font-size:18px">${esc(lemma)}</span></span>` : ""}</div>
    <a class="card row" href="#/search/root/${encodeURIComponent(root)}" style="background:var(--soft);box-shadow:none;margin:0;text-decoration:none;color:inherit">
      <span class="grow ${S.lang === "ur" ? "ur" : ""}">${esc(t("rootIn").replace("{n}", urNum(count)))}</span><span class="chip on">${t("see")} ›</span></a>` : ""}`;
  document.body.append(bg, sh);
  sh.querySelector("a")?.addEventListener("click", closeSheet);
}

/* ---------- Library (Tafseer, Ruhani Khazain, Hadith, Duas) ---------- */
async function library() {
  return (await loadJSON("data/library.json")) || { sections: [] };
}
const downloaded = () => store.get("downloaded", {});

async function sectionView(id) {
  const lib = await library();
  const sec = lib.sections.find(x => x.id === id);
  setTitle(t(id));
  if (!sec) { $view.innerHTML = `<div class="notice">${esc(t("notYet"))}</div>`; return; }
  const dl = downloaded();
  const tkHtml = id === "tafseer" ? await tkVolumes() : "";
  $view.innerHTML = tkHtml + `<div class="list">${sec.books.map(b => {
    const title = S.lang === "ur" ? b.title_ur : b.title_en, other = S.lang === "ur" ? b.title_en : b.title_ur;
    const ready = b.bundled || dl[b.id];
    const action = ready
      ? `<a class="btn" href="#/book/${b.id}">${t("open")}</a>${dl[b.id] && !b.bundled ? `<button class="btn ghost" data-rm="${b.id}" aria-label="${t("remove")}">${ico("x")}</button>` : ""}`
      : active[b.id] ? "" : b.url ? `<button class="btn ghost" data-dl="${b.id}">${ico("download")} ${t("download")}</button>` : `<span class="sub">—</span>`;
    return `<div class="item"><div class="grow"><div class="${S.lang === "ur" ? "ur" : ""}"><b>${esc(title)}</b></div>
      <div class="sub ${S.lang === "ur" ? "" : "ur"}" style="line-height:1.8">${esc(other)}</div>
      ${ready ? `<div class="badge">✓ ${t("offline")}</div>` : ""}<div data-prog="${b.id}"></div></div>${action}</div>`;
  }).join("")}</div>`;
  $view.querySelectorAll("[data-dl]").forEach(btn => btn.onclick = () => downloadBook(sec.books.find(b => b.id === btn.dataset.dl), btn, id));
  $view.querySelectorAll("[data-rm]").forEach(btn => btn.onclick = () => { if (confirm(t("removeAsk"))) removeDownload(sec.books.find(b => b.id === btn.dataset.rm), id); });
  Object.keys(active).forEach(showProgress);
}

// Downloads in progress: id -> { pct, received, total }. Rows on screen are updated live.
const active = {};
const mb = n => (n / 1048576).toFixed(n > 104857600 ? 0 : 1);
function showProgress(id) {
  const st = active[id]; const el = document.querySelector(`[data-prog="${id}"]`); if (!el || !st) return;
  el.innerHTML = `<div class="prog"><i style="width:${st.pct ?? 2}%"></i></div>
    <div class="sub">${t("downloading")} <span dir="ltr" style="unicode-bidi:isolate">${st.pct != null ? st.pct + "%" : ""} ${st.total ? `· ${mb(st.received)} / ${mb(st.total)} MB` : st.received ? `· ${mb(st.received)} MB` : ""}</span></div>`;
}
async function downloadBook(book, btn, secId) {
  const FS = plugin("Filesystem"), FT = plugin("FileTransfer");
  if (!isNative() || !FS) { alert("Downloads work inside the installed app."); return; }
  if (active[book.id]) return;
  try { const p = await FS.checkPermissions(); if (p.publicStorage !== "granted") { const r = await FS.requestPermissions(); if (r.publicStorage !== "granted") { alert(t("storageNeeded")); return; } } } catch {}
  active[book.id] = { pct: 0, received: 0, total: 0 };
  btn.closest(".item")?.querySelector("[data-prog]")?.removeAttribute("hidden");
  btn.remove(); showProgress(book.id);
  const path = `books/${book.id}.pdf`;
  const onProgress = p => {
    const total = p.contentLength || p.total || 0, got = p.bytes || p.loaded || 0;
    active[book.id] = { received: got, total, pct: total ? Math.min(100, Math.round(got * 100 / total)) : null };
    showProgress(book.id);
  };
  let listener;
  try {
    await FS.mkdir({ path: "books", directory: "DATA", recursive: true }).catch(() => {});
    if (FT) {
      const { uri } = await FS.getUri({ path, directory: "DATA" });
      listener = await FT.addListener("progress", e => { if (!e.url || e.url === book.url) onProgress(e); });
      await FT.downloadFile({ url: book.url, path: uri, progress: true });
    } else {
      listener = await FS.addListener("progress", e => { if (!e.url || e.url === book.url) onProgress(e); });
      await FS.downloadFile({ url: book.url, path, directory: "DATA", recursive: true, progress: true });
    }
    const st = await FS.stat({ path, directory: "DATA" });
    if (!st || st.size < 10000) throw new Error("file too small");
    const dl = downloaded(); dl[book.id] = true; store.set("downloaded", dl);
    toast(t("downloadDone"));
  } catch (e) {
    await FS.deleteFile({ path, directory: "DATA" }).catch(() => {});
    const msg = String(e?.message || e || "");
    alert(`${t("downloadFailed")}\n\n${book.url}\n${msg.slice(0, 200)}`);
  } finally {
    listener?.remove?.(); delete active[book.id];
    if (location.hash === `#/section/${secId}`) sectionView(secId);
  }
}
async function removeDownload(book, secId) {
  const FS = plugin("Filesystem");
  await FS?.deleteFile({ path: `books/${book.id}.pdf`, directory: "DATA" }).catch(() => {});
  const dl = downloaded(); delete dl[book.id]; store.set("downloaded", dl); sectionView(secId);
}

async function bookUrl(book) {
  if (book.bundled) return new URL(`books/${book.id}.pdf`, location.href).href;
  const FS = plugin("Filesystem");
  const { uri } = await FS.getUri({ path: `books/${book.id}.pdf`, directory: "DATA" });
  return window.Capacitor.convertFileSrc(uri);
}

async function bookView(id, page) {
  const lib = await library();
  const book = lib.sections.flatMap(s => s.books).find(b => b.id === id);
  if (!book) return notFound();
  setTitle(S.lang === "ur" ? book.title_ur : book.title_en);
  const hasViewer = (await fetch("vendor/pdfjs/web/viewer.html", { method: "HEAD" }).catch(() => null))?.ok;
  if (!hasViewer) { $view.innerHTML = `<div class="notice">${esc(t("notYet"))} (PDF viewer)</div>`; return; }
  const src = await bookUrl(book);
  const lastPage = page || store.get("page:" + id, 1);
  document.body.classList.add("reading"); $view.classList.remove("enter");
  $view.innerHTML = `<iframe class="pdf-frame" src="vendor/pdfjs/web/viewer.html?file=${encodeURIComponent(src)}#page=${lastPage}"></iframe>`;
  const frame = $view.querySelector("iframe");
  frame.onload = () => {
    try {
      const app = frame.contentWindow.PDFViewerApplication;
      app.initializedPromise.then(() => app.eventBus.on("pagechanging", e => store.set("page:" + id, e.pageNumber)));
    } catch {}
  };
}

/* ---------- Tafseer-e-Kabir (text, offline) ---------- */
// Arabic quotations are shown in the Quran font: a word counts as Arabic when it carries
// at least two vowel marks (ordinary Urdu has none or one, e.g. تعالیٰ)
const HARAKA = /[ً-ْۡ]/g;
const markArabic = html => {
  const words = html.split(/(\s+)/); let outp = "", run = [];
  const flush = () => { if (run.length) { const txt = run.join(""); outp += run.filter(w => w.trim()).length >= 2 ? `<span class="quranic">${txt}</span>` : txt; run = []; } };
  for (const w of words) {
    if (/^\s+$/.test(w)) { if (run.length) run.push(w); else outp += w; continue; }
    if ((w.match(HARAKA) || []).length >= 2) run.push(w); else { flush(); outp += w; }
  }
  flush(); return outp;
};
// The same normalisation as stripHarakat, but remembering where each kept character came from
function normWithMap(str) {
  let out = "", map = [];
  for (let i = 0; i < str.length; i++) {
    const c = stripHarakat(str[i]);
    if (!c) continue;
    if (c === " " && out.endsWith(" ")) continue;
    out += c; map.push(i);
  }
  return { out, map };
}
async function tkView(vol, page) {
  const meta = (await loadJSON("data/tk/meta.json")) || [];
  const m = meta.find(x => x.volume === vol);
  setTitle(`${t("tkName")} · ${t("vol")} ${urNum(vol)}`);
  if (!m) { $view.innerHTML = `<div class="notice">${esc(t("notYet"))}</div>`; return; }
  const data = await loadJSON(`data/tk/v${String(vol).padStart(2, "0")}.json`);
  const nums = Object.keys(data.pages).map(Number).sort((a, b) => a - b);
  if (!page || !data.pages[page]) page = nums.find(n => n >= (page || 0)) || nums[0];
  const i = nums.indexOf(page), prev = nums[i - 1], next = nums[i + 1];
  store.set("tkLast", { vol, page });
  const surah = [...m.surahs].reverse().find(([, p]) => p <= page);
  const pdfReady = downloaded()[`tafseer-e-kabir-${String(vol).padStart(2, "0")}`];
  const nav = `<div class="tk-nav">
      <a class="btn ghost" ${prev ? `href="#/tk/${vol}/${prev}"` : "disabled"}>‹</a>
      <span class="grow center sub">${surah ? esc(SURAHS[surah[0] - 1][1]) + " · " : ""}${t("page")} ${urNum(page - m.offset)}</span>
      <a class="btn ghost" ${next ? `href="#/tk/${vol}/${next}"` : "disabled"}>›</a></div>`;
  const paras = data.pages[page].split(/(?<=۔)\s*(?=حلّ لُغات|تفسیر[۔:])/).map(p => `<p>${markArabic(esc(p))}</p>`).join("");
  $view.innerHTML = `${nav}<article class="tk-page ur">${paras}</article>${nav}
    <p class="center"><a class="btn ghost" href="${pdfReady ? `#/book/tafseer-e-kabir-${String(vol).padStart(2, "0")}/${page}` : "#/section/tafseer"}">${pdfReady ? t("printedPage") : t("downloadPdf")}</a></p>`;
}

async function tkVolumes() {
  const meta = (await loadJSON("data/tk/meta.json")) || [];
  if (!meta.length) return "";
  return `<p class="sub">${t("tkName")} — ${t("offlineText")}</p><div class="list" style="margin-bottom:14px">${meta.map(m => {
    const first = m.surahs[0], lastS = m.surahs[m.surahs.length - 1];
    return `<a class="item" href="#/tk/${m.volume}/${first ? first[1] : 1}"><div class="num"><span>${urNum(m.volume)}</span></div>
      <div class="grow"><b class="ur">${t("tkName")} ${t("vol")} ${urNum(m.volume)}</b>
      <div class="sub">${first ? `${esc(SURAHS[first[0] - 1][1])}${lastS && lastS[0] !== first[0] ? " – " + esc(SURAHS[lastS[0] - 1][1]) : ""}` : ""}</div></div>
      <span class="badge">✓ ${t("offline")}</span></a>`; }).join("")}</div><p class="sub">${t("pdfEditions")}</p>`;
}

async function tkSearch(q, $out) {
  const meta = (await loadJSON("data/tk/meta.json")) || [];
  const nq = stripHarakat(q); const hits = [];
  $out.innerHTML = `<p class="sub">${t("searching")}</p>`;
  for (const m of meta) {
    const d = await loadJSON(`data/tk/v${String(m.volume).padStart(2, "0")}.json`);
    for (const [pg, txt] of Object.entries(d.pages)) {
      if (!stripHarakat(txt).includes(nq)) continue;
      const { out: nt, map } = normWithMap(txt), k = nt.indexOf(nq);
      if (k >= 0) { const st = map[Math.max(0, k - 50)], en = map[Math.min(map.length - 1, k + nq.length + 70)];
        hits.push({ vol: m.volume, page: +pg, off: m.offset, snip: txt.slice(st, en) }); }
      if (hits.length >= 100) break;
    }
    if (hits.length >= 100) break;
  }
  $out.innerHTML = `<p class="sub">${t("tkName")} · ${urNum(hits.length)} ${t("results")}</p><div class="list">${hits.map(h =>
    `<a class="item" href="#/tk/${h.vol}/${h.page}"><div class="grow"><div class="sub">${t("vol")} ${urNum(h.vol)} · ${t("page")} ${urNum(h.page - h.off)}</div>
     <div class="ur">…${esc(h.snip)}…</div></div></a>`).join("")}</div>`;
}

/* ---------- Prayer times ---------- */
let ticker = null;
function prayerView() {
  setTitle(t("prayer"));
  setExtra(`<a class="pill-toggle ${S.lang === "ur" ? "" : ""}" href="#/prayer/settings" style="text-decoration:none;display:inline-flex;align-items:center">${ico("pin")} ${esc(S.loc.name.slice(0, 14))}</a>`);
  const np = nextPrayer(), tm = np.tm, nf = S.notifyFor || {};
  $view.innerHTML = `
    <section class="ring-wrap"><div class="ring" id="ring" style="--p:${np.progress.toFixed(1)}"><div>
      <div class="pname">${esc(t(np.k))}</div><div class="clock" id="clock"></div><div class="sub" style="color:#fff;opacity:.85">${t("left")}</div></div></div>
      <p class="center" style="margin:10px 0 0;opacity:.9">${esc(hijri())}</p></section>
    <div class="list times-list stagger">${["fajr", "sunrise", "dhuhr", "asr", "maghrib", "isha"].map(k => `
      <div class="item ${k === np.k ? "next" : ""}"><div class="grow">${esc(t(k))}</div><b dir="ltr">${formatTime(tm[k], S.twelve)}</b>
        ${k === "sunrise" ? `<span style="width:32px"></span>` : `<button class="bell ${S.notify && nf[k] !== false ? "" : "off"}" data-k="${k}" aria-label="Reminder">${ico("bell")}</button>`}</div>`).join("")}</div>
    <p class="center" style="margin-top:14px"><a class="btn ghost" href="#/prayer/settings">${ico("gear")} ${t("method")}</a></p>`;
  stagger($view);
  const tick = () => {
    const x = nextPrayer(), sec = Math.max(0, Math.round(x.left * 3600));
    const el = document.getElementById("clock"); if (!el) { clearInterval(ticker); return; }
    el.textContent = [Math.floor(sec / 3600), Math.floor(sec / 60) % 60, sec % 60].map(n => String(n).padStart(2, "0")).join(":");
    document.getElementById("ring").style.setProperty("--p", x.progress.toFixed(2));
    if (x.k !== np.k) prayerView();
  };
  tick(); clearInterval(ticker); ticker = setInterval(tick, 1000);
  $view.querySelectorAll(".bell").forEach(b => b.onclick = async () => {
    const k = b.dataset.k; S.notifyFor = { ...(S.notifyFor || {}) };
    const on = b.classList.contains("off");
    if (on && !S.notify) S.notify = true;
    S.notifyFor[k] = on; save(); b.classList.toggle("off", !on);
    await schedulePrayerReminders();
  });
}
function prayerSettings() {
  setTitle(t("prayer"));
  $view.innerHTML = `
    <label class="field"><span>${t("city")}</span><select id="city">
      ${CITIES.map((c, i) => `<option value="${i}" ${c.name === S.loc.name ? "selected" : ""}>${esc(c.name)}</option>`).join("")}
      ${CITIES.some(c => c.name === S.loc.name) ? "" : `<option selected>${esc(S.loc.name)}</option>`}</select></label>
    <button class="btn" id="gps">${ico("pin")} ${t("useGps")}</button>
    <label class="field"><span>${t("method")}</span><select id="method">
      ${Object.entries(METHODS).map(([k, m]) => `<option value="${k}" ${k === S.method ? "selected" : ""}>${esc(m.name)}</option>`).join("")}</select></label>
    <label class="field"><span>${t("asrMethod")}</span><select id="asr">
      <option value="Hanafi" ${S.asr === "Hanafi" ? "selected" : ""}>${t("hanafi")}</option>
      <option value="Standard" ${S.asr === "Standard" ? "selected" : ""}>${t("standard")}</option></select></label>`;
  $view.querySelector("#city").onchange = e => { const c = CITIES[+e.target.value]; if (c) { S.loc = c; save(); schedulePrayerReminders(); } };
  $view.querySelector("#method").onchange = e => { S.method = e.target.value; save(); schedulePrayerReminders(); };
  $view.querySelector("#asr").onchange = e => { S.asr = e.target.value; save(); schedulePrayerReminders(); };
  $view.querySelector("#gps").onclick = locate;
}
async function locate() {
  const Geo = plugin("Geolocation");
  const done = (lat, lng) => {
    S.loc = { name: `${lat.toFixed(3)}, ${lng.toFixed(3)}`, lat, lng, tz: -new Date().getTimezoneOffset() / 60 };
    save(); schedulePrayerReminders(); route();
  };
  try {
    if (Geo) { const p = await Geo.getCurrentPosition({ timeout: 15000 }); return done(p.coords.latitude, p.coords.longitude); }
    navigator.geolocation.getCurrentPosition(p => done(p.coords.latitude, p.coords.longitude), () => alert("Location unavailable"));
  } catch { alert("Location unavailable"); }
}

/* ---------- Prayer reminders (local notifications, work offline) ---------- */
// Android notification channels: "azan" plays the Azan, "reminder" uses the normal notification sound
let channelsReady = null;
function ensureChannels(LN) {
  channelsReady ||= Promise.all([
    LN.createChannel({ id: "azan", name: "Azan", description: "Azan at prayer time", importance: 5, visibility: 1, sound: "azan.mp3", vibration: true, lights: true }),
    LN.createChannel({ id: "reminder", name: "Prayer reminder", description: "Prayer time reminder without Azan", importance: 4, visibility: 1, vibration: true }),
  ]).catch(() => {});
  return channelsReady;
}
async function schedulePrayerReminders() {
  const LN = plugin("LocalNotifications");
  if (!isNative() || !LN) return false;
  try {
    await ensureChannels(LN);
    const pending = await LN.getPending();
    if (pending.notifications?.length) await LN.cancel({ notifications: pending.notifications.map(n => ({ id: n.id })) });
    if (!S.notify) return true;
    let perm = await LN.checkPermissions();
    if (perm.display !== "granted") perm = await LN.requestPermissions();
    if (perm.display !== "granted") return false;
    const now = new Date(), list = [];
    for (let day = 0; day < 7; day++) {
      const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + day);
      const tm = prayerTimes(d, S.loc.lat, S.loc.lng, S.loc.tz, S);
      ["fajr", "dhuhr", "asr", "maghrib", "isha"].forEach((k, i) => {
        if (isNaN(tm[k])) return;
        // prayer time is in the location's time zone; convert to an absolute moment
        const at = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) + (tm[k] - S.loc.tz) * 3600e3);
        if (at > now && (S.notifyFor || {})[k] !== false) list.push({ id: day * 10 + i + 1, title: t(k), body: `${t("prayerTime")} · ${formatTime(tm[k], S.twelve)} · ${S.loc.name}`,
          schedule: { at, allowWhileIdle: true }, channelId: S.azan === false ? "reminder" : "azan", sound: S.azan === false ? undefined : "azan.mp3" });
      });
    }
    if (list.length) await LN.schedule({ notifications: list });
    return true;
  } catch { return false; }
}

/* ---------- Qibla ---------- */
let orientHandler = null;
function qiblaView() {
  setTitle(t("qibla"));
  const bearing = qiblaBearing(S.loc.lat, S.loc.lng);
  $view.innerHTML = `
    <p class="center sub">${esc(S.loc.name)}</p>
    <div class="compass"><div class="dial" id="dial"><div class="n">N</div><div class="needle" style="transform:rotate(${bearing}deg)"></div></div></div>
    <p class="center"><b style="font-size:26px">${bearing.toFixed(0)}${t("degFromNorth")}</b></p>
    <p class="center sub" id="qhint">${t("qiblaHint")}</p>
    <p class="center"><button class="btn ghost" id="gps">📍 ${t("useGps")}</button></p>`;
  $view.querySelector("#gps").onclick = locate;
  const dial = $view.querySelector("#dial");
  let got = false;
  orientHandler = e => {
    const heading = e.webkitCompassHeading ?? (e.absolute && e.alpha != null ? 360 - e.alpha : null);
    if (heading == null) return;
    got = true; dial.style.transform = `rotate(${-heading}deg)`;
  };
  const start = () => window.addEventListener(("ondeviceorientationabsolute" in window) ? "deviceorientationabsolute" : "deviceorientation", orientHandler);
  if (typeof DeviceOrientationEvent !== "undefined" && DeviceOrientationEvent.requestPermission) {
    $view.querySelector("#qhint").onclick = () => DeviceOrientationEvent.requestPermission().then(r => r === "granted" && start());
  } else start();
  setTimeout(() => { if (!got) { const h = $view.querySelector("#qhint"); if (h) h.textContent = t("qiblaNoSensor"); } }, 3000);
}

/* ---------- Friday Sermon (the only online feature) ---------- */
function recentFridays(n = 4) {
  const d = new Date(); d.setHours(12);
  while (d.getDay() !== 5) d.setDate(d.getDate() - 1);
  return Array.from({ length: n }, (_, i) => { const x = new Date(d); x.setDate(d.getDate() - 7 * i); return x; });
}
const fill = (pattern, d) => pattern.replace("{YYYY}", d.getFullYear())
  .replace("{MM}", String(d.getMonth() + 1).padStart(2, "0")).replace("{DD}", String(d.getDate()).padStart(2, "0"));

function extractArticle(html) {
  const doc = new DOMParser().parseFromString(html, "text/html");
  doc.querySelectorAll("script,style,nav,header,footer,aside,form").forEach(n => n.remove());
  let best = doc.body, bestCount = 0;
  doc.querySelectorAll("article,main,section,div").forEach(el => {
    const c = el.querySelectorAll(":scope > p").length;
    if (c > bestCount) { best = el; bestCount = c; }
  });
  const isSite = x => !x || /^(al ?islam|alislam\.org)$/i.test(x) || x.length < 4;
  const title = [...best.querySelectorAll("h1,h2,h3"), ...doc.querySelectorAll("h1,h2,h3")]
    .map(h => h.textContent.replace(/\s+/g, " ").trim()).find(x => !isSite(x))
    || doc.title.replace(/\s*[|–-]\s*Al ?Islam.*$/i, "").trim() || "Friday Sermon Summary";
  const paras = [...best.querySelectorAll("p")].map(p => p.textContent.trim()).filter(x => x.length > 1);
  return { title, paras };
}

function htmlToParas(html) {
  const doc = new DOMParser().parseFromString(html, "text/html");
  doc.querySelectorAll("script,style,img,figure,iframe").forEach(n => n.remove());
  return [...doc.querySelectorAll("p,h2,h3,li")].map(p => p.textContent.replace(/\s+/g, " ").trim()).filter(x => x.length > 1);
}

async function fetchSermon(lang) {
  const cfg = ((await loadJSON("data/sermon-config.json")) || {})[lang];
  if (!cfg) return null;
  try {
    if (cfg.type === "rss") {
      // Latest item of the publisher's RSS feed (full text is in <content:encoded>)
      const r = await fetch(cfg.url, { cache: "no-store" });
      if (!r.ok) return null;
      const xml = new DOMParser().parseFromString(await r.text(), "text/xml");
      const item = xml.querySelector("item");
      if (!item) return null;
      const enc = item.getElementsByTagNameNS("http://purl.org/rss/1.0/modules/content/", "encoded")[0];
      const paras = htmlToParas(enc ? enc.textContent : (item.querySelector("description")?.textContent || ""));
      const pub = new Date(item.querySelector("pubDate")?.textContent || Date.now());
      const rec = { title: item.querySelector("title")?.textContent.trim() || "", paras, url: item.querySelector("link")?.textContent.trim() || cfg.url,
        date: pub.toISOString().slice(0, 10), source: cfg.source, savedAt: Date.now() };
      if (rec.paras.length) { store.set("sermon:" + lang, rec); return rec; }
      return null;
    }
    for (const d of recentFridays()) {
      const url = fill(cfg.url, d);
      const r = await fetch(url, { cache: "no-store" });
      if (!r.ok) continue;
      const art = extractArticle(await r.text());
      if (art.paras.length < 3) continue;
      const rec = { ...art, url, date: d.toISOString().slice(0, 10), source: cfg.source, savedAt: Date.now() };
      store.set("sermon:" + lang, rec);
      return rec;
    }
  } catch { /* offline: caller falls back to the saved copy */ }
  return null;
}

async function sermonView(lang = S.lang) {
  setTitle(t("sermon"));
  const render = (rec, note) => {
    $view.innerHTML = `
      <div class="tabs"><button class="btn ${lang === "en" ? "" : "ghost"}" data-l="en">${t("summaryEn")}</button>
        <button class="btn ${lang === "ur" ? "" : "ghost"} ur" data-l="ur" style="line-height:1.4">${t("summaryUr")}</button>
        <span class="grow"></span><button class="btn ghost" id="rf">↻ ${t("refresh")}</button></div>
      ${note ? `<div class="notice">${esc(note)}</div>` : ""}
      ${rec ? `<div class="sermon-body ${lang === "ur" ? "ur" : ""}">
          <h2 style="margin-top:0;font-size:19px">${esc(rec.title)}</h2>
          <p class="sub">${esc(rec.date)} · ${t("source")}: <a href="${esc(rec.url)}" target="_blank" rel="noopener">${esc(rec.source || "")}</a></p>
          ${rec.paras.map(p => `<p>${esc(p)}</p>`).join("")}</div>` : ""}`;
    $view.querySelectorAll("[data-l]").forEach(b => b.onclick = () => sermonView(b.dataset.l));
    $view.querySelector("#rf").onclick = () => sermonView(lang);
  };
  const cached = store.get("sermon:" + lang, null);
  render(cached, t("sermonLoading"));
  const fresh = navigator.onLine === false ? null : await fetchSermon(lang);
  if (fresh) render(fresh);
  else render(cached, cached ? t("sermonOffline") : t("sermonNone"));
}

/* ---------- Bookmarks, search, settings ---------- */
function bookmarksView() {
  setTitle(t("bookmarks"));
  const bm = store.get("bookmarks", []);
  $view.innerHTML = bm.length ? `<div class="list stagger">${bm.map(b => `<a class="item" href="${b.href}"><span style="color:var(--gold)">${ico("bookmark")}</span><div class="grow">${esc(b.label)}</div></a>`).join("")}</div>`
    : `<p class="center sub">${t("noBookmarks")}</p>`;
}

// Ignore diacritics and Arabic/Urdu letter-shape differences when searching
const stripHarakat = s => s.replace(/[ؐ-ًؚ-ٰٟۖ-ۭـٴ‌‍]/g, "")
  .replace(/[أإآٱ]/g, "ا").replace(/[يىی]/g, "ی").replace(/[هةۃھ]/g, "ہ")
  .replace(/[كک]/g, "ک").replace(/ؤ/g, "و")
  .replace(/[ا]/g, "").replace(/\s+/g, " "); // alif written full or as a small (dagger) alif: ignore both
// Search: smart (AI) / root / topic / words / books
const SEARCH_TABS = [["smart", "spark", "aiSearch"], ["root", "root", "root"], ["topic", "tag", "topics"], ["words", "search", "words"], ["books", "books", "books"]];
const normRoot = x => stripHarakat(String(x || "")).replace(/\s+/g, "");
async function searchView(mode = "smart", q0 = "") {
  setTitle(t("search"));
  q0 = decodeURIComponent(q0 || "");
  $view.innerHTML = `<div class="searchbox">${ico(SEARCH_TABS.find(x => x[0] === mode)?.[1] || "search")}
      <input type="search" id="q" value="${esc(q0)}" placeholder="${esc(t(mode === "root" ? "rootHint" : mode === "smart" ? "aiHint" : "searchQuran"))}" autofocus></div>
    <div class="chips">${SEARCH_TABS.map(([m, ic, k]) => `<a class="chip ${m === mode ? "on" : ""}" href="#/search/${m}/${encodeURIComponent(q0)}">${ico(ic)} ${t(k)}</a>`).join("")}</div>
    <div id="res"></div>`;
  const $q = $view.querySelector("#q"), $res = $view.querySelector("#res");
  let timer;
  $q.oninput = () => { clearTimeout(timer); timer = setTimeout(run, 300); };
  $q.onkeydown = e => { if (e.key === "Enter") { clearTimeout(timer); run(); } };
  async function run() {
    const q = $q.value.trim();
    history.replaceState(null, "", `#/search/${mode}/${encodeURIComponent(q)}`);
    $view.querySelectorAll(".chips a").forEach((a, k) => a.href = `#/search/${SEARCH_TABS[k][0]}/${encodeURIComponent(q)}`);
    if (q.length < (mode === "root" ? 2 : 2)) { $res.innerHTML = mode === "root" ? await rootSuggestions("") : ""; return; }
    $res.innerHTML = `<p class="sub center">${t("searching")}</p>`;
    if (mode === "root") $res.innerHTML = await rootResults(q);
    else if (mode === "topic") $res.innerHTML = await topicResults(q);
    else if (mode === "words") $res.innerHTML = await wordResults(q);
    else if (mode === "books") { $res.innerHTML = await bookResults(q); const b = $res.querySelector("#tkS"); if (b) b.onclick = () => tkSearch(q, $res.querySelector("#tkRes")); }
    else $res.innerHTML = await smartResults(q);
    stagger($res);
  }
  if (q0) run(); else if (mode === "root") $res.innerHTML = await rootSuggestions("");
}

async function rootSuggestions(q) {
  const w = await loadJSON("data/quran/wbw.json"); if (!w) return "";
  const idx = rootIndex(w), nq = normRoot(q);
  const roots = w.roots.map((r, i) => [r, i]).filter(([r]) => !nq || normRoot(r).startsWith(nq))
    .sort((a, b) => (idx.get(b[1])?.size || 0) - (idx.get(a[1])?.size || 0)).slice(0, 40);
  return `<p class="sec">${t("rootHint")}</p><div class="chips" style="flex-wrap:wrap">${roots.map(([r, i]) =>
    `<a class="chip" href="#/search/root/${encodeURIComponent(r)}"><span class="ar" style="font-size:18px;line-height:1.4">${esc([...r].join(" "))}</span> <span class="sub">${urNum(idx.get(i)?.size || 0)}</span></a>`).join("")}</div>`;
}
async function rootResults(q) {
  const w = await loadJSON("data/quran/wbw.json"); if (!w) return "";
  const nq = normRoot(q), idx = rootIndex(w);
  const ri = w.roots.findIndex(r => normRoot(r) === nq);
  if (ri < 0) return `<p class="sub">${t("noResults")}</p>` + await rootSuggestions(q);
  const verses = [...idx.get(ri)].map(k => k.split(":").map(Number)).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  return `<div class="card ai-card row"><span class="ar" style="font-size:30px;color:var(--g2)">${esc([...w.roots[ri]].join(" "))}</span>
      <span class="grow ${S.lang === "ur" ? "ur" : ""}">${esc(t("rootIn").replace("{n}", urNum(verses.length)))}</span></div>
    <div class="list stagger">${await verseRows(verses.slice(0, 150), w.roots[ri])}</div>`;
}
async function topicResults(q) {
  const tp = await loadJSON("data/quran/topics.json"); const nq = q.toLowerCase();
  const list = (tp?.list || []).filter(x => x[1].toLowerCase().includes(nq)).slice(0, 60);
  return list.length ? `<div class="list stagger">${list.map(x => `<a class="item" href="#/topic/${x[0]}"><span style="color:var(--g2)">${ico("tag")}</span>
      <div class="grow" dir="ltr">${esc(x[1])}<div class="sub">${parseVerseList(x[2]).length} ${t("topicVerses")}</div></div></a>`).join("")}</div>` : `<p class="center sub">${t("noResults")}</p>`;
}
async function wordResults(q) {
  const arabic = await loadJSON("data/quran/ar.json");
  const meta = (await loadJSON("data/quran/index.json")) || { translations: [] };
  const hits = [], qa = stripHarakat(q), ql = q.toLowerCase(), seen = new Set();
  arabic?.forEach((sv, si) => sv.forEach((v, vi) => { if (stripHarakat(v).includes(qa)) { hits.push([si + 1, vi + 1]); seen.add(`${si}:${vi}`); } }));
  for (const tr of meta.translations) {
    const d = await loadJSON(`data/quran/${tr.id}.json`);
    d?.verses.forEach((sv, si) => sv.forEach((v, vi) => {
      if (!seen.has(`${si}:${vi}`) && v && v.replace(/<\/?(i|em|b)>/g, "").toLowerCase().includes(ql)) { hits.push([si + 1, vi + 1]); seen.add(`${si}:${vi}`); } }));
  }
  hits.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  return `<p class="sec">${t("quran")} · ${urNum(hits.length)} ${t("results")}</p><div class="list stagger">${await verseRows(hits.slice(0, 150))}</div>`;
}
async function bookResults(q) {
  const books = (await library()).sections.flatMap(sec => sec.books.map(b => ({ ...b, sec: sec.id })));
  const norm = x => stripHarakat(String(x || "")).toLowerCase(), dl = downloaded();
  const hits = books.filter(b => norm(b.title_en).includes(norm(q)) || norm(b.title_ur).includes(norm(q)) || norm(t(b.sec)).includes(norm(q)));
  return `<p><button class="btn ghost" id="tkS">${ico("tafseer")} ${t("searchTk")}</button></p><div id="tkRes"></div>
    ${hits.length ? `<p class="sec">${t("books")}</p><div class="list stagger">${hits.slice(0, 40).map(b =>
      `<a class="item" href="${b.bundled || dl[b.id] ? `#/book/${b.id}` : `#/section/${b.sec}`}"><span style="color:var(--g2)">${ico("books")}</span><div class="grow">
        <div class="${S.lang === "ur" ? "ur" : ""}">${esc(S.lang === "ur" ? b.title_ur : b.title_en)}</div><div class="sub">${esc(t(b.sec))}</div></div></a>`).join("")}</div>` : ""}`;
}
// Smart search without the AI model: topics + roots + words, ranked. (The on-phone AI model plugs in here.)
async function smartResults(q) {
  let ai = null;
  try {
    const AI = await import("./ai.js");
    if (await AI.available()) {
      const $r = document.getElementById("res"); if ($r) $r.innerHTML = `<div class="card ai-card center"><span style="color:var(--g2)">${ico("spark")}</span> <span class="${S.lang === "ur" ? "ur" : ""}">${t("aiThinking")}</span></div>`;
      ai = (await AI.search(q, 30)).filter(r => r.score > 0.75);
    }
  } catch (e) { console.warn("AI search unavailable", e); ai = null; }
  const tp = await loadJSON("data/quran/topics.json"), w = await loadJSON("data/quran/wbw.json");
  const terms = q.toLowerCase().split(/\s+/).filter(x => x.length > 2);
  const topics = (tp?.list || []).map(x => [x, terms.filter(tt => x[1].toLowerCase().includes(tt)).length]).filter(([, n]) => n).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([x]) => x);
  const rootHit = w ? w.roots.findIndex(r => normRoot(r) === normRoot(q.replace(/\s/g, ""))) : -1;
  let verses;
  if (ai) verses = ai.map(r => [r.s, r.v]);
  else {
    const seen = new Set(), add = (list, n) => { for (const [s, v] of list) { if (verses.length >= n) break; const k = s + ":" + v; if (!seen.has(k)) { seen.add(k); verses.push([s, v]); } } };
    verses = [];
    for (const x of topics.slice(0, 3)) add(parseVerseList(x[2]), verses.length + 8);
    add(await wordResultsList(q), 40);
  }
  return `<div class="card ai-card"><div class="row"><span style="color:var(--g2)">${ico("spark")}</span><b class="grow ${S.lang === "ur" ? "ur" : ""}">${t("aiAbout")}</b></div>
      ${topics.length ? `<div class="chips" style="flex-wrap:wrap;padding:6px 0 0">${topics.map(x => `<a class="chip" href="#/topic/${x[0]}" dir="ltr">${ico("tag")} ${esc(x[1].slice(0, 48))}</a>`).join("")}</div>` : ""}
      ${rootHit >= 0 ? `<a class="chip" href="#/search/root/${encodeURIComponent(w.roots[rootHit])}">${ico("root")} ${esc(w.roots[rootHit])}</a>` : ""}
      <div class="sub" style="margin-top:6px">${ai ? t("aiOnNote") : t("aiOffNote")}</div></div>
    <div class="list stagger">${verses.length ? await verseRows(verses) : `<p class="center sub">${t("noResults")}</p>`}</div>`;
}
async function wordResultsList(q) {
  const arabic = await loadJSON("data/quran/ar.json"), d = await loadJSON("data/quran/ur-tahir.json"), e = await loadJSON("data/quran/en-sherali.json");
  const STOP = new Set(["the", "and", "for", "about", "with", "from", "that", "this", "verses", "verse", "what", "which", "میں", "کے", "کی", "کا", "اور", "سے", "بارے", "آیات", "آیت"]);
  const terms = stripHarakat(q).toLowerCase().split(/\s+/).filter(x => x.length > 1 && !STOP.has(x)), scored = [];
  arabic?.forEach((sv, si) => sv.forEach((v, vi) => {
    const txt = (stripHarakat(v) + " " + stripHarakat((d?.verses?.[si]?.[vi] || "")) + " " + (e?.verses?.[si]?.[vi] || "").replace(/<[^>]+>/g, "")).toLowerCase();
    const n = terms.filter(tt => txt.includes(tt)).length; if (n) scored.push([n, si + 1, vi + 1]); }));
  return scored.sort((a, b) => b[0] - a[0]).map(([, s, v]) => [s, v]);
}

async function settingsView() {
  setTitle(t("settings"));
  const meta = (await loadJSON("data/quran/index.json")) || { translations: [] };
  $view.innerHTML = `
    <div class="field"><span class="sub">${t("theme")}</span><div class="chips">${[["auto", "themeAuto"], ["light", "themeLight"], ["dark", "themeDark"]].map(([k, l]) =>
      `<button class="chip ${(S.theme || "auto") === k ? "on" : ""}" data-theme="${k}">${t(l)}</button>`).join("")}</div></div>
    <label class="field"><span>${t("language")}</span><select id="lang">
      <option value="en" ${S.lang === "en" ? "selected" : ""}>English</option><option value="ur" ${S.lang === "ur" ? "selected" : ""}>اردو</option></select></label>
    <label class="item list switch-row" style="margin:12px 0">
      <span class="grow">${t("notify")}<br><span class="sub">${t("notifyHint")}</span></span>
      <input type="checkbox" class="switch" id="notify" ${S.notify ? "checked" : ""}></label>
    <label class="item list switch-row" style="margin:12px 0">
      <span class="grow">${t("azanSound")}<br><span class="sub">${t("azanSoundHint")}</span></span>
      <input type="checkbox" class="switch" id="azanSw" ${S.azan !== false ? "checked" : ""}></label>
    <p><a class="btn ghost" href="#/permissions">${ico("check")} ${t("permissions")}</a> <button class="btn ghost" id="testAzan2">${ico("play")} ${t("testAzan")}</button></p>
    <label class="field"><span>${t("arabicSize")}: ${S.arSize}px</span><input type="range" id="ars" min="20" max="44" value="${S.arSize}"></label>
    <div class="field"><span class="sub">${t("translations")}</span><div class="list">
      ${meta.translations.length ? meta.translations.map(tr => `<label class="item"><input type="checkbox" data-tr="${tr.id}" ${S.shownTr.includes(tr.id) ? "checked" : ""}>
        <span class="grow ${tr.lang === "ur" ? "ur" : ""}">${esc(tr.name)}</span></label>`).join("") : `<div class="item sub">${t("notYet")}</div>`}
    </div></div>`;
  $view.querySelector("#notify").onchange = async e => {
    S.notify = e.target.checked; save();
    const ok = await schedulePrayerReminders();
    if (S.notify && !ok && isNative()) { alert(t("notifyDenied")); }
  };
  $view.querySelector("#azanSw").onchange = async e => { S.azan = e.target.checked; save(); await schedulePrayerReminders(); };
  $view.querySelector("#testAzan2").onclick = testAzan;
  $view.querySelectorAll("[data-theme]").forEach(b => b.onclick = () => { S.theme = b.dataset.theme; save(); applyTheme(); settingsView(); });
  $view.querySelector("#lang").onchange = e => { setLang(e.target.value); settingsView(); };
  $view.querySelector("#ars").oninput = e => { S.arSize = +e.target.value; save(); applyChrome(); e.target.previousElementSibling.textContent = `${t("arabicSize")}: ${S.arSize}px`; };
  $view.querySelectorAll("[data-tr]").forEach(c => c.onchange = () => {
    S.shownTr = [...$view.querySelectorAll("[data-tr]:checked")].map(x => x.dataset.tr); S.trCustom = true; save();
  });
}

// One place to grant everything the app needs
async function permissionsView() {
  setTitle(t("permissions"));
  const LN = plugin("LocalNotifications"), Geo = plugin("Geolocation"), FS = plugin("Filesystem");
  const safe = async f => { try { return await f(); } catch { return null; } };
  const st = {
    notify: (await safe(() => LN.checkPermissions()))?.display,
    exact: (await safe(() => LN.checkExactNotificationSetting()))?.exact_alarm,
    location: (await safe(() => Geo.checkPermissions()))?.location,
    storage: (await safe(() => FS.checkPermissions()))?.publicStorage,
  };
  const row = (k, icon, title, hint) => `<div class="item"><span style="color:var(--g2)">${ico(icon)}</span>
      <div class="grow"><b>${t(title)}</b><div class="sub">${t(hint)}</div></div>
      ${st[k] === "granted" ? `<span class="badge">${ico("check")}</span>` : `<button class="btn" data-perm="${k}">${t("allow")}</button>`}</div>`;
  $view.innerHTML = `<p class="sub">${t("permIntro")}</p><div class="list stagger">
      ${row("notify", "bell", "permNotify", "permNotifyHint")}
      ${row("exact", "clock", "permExact", "permExactHint")}
      ${row("location", "pin", "permLocation", "permLocationHint")}
      ${row("storage", "download", "permStorage", "permStorageHint")}</div>
    <p class="sub" style="margin-top:12px">${t("permBattery")}</p>
    <p class="center"><button class="btn ghost" id="testAzan">${ico("play")} ${t("testAzan")}</button> <a class="btn" href="#/" id="permDone">${t("continue")}</a></p>`;
  stagger($view);
  $view.querySelectorAll("[data-perm]").forEach(b => b.onclick = async () => {
    const k = b.dataset.perm;
    if (k === "notify") { await safe(() => LN.requestPermissions()); S.notify = true; save(); await schedulePrayerReminders(); }
    if (k === "exact") await safe(() => LN.changeExactNotificationSetting());
    if (k === "location") { await safe(() => Geo.requestPermissions()); }
    if (k === "storage") await safe(() => FS.requestPermissions());
    setTimeout(permissionsView, 600);
  });
  $view.querySelector("#testAzan").onclick = testAzan;
  $view.querySelector("#permDone").onclick = () => { S.permsDone = true; save(); };
  document.addEventListener("visibilitychange", function again() { if (!document.hidden && location.hash === "#/permissions") { document.removeEventListener("visibilitychange", again); permissionsView(); } });
}
async function testAzan() {
  const LN = plugin("LocalNotifications"); if (!LN) { alert("Works inside the installed app."); return; }
  try {
    const p = await LN.requestPermissions(); if (p.display !== "granted") { alert(t("notifyDenied")); return; }
    await ensureChannels(LN);
    await LN.schedule({ notifications: [{ id: 999, title: t("testAzan"), body: t("testAzanBody"), schedule: { at: new Date(Date.now() + 5000), allowWhileIdle: true },
      channelId: S.azan === false ? "reminder" : "azan", sound: S.azan === false ? undefined : "azan.mp3" }] });
    toast(t("testAzanSoon"));
  } catch (e) { alert(String(e?.message || e)); }
}

function notFound() { setTitle(""); $view.innerHTML = `<p class="center sub">404</p>`; }

/* ---------- router ---------- */
async function route() {
  if (orientHandler) { window.removeEventListener("deviceorientationabsolute", orientHandler); window.removeEventListener("deviceorientation", orientHandler); orientHandler = null; }
  clearInterval(ticker); closeSheet(); setExtra("");
  document.body.classList.remove("home", "reading");
  $view.classList.remove("enter"); void $view.offsetWidth; $view.classList.add("enter");
  const parts = location.hash.replace(/^#\/?/, "").split("/").filter(Boolean);
  const tab = { "": "home", quran: "quran", search: "search", bookmarks: "bookmarks", settings: "settings" }[parts[0] || ""];
  document.querySelectorAll("#tabbar a").forEach(a => a.classList.toggle("active", a.dataset.tab === tab));
  window.scrollTo(0, 0);
  const [a, b, c] = parts;
  if (!S.langChosen) return languagePicker();
  if (!a) return home();
  if (a === "quran") return b ? surahView(+b, c && +c) : surahList();
  if (a === "section") return sectionView(b);
  if (a === "book") return bookView(b, c && +c);
  if (a === "tk") return tkView(+b, c && +c);
  if (a === "topic") return topicView(b);
  if (a === "permissions") return permissionsView();
  if (a === "prayer") return b === "settings" ? prayerSettings() : prayerView();
  if (a === "qibla") return qiblaView();
  if (a === "sermon") return sermonView();
  if (a === "bookmarks") return bookmarksView();
  if (a === "search") return searchView(b || "smart", c || "");
  if (a === "settings") return settingsView();
  notFound();
}
window.addEventListener("hashchange", route);

// Android back button: go back one screen; leave the app only from the home screen
(function hardwareBack() {
  const App = plugin("App");
  if (!App) return;
  App.addListener("backButton", () => {
    const atHome = ["", "#", "#/"].includes(location.hash);
    if (atHome) { App.exitApp(); return; }
    const before = location.hash;
    history.back();
    // nothing to go back to (e.g. app opened on this screen): go home instead of closing
    setTimeout(() => { if (location.hash === before) location.hash = "#/"; }, 300);
  });
})();
applyChrome();
route();
schedulePrayerReminders(); // keep the next 7 days of reminders topped up
