'use strict';
// (@regress 없음 — 러너 밖 · T1547 탐침 · 제품 무변) === scripts/lib-t1547-arms.js ================================================
//   T1539 탐침(`lib-t1539-yield.js` — 한 칸 시간 `T1539_TIME` · 칸당 거둠 `T1539_YIELD` 팔 포함)을 그대로 불러 곁에 둔다 + 둘을 더한다.
//   ① 읽기만: 농부 몸-날마다 "왜 일을 안 했나" 갈래(`T1547_OBS=<폴더>` 일 때만) — 일함 · 개간 · 건축 · 출근 · 곳간 · 밭 안 부름 · 걷기만 · 집(휴식/취침)
//   ② 팔 `T1547_DAYS=1`(일한 날 팔 · 탐침 안에서만): 농부의 "반일(여가 낮 추첨 `_half`)"을 끈다 — 제품 줄은 안 건드린다.
//      ⚠이 팔은 "농부가 일할 수 있는 날"만 열 뿐 밭이 일을 부르게 하지는 않는다(밭이 안 부른 날은 그대로 쉰다 — 그것이 표의 답).
//   쓰는 법: NODE_OPTIONS="--require scripts/lib-t1547-arms.js" T1539_OBS=<폴더> T1539_ARM=<팔> T1547_OBS=<폴더> [T1539_TIME= T1539_YIELD= T1547_DAYS=1]
const path = require('path'), fs = require('fs');
require('./lib-t1539-yield.js');
const A1 = process.argv[1] || '';
if (!(process.env.T1539_OBS && process.env.T577_SEED && /server[\/\\]zone\.js$/.test(A1))) return;
const DIR = process.env.T1547_OBS || process.env.T1539_OBS;
const ROOT = path.resolve(path.dirname(A1), '..');
const ARM = process.env.T1539_ARM || 'x', SEED = process.env.T577_SEED;
const DAYS = process.env.T1547_DAYS === '1';
const OUT = path.join(DIR, `t1547-${ARM}-${SEED}.json`);
const Module = require('module');
const SNIP_V = `
;(function(){ var H = global.__T1547; if (!H) return; try {
  var b1 = _lifeAct; _lifeAct = function(npc, s){ try { if (npc && npc.simJob === 'farmer') H.lab(npc, s); } catch (e) { H.err(e); } return b1.apply(this, arguments); };
  var b2 = _lifeNextFarmCell; _lifeNextFarmCell = function(vil, npc, day){ var r = b2.apply(this, arguments); try { H.cell(npc, r); } catch (e) { H.err(e); } return r; };
  if (typeof _t1560Clear === 'function') { var c1 = _t1560Clear; _t1560Clear = function(){ var r = c1.apply(this, arguments); try { H.t1560(r); } catch (e) { H.err(e); } return r; }; }   // [T1560] 개간 ↔ 밭일 고른 횟수(달별)
  H.foodGate = function(e){ return _lifeEcon().t1260FoodOf(e) > e.npcs.length * 120; };
  var n1 = _lifeNeedClear; _lifeNeedClear = function(vil){ var r = n1.apply(this, arguments); try { H.need(vil, r); } catch (e) { H.err(e); } return r; };   // [T1560] 개간 수요 문 — 거짓의 까닭(곳간 식량 문 · 목표 채움)
  if (typeof _lifeLiveFarmTile === 'function') { var l1 = _lifeLiveFarmTile; _lifeLiveFarmTile = function(){ try { H.cleared(); } catch (e) { H.err(e); } return l1.apply(this, arguments); }; }   // [T1560] 개간 완료 칸
  var b3 = _lifeDoTask; _lifeDoTask = function(vil, npc, k, day){ var r = b3.apply(this, arguments); try { if (npc && r) H.did(npc); } catch (e) { H.err(e); } return r; };
} catch (e) { H.err(e); } })();
`;
const SNIP_Z = `
;(function(){ var H = global.__T1547; if (!H) return; try {
  var y1 = npcStep; npcStep = function(npc, dt, now){ var r = y1.apply(this, arguments); if (H.days && npc && npc.simVillageId && npc.simJob === 'farmer' && npc._half) npc._half = false; return r; };
  H.pl = function(){ return players; };
} catch (e) { H.err(e); } })();
`;
const _compile = Module.prototype._compile;
Module.prototype._compile = function (content, filename) {
  if (typeof filename === 'string') {
    if (filename === path.join(ROOT, 'server', 'villages.js')) arguments[0] = content + '\n' + SNIP_V;
    else if (filename === path.resolve(A1)) arguments[0] = content + '\n' + SNIP_Z;
  }
  return _compile.apply(this, arguments);
};
const V1 = require(path.join(ROOT, 'sim', 'economy-sim'));
const Crops = require(path.join(ROOT, 'server', 'crops'));
const rec = { seed: +SEED, arm: ARM, days: DAYS, err: null, lastDay: 0, mon: {}, tot: {} };
const H = global.__T1547 = { days: DAYS, err: (e) => { rec.err = rec.err || String(e && e.stack || e).slice(0, 300); } };
let cur = -1;
const fb = new Map();
const F = (npc) => { let b = fb.get(npc.pid); if (!b || b.day !== cur) { b = { day: cur, lab: {}, nul: 0, cal: 0, work: 0 }; fb.set(npc.pid, b); } return b; };
const MO = () => { let m = 0; try { m = Crops.monthOf(cur) || 0; } catch (e) {} return m; };
const T60 = rec.t1560 = { pick: {}, need: {}, cleared: {} }, seenN = new Map();
H.t1560 = (r) => { const m = MO(), o = T60.pick[m] || (T60.pick[m] = { clear: 0, field: 0 }); if (r) o.clear++; else o.field++; };
H.cleared = () => { const m = MO(); T60.cleared[m] = (T60.cleared[m] || 0) + 1; };
H.need = (vil, r) => {   // 마을-날 하나에 첫 물음만 · 농부 수로 무게(= 농부-날) · 까닭: yes / food(곳간 식량 문) / target(목표 채움)
  const k = vil.dbId; if (seenN.get(k) === cur) return; seenN.set(k, cur);
  const m = MO(), o = T60.need[m] || (T60.need[m] = { yes: 0, food: 0, target: 0 }), F = (vil.econ && vil.econ.counts && vil.econ.counts.farmer) || 0;
  let why = 'yes'; if (!r) { let fd = false; try { const E = vil.econ; fd = !!(E && E.npcs && global.__T1547.foodGate && global.__T1547.foodGate(E)); } catch (e) {} why = fd ? 'food' : 'target'; }
  o[why] += F;
};
H.lab = (npc, s) => { const b = F(npc); b.lab[s] = 1; };
H.cell = (npc, r) => { if (!npc || npc.simJob !== 'farmer') return; const b = F(npc); if (r) b.cal++; else b.nul++; };
H.did = (npc) => { if (npc.simJob === 'farmer') F(npc).work++; };
const CL = ['일함', '개간', '건축', '출근만', '곳간', '밭 안 부름', '걷기만', '집(휴식·취침)', '그 밖'];
function classify(b) {
  if (!b) return '집(휴식·취침)';
  if (b.work > 0) return '일함';
  if (b.lab['개간']) return '개간';
  if (b.lab['건축']) return '건축';
  if (b.lab['출근']) return '출근만';
  if (b.lab['운반'] || b.lab['저장']) return '곳간';
  if (b.nul > 0) return '밭 안 부름';
  if (b.lab['경작']) return '걷기만';
  if (b.lab['휴식'] || b.lab['취침'] || b.lab['요양'] || Object.keys(b.lab).length === 0) return '집(휴식·취침)';
  return '그 밖';
}
function flush() {
  const pl = H.pl && H.pl(); if (!pl || cur < 1) { fb.clear(); return; }
  let m = 0; try { m = Crops.monthOf(cur) || 0; } catch (e) {}
  const R = rec.mon[m] || (rec.mon[m] = { bd: 0, cls: {}, nul: 0, cal: 0 });
  for (const p of pl.values()) {
    if (!p || !p.simVillageId || !(p.hp > 0) || p.simJob !== 'farmer') continue;
    const b = fb.get(p.pid); const c = classify(b && b.day === cur ? b : null);
    R.bd++; R.cls[c] = (R.cls[c] || 0) + 1; if (b && b.day === cur) { R.nul += b.nul; R.cal += b.cal; }
  }
  fb.clear();
}
function save() { try { fs.writeFileSync(OUT, JSON.stringify(rec)); } catch (e) {} }
const _t = V1.tickVillage;
V1.tickVillage = function (v, day) {
  if (day !== cur) { if (cur > 0) { flush(); if (cur % 100 === 0) save(); } cur = day; rec.lastDay = day; }
  return _t.apply(this, arguments);
};
process.on('exit', () => { try { flush(); } catch (e) { H.err(e); } save(); });
