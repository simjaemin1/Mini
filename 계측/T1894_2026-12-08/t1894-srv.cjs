'use strict';
// (@regress 없음 — T1894 계측(T1885 관찰기 + 출생 항 칸) · 읽기만 · 제품 무변) 서버 존 아이 마을-날 죽음 갈래 줄(t1885-obs 의 서버 꼴).
//   켜기: NODE_OPTIONS 에 --require 이 파일 · T1894_SRV=<jsonl>. zone.js 아이에서만 선다.
//   하루 한 줄 {d, mo, r:[[name, N, birth, form, fd, nat, war, wild, cap, emig, out, negL, negO, negH, K, h, foodDays, overK, pL, pNat, pHealth, pHappy, pPrest]]} · overK = 틱 앞 사람 > 그날 K · p* = dP > 0 인 날 양수 몫(로지스틱 · 기대 자연사 메움 · 건강 · 행복 · 위신) 크기 비
//     out = 앞 틱 끝 N − 이 틱 앞 N(틱 밖에서 줄어든 몫 · 전쟁 · 짐승 · 포로 · 행상 · 옮김 · 첫 날은 0)
const path = require('path'), fs = require('fs');
const A1 = process.argv[1] || '';
if (!(process.env.T1894_SRV && /server[\/\\]zone\.js$/.test(A1))) return;
const ROOT = path.resolve(path.dirname(A1), '..');
const OUT = process.env.T1894_SRV;
const V1 = require(path.join(ROOT, 'sim', 'economy-sim'));
let CR = null;
let cur = -1, rows = [];
const endN = new Map(), tot = new Map();
const r3 = (x) => (typeof x === 'number' && isFinite(x)) ? Math.round(x * 1000) / 1000 : null;
function flush() { if (cur > 0 && rows.length) { try { if (!CR) CR = require(path.join(ROOT, 'server', 'crops')); fs.appendFileSync(OUT, JSON.stringify({ d: cur, mo: CR.monthOf(cur), r: rows }) + '\n'); } catch (e) {} } rows = []; }
const _t = V1.tickVillage;
V1.tickVillage = function (v, day) {
  if (day !== cur) { flush(); cur = day; }
  const k = v.name, N0 = (v.npcs || []).length, dt0 = v._deadTot || 0, fd0 = v._fdDeadTot || 0, nat0 = v._natDeadTot || 0, em0 = v._emigTot || 0;
  const t0 = tot.get(k) || [v._warDeadTot || 0, v._wildDeadTot || 0, v._capOutTot || 0];
  const out = endN.has(k) ? endN.get(k) - N0 : 0;
  const r = _t.apply(this, arguments);
  try {
    const N1 = (v.npcs || []).length, dd = (v._deadTot || 0) - dt0, dfd = (v._fdDeadTot || 0) - fd0, dnat = (v._natDeadTot || 0) - nat0, dem = (v._emigTot || 0) - em0;
    const t1 = [v._warDeadTot || 0, v._wildDeadTot || 0, v._capOutTot || 0]; tot.set(k, t1);
    const p = v._dpDebug || {}, st = v.lastStats || {};
    let nL = 0, nO = 0, nH = 0;
    if (typeof p.dP === 'number' && p.dP < 0) { const a = Math.max(0, -(p.logi || 0)), b = Math.max(0, -(p.hunger || 0)), c = Math.max(0, -(p.health || 0)), s = a + b + c; if (s > 0) { nL = -p.dP * a / s; nO = -p.dP * b / s; nH = -p.dP * c / s; } }
    let pL = 0, pN = 0, pHe = 0, pHa = 0, pPr = 0;
    if (typeof p.dP === 'number' && p.dP > 0) {
      const c = [Math.max(0, p.logi || 0), Math.max(0, v._natExp || 0), Math.max(0, p.health || 0), Math.max(0, p.happy || 0), Math.max(0, p.prestige || 0)], s2 = c[0] + c[1] + c[2] + c[3] + c[4];
      if (s2 > 0) { pL = p.dP * c[0] / s2; pN = p.dP * c[1] / s2; pHe = p.dP * c[2] / s2; pHa = p.dP * c[3] / s2; pPr = p.dP * c[4] / s2; }
    }
    const overK = (typeof p.K === 'number' && N0 > p.K) ? 1 : 0;
    let fdays = null; try { fdays = N1 > 0 ? V1.totalFoodEquivalent(v) / N1 : null; } catch (e) {}
    rows.push([k, N1, N1 - N0 + dd + dem, dd - dfd - dnat, dfd, dnat, t1[0] - t0[0], t1[1] - t0[1], t1[2] - t0[2], dem, out, r3(nL), r3(nO), r3(nH), p.K, r3(st.happiness), r3(fdays), overK, r3(pL), r3(pN), r3(pHe), r3(pHa), r3(pPr)]);
    endN.set(k, N1);
  } catch (e) {}
  return r;
};
process.on('exit', flush);
