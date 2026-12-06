// (@regress 없음 — 표 스크립트 · 제품 무접촉 · T1641 할 일 5) 켬 판의 떠남이 어느 날 · 어느 몸에 몰리나 + 인구 그림 재료
'use strict';
const fs = require('fs'), zlib = require('zlib');
const DAILY = Number(process.env.DAILY || 1);
const U = require('../sim/economy-sim.js').DAILY_FOOD_CONSUMPTION;
const root = process.argv[2], tag = process.argv[3];
const J = JSON.parse(zlib.gunzipSync(fs.readFileSync(`${root}/${tag}/probe.json.gz`)));
const ci = Object.fromEntries(J.cols.map((c, i) => [c, i]));
let out = 0, bedShort = 0, foodShort = 0, both = 0, neither = 0, famVillDays = 0, vd = 0, bedShortDays = 0;
const byDay = {};
for (const r of J.rows) {
  const N = r[ci.N], H = Math.max(1, r[ci.nd] || 30), fe = r[ci.fe] || 0, flow = (r[ci.prod] || 0) + (r[ci.imp] || 0), hous = r[ci.housing];
  const cFood = N > 0 ? ((fe / H + flow) / U) / N : 1;      // 먹을 것 몫(1 이상이면 먹인다)
  const bs = hous != null && N > hous, fs_ = cFood < 1;
  vd++; if (bs) bedShortDays++; if (fs_) famVillDays++;
  const o = r[ci.out] || 0; byDay[r[ci.d]] = (byDay[r[ci.d]] || 0) + o;
  if (!o) continue; out += o;
  if (bs && fs_) both += o; else if (bs) bedShort += o; else if (fs_) foodShort += o; else neither += o;
}
const days = Object.entries(byDay).map(([d, n]) => [+d, n]).sort((a, b) => b[1] - a[1]);
const top = days.slice(0, 40).reduce((s, x) => s + x[1], 0);
console.log(JSON.stringify({ tag, out, 잘곳만모자람: bedShort, 먹을것만모자람: foodShort, 둘다: both, 둘다아님: neither, 마을날: vd, 잘곳모자란마을날비율: +(bedShortDays / vd).toFixed(3), 먹을것모자란마을날비율: +(famVillDays / vd).toFixed(3), 상위10퍼날몫: +(top / out).toFixed(3), 떠난날수: days.length }));
