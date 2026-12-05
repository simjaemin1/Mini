'use strict';
// (@regress 없음 — 러너 밖 · T1636 탐침 · 읽기만) 존 NPC 개인 밭 — 해 문이 없을 때 한 칸 한 봄 해에 두 번 거둘 수 있는 작물 · 철(달력 정본만 읽는다)
//   규칙(zone.js 6504~6560 · 6640~): 빈 밭이면 canSowOn 인 첫 작물을 심고(씨 있으면) · isReady 면 거둔다 · 다년생은 그루터기로 남아 다시 거둔다.
//   씨는 늘 있다고 본다(위쪽 한도) · 심기 = 거둔 다음 날 · 한 날에 한 일. 출력: 시작 날마다 한 봄 해 안의 거둠 수.
process.env.T1243_FARM_ON = process.env.T1243_FARM_ON || '1';
const Crops = require('../server/crops'), EV = require('../server/events');
const ids = Crops.list().map((c) => c.id);
const res = {}; let maxN = 0, ex = null;
for (const id of ids) res[id] = { sow: Crops.sowSeasons(id).join('·'), grow: Crops.growDaysOf(id), perennial: !!Crops.isPerennial(id), maxPerYear: 0 };
function simulate(day0, days) {
  const hv = [];   // [날, 작물]
  let crop = null, pd = 0;
  for (let d = day0; d < day0 + days; d++) {
    if (crop) { if (Crops.isReady(crop, pd, d)) { hv.push([d, crop]); if (Crops.isPerennial(crop)) { pd = d; } else crop = null; continue; } }
    else { const c = ids.find((x) => Crops.canSowOn(x, d)); if (c) { crop = c; pd = d; } }
  }
  return hv;
}
// 봄 해(3월 ~ 2월)별 거둠 수 — 같은 기점에서 3년 · 칸 하나가 처음부터 계속 돈다고 본다
const per = {};
for (let off = 0; off < 365; off += 5) {
  const hv = simulate(off, 365 * 3);
  const byY = {}; for (const [d, c] of hv) { const y = EV.springYearOf(d); (byY[y] = byY[y] || []).push([d, c]); }
  const yr0 = {}, yr1 = {}; for (let d = off; d < off + 365 * 3; d++) { const y = EV.springYearOf(d); if (yr0[y] == null) yr0[y] = d; yr1[y] = d; }
  for (const y in byY) { if (!(yr0[y] > off && yr1[y] < off + 365 * 3 - 1)) continue; const n = byY[y].length; if (n > maxN) { maxN = n; ex = { off, y, hv: byY[y] }; } per[n] = (per[n] || 0) + 1; }
}
console.log(JSON.stringify({ crops: ids.length, nByYear: per, maxN, example: ex }));
