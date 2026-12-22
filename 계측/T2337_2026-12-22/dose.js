// [T2337] 배탈 규칙 표(제품 sick.js · weights.js · carry.js 를 읽기만) — 「신선」 단계(f ≥ 0.6) 베리도 1−f 몫의 독이 든다 · 짐 → 걸음 배율
const path = require('path'); const S = path.join(__dirname, '..', '..', 'server'); const K = require(S + '/sick'), W = require(S + '/weights'), C = require(S + '/carry');
const kg = W.kgOfOrDefault('berry'), P = K.PARAM || K.derive(); console.log('베리 kg', kg, 'θ', P.theta);
const run = (D) => { const s = { P: D, B: 0 }; let hp = 0, on = null, pk = 0; for (let t = 0; t < 96; t += 0.25) { K.step(s, 0.25, P); const r = K.rateHpPerHour(s, P); hp += r * 0.25; pk = Math.max(pk, r); if (r > 0 && on === null) on = t; } return [on === null ? '안 앓음' : on + 'h', pk.toFixed(2), hp.toFixed(1)]; };
for (const f of [0.95, 0.9, 0.8, 0.7, 0.6, 0.3, 0]) console.log('f', f, [1, 2, 4, 8, 16].map((n) => n + '개: ' + run(kg * n * (1 - f)).join('/')).join(' | '), '(시작/1게임시간 최대 체력/모두)');
const cap = C.CFG ? C.CFG.CAP_KG : 25; for (const k of [25, 30, 37.5, 50, 75, 200, 788]) { const e = C.effects({ inventory: { stone: k / W.kgOfOrDefault('stone') }, kgLedger: {}, lots: {} }); console.log('짐', e.kg, '걸음 ×', e.moveMult, '피로 ×', e.fatigueMult); }
