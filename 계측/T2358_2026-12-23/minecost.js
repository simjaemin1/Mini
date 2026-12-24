'use strict';
// T2358 ㉢ 표(제품 무변) — 새 칸이 가리키는 광맥 칸에서 부탁받은 광석 하나(원석 3.5 kg)를 캐는 데 드는 기대 분 · 가려낸 품목이 납품 표에 있나
//   쓰는 법: node minecost.js   (새 세계 · 마을 가운데에서 물음)
const path = require('path'), fs = require('fs'), os = require('os');
const ROOT = path.join(__dirname, '..', '..'), TMP = path.join(os.tmpdir(), `t2358cost-${process.pid}.db`);
Object.assign(process.env, { ZONE_ID: 'hanbando', PORT: String(37000 + process.pid % 900), DB_PATH: TMP, ENABLE_VILLAGES: '1', ENABLE_WILDLIFE: '0', ENABLE_BANDITS: '0', ENABLE_ROADS: '0' });
(async () => {
  const _l = console.log; console.log = () => {}; console.warn = () => {}; console.error = () => {};
  const H = require(path.join(ROOT, 'server/zone.js')).__testBind(); console.log = _l;
  await new Promise((r) => setTimeout(r, 2500));
  const T = require(path.join(ROOT, 'server/terrain.js')), S = require(path.join(ROOT, 'server/specialty.js')), M = H.SimVillages.playerVillageDepositMap(), V = H.SimVillages.clientVillages(), C = (t) => t * 32 + 16;
  _l('납품 표:', ['ore_gold', 'ore_silver', 'gold', 'silver', 'copper', 'iron_ore'].map((k) => `${k} → ${M[k] || '없음'}`).join(' · '));
  _l('| 마을 · 광석 | 걸음 | 품위 p | 그 광물 몫 | 하나에 기대 분(1초 1타 · 첫 솜씨) |\n|---|---|---|---|---|');
  for (const [nm, m] of [['임업1', 'silver'], ['임업1', 'gold'], ['어촌1', 'gold'], ['어촌1', 'silver'], ['광산4', 'silver'], ['광산4', 'gold']]) {
    const v = V.find((q) => q.name === nm), x = C(v.cx), y = C(v.cy); H._t2182Wake(x, y);
    const s = H._t2262Open(x, y, true, 155, H._t2358VeinGoal('ore_' + m)); H._t2262Run(s, Infinity);
    if (!s.res) { _l(`| ${nm} · ${m} | 없음 | | | |`); continue; }
    const [gx, gy] = s.res.w, p = T.oreProbAt('hanbando', C(gx), C(gy)), mix = T.oreMixAt('hanbando', C(gx), C(gy)) || {}, kg = S.mineChunkKg(0);
    _l(`| ${nm} · ${m} | ${Math.round(s.res.d)} | ${p.toFixed(3)} | ${(mix[m] || 0).toFixed(2)} | ${Math.round(S.CHUNK_KG / (kg * p * mix[m]))} |`);
  }
  fs.rmSync(TMP, { force: true }); process.exit(0);
})();
