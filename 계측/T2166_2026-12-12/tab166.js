// (러너 밖 · T2166 · 읽기만) 날 100 뜬 세계 db 의 마을 값(_priceCache) · 곳간 날치 · 농부 하루 → 표 ㉮
// 쓰는 법: node 계측/T2166_2026-12-12/tab166.js <db> [농촌1,어촌2,임업1]
'use strict';
const path = require('path'); const { DatabaseSync } = require('node:sqlite');
const K = require(path.join(__dirname, '../../server/kcal.js'));
const db = new DatabaseSync(process.argv[2], { readOnly: true });
const NAMES = (process.argv[3] || '농촌1,어촌2,임업1').split(',');
const FE = { food: 1, fish: 1, meat: 1, cooked_food: 1.12, wheat: 0.72, rice: 0.72, barley: 0.72, millet: 0.881633 };
const KEYS = ['food', 'meat', 'meat_game', 'smoked_meat', 'cooked_food', 'wood', 'stone', 'fish'];
const uGame = +K.econUnitsOf('meat_game', 1) || 0;   // 사냥 고기 1 kg 의 먹을 것 단위(열량)
const rows = [];
for (const r of db.prepare('select id,name,population,econ_state from villages').all()) {
  let e; try { e = JSON.parse(r.econ_state); } catch (x) { continue; }
  const pc0 = e._priceCache || {}; const pc = pc0.prices && typeof pc0.prices === 'object' ? pc0.prices : pc0;
  const sto = e.storage || {}, prod = e.dailyProductionBuf || {}, cnt = e.counts || {};
  const N = r.population || (e.npcs ? e.npcs.length : 0);
  const fdays = N ? Object.entries(FE).reduce((s, [k, w]) => s + (sto[k] || 0) * w, 0) / N : null;
  const nf = cnt.farmer || 0; const farmDay = nf ? Object.entries(FE).reduce((s, [k, w]) => s + (prod[k] || 0) * w, 0) / nf : null;
  const pf = pc.food || 0;
  const rel = {}; for (const k of KEYS) rel[k] = pf > 0 && pc[k] != null ? pc[k] / pf : null;
  rows.push({ name: r.name, N, fdays, nf, farmDay, pf, rel, gameKcal: (pf > 0 && pc.meat_game != null && uGame > 0) ? pc.meat_game / (pf * uGame) : null });
}
const med = (a) => { const s = a.filter((x) => x != null && isFinite(x)).sort((x, y) => x - y); return s.length ? s[Math.floor(s.length / 2)] : null; };
const f = (x, d = 2) => x == null ? '-' : (Math.abs(x) >= 100 ? Math.round(x).toLocaleString('en') : x.toFixed(d));
console.log(`| 마을 | 사람 | 곳간 날치 | 농부 · 농부 하루 | food 값 | meat | 사냥 고기 | 사냥 고기(열량 환산) | 훈제 | 구운 것(cooked_food) | 통나무 | 돌 | 물고기 |`);
console.log('|---|---|---|---|---|---|---|---|---|---|---|---|---|');
const line = (n, r) => console.log(`| ${n} | ${f(r.N, 0)} | ${f(r.fdays, 1)} | ${r.nf} · ${f(r.farmDay)} | ${f(r.pf, 3)} | ${f(r.rel.meat)} | ${f(r.rel.meat_game)} | ${f(r.gameKcal)} | ${f(r.rel.smoked_meat)} | ${f(r.rel.cooked_food)} | ${f(r.rel.wood)} | ${f(r.rel.stone)} | ${f(r.rel.fish)} |`);
for (const n of NAMES) { const r = rows.find((x) => x.name === n); if (r) line(n, r); }
for (const [lab, fn] of [['51마을 가운데', med], ['가장 낮음', (a) => Math.min(...a.filter((x) => x != null && isFinite(x)))], ['가장 높음', (a) => Math.max(...a.filter((x) => x != null && isFinite(x)))]]) {
  const agg = { N: fn(rows.map((r) => r.N)), fdays: fn(rows.map((r) => r.fdays)), nf: '', farmDay: fn(rows.map((r) => r.farmDay)), pf: fn(rows.map((r) => r.pf)), rel: {}, gameKcal: fn(rows.map((r) => r.gameKcal)) };
  for (const k of KEYS) agg.rel[k] = fn(rows.map((r) => r.rel[k]));
  line(lab, agg);
}
console.log(`\n(값은 그 마을 food 값으로 나눈 것 · 사냥 고기 열량 환산 = 사냥 고기 1 kg 값 ÷ (food 값 × ${uGame.toFixed(3)} 단위) · 곳간 날치 = 곳간 먹을 것 환산 ÷ 사람 · 농부 하루 = 그날 먹을 것 소출 ÷ 농부 수)`);
console.log('@@' + JSON.stringify({ three: NAMES.map((n) => rows.find((x) => x.name === n)), medGameKcal: med(rows.map((r) => r.gameKcal)), medGame: med(rows.map((r) => r.rel.meat_game)), medFdays: med(rows.map((r) => r.fdays)), medFarmDay: med(rows.map((r) => r.farmDay)) }));
