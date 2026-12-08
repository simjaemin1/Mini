'use strict';
// (@regress 없음 — 러너 밖 · T1761 판 도구 · 제품 무변 · 읽기만)
// 사용: node scripts/t1761-arrive.js <ear.ret.jsonl> [틱 ms=33.333] [장 길이 날=4/24]
//   장 손님(귀로 줄에 장 기록 `re` 가 있는 캐러밴)이 바깥길 끝점에 실제로 선 시각(`k:'arr'`)의 분포와, "닿은 시각 + 장 길이"에 떠난다고 칠 때의 셈.
const fs = require('fs');
const [f, tk0, lk0] = process.argv.slice(2); const TK = +(tk0 || 1000 / 30), LK = lk0 != null ? +lk0 : 4 / 24;
const L = fs.readFileSync(f, 'utf8').split('\n').filter(Boolean).map((l) => { try { return JSON.parse(l); } catch (e) { return null; } }).filter(Boolean);
const arr = new Map(), legs = new Map(), win = new Map(); let dm = null;
for (const o of L) {
  if (o.k === 'arr') { if (!arr.has(o.id)) arr.set(o.id, []); arr.get(o.id).push(o); }
  else if (o.k === 'win') { win.set(Math.floor(o.en0 / o.dm), o); dm = dm || o.dm; }
  else if (o.k == null && o.legs) { dm = dm || o.dm; for (const g of o.legs) { if (!legs.has(g.id)) legs.set(g.id, []); legs.get(g.id).push({ ...g, en: o.en, wd: o.wd }); } }
}
// 장 손님 한 번 = 귀로(장 기록 있음) 하나 ↔ 그 앞 가장 늦은 닿음
const R = [];
for (const [id, gs] of legs) for (const g of gs) {
  if (g.re == null) continue;
  const as = (arr.get(id) || []).filter((a) => a.en <= g.en); if (!as.length) continue;
  const a = as[as.length - 1];
  R.push({ id, to: g.to, ea: a.en, fr: a.fr, wa: a.win, er: g.en, re: g.re, od: g.od, oa: g.oa });
}
const SK = +(process.env.SKIP || 0); if (SK) { for (let i = R.length - 1; i >= 0; i--) if (Math.floor(R[i].ea / dm) < SK) R.splice(i, 1); }   // SKIP=<날> — 부팅 날 빼기
const n = R.length; if (!n || !dm) { console.log(JSON.stringify({ n, err: '자료 없음' })); return; }
const bins = new Array(24).fill(0); for (const r of R) bins[Math.min(23, Math.floor(r.fr * 24))]++;
const bmax = Math.max(...bins);
// 마을-날마다 손님 수 · 닿은 시각 틈
const G = new Map(); for (const r of R) { const k = r.to + ':' + Math.floor(r.ea / dm); if (!G.has(k)) G.set(k, []); G.get(k).push(r.ea); }
const gsz = [...G.values()].map((v) => v.length), gaps = []; for (const v of G.values()) { v.sort((a, b) => a - b); for (let i = 1; i < v.length; i++) gaps.push((v[i] - v[i - 1]) / dm * 24); }
const q = (a, p) => { if (!a.length) return null; const s = a.slice().sort((x, y) => x - y); return +s[Math.floor(p * (s.length - 1))].toFixed(3); };
// "닿은 시각 + 장 길이" 떠남 — 창(econ 시계가 서 있다가 뛴 구간 [en0, en1))에 들면 창 뒤 첫 틱(en1)
const dep = new Map(); let cross = 0, inWin = 0;
for (const r of R) {
  let t = r.ea + LK * dm; const D = Math.floor(r.ea / dm), D2 = Math.floor(t / dm);
  if (D2 > D) cross++;
  const w = win.get(D2);   // 창은 날 D2 머리(en0 = D2·dm)에서 econ 시계가 서 있다가 en1 로 뛴다
  let key; if (w && t >= w.en0 && t < w.en1) { inWin++; key = 'w' + w.en1; } else key = 't' + Math.floor(t / TK);
  dep.set(key, (dep.get(key) || 0) + 1);
}
const dv = [...dep.values()], dh = {}; for (const v of dv) dh[v] = (dh[v] || 0) + 1;
// 지금 꼴: 귀로 연 틱마다 수
const now = new Map(); for (const r of R) now.set(r.er, (now.get(r.er) || 0) + 1);
// 머묾 · 원정 한 바퀴(날): 바깥길(oa − od) × 2 + 머묾
const stayNow = R.map((r) => (r.er - r.ea) / dm), out = R.filter((r) => r.oa != null && r.od != null).map((r) => (r.oa - r.od) / dm);
const mean = (a) => a.reduce((s, v) => s + v, 0) / (a.length || 1);
const cycNow = 2 * mean(out) + mean(stayNow), cycNew = 2 * mean(out) + LK;
console.log(JSON.stringify({
  n, binsPct: bins.map((v) => +(100 * v / n).toFixed(1)), maxBinPct: +(100 * bmax / n).toFixed(1), maxBinHour: bins.indexOf(bmax), arrInWin: R.filter((r) => r.wa).length,
  perVillageDay: { groups: G.size, p50: q(gsz, 0.5), p90: q(gsz, 0.9), max: Math.max(...gsz) }, gapH: { n: gaps.length, p10: q(gaps, 0.1), p50: q(gaps, 0.5), p90: q(gaps, 0.9) },
  depNew: { ticks: dv.length, max: Math.max(...dv), maxAt: [...dep.entries()].sort((a, b) => b[1] - a[1])[0][0], hist: dh, crossPct: +(100 * cross / n).toFixed(1), winPct: +(100 * inWin / n).toFixed(1) },
  depNow: { ticks: now.size, max: Math.max(...now.values()) },
  stayNowD: { p10: q(stayNow, 0.1), p50: q(stayNow, 0.5), p90: q(stayNow, 0.9) }, outD: { mean: +mean(out).toFixed(3) },
  cycle: { now: +cycNow.toFixed(3), neu: +cycNew.toFixed(3), ratio: +(cycNow / cycNew).toFixed(3) }, winDays: win.size,
}));
