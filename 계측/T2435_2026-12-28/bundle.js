#!/usr/bin/env node
// [T2435] 셈 — 움집 재료를 단계마다 나가서 ↔ 묶어서 모을 때 걷는 걸음 · 분(온 마을 · site-hook.js 가 뜬 걸음 표)
//   node bundle.js [-v] 이름=site.json …   걸음 2칸/초 × 서버 `carry` 무게 곡선 · 나무 한 그루 6단 · 바위 한 번 6개 · 갈대는 그 자리에서 · 캐는 초는 묶어도 같아 뺌
//   손 = 칸이 말하는 차례 그대로: 묶음 안의 것을 차례로(곡괭이 → 도끼 → 기둥 → 서까래 → 풀 → 이엉), 모자란 원재료는 선 자리에서 가장 가까운 것부터, 재료가 되면 그 자리에서 만든다(기둥 · 서까래로 만들면 가벼워진다).
'use strict';
const path = require('path'), fs = require('fs'), ROOT = path.join(__dirname, '..', '..'), Carry = require(path.join(ROOT, 'server/carry.js')), Wt = require(path.join(ROOT, 'server/weights.js')), H = require(path.join(ROOT, 'server/hut-stages.js'));
const ST = H.stagesOf(true), RC = H.HUT_RECIPES, SPS = 2, TREE = 6, ROCK = 6, kgOf = (k) => Wt.kgOfOrDefault(k);
const mul = (r) => { const C = Carry.MOVE_CURVE; if (r <= C[0][0]) return C[0][1]; for (let i = 1; i < C.length; i++) if (r <= C[i][0]) return C[i - 1][1] + (C[i][1] - C[i - 1][1]) * (r - C[i - 1][0]) / (C[i][0] - C[i - 1][0]); return C[C.length - 1][1]; };
const TOOL = { pickaxe: { wood: 3, stone: 5 }, axe: { wood: 5, stone: 2 } }, NEED = [{ pickaxe: 1 }, Object.assign({ axe: 1 }, ST[1].need), ST[2].need, ST[3].need], RES = { wood: 'tree', stone: 'rock', fiber: 'reed' };
const from = (k) => (TOOL[k] ? { c: TOOL[k], n: 1 } : RC[k] ? { c: RC[k].from, n: Object.values(RC[k].to)[0] } : null);
// 묶음(단계 번호 배열의 배열) 하나를 돈다 → { steps, sec, min(가장 느린 배수), kg(가장 무거움), home: 돌아올 때 배수 } | null(닿는 것 없음)
function tour(v, plan, o) {
  const cap = o.cap, bag = {}, used = new Set(), kg = () => o.kg + Object.keys(bag).reduce((a, k) => a + bag[k] * kgOf(k), 0); let at = 0, steps = 0, sec = 0, low = 1, top = 0, homeLow = 1, outs = 0;
  const go = (j) => { const d = v.D[at][j] != null ? v.D[at][j] : Math.hypot(v.N[at].at[0] - v.N[j].at[0], v.N[at].at[1] - v.N[j].at[1]) * 1.2, m = mul(kg() / cap); steps += d; sec += d / (SPS * m); if (d > 0) { low = Math.min(low, m); top = Math.max(top, kg()); if (j === 0) homeLow = Math.min(homeLow, m); } at = j; };
  for (const B of plan) { const L = []; for (const i of B) for (const k of Object.keys(NEED[i])) L.push([k, NEED[i][k]]); const want = {}; let went = false;
    for (const [k, n] of L) { want[k] = (want[k] || 0) + n; let guard = 0;
      while ((bag[k] || 0) < want[k] && guard++ < 40) { const f = from(k), raw = f ? f.c : { [k]: want[k] }, times = f ? Math.ceil((want[k] - (bag[k] || 0)) / f.n) : 1, miss = Object.keys(raw).filter((q) => (bag[q] || 0) < raw[q] * (f ? times : 1) && (!f || (bag[q] || 0) < raw[q]));
        if (f && !miss.length) { for (const q of Object.keys(raw)) bag[q] -= raw[q]; bag[k] = (bag[k] || 0) + f.n; continue; }
        const C = []; for (const q of miss) v.N.forEach((x, j) => { if (x.k === RES[q] && !(q === 'wood' && used.has(j))) { const d = v.D[at][j]; if (d != null) C.push([d, j, q]); } }); if (!C.length) return null;
        C.sort((a, b) => a[0] - b[0]); const [, j, q] = C[0]; go(j); went = went || v.D[0][j] > 6; if (q === 'wood') { used.add(j); bag.wood = (bag.wood || 0) + TREE; } else if (q === 'stone') bag.stone = (bag.stone || 0) + ROCK; else { const w = f ? raw.fiber * times : want[k]; bag.fiber = Math.max(bag.fiber || 0, w); } } }
    go(0); outs += went ? 1 : 0; for (const i of B) for (const k of Object.keys(NEED[i])) { if (!TOOL[k]) bag[k] -= NEED[i][k]; } }
  return { steps, sec, low, top, homeLow, outs };
}
const PLANS = [['단계마다', [[0], [1], [2], [3]]], ['①② / ③④', [[0, 1], [2, 3]]], ['① / ②③ / ④', [[0], [1, 2], [3]]], ['①②③ / ④', [[0, 1, 2], [3]]], ['넷 다', [[0, 1, 2, 3]]]];
module.exports = { tour, PLANS, mul };
if (require.main === module) {
  const q = (L, p) => { const s = L.slice().sort((a, b) => a - b); return s.length ? s[Math.min(s.length - 1, Math.floor(p * s.length))] : NaN; }, row = (a) => console.log('| ' + a.join(' | ') + ' |'), vb = process.argv.includes('-v');
  row(['철', '한도 kg', '다른 짐 kg', '묶음', '셈 된 마을', '나간 번(평균)', '걸음 가운데', '분 가운데 / 90 %', '줄어든 분 가운데 / 최대', '빨라진 마을', '걷는 중 0.6배 밑 마을', '터로 돌아올 때 0.6배 밑']); row(Array(12).fill('---'));
  for (const a of process.argv.slice(2).filter((x) => x.includes('='))) { const [nm, f] = a.split('='), R = JSON.parse(fs.readFileSync(f));
    for (const cap of [25, 45]) for (const kg of [5, 15, 30]) { if (cap === 45 && kg !== 15) continue; const base = new Map(R.map((v) => [v.name, tour(v, PLANS[0][1], { cap, kg })]));
      for (const [pn, plan] of PLANS) { const X = R.map((v) => [v, tour(v, plan, { cap, kg }), base.get(v.name)]).filter((x) => x[1] && x[2]), g = X.map((x) => (x[2].sec - x[1].sec) / 60);
        row([nm, cap, kg, pn, X.length, (X.reduce((s, x) => s + x[1].outs, 0) / X.length).toFixed(1), Math.round(q(X.map((x) => x[1].steps), .5)), `${q(X.map((x) => x[1].sec / 60), .5).toFixed(1)} / ${q(X.map((x) => x[1].sec / 60), .9).toFixed(1)}`, `${q(g, .5).toFixed(1)} / ${q(g, 1).toFixed(1)}`, g.filter((x) => x > 0.05).length, X.filter((x) => x[1].low < 0.6).length, X.filter((x) => x[1].homeLow < 0.6).length]);
        if (vb && cap === 25 && kg === 15) for (const [v, t] of X.filter((x) => /^(어촌1|광산4|임업1)$/.test(x[0].name))) console.log(`   ${v.name} ${pn}: ${t.outs}번 ${Math.round(t.steps)}걸음 ${(t.sec / 60).toFixed(1)}분 배수 ${t.low.toFixed(2)} / 돌아올 때 ${t.homeLow.toFixed(2)} 최대 ${t.top.toFixed(0)}kg`); } } }
}
