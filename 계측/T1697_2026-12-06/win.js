// T1697 ⑤ 한 해 일손 창(셈만 · 판 0): node win.js
const path = require('path'), ROOT = path.resolve(__dirname, '../..');
const C = require(path.join(ROOT, 'server/crops'));
const H = { prep: 300, sow: 80, weed: 350, harvest: 210, thresh: 75 }, HA = C.FIELD_CELL_M2 / 10000, DAY = 1010, WEEDS = [0.10, 0.24, 0.38, 0.52, 0.66, 0.80];
const m = (h) => h * HA * 60;   // 칸당 분
const B = [...C.T1201_BRONZE_SET].filter((id) => id !== 'gourd');
const winDays = (id, fl) => { let n = 0; for (let d = 1; d <= 365; d++) if (C.sowableMonth(fl, C.monthOf(d)).includes(id)) n++; return n; };
const rows = [];
for (const id of B) for (const fl of ['밭', '논']) {
  const w = winDays(id, fl); if (!w) continue; const g = C.growDaysOf(id);
  const sow = w * DAY / m(H.prep + H.sow);
  const weedPass = Math.min(...WEEDS.slice(1).map((x, i) => x - WEEDS[i])) * g;   // 한 벌의 창 = 다음 벌까지 생장 날
  const weed = weedPass * DAY / (m(H.weed) / WEEDS.length);
  const harv = w * DAY / m(H.harvest + H.thresh);   // 익는 날 퍼짐 = 심는 창 퍼짐(같은 생장 날)
  rows.push([id, fl, w, g, sow, weed, harv]);
}
console.log('칸당 분: 심기(갈이 + 씨) ' + m(H.prep + H.sow) + ' · 김매기 ' + m(H.weed) + '(6벌 · 한 벌 ' + (m(H.weed) / 6).toFixed(1) + ') · 거둠 + 떨기 ' + m(H.harvest + H.thresh) + ' · 몸 하루 ' + DAY + '분');
console.log('| 작물 | 자리 | 심는 창 날 | 생장 날 | 심기로 본 칸/농부 | 김매기 한 벌 창(날) → 칸/농부 | 거둠 + 떨기 칸/농부 | 가장 좁은 일 |');
console.log('|---|---|---:|---:|---:|---:|---:|---|');
for (const [id, fl, w, g, s, wd, h] of rows) { const min = Math.min(s, wd, h), nm = min === s ? '심기' : min === wd ? '김매기' : '거둠'; console.log(`| ${id} | ${fl} | ${w} | ${g} | ${s.toFixed(0)} | ${(0.14 * g).toFixed(1)} → ${wd.toFixed(0)} | ${h.toFixed(0)} | ${nm} ${min.toFixed(0)} |`); }
const yr = 365 * DAY / m(H.prep + H.sow + H.weed + H.harvest + H.thresh);
console.log(`\n한 해 고르게 펴면(모든 일 합 ${m(H.prep + H.sow + H.weed + H.harvest + H.thresh)}분/칸 · 한 작물 한 해 한 번): 농부 하나 ${yr.toFixed(0)}칸`);
