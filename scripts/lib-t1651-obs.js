'use strict';
// (@regress 없음 — 러너 밖 · T1651 탐침 · 읽기만 · 제품 무변) === scripts/lib-t1651-obs.js =========================================
//   T1651 할 일 3: 마을 전체 하루 들어옴 가운데 「해 질 녘 손에 든 것이 곳간으로 순간 이동」 몫.
//   곳간에 몸의 손이 닿는 길(`_t368Deliver` · `_t325Deliver` · `_t347Deliver` · `_t312Deliver` · `_t724Deliver` · `_t1146HandIn` · `_t1416Deliver`)과
//   사냥 입고(`_t1195HuntIn` — 몸이 안 걷는 장부 입고) · 몸 없는 수확(`_farmGranary` npc 없음)을 감싸 **날 · 직업 · 길**마다 센다.
//   길(cat) = 부른 줄(스택)로 가른다:
//     handsIn  = `_lifeHandsIn` 안(경계 손 일괄 — 몸이 어디 있든 곳간에 든다 · T720_LON_DAY=0 판에서만 선다)
//     daily    = `_lifeDaily*` 안(하루 경계 손 비우기 — 같은 순간 이동 · T720 끔 판)
//     duskWalk = `_t720Settle` 안(해 질 녘 곳간 정산 — 몸이 사다리까지 걸어가서 넣는다 · 기본 켬)
//     huntIn   = `_t1195HuntIn` 안(어제 사냥꾼 몸이 잡은 짐승 장부 입고 — 걷지 않고 든다)
//     headless = 몸 없는 수확
//     normal   = 그 밖 전부(짐이 차서 곳간에 걸어가 넣는 길 `_lifeGranStep` 등)
//   손 → 곳간 양은 몸 손 차이(inventory · _t312Kg)로, 곳간 쪽은 econ storage 차이(낱개 합 · 식량 환산 totalFoodEquivalent 차)로 센다.
//   몸 ↔ 곳간 사다리 거리(m = px ÷ 32)는 넣는 순간 잰다. `T1651_OBS=<폴더>` 일 때만 선다(읽기만).  출력 `t1651-<태그>.json`
const path = require('path'), fs = require('fs');
const A1 = process.argv[1] || '';
if (!(process.env.T1651_OBS && process.env.T577_SEED && /server[\/\\]zone\.js$/.test(A1))) return;
const DIR = process.env.T1651_OBS;
const ROOT = path.resolve(path.dirname(A1), '..');
const TAG = process.env.T1651_TAG || 'x', SEED = process.env.T577_SEED;
const OUT = path.join(DIR, `t1651-${TAG}-${SEED}.json`);
try { fs.mkdirSync(DIR, { recursive: true }); } catch (e) {}
Error.stackTraceLimit = 40;
const Module = require('module');
const SNIP = `
;(function(){ var H = global.__T1651; if (!H) return; try {
  var W = function(name, fn){ try { fn(); H.rec.hooked[name] = 1; } catch (e) { H.err(e); } };
  H.px = SZ; H.econ = _lifeEcon; H.weights = _weights;
  H.fishIds = function(){ var s = new Set(); try { for (var i of _fresh().ids()) s.add(i); } catch (e) {} try { for (var j of _seaTbl().ids()) s.add(j); } catch (e) {} return s; };
  H.ladder = function(vil, npc){ var g = null, bd = Infinity; for (var x of (vil._granList || [])) { var L = _granLadder(x), d = Math.hypot(L.x - npc.x, L.y - npc.y); if (d < bd) { bd = d; g = x; } } if (g) return bd; var cx = vil.ccx * SZ + SZ / 2, cy = vil.ccy * SZ + SZ / 2; return Math.hypot(cx - npc.x, cy - npc.y); };
  var wrapD = function(name, get, set){ var o = get(); set(function(vil, npc){ var S = null; try { S = H.pre(vil, npc, name); } catch (e) { H.err(e); } var r; try { r = o.apply(this, arguments); } finally { try { H.post(vil, npc, name, S, r); } catch (e) { H.err(e); } } return r; }); };
  W('t368', function(){ wrapD('t368', function(){ return _t368Deliver; }, function(f){ _t368Deliver = f; }); });
  W('t325', function(){ wrapD('t325', function(){ return _t325Deliver; }, function(f){ _t325Deliver = f; }); });
  W('t347', function(){ wrapD('t347', function(){ return _t347Deliver; }, function(f){ _t347Deliver = f; }); });
  W('t312', function(){ wrapD('t312', function(){ return _t312Deliver; }, function(f){ _t312Deliver = f; }); });
  W('t724', function(){ wrapD('t724', function(){ return _t724Deliver; }, function(f){ _t724Deliver = f; }); });
  W('t1146', function(){ wrapD('t1146', function(){ return _t1146HandIn; }, function(f){ _t1146HandIn = f; }); });
  W('t1416', function(){ wrapD('t1416', function(){ return _t1416Deliver; }, function(f){ _t1416Deliver = f; }); });
  W('huntIn', function(){ var o = _t1195HuntIn; _t1195HuntIn = function(vil){ var S = null; try { S = H.pre(vil, null, 'huntIn'); } catch (e) { H.err(e); } var r; try { r = o.apply(this, arguments); } finally { try { H.post(vil, null, 'huntIn', S, r); } catch (e) { H.err(e); } } return r; }; });
  W('farmG', function(){ var o = _farmGranary; _farmGranary = function(vil, npc, it, ev){ var r = o.apply(this, arguments); try { if (!npc) H.headless(vil, it, r); } catch (e) { H.err(e); } return r; }; });
  W('handsIn', function(){ var o = _lifeHandsIn; _lifeHandsIn = function(vil){ H.rec.handsInCalls++; return o.apply(this, arguments); }; });
} catch (e) { H.err(e); } })();
`;
const _compile = Module.prototype._compile;
Module.prototype._compile = function (content, filename) {
  if (typeof filename === 'string' && filename === path.join(ROOT, 'server', 'villages.js')) arguments[0] = content + '\n' + SNIP;
  return _compile.apply(this, arguments);
};
const V1 = require(path.join(ROOT, 'sim', 'economy-sim'));
const rec = { tag: TAG, seed: +SEED, err: null, day0: null, lastDay: 0, hooked: {}, handsInCalls: 0, d: {}, sig: {}, dayMs: process.env.VILLAGE_DAY_MS || null, env: {} };
for (const k of Object.keys(process.env)) if (/^(T\d+_|VILLAGE_|SBC_)/.test(k)) rec.env[k] = process.env[k];
const H = global.__T1651 = { rec, err: (e) => { rec.err = rec.err || String(e && e.stack || e).slice(0, 400); } };
let cur = -1;
const BK = [5, 25, 100, 500, 1e9];   // 거리 칸(m): <5 · <25 · <100 · <500 · 그 이상
const cell = (job, cat) => {
  const dd = rec.d[cur] || (rec.d[cur] = {});
  const jj = dd[job] || (dd[job] = {});
  return jj[cat] || (jj[cat] = { n: 0, units: 0, kg: 0, fe: 0, su: 0, dsum: 0, dn: 0, dmax: 0, kgd: 0, bk: [0, 0, 0, 0, 0] });
};
function catOf(stack) {
  if (stack.indexOf('_t1195HuntIn') >= 0) return 'huntIn';
  if (stack.indexOf('_lifeHandsIn') >= 0) return 'handsIn';
  if (stack.indexOf('_lifeDaily') >= 0) return 'daily';
  if (stack.indexOf('_t720Settle') >= 0) return 'duskWalk';
  return 'normal';
}
function frames(stack) { const r = []; for (const l of stack.split('\n').slice(1)) { const m = /at (?:async )?([A-Za-z0-9_$.<>\[\] ]+?) \(/.exec(l); if (m && !/^(H\.|Object\.<anonymous>|new Error)/.test(m[1])) r.push(m[1]); if (r.length >= 5) break; } return r; }
const FE = (e) => { try { return +V1.totalFoodEquivalent(e) || 0; } catch (er) { return 0; } };
const snapSt = (e) => { const s = {}; const st = e && e.storage; if (st) for (const k in st) if (typeof st[k] === 'number') s[k] = st[k]; return s; };
const NOFE = new Set(['lumberjack', 'miner', 'builder', 'mason', 'smith', 'artisan']);
H.pre = (vil, npc, name) => {
  const e = vil && vil.econ; const S = { e, st: snapSt(e), fe: (npc && NOFE.has(npc.simJob)) ? 0 : FE(e), nf: !!(npc && NOFE.has(npc.simJob)) };
  if (npc) { S.inv = Object.assign({}, npc.inventory || {}); S.fk = npc._t312Kg || 0; S.fu = npc._t312U || 0; S.hk = (npc._t1416H && npc._t1416H.kg) || 0; S.d = H.ladder(vil, npc) / 32; }
  return S;
};
H.post = (vil, npc, name, S, r) => {
  if (!S || cur < 0) return;
  const e = S.e; const st1 = snapSt(e); let su = 0; for (const k in st1) { const dlt = st1[k] - (S.st[k] || 0); if (dlt > 1e-12) su += dlt; }
  const fe = S.nf ? 0 : FE(e) - S.fe;
  let units = 0, kg = 0;
  const Wt = H.weights && H.weights();
  if (npc) {
    const fish = H.fishIds(), inv = npc.inventory || {};
    for (const k in S.inv) { const dl = (S.inv[k] || 0) - (inv[k] || 0); if (dl > 1e-12) { units += dl; if (!fish.has(k)) kg += dl * (Wt && Wt.kgOfOrDefault ? Wt.kgOfOrDefault(k) : 0); } }
    const dk = S.fk - (npc._t312Kg || 0); if (dk > 1e-12) kg += dk;
    const dh = S.hk - ((npc._t1416H && npc._t1416H.kg) || 0); if (dh > 1e-12) kg += dh;
  }
  if (!(units > 1e-12) && !(su > 1e-12) && !(Math.abs(fe) > 1e-12)) return;
  const stack = new Error().stack; const cat = catOf(stack);
  const job = npc ? (npc.simJob || '?') : 'hunter(장부)';
  const c = cell(job, cat);
  c.n++; c.units += units; c.kg += kg; c.fe += fe; c.su += su;
  if (npc && S.d != null) { c.dsum += S.d; c.dn++; if (S.d > c.dmax) c.dmax = S.d; let i = 0; while (S.d >= BK[i]) i++; c.bk[i] += kg > 0 ? kg : units; c.kgd += kg; }
  if (cat === 'normal' || cat === 'duskWalk') { const sg = name + '<' + frames(stack).slice(0, 3).join('<'); rec.sig[sg] = (rec.sig[sg] || 0) + 1; }
};
H.headless = (vil, it, got) => {
  if (cur < 0 || !(got > 0)) return;
  const c = cell('farmer(몸 없음)', 'headless'); c.n++; c.units += it ? (+it.u || 0) : 0; c.su += +got || 0;
};
function save() { try { fs.writeFileSync(OUT, JSON.stringify(rec)); } catch (e) { H.err(e); } }
const _t = V1.tickVillage;
V1.tickVillage = function (v, day) {
  if (day !== cur) { if (cur > 0) save(); cur = day; rec.lastDay = day; if (rec.day0 == null) rec.day0 = day; }
  return _t.apply(this, arguments);
};
process.on('exit', () => { save(); });
