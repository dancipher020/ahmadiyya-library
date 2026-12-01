import { STR } from "./i18n.js";
import { SURAHS, JUZ, hasSeparateBismillah, jamaatAyahCount, toJamaatAyah } from "./surahs.js";
import { prayerTimes, formatTime, qiblaBearing, METHODS, CITIES } from "./prayer.js";

/* ---------- state ---------- */
const store = {
  get(k, d) { try { const v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} },
};
const S = Object.assign({
  lang: "en", arSize: 28, shownTr: ["ur-tahir", "en-sherali"], method: "Karachi", asr: "Hanafi",
  loc: CITIES[0], twelve: true,
}, store.get("settings", {}));
const save = () => store.set("settings", S);
const t = k => (STR[S.lang] && STR[S.lang][k]) || STR.en[k] || k;
const isNative = () => !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform());
const plugin = name => window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins[name];

const $view = document.getElementById("view"), $title = document.getElementById("title");
const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const urNum = n => S.lang === "ur" ? String(n).replace(/\d/g, d => "۰۱۲۳۴۵۶۷۸۹"[d]) : String(n);
const arNum = n => String(n).replace(/\d/g, d => "۰۱۲۳۴۵۶۷۸۹"[d]);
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
  const lb = document.getElementById("langBtn");
  if (lb) { lb.textContent = S.lang === "ur" ? "EN" : "اردو"; lb.classList.toggle("ur", S.lang !== "ur"); }
}
function setTitle(text, { back = true } = {}) {
  $title.textContent = text;
  document.getElementById("backBtn").style.visibility = back ? "visible" : "hidden";
}
document.getElementById("backBtn").onclick = () => history.length > 1 ? history.back() : (location.hash = "#/");
document.getElementById("searchBtn").onclick = () => location.hash = "#/search";
// One-tap switch between the two interface languages
const $langBtn = document.getElementById("langBtn");
$langBtn.onclick = () => { S.lang = S.lang === "ur" ? "en" : "ur"; S.langChosen = true; save(); applyChrome(); route(); };

// First launch: choose the interface language
function languagePicker() {
  setTitle("Ahmadiyya Library", { back: false });
  $view.innerHTML = `<div class="lang-pick">
      <div class="lang-logo">۞</div>
      <p class="center sub">Choose app language · ایپ کی زبان منتخب کریں</p>
      <button class="lang-choice" data-l="ur"><span class="ur">اردو</span></button>
      <button class="lang-choice" data-l="en">English</button>
      <p class="center sub" style="font-size:13px">You can change it any time from the button at the top.<br><span class="ur">زبان اوپر والے بٹن سے کسی بھی وقت بدلی جا سکتی ہے۔</span></p>
    </div>`;
  $view.querySelectorAll(".lang-choice").forEach(b => b.onclick = () => {
    S.lang = b.dataset.l; S.langChosen = true; save(); applyChrome(); location.hash = "#/"; route();
  });
}

/* ---------- home ---------- */
const TILES = [
  ["#/quran", "۞", "quran"], ["#/section/tafseer", "📖", "tafseer"], ["#/section/ruhani-khazain", "📚", "ruhani-khazain"],
  ["#/section/hadith", "📜", "hadith"], ["#/section/duas", "🤲", "duas"], ["#/sermon", "🎙", "sermon"],
  ["#/prayer", "◷", "prayer"], ["#/qibla", "🧭", "qibla"], ["#/bookmarks", "☆", "bookmarks"],
];
function nextPrayer() {
  const now = new Date(), tm = prayerTimes(now, S.loc.lat, S.loc.lng, S.loc.tz, S);
  const h = now.getHours() + now.getMinutes() / 60;
  const order = ["fajr", "dhuhr", "asr", "maghrib", "isha"];
  const k = order.find(k => tm[k] > h) || "fajr";
  return { k, time: formatTime(tm[k], S.twelve) };
}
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
function home() {
  setTitle(t("appName"), { back: false });
  const np = nextPrayer();
  const last = store.get("lastRead", null);
  $view.innerHTML = `
    <a class="hero" href="#/prayer" style="display:block;color:#fff;text-decoration:none">
      <small>${esc(hijri())}</small><br>
      <small>${esc(t("next"))} · ${esc(S.loc.name)}</small>
      <div class="row"><div class="big">${esc(t(np.k))}</div><div class="big" dir="ltr">${esc(np.time)}</div></div>
    </a>
    ${last && last.v ? `<a class="item continue" href="#/quran/${last.s}/${last.v}"><span class="star">📖</span>
      <div class="grow"><div class="sub">${esc(t("continueReading"))}</div><b>${esc(SURAHS[last.s - 1][1])} ${urNum(last.s)}:${urNum(last.v)}</b></div>
      <div class="ar" style="font-size:22px">${esc(SURAHS[last.s - 1][0])}</div></a>` : ""}
    <div class="grid">${TILES.map(([h, i, k]) => `<a class="tile" href="${h}"><i>${i}</i><b>${esc(t(k))}</b></a>`).join("")}</div>`;
}

