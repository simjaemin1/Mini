// T2157 덧: 8월 낮 그늘 밖 갈증 배수 — 존 `seasonColdNow`(zone.js:12284 = events.seasonOf(날)) → body.heatThirstMult(body.js:851) 를 그대로 부름.
//   평년값(T2147)은 weather.applyZoneClimate 만 바꾼다 — 이 둘은 기온을 안 읽는다. node thirst-check.js (env 로 끔 · 켬)
const E = require('../../server/events'), B = require('../../server/body'), W = require('../../server/weather');
const out = { normals: W.T2147_HANBANDO_NORMALS, rows: [] };
for (const d of [150, 160, 167, 175]) { const se = E.seasonOf(d); const sc = se === 'winter' ? 1 : (se === 'summer' ? 0 : 0.35);
  out.rows.push({ day: d, season: se, seasonCold: sc, sunMult: B.heatThirstMult({ seasonCold: sc, night: false, indoor: false }), shadeMult: B.heatThirstMult({ seasonCold: sc, night: false, indoor: true }) }); }
console.log(JSON.stringify(out));
