// Living sky for the home screen: colour follows the time of day, the sun rises and sets with the
// real prayer times, the moon (in today's phase) and stars come out at night, and doves fly in the distance.
const lerp = (a, b, t) => a + (b - a) * t;
const PHASES = {            // [top, bottom] colours
  night:  ["#081329", "#1b2b52"],
  dawn:   ["#2c2f63", "#e9967a"],
  day:    ["#2f86c9", "#9fd3ef"],
  golden: ["#e0763a", "#ffd27a"],
  dusk:   ["#2f2556", "#c0607a"],
};
function moonPhase(d) {     // 0 = new moon, 0.5 = full moon
  const synodic = 29.530588853, ref = Date.UTC(2000, 0, 6, 18, 14);
  return (((d - ref) / 864e5) % synodic + synodic) % synodic / synodic;
}
// seeded positions so stars don't jump around on every render
const rnd = (i, k) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };

export function skyScene(tm, now = new Date()) {
  const h = now.getHours() + now.getMinutes() / 60;
  const { fajr, sunrise, maghrib, isha } = tm;
  let phase = "night";
  if (h >= fajr && h < sunrise + 0.4) phase = "dawn";
  else if (h >= sunrise + 0.4 && h < maghrib - 1) phase = "day";
  else if (h >= maghrib - 1 && h < maghrib + 0.15) phase = "golden";
  else if (h >= maghrib + 0.15 && h < isha) phase = "dusk";
  const [top, bottom] = PHASES[phase];

  // sun: travels from sunrise to sunset along an arc
  let sun = "";
  if (h > sunrise - 0.3 && h < maghrib + 0.2) {
    const p = Math.min(1, Math.max(0, (h - sunrise) / (maghrib - sunrise)));
    const x = lerp(6, 94, p), y = 34 - Math.sin(Math.PI * p) * 26;      // stays in the open sky band above the card
    const low = 1 - Math.sin(Math.PI * p);                    // near the horizon -> bigger, orange
    sun = `<div class="sun" style="left:${x}%;top:${y}%;--sz:${Math.round(lerp(34, 48, low))}px;--c1:${low > .6 ? "#ffb347" : "#fff6c4"};--c2:${low > .6 ? "#ff7a3d" : "#ffd84a"}"></div>`;
  }
  // moon + stars at night (and at the edges of dawn/dusk)
  let moon = "", stars = "";
  if (phase === "night" || phase === "dusk" || (phase === "dawn" && h < fajr + 0.5)) {
    const nightLen = (24 - isha) + fajr;
    const since = h >= isha ? h - isha : h < fajr ? h + (24 - isha) : h < 12 ? nightLen : 0;   // dusk: just rising, dawn: setting
    const p = Math.min(1, Math.max(0, since / nightLen));
    const x = lerp(8, 92, p), y = 32 - Math.sin(Math.PI * p) * 22, ph = moonPhase(now);
    const lit = (1 - Math.cos(2 * Math.PI * ph)) / 2;                // fraction of the disc that is lit
    const dx = (ph < 0.5 ? -1 : 1) * 2 * Math.pow(lit, 0.75);          // shadow disc offset (waxing: lit on the right)
    moon = `<div class="moon" style="left:${x}%;top:${y}%"><svg viewBox="-1 -1 2 2"><defs><mask id="mm"><circle r="1" fill="#fff"/><circle cx="${dx.toFixed(3)}" r="1" fill="#000"/></mask></defs>
      <circle r="1" fill="rgba(255,255,255,.10)"/><circle r="1" fill="#fdf6d8" mask="url(#mm)"/></svg></div>`;
    stars = Array.from({ length: 26 }, (_, i) => `<i class="star" style="left:${(rnd(i, 1) * 100).toFixed(1)}%;top:${(rnd(i, 2) * 34).toFixed(1)}%;animation-delay:${(rnd(i, 3) * 4).toFixed(2)}s;--s:${(1 + rnd(i, 4) * 1.6).toFixed(1)}px"></i>`).join("");
  }
  // doves in the distance, by day
  const birds = phase === "night" ? "" : [0, 1, 2, 3].map(i => `
    <svg class="bird" viewBox="0 0 24 10" style="top:${(5 + rnd(i, 5) * 20).toFixed(0)}%;--w:${(12 + rnd(i, 6) * 10).toFixed(0)}px;animation-duration:${(38 + rnd(i, 7) * 26).toFixed(0)}s;animation-delay:-${(rnd(i, 8) * 40).toFixed(0)}s">
      <path class="wing" d="M1 6 Q6 0 12 6 Q18 0 23 6"/></svg>`).join("");
  // quiet skyline: hills, a dome and two minarets
  const skyline = `<svg class="skyline" viewBox="0 0 400 60" preserveAspectRatio="none">
    <path d="M0 48 Q60 36 120 44 T240 42 T400 40 V60 H0z" fill="rgba(0,0,0,.16)"/>
    <g fill="rgba(0,0,0,.24)"><rect x="286" y="14" width="5" height="34"/><path d="M285 14 l3.5 -8 l3.5 8z"/>
      <rect x="341" y="14" width="5" height="34"/><path d="M340 14 l3.5 -8 l3.5 8z"/>
      <rect x="296" y="34" width="40" height="16"/><path d="M298 34 Q316 8 334 34z"/><rect x="315" y="12" width="2" height="6"/></g></svg>`;
  return { top, bottom, phase, html: `<div class="sky" style="--top:${top};--bottom:${bottom}">${stars}${moon}${sun}${birds}${skyline}</div>` };
}