/* ---------- Quran ---------- */
async function surahList(mode = store.get("quranTab", "surah")) {
  setTitle(t("quran"));
  store.set("quranTab", mode);
  const tabs = `<div class="tabs"><button class="btn ${mode === "surah" ? "" : "ghost"}" data-m="surah">${t("surahs")}</button>
    <button class="btn ${mode === "juz" ? "" : "ghost"}" data-m="juz">${t("juz")}</button></div>`;
  if (mode === "juz") {
    $view.innerHTML = tabs + `<div class="list">${JUZ.map(([js, jv, name], i) => `
      <a class="item" href="#/quran/${js}/${toJamaatAyah(js, jv)}">
        <div class="num"><span>${urNum(i + 1)}</span></div>
        <div class="grow"><b>${t("juz")} ${urNum(i + 1)}</b><div class="sub">${esc(SURAHS[js - 1][1])} ${urNum(js)}:${urNum(toJamaatAyah(js, jv))}</div></div>
        <div class="ar">${esc(name)}</div></a>`).join("")}</div>`;
    $view.querySelectorAll("[data-m]").forEach(b => b.onclick = () => surahList(b.dataset.m));
    window.scrollTo(0, 0);
    return;
  }
  $view.innerHTML = tabs + `<div class="list">${SURAHS.map(([ar, en, , type], i) => `
    <a class="item" href="#/quran/${i + 1}">
      <div class="num"><span>${urNum(i + 1)}</span></div>
      <div class="grow"><div><b>${esc(en)}</b></div>
        <div class="sub">${t(type === "M" ? "meccan" : "medinan")} · ${urNum(jamaatAyahCount(i + 1))} ${t("verses")}</div></div>
      <div class="ar">${esc(ar)}</div>
    </a>`).join("")}</div>`;
  $view.querySelectorAll("[data-m]").forEach(b => b.onclick = () => surahList(b.dataset.m));
  window.scrollTo(0, 0);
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
  setTitle(`${s}. ${en}  ${ar}`);
  $view.innerHTML = `<p class="center sub">…</p>`;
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
    html += `<div class="verse" id="v${v}">
      <div class="meta"><span>${urNum(s)}:${urNum(v)} · ${t("juz")} ${urNum(juzOf(s, v))}</span>
        <button class="star" data-key="${key}" data-label="${esc(SURAHS[s - 1][1])} ${s}:${v}" aria-label="Bookmark">${marked ? "★" : "☆"}</button></div>
      <div class="ar ${isBism ? "bismillah" : ""}">${esc(arText)}${arText ? ` <span class="ayah-end">﴿${arNum(v)}﴾</span>` : ""}</div>
      ${trHtml ? `<div class="tr">${trHtml}</div>` : ""}
      ${tkIndex[`${s}:${v}`] ? (() => { const [tv, tp, exact] = tkIndex[`${s}:${v}`]; const off = (tkMeta.find(m => m.volume === tv) || {}).offset || 0;
        return `<a class="tk-link" href="#/tk/${tv}/${tp}">📖 ${t("tkName")} · ${t("vol")} ${urNum(tv)} · ${t("page")} ${urNum(tp - off)}${exact ? "" : ` (${t("near")})`}</a>`; })() : ""}
    </div>`;
  }
  $view.innerHTML = html;
  $view.querySelectorAll(".fn").forEach(b => b.onclick = () => {
    const box = document.getElementById("n" + b.dataset.k); if (!box) return;
    box.hidden = false; box.querySelectorAll(".note").forEach(nn => nn.classList.toggle("on", nn.dataset.r === b.dataset.r));
  });
  $view.querySelectorAll(".star").forEach(b => b.onclick = () => toggleBookmark(b, `#/quran/${s}/${b.dataset.key.split(":")[2]}`));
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
const escItalic = x => esc(x).replace(/&lt;(\/?)(i|em|b)&gt;/g, "<$1$2>");
function withNoteMarkers(text, notes, key) {
  if (!notes || !notes.length) return escItalic(text);
  const refs = new Set(notes.map(n => n[0]));
  return escItalic(text).replace(/\[([^\]]{1,4})\]/g, (m, r) => refs.has(r) ? `<button class="fn" data-k="${key}" data-r="${esc(r)}">${esc(r)}</button>` : m);
}

