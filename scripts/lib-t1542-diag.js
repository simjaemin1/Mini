'use strict';
// (@regress 없음 — 러너 밖 · T1542 진단 탐침 · 제품 무변)
// === scripts/lib-t1542-diag.js — 사냥꾼 일터 · 어부 닿음 → 일함 깔때기를 **까닭마다**(T1542 할 일 1) ===================================
//
//   쓰는 법(서버 판 곁 · 읽기만):
//     T1542_DIAG=<폴더> T1542_ARM=<팔> NODE_OPTIONS="--require scripts/lib-t1542-diag.js" node scripts/server-baseline-check.js --make … --vclock
//     → <폴더>/diag-<팔>-<시드>.json
//   ⚠env `T1542_DIAG` 가 없거나 아이 존(`T577_SEED` · argv[1] = server/zone.js)이 아니면 아무것도 안 건다(끔 = 무변).
//   ⚠껍질은 모두 "부른 뒤 읽기만"이다(인자 · 돌려주는 값 그대로 · 세계 칸에 쓰지 않는다).
//
//   사냥꾼 몸-날(그날 살아 있는 사냥꾼 몸 하나) — 까닭 하나에 하나(앞 칸이 먼저):
//     noLife(생활 틱 0) · noSite(그날 일터가 한 번도 없었다 — 그때 존 몹 사냥터 목록 길이 0 이었나 `sites0`) · stale(일터가 어제 이전 날 것 그대로)
//     · home(일터 = 집 — T427 닿는 사냥터 없음) · far(일터가 섰는데 300 px 안에 못 닿음) · reach(닿음) → kill(그날 잡음 · 손 kg 또는 `_huntKil` 또는 `_t1195At`)
//     곁 칸: 일터 900 px 안 짐승 몸 수(T1331 켬) · 같은 마을 같은 일터 칸을 잡은 사냥꾼 수(겹침) · 존 몹 사냥터 목록 길이
//   어부 몸-날 — 닿음(일터 130 px 안) 뒤 일하지 못한(손 `_t312U` 이 안 는) 까닭:
//     stop(T1217 그날 멈춤) · noTry(던짐 문을 한 번도 안 부름) · none(던짐이 다 '종 없음') · full(짐 상한) · budget(마을 낚시 몫 `_t312Take` 0)
//     · draw(몫은 됐는데 어장 재고가 거절) · miss(물었는데 놓침만) · wait(기다림만 — 입질 앞에서 날이 끝남)
const path = require('path'), fs = require('fs');

// 순수 — 사냥꾼 몸-날 한 칸의 까닭(하네스가 부른다)
function hunterWhy(b) {
  if (!b.life) return b.own ? 'own' : 'noLife';   // 생활 틱 0 — 사냥판(T1393)이 하루 내내 쥔 몸이면 'own'(일하는 중)
  if (!b.ws) return 'noSite';
  if (b.stale && !b.reach) return 'stale';
  if (b.home && !b.reach) return 'home';
  if (!b.reach) return 'far';
  return 'reach';
}
function fisherWhy(b) {
  if (!b.reach) return null;
  if (b.harv) return 'work';
  if (b.stop) return 'stop';
  if (!b.tries) return 'noTry';
  if (b.full) return 'full';
  if (b.budget) return 'budget';
  if (b.draw) return 'draw';
  if (b.miss) return 'miss';
  if (b.none && !b.wait) return 'none';
  return 'wait';
}
module.exports = { hunterWhy, fisherWhy };

