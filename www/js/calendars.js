// Dates for the dashboard: Gregorian, Hijri and Bikrami (Desi / Punjabi solar calendar).
// Bikrami months begin when the sun enters each sidereal sign (sankranti), worked out astronomically,
// so the month starts can differ by a day from a printed jantri.
const BIKRAMI = {
  en: ["Vaisakh", "Jeth", "Harh", "Sawan", "Bhadon", "Assu", "Katak", "Maghar", "Poh", "Magh", "Phagan", "Chet"],
  ur: ["وساکھ", "جیٹھ", "ہاڑ", "ساون", "بھادوں", "اسو", "کتک", "مگھر", "پوہ", "ماگھ", "پھاگن", "چیت"],
};
const rad = d => d * Math.PI / 180;
const fix = a => ((a % 360) + 360) % 360;

// Sun's sidereal longitude (Lahiri ayanamsa) at a given moment
function siderealSun(date) {
  const d = date.getTime() / 864e5 + 2440587.5 - 2451545.0;          // days since J2000
  const g = fix(357.529 + 0.98560028 * d), q = fix(280.459 + 0.98564736 * d);
  const L = fix(q + 1.915 * Math.sin(rad(g)) + 0.020 * Math.sin(rad(2 * g)));
  const ayanamsa = 23.853 + 0.0139689 * (d / 365.25);               // Lahiri, ~24.2° in 2026
  return fix(L - ayanamsa);
}
const signAt = d => Math.floor(siderealSun(d) / 30);                 // 0 = Mesh -> Vaisakh

export function bikrami(date = new Date()) {
  // a month begins on the day the sun enters the new sign before sunset, so each day is judged at 18:00 local time
  const atEve = x => new Date(x.getFullYear(), x.getMonth(), x.getDate(), 18);
  const today = atEve(date), m = signAt(today);
  let day = 1;
  for (let k = 1; k < 33; k++) { const prev = new Date(today); prev.setDate(today.getDate() - k); if (signAt(prev) !== m) break; day++; }
  // Bikrami (Vikram Samvat) year changes at Vaisakh: Gregorian year + 57 from Vaisakh, + 56 before it
  const g = date.getFullYear(), beforeVaisakh = date.getMonth() <= 3 && m !== 0;   // Jan–Apr, Vaisakh not yet begun
  const year = beforeVaisakh ? g + 56 : g + 57;
  return { day, month: m, year };
}

export function datesLine(lang, date = new Date()) {
  const loc = lang === "ur" ? "ur-PK" : "en-GB";
  const fmt = (cal, o) => { try { return new Intl.DateTimeFormat(`${loc}-u-ca-${cal}`, o).format(date); } catch { return ""; } };
  let hijri = "";
  for (const cal of ["islamic-umalqura", "islamic-civil"]) {
    try { if (new Intl.DateTimeFormat(`${loc}-u-ca-${cal}`).resolvedOptions().calendar === cal) { hijri = fmt(cal, { day: "numeric", month: "long", year: "numeric" }); break; } } catch {}
  }
  const b = bikrami(date), U = "۰۱۲۳۴۵۶۷۸۹", n = x => String(x).replace(/[۰-۹]/g, d => U.indexOf(d)).replace(/[٠-٩]/g, d => "٠١٢٣٤٥٦٧٨٩".indexOf(d));  // always 1, 2, 3 …
  const bik = lang === "ur" ? `${n(b.day)} ${BIKRAMI.ur[b.month]} ${n(b.year)} بکرمی` : `${b.day} ${BIKRAMI.en[b.month]} ${b.year} Bikrami`;
  const greg = new Intl.DateTimeFormat(loc, { weekday: "long", day: "numeric", month: "long", year: "numeric" }).format(date);
  return { hijri: n(hijri), bikrami: bik, gregorian: n(greg) };
}