function toggleBookmark(btn, href) {
  let bm = store.get("bookmarks", []);
  const key = btn.dataset.key;
  if (bm.some(b => b.key === key)) { bm = bm.filter(b => b.key !== key); btn.textContent = "☆"; }
  else { bm.unshift({ key, label: btn.dataset.label, href, at: Date.now() }); btn.textContent = "★"; }
  store.set("bookmarks", bm);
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
      ? `<a class="btn" href="#/book/${b.id}">${t("open")}</a>`
      : b.url ? `<button class="btn ghost" data-dl="${b.id}">${t("download")}</button>` : `<span class="sub">—</span>`;
    return `<div class="item"><div class="grow"><div class="${S.lang === "ur" ? "ur" : ""}"><b>${esc(title)}</b></div>
      <div class="sub ${S.lang === "ur" ? "" : "ur"}" style="line-height:1.8">${esc(other)}</div>
      ${ready ? `<div class="badge">✓ ${t("offline")}</div>` : ""}</div>${action}</div>`;
  }).join("")}</div>`;
  $view.querySelectorAll("[data-dl]").forEach(btn => btn.onclick = () => downloadBook(sec.books.find(b => b.id === btn.dataset.dl), btn, id));
}

async function downloadBook(book, btn, secId) {
  const FS = plugin("Filesystem");
  if (!isNative() || !FS) { alert("Downloads work inside the installed app."); return; }
  btn.disabled = true; btn.textContent = t("downloading");
  try {
    const res = await FS.downloadFile({ url: book.url, path: `books/${book.id}.pdf`, directory: "DATA", recursive: true });
    const dl = downloaded(); dl[book.id] = res.path || true; store.set("downloaded", dl);
    sectionView(secId);
  } catch (e) {
    btn.disabled = false; btn.textContent = t("download");
    alert("Download failed. Check your internet connection and try again.");
  }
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
function prayerView() {
  setTitle(t("prayer"));
  const now = new Date(), tm = prayerTimes(now, S.loc.lat, S.loc.lng, S.loc.tz, S), np = nextPrayer();
  $view.innerHTML = `
    <div class="hero"><small>${esc(S.loc.name)} · ${now.toLocaleDateString(S.lang === "ur" ? "ur-PK" : "en-GB", { weekday: "long", day: "numeric", month: "long" })}</small>
      <div class="row"><div class="big">${esc(t(np.k))}</div><div class="big" dir="ltr">${np.time}</div></div></div>
    <div class="list times">${["fajr", "sunrise", "dhuhr", "asr", "maghrib", "isha"].map(k =>
      `<div class="item ${k === np.k ? "next" : ""}"><div class="grow">${esc(t(k))}</div><b dir="ltr">${formatTime(tm[k], S.twelve)}</b></div>`).join("")}</div>
    <label class="field"><span>${t("city")}</span><select id="city">
      ${CITIES.map((c, i) => `<option value="${i}" ${c.name === S.loc.name ? "selected" : ""}>${esc(c.name)}</option>`).join("")}
      ${CITIES.some(c => c.name === S.loc.name) ? "" : `<option selected>${esc(S.loc.name)}</option>`}</select></label>
    <button class="btn" id="gps">📍 ${t("useGps")}</button>
    <label class="field"><span>${t("method")}</span><select id="method">
      ${Object.entries(METHODS).map(([k, m]) => `<option value="${k}" ${k === S.method ? "selected" : ""}>${esc(m.name)}</option>`).join("")}</select></label>
    <label class="field"><span>${t("asrMethod")}</span><select id="asr">
      <option value="Hanafi" ${S.asr === "Hanafi" ? "selected" : ""}>${t("hanafi")}</option>
      <option value="Standard" ${S.asr === "Standard" ? "selected" : ""}>${t("standard")}</option></select></label>`;
  $view.querySelector("#city").onchange = e => { const c = CITIES[+e.target.value]; if (c) { S.loc = c; save(); schedulePrayerReminders(); prayerView(); } };
  $view.querySelector("#method").onchange = e => { S.method = e.target.value; save(); schedulePrayerReminders(); prayerView(); };
  $view.querySelector("#asr").onchange = e => { S.asr = e.target.value; save(); schedulePrayerReminders(); prayerView(); };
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
async function schedulePrayerReminders() {
  const LN = plugin("LocalNotifications");
  if (!isNative() || !LN) return false;
  try {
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
        if (at > now) list.push({ id: day * 10 + i + 1, title: t(k), body: `${t("prayerTime")} · ${formatTime(tm[k], S.twelve)} · ${S.loc.name}`,
          schedule: { at, allowWhileIdle: true } });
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
  $view.innerHTML = bm.length ? `<div class="list">${bm.map(b => `<a class="item" href="${b.href}"><span class="star">★</span><div class="grow">${esc(b.label)}</div></a>`).join("")}</div>`
    : `<p class="center sub">${t("noBookmarks")}</p>`;
}

// Ignore diacritics and Arabic/Urdu letter-shape differences when searching
const stripHarakat = s => s.replace(/[ؐ-ًؚ-ٰٟۖ-ۭـٴ‌‍]/g, "")
  .replace(/[أإآٱ]/g, "ا").replace(/[يىی]/g, "ی").replace(/[هةۃھ]/g, "ہ")
  .replace(/[كک]/g, "ک").replace(/ؤ/g, "و")
  .replace(/[ا]/g, "").replace(/\s+/g, " "); // alif written full or as a small (dagger) alif: ignore both
async function searchView() {
  setTitle(t("search"));
  $view.innerHTML = `<input type="search" id="q" placeholder="${esc(t("searchQuran"))}" autofocus><div id="res" style="margin-top:12px"></div>`;
  const $q = $view.querySelector("#q"), $res = $view.querySelector("#res");
  const arabic = await loadJSON("data/quran/ar.json");
  const meta = (await loadJSON("data/quran/index.json")) || { translations: [] };
  const books = (await library()).sections.flatMap(sec => sec.books.map(b => ({ ...b, sec: sec.id })));
  const trs = [];
  for (const tr of meta.translations) { const d = await loadJSON(`data/quran/${tr.id}.json`); if (d) trs.push({ ...tr, verses: d.verses }); }
  let timer;
  $q.oninput = () => { clearTimeout(timer); timer = setTimeout(run, 250); };
  function run() {
    const q = $q.value.trim(); if (q.length < 2) { $res.innerHTML = ""; return; }
    const hits = [], qa = stripHarakat(q), ql = q.toLowerCase();
    if (arabic) arabic.forEach((sv, si) => sv.forEach((v, vi) => {
      if (stripHarakat(v).includes(qa)) hits.push({ s: si + 1, v: meta.numbering === "jamaat" || !hasSeparateBismillah(si + 1) ? vi + 1 : vi + 2, text: v, cls: "ar" });
    }));
    for (const tr of trs) tr.verses.forEach((sv, si) => sv.forEach((v, vi) => {
      if (v && v.replace(/<\/?(i|em|b)>/g, "").toLowerCase().includes(ql)) hits.push({ s: si + 1, v: vi + 1, text: v, cls: tr.lang === "ur" ? "ur" : "" });
    }));
    const norm = x => stripHarakat(String(x || "")).toLowerCase();
    const bookHits = books.filter(b => norm(b.title_en).includes(norm(q)) || norm(b.title_ur).includes(norm(q)) || norm(t(b.sec)).includes(norm(q)));
    const dl = downloaded();
    const booksHtml = bookHits.length ? `<p class="sub">${t("books")}</p><div class="list" style="margin-bottom:14px">${bookHits.slice(0, 30).map(b =>
      `<a class="item" href="${b.bundled || dl[b.id] ? `#/book/${b.id}` : `#/section/${b.sec}`}"><span>📘</span><div class="grow">
        <div class="${S.lang === "ur" ? "ur" : ""}">${esc(S.lang === "ur" ? b.title_ur : b.title_en)}</div><div class="sub">${esc(t(b.sec))}</div></div></a>`).join("")}</div>` : "";
    $res.innerHTML = booksHtml + `<p><button class="btn ghost" id="tkS">📖 ${t("searchTk")}</button></p><div id="tkRes"></div>`
      + `<p class="sub">${t("quran")} · ${urNum(hits.length)} ${t("results")}</p><div class="list">${hits.slice(0, 200).map(h =>
      `<a class="item search-hit" href="#/quran/${h.s}/${h.v}"><div class="grow"><div class="sub">${SURAHS[h.s - 1][1]} ${h.s}:${h.v}</div>
       <div class="${h.cls}" style="${h.cls === "ar" ? "font-size:22px" : ""}">${escItalic(h.text)}</div></div></a>`).join("")}</div>`;
    const tkb = $res.querySelector("#tkS"); if (tkb) tkb.onclick = () => tkSearch(q, $res.querySelector("#tkRes"));
  }
}

