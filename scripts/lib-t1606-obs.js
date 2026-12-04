'use strict';
// (@regress 없음 — 러너 밖 · T1606 탐침 · 읽기만 · 제품 무변) === scripts/lib-t1606-obs.js =====================================
//   `lib-t1547-arms.js`(T1547/T1560 관찰기)를 그대로 불러 곁에 두고, T1606 켬 팔의 개간 문 둘을 센다.
//   ① 달별 _t1606Gain 물음 수 · gFood == 0 · 0 < gFood < 1 · gHand == 0 · 0 < gHand < 1 (+ 합)
//   ② 개간 고름 `_t1560Clear` 가 거짓일 때 까닭: food(gFood=0) · hand(gHand=0) · vf(v_f ≥ v_c) — 달별
//   ③ 마을-날 첫 물음 표본: [날, 마을, gFood, gHand, 밭 칸, 농부 수]  ④ 끝에 `_t1606Probe.stat`
//   쓰는 법: REQ=scripts/lib-t1606-obs.js (run.sh) · 출력 `T1547_OBS/t1606-<팔>-<시드>.json`
const path = require('path'), fs = require('fs');
require('./lib-t1547-arms.js');
const A1 = process.argv[1] || '';
if (!(process.env.T1539_OBS && process.env.T577_SEED && /server[\/\\]zone\.js$/.test(A1))) return;
const DIR = process.env.T1547_OBS || process.env.T1539_OBS;
const ROOT = path.resolve(path.dirname(A1), '..');
const ARM = process.env.T1539_ARM || 'x', SEED = process.env.T577_SEED;
const OUT = path.join(DIR, `t1606-${ARM}-${SEED}.json`);
const Module = require('module');
const SNIP = `
;(function(){ var H = global.__T1606; if (!H) return; try {
  if (typeof _t1606Gain === 'function') { var g1 = _t1606Gain; _t1606Gain = function(vil){ var r = g1.apply(this, arguments); try { H.gain(vil, r); } catch (e) { H.err(e); } return r; }; }
  if (typeof _t1560Clear === 'function') { var c1 = _t1560Clear; _t1560Clear = function(){ H.last = null; var r = c1.apply(this, arguments); try { H.pick(r); } catch (e) { H.err(e); } return r; }; }
} catch (e) { H.err(e); } })();
`;
const _compile = Module.prototype._compile;
Module.prototype._compile = function (content, filename) {
  if (typeof filename === 'string' && filename === path.join(ROOT, 'server', 'villages.js')) arguments[0] = content + '\n' + SNIP;
  return _compile.apply(this, arguments);
};
const Crops = require(path.join(ROOT, 'server', 'crops'));
const V1 = require(path.join(ROOT, 'sim', 'economy-sim'));
const rec = { seed: +SEED, arm: ARM, err: null, lastDay: 0, gain: {}, gate: {}, samp: [], stat: null };
const H = global.__T1606 = { last: null, err: (e) => { rec.err = rec.err || String(e && e.stack || e).slice(0, 300); } };
let cur = -1; const seen = new Map();
const MO = () => { let m = 0; try { m = Crops.monthOf(cur) || 0; } catch (e) {} return m; };
H.gain = (vil, g) => {
  H.last = g;
  const m = MO(), o = rec.gain[m] || (rec.gain[m] = { n: 0, f0: 0, fMid: 0, h0: 0, hMid: 0, sf: 0, sh: 0 });
  o.n++; o.sf += g.food; o.sh += g.hand;
  if (g.food <= 0) o.f0++; else if (g.food < 1) o.fMid++;
  if (g.hand <= 0) o.h0++; else if (g.hand < 1) o.hMid++;
  const k = vil.dbId; if (seen.get(k) !== cur) { seen.set(k, cur); const F = (vil.econ && vil.econ.counts && vil.econ.counts.farmer) || 0; rec.samp.push([cur, k, +g.food.toFixed(3), +g.hand.toFixed(3), g.S, F]); }
};
H.pick = (r) => {
  const m = MO(), o = rec.gate[m] || (rec.gate[m] = { clear: 0, food: 0, hand: 0, vf: 0 });
  if (r) o.clear++; else { const g = H.last; if (g && g.food <= 0) o.food++; else if (g && g.hand <= 0) o.hand++; else o.vf++; }
};
function save() { try { const P = require(path.join(ROOT, 'server', 'villages')).__labProbe; rec.stat = P && P._t1606Probe ? { ...P._t1606Probe.stat } : null; fs.writeFileSync(OUT, JSON.stringify(rec)); } catch (e) { H.err(e); } }
const _t = V1.tickVillage;
V1.tickVillage = function (v, day) { if (day !== cur) { if (cur > 0 && cur % 100 === 0) save(); cur = day; rec.lastDay = day; } return _t.apply(this, arguments); };
process.on('exit', save);
