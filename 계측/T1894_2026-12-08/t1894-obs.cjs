'use strict';
// (@regress 없음 — T1894 계측(T1885 관찰기 + 출생 항 칸) · 읽기만 · 제품 무변) 랩 t17 판 마을-날 죽음 갈래 줄.
//   켜기: node -r <이 파일> scripts/t17-metrics.js … · T1894_OBS=<jsonl 파일>(없으면 아무것도 안 함)
//   T1894_FAKE=rice|old — 첫 틱(뜬 뒤 날 801) 앞에 가짜 일 한 번(㉮ 쌀 가장 많은 마을 곳간 쌀 −40 · ㉯ 사람 가장 많은 마을의 가장 늙은 한 사람을 뺌)
//   하루 한 줄 {d, mo, r:[[id, name, N, birth, form, fd, nat, war, cap, emig, out, negL, negO, negH, K, h, foodDays, fuelCov, overK, pL, pNat, pHealth, pHappy, pPrest]]}
//     overK = 틱 앞 사람 > 그날 K · p* = dP > 0 인 날 양수 몫(로지스틱 · 기대 자연사 메움 · 건강 · 행복 · 위신) 크기 비(출생을 해마다 이 비로 가른다)
//     form = 식 고리 죽음(_deadTot 차 − 굶음 − 자연사) · out = 틱 밖에서 줄어든 몫(전쟁 · 포로 · 행상 · 옮김 — 다음 틱 앞 N 과 앞 틱 뒤 N 의 차)
//     negL/negO/negH = 그날 dP < 0 일 때 음수 몫을 로지스틱 · 굶주림 항 · 건강 항 크기로 나눈 압력(죽음을 해마다 이 비로 가른다)
const path = require('path'), fs = require('fs');
const OUT = process.env.T1894_OBS;
if (!OUT) return;
const ROOT = path.resolve(__dirname, '..', '..');
const V1 = require(path.join(ROOT, 'sim', 'economy-sim'));
const V2 = require(path.join(ROOT, 'sim', 'economy-sim-v2'));
const CR = require(path.join(ROOT, 'server', 'crops'));
const FAKE = process.env.T1894_FAKE || '';
let fakeDone = false;
const day = {};   // id → 칸
const lastN = new Map();
const r3 = (x) => (typeof x === 'number' && isFinite(x)) ? Math.round(x * 1000) / 1000 : null;
const idOf = (v) => v.id != null ? v.id : v.name;
const _tv = V1.tickVillage;
V1.tickVillage = function (v, d) {
  const N0 = (v.npcs || []).length, dt0 = v._deadTot || 0, fd0 = v._fdDeadTot || 0, nat0 = v._natDeadTot || 0, em0 = v._emigTot || 0;
  const r = _tv.apply(this, arguments);
  try {
    const N1 = (v.npcs || []).length, dd = (v._deadTot || 0) - dt0, dfd = (v._fdDeadTot || 0) - fd0, dnat = (v._natDeadTot || 0) - nat0, dem = (v._emigTot || 0) - em0;
    const p = v._dpDebug || {}, st = v.lastStats || {};
    let nL = 0, nO = 0, nH = 0;
    if (typeof p.dP === 'number' && p.dP < 0) {
      const a = Math.max(0, -(p.logi || 0)), b = Math.max(0, -(p.hunger || 0)), c = Math.max(0, -(p.health || 0)), s = a + b + c;
      if (s > 0) { nL = -p.dP * a / s; nO = -p.dP * b / s; nH = -p.dP * c / s; }
    }
    let pL = 0, pN = 0, pHe = 0, pHa = 0, pPr = 0;
    if (typeof p.dP === 'number' && p.dP > 0) {
      const c = [Math.max(0, p.logi || 0), Math.max(0, v._natExp || 0), Math.max(0, p.health || 0), Math.max(0, p.happy || 0), Math.max(0, p.prestige || 0)], s2 = c[0] + c[1] + c[2] + c[3] + c[4];
      if (s2 > 0) { pL = p.dP * c[0] / s2; pN = p.dP * c[1] / s2; pHe = p.dP * c[2] / s2; pHa = p.dP * c[3] / s2; pPr = p.dP * c[4] / s2; }
    }
    const overK = (typeof p.K === 'number' && N0 > p.K) ? 1 : 0;
    let fdays = null; try { fdays = N1 > 0 ? V1.totalFoodEquivalent(v) / N1 : null; } catch (e) {}
    day[idOf(v)] = { name: v.name, N: N1, birth: N1 - N0 + dd + dem, form: dd - dfd - dnat, fd: dfd, nat: dnat, emig: dem, nL, nO, nH, K: p.K, h: st.happiness, fdays, fc: v._fuelCov, overK, pL, pN, pHe, pHa, pPr };
  } catch (e) {}
  return r;
};
const _tw = V2.tickWorldV2;
V2.tickWorldV2 = function (w) {
  if (FAKE && !fakeDone) {
    fakeDone = true;
    const V = w.villages.filter((v) => v.npcs && v.npcs.length);
    if (FAKE === 'rice') { let b = null; for (const v of V) if (!b || ((v.storage || {}).rice || 0) > ((b.storage || {}).rice || 0)) b = v; const had = (b.storage || {}).rice || 0; b.storage.rice = Math.max(0, had - 40); fs.appendFileSync(OUT, JSON.stringify({ fake: 'rice', d: w.day, vil: b.name, had, now: b.storage.rice }) + '\n'); }
    if (FAKE === 'old') { let b = null; for (const v of V) if (!b || v.npcs.length > b.npcs.length) b = v; let oi = 0; for (let i = 1; i < b.npcs.length; i++) if (b.npcs[i].age > b.npcs[oi].age) oi = i; const p = b.npcs.splice(oi, 1)[0]; b.counts[p.currentJob] = Math.max(0, (b.counts[p.currentJob] || 0) - 1); fs.appendFileSync(OUT, JSON.stringify({ fake: 'old', d: w.day, vil: b.name, age: p.age, job: p.currentJob, N: b.npcs.length }) + '\n'); }
  }
  const pre = new Map(), war0 = new Map(), cap0 = new Map();
  for (const v of w.villages) { const k = idOf(v); pre.set(k, (v.npcs || []).length); war0.set(k, v._warDeadTot || 0); cap0.set(k, v._capOutTot || 0); }
  for (const k in day) delete day[k];
  const r = _tw.apply(this, arguments);
  try {
    const rows = [];
    for (const v of w.villages) {
      const k = idOf(v), c = day[k], N1 = (v.npcs || []).length;
      const war = (v._warDeadTot || 0) - (war0.get(k) || 0), cap = (v._capOutTot || 0) - (cap0.get(k) || 0);
      if (!c) { rows.push([k, v.name, N1, 0, 0, 0, 0, war, cap, 0, (pre.get(k) || 0) - N1, 0, 0, 0, null, null, null, null]); continue; }
      // 틱 밖 몫 = 틱 앞 N − 틱 안 시작 N + 틱 안 끝 N − 틱 뒤 N … 틱 안 시작 N = c.N − (birth − form − fd − nat − emig)
      const inStart = c.N - c.birth + c.form + c.fd + c.nat + c.emig;
      const out = ((pre.get(k) || 0) - inStart) + (c.N - N1);
      rows.push([k, c.name, N1, c.birth, c.form, c.fd, c.nat, war, cap, c.emig, out, r3(c.nL), r3(c.nO), r3(c.nH), c.K, r3(c.h), r3(c.fdays), r3(c.fc), c.overK, r3(c.pL), r3(c.pN), r3(c.pHe), r3(c.pHa), r3(c.pPr)]);
    }
    fs.appendFileSync(OUT, JSON.stringify({ d: w.day, mo: CR.monthOf(w.day), r: rows }) + '\n');
  } catch (e) { fs.appendFileSync(OUT, JSON.stringify({ err: String(e && e.stack) }) + '\n'); }
  return r;
};