async function settingsView() {
  setTitle(t("settings"));
  const meta = (await loadJSON("data/quran/index.json")) || { translations: [] };
  $view.innerHTML = `
    <label class="field"><span>${t("language")}</span><select id="lang">
      <option value="en" ${S.lang === "en" ? "selected" : ""}>English</option><option value="ur" ${S.lang === "ur" ? "selected" : ""}>اردو</option></select></label>
    <label class="item list switch-row" style="margin:12px 0">
      <span class="grow">${t("notify")}<br><span class="sub">${t("notifyHint")}</span></span>
      <input type="checkbox" class="switch" id="notify" ${S.notify ? "checked" : ""}></label>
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
  $view.querySelector("#lang").onchange = e => { S.lang = e.target.value; S.langChosen = true; save(); applyChrome(); settingsView(); };
  $view.querySelector("#ars").oninput = e => { S.arSize = +e.target.value; save(); applyChrome(); e.target.previousElementSibling.textContent = `${t("arabicSize")}: ${S.arSize}px`; };
  $view.querySelectorAll("[data-tr]").forEach(c => c.onchange = () => {
    S.shownTr = [...$view.querySelectorAll("[data-tr]:checked")].map(x => x.dataset.tr); save();
  });
}

function notFound() { setTitle(""); $view.innerHTML = `<p class="center sub">404</p>`; }

/* ---------- router ---------- */
async function route() {
  if (orientHandler) { window.removeEventListener("deviceorientationabsolute", orientHandler); window.removeEventListener("deviceorientation", orientHandler); orientHandler = null; }
  const parts = location.hash.replace(/^#\/?/, "").split("/").filter(Boolean);
  const tab = { "": "home", quran: "quran", prayer: "prayer", bookmarks: "bookmarks", settings: "settings" }[parts[0] || ""];
  document.querySelectorAll("#tabbar a").forEach(a => a.classList.toggle("active", a.dataset.tab === tab));
  window.scrollTo(0, 0);
  const [a, b, c] = parts;
  if (!S.langChosen) return languagePicker();
  if (!a) return home();
  if (a === "quran") return b ? surahView(+b, c && +c) : surahList();
  if (a === "section") return sectionView(b);
  if (a === "book") return bookView(b, c && +c);
  if (a === "tk") return tkView(+b, c && +c);
  if (a === "prayer") return prayerView();
  if (a === "qibla") return qiblaView();
  if (a === "sermon") return sermonView();
  if (a === "bookmarks") return bookmarksView();
  if (a === "search") return searchView();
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
