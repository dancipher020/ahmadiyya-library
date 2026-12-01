// Offline prayer-time calculation (standard astronomical method, as used by PrayTimes.org).
const rad = d => d * Math.PI / 180, deg = r => r * 180 / Math.PI;
const dsin = d => Math.sin(rad(d)), dcos = d => Math.cos(rad(d)), dtan = d => Math.tan(rad(d));
const darcsin = x => deg(Math.asin(x)), darccos = x => deg(Math.acos(x)), darctan2 = (y, x) => deg(Math.atan2(y, x));
const darccot = x => deg(Math.atan(1 / x));
const fix = (a, b) => { a = a - b * Math.floor(a / b); return a < 0 ? a + b : a; };

export const METHODS = {
  Karachi: { name: "University of Islamic Sciences, Karachi", fajr: 18, isha: 18 },
  MWL: { name: "Muslim World League", fajr: 18, isha: 17 },
  ISNA: { name: "ISNA (North America)", fajr: 15, isha: 15 },
  Egypt: { name: "Egyptian General Authority", fajr: 19.5, isha: 17.5 },
  Makkah: { name: "Umm al-Qura, Makkah", fajr: 18.5, ishaMinutes: 90 },
  UK: { name: "UK (12° — common in Europe)", fajr: 12, isha: 12 },
};

function julian(y, m, d) {
  if (m <= 2) { y -= 1; m += 12; }
  const A = Math.floor(y / 100), B = 2 - A + Math.floor(A / 4);
  return Math.floor(365.25 * (y + 4716)) + Math.floor(30.6001 * (m + 1)) + d + B - 1524.5;
}
function sunPosition(jd) {
  const D = jd - 2451545.0, g = fix(357.529 + 0.98560028 * D, 360), q = fix(280.459 + 0.98564736 * D, 360);
  const L = fix(q + 1.915 * dsin(g) + 0.020 * dsin(2 * g), 360), e = 23.439 - 0.00000036 * D;
  const RA = darctan2(dcos(e) * dsin(L), dcos(L)) / 15, eqt = q / 15 - fix(RA, 24);
  return { decl: darcsin(dsin(e) * dsin(L)), eqt };
}

/**
 * @param {Date} date  local date
 * @param {number} lat
 * @param {number} lng
 * @param {number} tz  hours offset from UTC
 * @param {{method?:string, asr?:'Hanafi'|'Standard', highLat?:boolean}} opts
 */
export function prayerTimes(date, lat, lng, tz, opts = {}) {
  const m = METHODS[opts.method || "Karachi"], asrFactor = opts.asr === "Standard" ? 1 : 2;
  const jd = julian(date.getFullYear(), date.getMonth() + 1, date.getDate()) - lng / (15 * 24);
  const midDay = t => fix(12 - sunPosition(jd + t).eqt, 24);
  const sunAngleTime = (angle, t, ccw) => {
    const { decl } = sunPosition(jd + t), noon = midDay(t);
    const v = (-dsin(angle) - dsin(decl) * dsin(lat)) / (dcos(decl) * dcos(lat));
    if (v > 1 || v < -1) return NaN;
    const T = darccos(v) / 15;
    return noon + (ccw ? -T : T);
  };
  const asrTime = (f, t) => { const { decl } = sunPosition(jd + t); return sunAngleTime(-darccot(f + dtan(Math.abs(lat - decl))), t); };

  // two refinement passes, starting from rough day-fraction guesses
  let t = { fajr: 5, sunrise: 6, dhuhr: 12, asr: 13, sunset: 18, maghrib: 18, isha: 18 };
  for (let i = 0; i < 2; i++) {
    const p = k => t[k] / 24;
    t = {
      fajr: sunAngleTime(m.fajr, p("fajr"), true),
      sunrise: sunAngleTime(0.833, p("sunrise"), true),
      dhuhr: midDay(p("dhuhr")),
      asr: asrTime(asrFactor, p("asr")),
      sunset: sunAngleTime(0.833, p("sunset")),
      maghrib: sunAngleTime(0.833, p("maghrib")),
      isha: m.ishaMinutes ? NaN : sunAngleTime(m.isha, p("isha")),
    };
  }
  if (m.ishaMinutes) t.isha = t.maghrib + m.ishaMinutes / 60;

  // high-latitude fallback: night-portion (angle/60) method
  const night = 24 - t.sunset + t.sunrise;
  const portion = a => a / 60 * night;
  if (isNaN(t.fajr) || t.sunrise - t.fajr > portion(m.fajr)) t.fajr = t.sunrise - portion(m.fajr);
  if (!m.ishaMinutes && (isNaN(t.isha) || t.isha - t.sunset > portion(m.isha))) t.isha = t.sunset + portion(m.isha);

  const out = {};
  for (const k of ["fajr", "sunrise", "dhuhr", "asr", "maghrib", "isha"]) {
    let h = t[k] + tz - lng / 15 + (k === "dhuhr" ? 1 / 60 : 0); // +1 min safety after zawal
    h = fix(h, 24);
    out[k] = h;
  }
  return out;
}

export function formatTime(h, twelve = true) {
  if (isNaN(h)) return "--:--";
  let mins = Math.round(h * 60) % 1440, H = Math.floor(mins / 60), M = mins % 60;
  if (!twelve) return `${String(H).padStart(2, "0")}:${String(M).padStart(2, "0")}`;
  const ap = H >= 12 ? "PM" : "AM"; H = H % 12 || 12;
  return `${H}:${String(M).padStart(2, "0")} ${ap}`;
}

// Great-circle bearing to the Ka'bah, degrees clockwise from true north.
export function qiblaBearing(lat, lng) {
  const kLat = 21.4225, kLng = 39.8262;
  const y = dsin(kLng - lng), x = dcos(lat) * dtan(kLat) - dsin(lat) * dcos(kLng - lng);
  return fix(darctan2(y, x), 360);
}

// A few cities so the app works with GPS off.
export const CITIES = [
  { name: "Rabwah", lat: 31.7566, lng: 72.9132, tz: 5 },
  { name: "Lahore", lat: 31.5204, lng: 74.3587, tz: 5 },
  { name: "Karachi", lat: 24.8607, lng: 67.0011, tz: 5 },
  { name: "Islamabad", lat: 33.6844, lng: 73.0479, tz: 5 },
  { name: "Qadian", lat: 31.8193, lng: 75.3770, tz: 5.5 },
  { name: "London (Islamabad, Tilford)", lat: 51.1866, lng: -0.7520, tz: 0 },
  { name: "Frankfurt", lat: 50.1109, lng: 8.6821, tz: 1 },
  { name: "Toronto", lat: 43.6532, lng: -79.3832, tz: -5 },
];
