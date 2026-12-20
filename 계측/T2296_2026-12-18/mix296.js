#!/usr/bin/env node
// (@regress 없음 — 러너 밖 · T2296 · 제품 무변) 섞어 넘기기 견적 — 같은 칸에 사냥 고기와 다른 것을 섞어 낼 때(마을 셋 · 같은 서버 함수)
//   쓰는 법: node 계측/T2296_2026-12-18/mix296.js <db 사본> <출력 json>
'use strict';
const path = require('path'), fs = require('fs');
const ROOT = path.join(__dirname, '..', '..');
const [DBP, OUTP] = process.argv.slice(2);
require(path.join(ROOT, 'scripts/lib-port')).noCentral();
process.env.ZONE_ID = 'hanbando'; process.env.PORT = process.env.PORT || '36741'; process.env.DB_PATH = DBP; process.env.T1517_WAR_SNAP = '0';
const _l = console.log; console.log = () => {}; console.warn = () => {}; console.error = () => {};
const Zone = require(path.join(ROOT, 'server', 'zone.js'));
const H = Zone.__testBind(); const V = H.SimVillages;
const CASES = [
  ['구운 사냥 고기 6', 'cooked_food', { meat_game_cooked: 6 }, 6],
  ['구운 생선(잡어) 6', 'cooked_food', { fish_cooked: 6 }, 6],
  ['구운 사냥 고기 6 + 구운 생선 6 (12 냄)', 'cooked_food', { meat_game_cooked: 6, fish_cooked: 6 }, 12],
  ['훈제 사냥 고기 6', 'smoked_meat', { smoked_meat_game: 6 }, 6],
  ['훈제육(가축) 6', 'smoked_meat', { smoked_meat: 6 }, 6],
  ['훈제 사냥 고기 6 + 훈제육 6 (12 냄)', 'smoked_meat', { smoked_meat_game: 6, smoked_meat: 6 }, 12],
];
(async () => {
  let list = [];
  for (let i = 0; i < 900; i++) { list = V.clientVillages ? V.clientVillages() : []; if (list && list.length >= 51 && V.eventLedger) break; await new Promise((r) => setTimeout(r, 1000)); }
  const uo = H._unitsOfFor({ inventory: {} }); const out = [];
  for (const nm of ['농촌1', '어촌2', '임업1']) { const CV = list.find((c) => c.name === nm); const PX = CV.cx * 32 + 16, PY = CV.cy * 32 + 16;
    for (const [lab, cell, inv, n] of CASES) { const q = V.villageTradeQuote(CV.id, PX, PY, cell, 'food', n, uo, { inventory: Object.assign({}, inv) }); out.push({ vil: nm, lab, take: q.err ? null : q.take, err: q.err || q.why || null, units: Object.entries(inv).reduce((a, [k, c]) => a + uo(k, c), 0) }); } }
  fs.writeFileSync(OUTP, JSON.stringify(out, null, 1)); console.log = _l; console.log('DONE'); process.exit(0);
})().catch((e) => { console.log = _l; console.log('ERR ' + (e && e.stack || e)); process.exit(1); });
