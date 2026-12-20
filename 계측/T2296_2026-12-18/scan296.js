#!/usr/bin/env node
// (@regress 없음 — 러너 밖 · T2296 · 제품 무변) 날 100 세계(db 사본)를 존 하나로 띄워 51 마을을 그 자리에서 잰다(소켓 없이 · 같은 서버 함수 · 걷기 0).
//   ① 한 시간 벌이 꾸러미(낚시 · 열매 · 약초 · 구운 것)를 곡식으로 바꾸는 견적(마을마다 한 번 · 상태 안 바꿈)
//   ② 되팔기 고리 훑기: 곡식 10 으로 마을에서 날것을 사서(대표 품목) 굽기 · 말리기 · 훈제 한 뒤 다 되팔면 곡식 몇 · 곡식 10 을 바로 익혀 팔면 몇
//   팔(T2296_ARM): now = main 그대로 · all = 열량 있는 먹을 것 전부 판정 125 규칙(메모리 안에서 규칙 품목 표에 더함 · 낚은 종 · 구운 종도 칸에 접음)
//                  own = 플레이어가 잡고 딴 날것만(낚은 종 · 열매 · 약초 · 버섯) + 사냥 고기(지금 그대로)
//   ★all · own 팔은 측정용 메모리 안 덧(제품 파일 무변) — 규칙 품목 표(`trade.t2276GameItems()` Set)에 품목을 더하고 넣기 표에 줄을 더할 뿐, 셈은 main 의 T2276 식 그대로.
//   쓰는 법: T2296_ARM=<now|all|own> [T2075_FISH_SELL=1] node 계측/T2296_2026-12-18/scan296.js <db 사본> <출력 json>
'use strict';
const path = require('path'), fs = require('fs');
const ROOT = path.join(__dirname, '..', '..');
const [DBP, OUTP] = process.argv.slice(2);
const ARM = process.env.T2296_ARM || 'now';
require(path.join(ROOT, 'scripts/lib-port')).noCentral();
process.env.ZONE_ID = 'hanbando'; process.env.PORT = process.env.PORT || '36721'; process.env.DB_PATH = DBP; process.env.T1517_WAR_SNAP = '0';
const _l = console.log; console.log = () => {}; console.warn = () => {}; console.error = () => {};
const Zone = require(path.join(ROOT, 'server', 'zone.js'));
const H = Zone.__testBind(); const V = H.SimVillages;
const Trade = require(path.join(ROOT, 'server', 'trade.js'));
const K = require(path.join(ROOT, 'server', 'kcal.js'));
const FG = require(path.join(ROOT, 'server', 'fish-grill.js'));
const MAP = V.playerVillageDepositMap();
const SPECIES = require(path.join(ROOT, 'server', 'fish-goods.js')).species();
// 팔 덧(측정용 · 메모리 안)
const RAW_OWN = ['berry', 'herb', 'mushroom', ...SPECIES.filter((s) => MAP[s] === 'fish' || !MAP[s])];
if (ARM === 'all') { for (const g of Object.keys(FG.items())) if (!MAP[g]) MAP[g] = 'cooked_food'; }
const out = { arm: ARM, fishSell: process.env.T2075_FISH_SELL === '1', vils: [], units: {}, ruleSet: [] };
const HAUL = {   // 한 시간 꾸러미(출처는 한 장 §1) — [가방 품목, 수]
  fish66: [['crucian', 66]], fish199: [['crucian', 199]], fish360: [['crucian', 360]],
  berry72: [['berry', 72]], herb12: [['herb', 12]],
  jam24: [['berry_jam', 24]], grill66: [['grilled_crucian', 66]], grill199: [['grilled_crucian', 199]],
  meat6: [['meat_game', 6]], meatCooked6: [['meat_game_cooked', 6]], meatSmoked6: [['smoked_meat_game', 6]],
};
// 되팔기 고리: [이름, 살 칸(마을 대표 품목) | null(곡식 그대로), 바꿈 {들: 낼} 비, 낼 품목]
const LOOPS = [
  ['곡식→익힌 곡식', null, 1, 'food_cooked'],
  ['물고기→구운 생선', 'fish', 1, 'fish_cooked'], ['물고기→건어물', 'fish', 1, 'dried_fish'],
  ['가축 고기→구운 고기', 'meat', 1, 'meat_cooked'], ['가축 고기→훈제육', 'meat', 1, 'smoked_meat'],
  ['사냥 고기→구운 사냥 고기', 'meat_game', 1, 'meat_game_cooked'], ['사냥 고기→훈제 사냥 고기', 'meat_game', 1, 'smoked_meat_game'],
  ['열매→잼(셋→하나)', 'fruit', 1 / 3, 'berry_jam'], ['열매→말린 열매', 'fruit', 1, 'dried_fruit'],
];
(async () => {
  let list = [];
  for (let i = 0; i < 900; i++) { list = V.clientVillages ? V.clientVillages() : []; if (list && list.length >= 51 && V.eventLedger) break; await new Promise((r) => setTimeout(r, 1000)); }
  const led = V.eventLedger, D = led.deliverable; const foodIt = D.toEcon.get('food');
  if (ARM === 'all' || ARM === 'own') {
    const GI = Trade.t2276GameItems();
    const add = ARM === 'own' ? RAW_OWN : Object.keys(MAP).filter((it) => { const c = MAP[it]; return c !== 'food' && it !== 'food' && (K.kcalOf(it) > 0 || /cooked|jam|grilled_|dried_|smoked|pickled/.test(it)); });
    for (const it of add) if (MAP[it]) GI.add(it);
    out.ruleSet = [...GI].sort();
  } else out.ruleSet = [...Trade.t2276GameItems()].sort();
  const P = { inventory: {} }; const uo0 = H._unitsOfFor(P);
  const uo = (it, n) => uo0(it, n);
  for (const it of ['crucian', 'berry', 'herb', 'berry_jam', 'grilled_crucian', 'meat_game', 'meat_game_cooked', 'smoked_meat_game', 'food', 'food_cooked', 'fish', 'fish_cooked', 'dried_fish', 'meat_raw', 'meat_cooked', 'smoked_meat', 'dried_fruit'])
    out.units[it] = { cell: MAP[it] || null, unit1: uo(it, 1), kcal1: K.kcalOf(it), kg1: H.Weights.kgOfOrDefault(it) };
  out.foodIt = foodIt; out.n = list.length; out.toEcon = {}; for (const c of ['fish', 'meat', 'meat_game', 'fruit', 'cooked_food', 'dried_fish', 'smoked_meat', 'dried_fruit', 'herb']) out.toEcon[c] = D.toEcon.get(c);
  const quote = (vid, PX, PY, give, take, n, inv) => { try { const q = V.villageTradeQuote(vid, PX, PY, give, take, n, uo, { inventory: inv }); return q.err ? { err: q.err } : { take: q.take, cap: q.cap, capped: q.capped, why: q.why || null, giveUsed: q.giveUsed }; } catch (e) { return { err: 'ex ' + String(e.message).slice(0, 120) }; } };
  for (const CV of list) {
    const PX = CV.cx * 32 + 16, PY = CV.cy * 32 + 16, vid = CV.id; const R = { vil: CV.name, vid, haul: {}, loop: {} };
    try {
      const vil = V.villageByDbId(vid); R.food = +(+vil.econ.storage.food || 0).toFixed(1);
      R.stock = {}; for (const c of ['fish', 'fruit', 'herb', 'cooked_food', 'meat', 'meat_game', 'dried_fish', 'smoked_meat', 'dried_fruit']) R.stock[c] = +(+vil.econ.storage[c] || 0).toFixed(2);
      for (const [h, items] of Object.entries(HAUL)) {
        const [it, n] = items[0]; const cell = MAP[it];
        const u = uo(it, n);
        if (!cell) { R.haul[h] = { err: '넣기 표 밖(못 팖)', units: u }; continue; }
        R.haul[h] = Object.assign({ units: u }, quote(vid, PX, PY, cell, 'food', n, { [it]: n }));
      }
      for (const [nm, cin, k, outIt] of LOOPS) {
        const L = {}; let m;
        if (!cin) m = 10; else { const qb = quote(vid, PX, PY, 'food', cin, 10, { [foodIt]: 10 }); L.buy = qb; m = qb.err ? 0 : (qb.take || 0); L.rep = D.toEcon.get(cin); }
        const nOut = Math.floor(m * k); L.made = nOut;
        const cout = MAP[outIt];
        if (!(nOut > 0)) { L.back = 0; L.why = '살 것 0'; }
        else if (!cout) { L.back = null; L.why = '낼 품목이 넣기 표 밖'; }
        else { const qs = quote(vid, PX, PY, cout, 'food', nOut, { [outIt]: nOut }); L.sell = qs; L.back = qs.err ? null : qs.take; }
        R.loop[nm] = L;
      }
    } catch (e) { R.err = String(e && e.stack || e).slice(0, 300); }
    out.vils.push(R);
  }
  fs.writeFileSync(OUTP, JSON.stringify(out, null, 1));
  console.log = _l; console.log('DONE ' + out.vils.length); process.exit(0);
})().catch((e) => { console.log = _l; console.log('ERR ' + (e && e.stack || e)); process.exit(1); });