const A1 = process.argv[1] || '';
if (!(process.env.T1542_DIAG && process.env.T577_SEED && /server[\/\\]zone\.js$/.test(A1))) return;
const DIR = process.env.T1542_DIAG, ARM = process.env.T1542_ARM || 'x', SEED = process.env.T577_SEED;
const ROOT = path.resolve(path.dirname(A1), '..');
const OUT = path.join(DIR, `diag-${ARM}-${SEED}.json`);
const Module = require('module');
const SNIP_V = `
;(function(){ var H = global.__T1542; if (!H) return; try {
  var lt = module.exports.npcLifeTick;
  if (lt) module.exports.npcLifeTick = function(npc, now){ H.cur = npc; var r; try { r = lt.apply(this, arguments); } finally { H.cur = null; } try { H.life(npc); } catch (e) { H.err(e); } return r; };
  var f1 = _t340Try; _t340Try = function(vil, npc){ var r = f1.apply(this, arguments); try { H.fTry(npc, r); } catch (e) { H.err(e); } return r; };
  var f2 = _t312Take; _t312Take = function(vil, day, key, want){ var r = f2.apply(this, arguments); try { H.fTake(r, want); } catch (e) { H.err(e); } return r; };
  var f3 = _t312Catch; _t312Catch = function(vil, day, cx, cy, want, kg, now, npc){ var a = H.takeN; H.takeR = 0; var r = f3.apply(this, arguments); try { H.fCatch(npc, r, H.takeN > a, H.takeR); } catch (e) { H.err(e); } return r; };
  H.vint = { state: state, home: _t427HomeOf, W: function(){ return _t1331W; }, vid: _t1331Vid, t1393: function(){ return _t1393On(); } };
} catch (e) { H.err(e); } })();
`;
const SNIP_Z = `
;(function(){ var H = global.__T1542; if (!H) return; try { H.zint = { players: players, mobs: (typeof mobs !== 'undefined') ? mobs : null }; } catch (e) { H.err(e); } })();
`;
const _compile = Module.prototype._compile;
Module.prototype._compile = function (content, filename) {
  if (typeof filename === 'string') {
    if (filename === path.join(ROOT, 'server', 'villages.js')) arguments[0] = content + '\n' + SNIP_V;
    else if (filename === path.resolve(A1)) arguments[0] = content + '\n' + SNIP_Z;
  }
  return _compile.apply(this, arguments);
};
const E = require(path.join(ROOT, 'sim', 'economy-sim'));
const rec = { seed: +SEED, arm: ARM, lastDay: 0, err: null, hunter: { bd: 0, why: {}, kill: 0, beastNear: [0, 0, 0, 0], overlap: 0, sites0: 0, sitesSum: 0, siteN: 0, lab: {}, dmin: [0, 0, 0, 0, 0, 0] },
  fisher: { bd: 0, reach: 0, why: {}, tries: {}, take: { body0: 0, body1: 0, batch0: 0, batch1: 0 }, catch: { ok: 0, full: 0, budget: 0, draw: 0 } }, days: [] };
const H = global.__T1542 = { cur: null, takeN: 0, vint: null, zint: null, err: (e) => { rec.err = rec.err || String(e && e.stack || e).slice(0, 400); } };
const bodies = new Map();
let last = -1;
function B(npc) {
  let b = bodies.get(npc.pid);
  if (!b || b.day !== last) { b = { day: last, J: npc.simJob, life: 0, ws: 0, stale: 0, home: 0, reach: 0, dmin: Infinity, harv: 0, h0: (npc._t312U || 0), kg0: (npc._t1416H && npc._t1416H.kg) || 0, tries: 0, none: 0, wait: 0, miss: 0, full: 0, budget: 0, draw: 0, stop: 0, kill: 0, sites0: 0, sitesMax: -1, wsK: null, lab: null }; bodies.set(npc.pid, b); }
  b.J = npc.simJob;
  return b;
}
function vilOf(npc) { const st = H.vint && H.vint.state; return st && st.byDbId && st.byDbId.get(npc.simVillageId); }
H.life = (npc) => {
  const J = npc.simJob; if (J !== 'hunter' && J !== 'fisher') return;
  const b = B(npc); b.life++; b.lab = npc._lifeAct || null;
  const vil = vilOf(npc); if (!vil) return;
  const js = vil._jobSites, jd = js ? js.day : null;
  const ws = npc._workSite;
  if (J === 'hunter') {
    const n = js && js.hunter ? js.hunter.length : -1;
    if (n === 0) b.sites0 = 1; if (n > b.sitesMax) b.sitesMax = n;
    if (ws && ws.x != null) {
      b.ws = 1; b.wsK = Math.floor(ws.x / 32) + ',' + Math.floor(ws.y / 32);
      if (jd != null && ws.day != null && ws.day < jd) b.stale = 1;
      try { const hm = H.vint.home(vil, npc); if (hm && hm.x === ws.x && hm.y === ws.y) b.home = 1; } catch (e) {}
      const d = Math.hypot(npc.x - ws.x, npc.y - ws.y); if (d < b.dmin) b.dmin = d;
      if (d <= 300 || npc._t1393Own) b.reach = 1;
      b.wsx = ws.x; b.wsy = ws.y; b.vid = npc.simVillageId;
    }
    const kg = (npc._t1416H && npc._t1416H.kg) || 0;
    if (kg > b.kg0 + 1e-9 || (npc._huntKil || 0) > 0 || npc._t1195At) b.kill = 1;
    b.kg0 = Math.max(b.kg0, kg);
  } else {
    if (ws && ws.x != null && Math.hypot(npc.x - ws.x, npc.y - ws.y) <= 130) b.reach = 1;
    if ((npc._t312U || 0) > b.h0 + 1e-9) b.harv = 1;
    b.h0 = npc._t312U || 0;
    if (npc._t1217Stop && npc._t1217Stop.day != null && jd != null && npc._t1217Stop.day === jd) b.stop = 1;
  }
};
H.fTry = (npc, r) => {
  if (!npc) return; const b = B(npc); b.tries++;
  const k = r === 'wait' ? 'wait' : r === 'none' ? 'none' : r === 'miss' ? 'miss' : (r && typeof r === 'object') ? 'bite' : String(r);
  rec.fisher.tries[k] = (rec.fisher.tries[k] || 0) + 1;
  if (k === 'wait') b.wait = 1; else if (k === 'none') b.none = 1; else if (k === 'miss') b.miss = 1;
};
H.fTake = (r, want) => { H.takeN++; H.takeR = r; const body = !!H.cur, T = rec.fisher.take; if (r > 0) T[body ? 'body1' : 'batch1']++; else T[body ? 'body0' : 'batch0']++; };
H.fCatch = (npc, r, called, tr) => {
 if (!npc) return; const b = B(npc), C = rec.fisher.catch;
  if (r > 0) { C.ok++; return; }
  C[!called ? 'full' : !(tr > 0) ? 'budget' : 'draw']++;
  if (!called) b.full = 1;          // 짐 상한 문(take 앞에서 돌아감)
  else if (!(tr > 0)) b.budget = 1; // 마을 낚시 몫 0
  else b.draw = 1;                  // 몫은 됐는데 재고가 거절
};
function beastNear(vil, x, y) {
  try {
    const W = H.vint.W(); if (!W || !W.W || !W.W.occ) return -1;
    const cx = Math.floor(x / 32), cy = Math.floor(y / 32); let n = 0;
    for (let dx = -28; dx <= 28; dx++) for (let dy = -28; dy <= 28; dy++) { const c = W.W.occ.get((cx + dx) * 65536 + (cy + dy)); if (c) n += c; }
    return n;
  } catch (e) { return -1; }
}
function flush() {
  const pl = H.zint && H.zint.players; if (!pl || last < 1) { bodies.clear(); return; }
  const occ = new Map();
  const dayRow = { day: last, hunter: {}, fisher: {}, mobs: 0, prey: 0 };
  try { const M = H.zint.mobs; if (M) for (const m of M.values()) { if (!(m.hp > 0)) continue; dayRow.mobs++; if (m.type !== 'wolf' && m.type !== 'tiger') dayRow.prey++; } } catch (e) {}
  for (const p of pl.values()) {
    if (!p || !p.simVillageId || !(p.hp > 0)) continue;
    const J = p.simJob; if (J !== 'hunter' && J !== 'fisher') continue;
    const b = bodies.get(p.pid), cur = b && b.day === last && b.J === J ? b : { life: 0, own: p._t1393Own ? 1 : 0 };
    if (J === 'hunter') {
      const R = rec.hunter; R.bd++;
      const w = hunterWhy(cur); R.why[w] = (R.why[w] || 0) + 1; dayRow.hunter[w] = (dayRow.hunter[w] || 0) + 1;
      if (cur.sites0) R.sites0++;
      if (cur.sitesMax >= 0) { R.sitesSum += cur.sitesMax; R.siteN++; }
      if (cur.lab && w !== 'reach') R.lab[cur.lab] = (R.lab[cur.lab] || 0) + 1;
      if (cur.ws) { const d = cur.dmin; R.dmin[d <= 300 ? 0 : d <= 900 ? 1 : d <= 2000 ? 2 : d <= 5000 ? 3 : d < Infinity ? 4 : 5]++;
        const k = cur.vid + '|' + cur.wsK; occ.set(k, (occ.get(k) || 0) + 1);
        const vil = vilOf(p); const n = vil ? beastNear(vil, cur.wsx, cur.wsy) : -1; R.beastNear[n < 0 ? 3 : n === 0 ? 0 : n < 5 ? 1 : 2]++; }
      if (w === 'reach' && cur.kill) { R.kill++; dayRow.hunter.kill = (dayRow.hunter.kill || 0) + 1; }
    } else {
      const R = rec.fisher; R.bd++;
      const w = fisherWhy(cur); if (!w) continue;
      R.reach++; R.why[w] = (R.why[w] || 0) + 1; dayRow.fisher[w] = (dayRow.fisher[w] || 0) + 1;
    }
  }
  for (const n of occ.values()) if (n > 1) rec.hunter.overlap += n;
  rec.days.push(dayRow);
}
function save() { try { fs.writeFileSync(OUT, JSON.stringify(rec)); } catch (e) {} }
const _t = E.tickVillage;
E.tickVillage = function (v, day) {
  if (day !== last) { if (last > 0) { flush(); if (last % 20 === 0) save(); } last = day; rec.lastDay = day; }
  return _t.apply(this, arguments);
};
process.on('exit', () => { try { if (last > 0) flush(); } catch (e) { H.err(e); } save(); });
